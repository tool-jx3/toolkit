/** 從影片抓動作（規格 3.1）：一格一格抽出來、看人在哪裡，存成 Take */

import type { Person } from '@/core/doll/photo';
import { HAND_MODEL, POSE_MODEL, POSE_MODEL_HEAVY } from '@/core/doll/photoModels';
import { throwIfAborted } from '@/core/encode/cancel';
import type { ModelSpec } from '@/core/models';
import { createVideoGrabber, drawVideoFrame, fitWithin, openVideo } from '@/core/video';
import type { Tracker } from './reader';
import type { Region } from './region';
import type { Film } from './session';
import { MAX_FRAMES, type Take, type TakeFrame } from './take';

export { HAND_MODEL, POSE_MODEL, POSE_MODEL_HEAVY };
export const FACE_MODEL: ModelSpec = {
  id: 'mediapipe-face-landmarker-f16-v1',
  url: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  bytes: 3_758_596,
  sha256: '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
  name: 'Face Landmarker',
  source: 'Google 的 MediaPipe',
  license: 'Apache-2.0',
  homepage: 'https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker',
};

declare global {
  interface Window {
    /** 測試用：不下載模型，直接給每一格的人 */
    __motionTracker?: Pick<Tracker, 'next'>;
    __motionPeople?: Person[];
  }
}
/** 影片縮到長邊這麼大再看：手和臉還夠清楚 */
const LONG = 1280;

export async function openFilm(blob: Blob, name: string): Promise<Film> {
  const v = await openVideo(blob);
  const { width, height, duration } = v;
  v.close();
  return { blob, name, width, height, duration, url: URL.createObjectURL(blob) };
}
export interface CaptureSettings {
  from: number;
  to: number;
  fps: number;
  heavy: boolean;
  fingers: boolean;
  face: boolean;
  /** 要跟著誰；null＝最明顯的人 */
  who: Region | null;
}
export const modelsFor = (s: Pick<CaptureSettings, 'heavy' | 'fingers' | 'face'>) => ({
  pose: s.heavy ? POSE_MODEL_HEAVY : POSE_MODEL,
  hand: s.fingers ? HAND_MODEL : null,
  face: s.face ? FACE_MODEL : null,
});
export const frameCountOf = (s: Pick<CaptureSettings, 'from' | 'to' | 'fps'>): number =>
  Math.max(1, Math.min(MAX_FRAMES, Math.floor((s.to - s.from) * s.fps + 1e-6)));

function frameCanvas(film: Film): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const s = fitWithin(film.width, film.height, LONG, LONG);
  c.width = s.width;
  c.height = s.height;
  return c;
}
const rest = () => new Promise((r) => setTimeout(r));

export interface CaptureContext {
  signal: AbortSignal;
  /** 傳回 true＝到這裡就好，用已經抓到的 */
  enough: () => boolean;
  onFrame: (
    done: number,
    total: number,
    picture: HTMLCanvasElement,
    found: TakeFrame | null,
  ) => void;
}
export async function captureTake(
  film: Film,
  s: CaptureSettings,
  { signal, enough, onFrame }: CaptureContext,
): Promise<Take> {
  const fake = window.__motionTracker;
  const tracker: Tracker = fake
    ? { next: (c, ms) => fake.next(c, ms), close: () => undefined }
    : await (await import('./reader')).openTracker(modelsFor(s), s.who);
  const grabber = createVideoGrabber(film.blob);
  try {
    throwIfAborted(signal);
    const canvas = frameCanvas(film);
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const total = frameCountOf(s);
    const frames: (TakeFrame | null)[] = [];
    while (frames.length < total) {
      await grabber.frameAt(s.from + frames.length / s.fps, (v) => drawVideoFrame(ctx, v), {
        signal,
      });
      const found = tracker.next(canvas, 1000 / s.fps);
      frames.push(found);
      onFrame(frames.length, total, canvas, found);
      /* 讓畫面動一下，也才能按取消 */
      await rest();
      throwIfAborted(signal);
      if (enough() && frames.length > 1) break;
    }
    return { fps: s.fps, width: canvas.width, height: canvas.height, frames };
  } finally {
    tracker.close();
    grabber.close();
  }
}

/** 這一秒畫面裡有哪些人 */
export async function findPeople(
  film: Film,
  at: number,
  heavy: boolean,
): Promise<{ picture: HTMLCanvasElement; people: Person[] }> {
  const grabber = createVideoGrabber(film.blob);
  try {
    const picture = frameCanvas(film);
    await grabber.frameAt(at, (v) => drawVideoFrame(picture.getContext('2d')!, v));
    if (window.__motionPeople) return { picture, people: window.__motionPeople };
    const { openReader } = await import('@/core/doll/detect');
    const reader = await openReader(heavy ? POSE_MODEL_HEAVY : POSE_MODEL, null);
    try {
      return { picture, people: reader.read(picture) };
    } finally {
      reader.close();
    }
  } finally {
    grabber.close();
  }
}

const LINES: readonly (readonly [number, number])[] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [27, 31],
  [28, 32],
  [0, 11],
  [0, 12],
];
/** 抓到的骨架疊在影片上 */
export function drawPerson(
  ctx: CanvasRenderingContext2D,
  p: Pick<Person, 'image'>,
  color: string,
): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.save();
  ctx.lineWidth = Math.max(2, Math.max(w, h) / 160);
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.beginPath();
  for (const [a, b] of LINES) {
    const [p1, p2] = [p.image[a]!, p.image[b]!];
    if (Math.min(p1.v, p2.v) < 0.35) continue;
    ctx.moveTo(p1.x * w, p1.y * h);
    ctx.lineTo(p2.x * w, p2.y * h);
  }
  ctx.stroke();
  ctx.restore();
}
