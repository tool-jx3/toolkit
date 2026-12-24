/** 電視、手機裡播的影片：先把要播的那一段抽成一格一格，預覽和匯出都用同一份，拖時間軸才不會等 */
import { useEffect, useRef, useState } from 'react';
import { animationTimeline, decodeAnimatedImage, frameAtTime } from '@/core/decode';
import { detectImageType, makeCanvas } from '@/core/image';
import { createVideoGrabber, drawVideoFrame, fitWithin } from '@/core/video';
import type { Film } from './insert';
import { assets, type CineDoc, type Spot } from './model';
import { clamp } from './rules';

const FPS = 15;
const MAX_FRAMES = 240;
/** 最長邊：放進畫面裡的電視夠清楚就好 */
const MAX_SIDE = 560;

export interface Want {
  id: string;
  start: number;
  rate: number;
  seconds: number;
}
export function wantOf(s: Spot, seconds: number): Want | null {
  if (s.kind !== 'screen' || s.style !== 'film' || !s.film) return null;
  return { id: s.film.id, start: s.n.start ?? 0, rate: s.n.rate ?? 1, seconds };
}
const keyOf = (w: Want) => [w.id, w.start, w.rate, w.seconds].join('|');
/** 要抽的那一段：從第幾秒、多長、幾格。比一圈多留一點，結尾才有東西和開頭疊在一起 */
export function cutOf(duration: number, w: Want): { from: number; span: number; count: number } {
  const from = clamp(w.start, 0, Math.max(0, duration - 0.2));
  const span = Math.max(0.05, Math.min(duration - from, w.seconds * w.rate * 1.12 + 0.1));
  return { from, span, count: clamp(Math.round((span / w.rate) * FPS), 1, MAX_FRAMES) };
}

const VIDEO = /^(video)\//;
/** 專案檔讀回來的影片可能標成聲音：照檔頭改 */
function asVideo(blob: Blob, head: Uint8Array): Blob {
  if (VIDEO.test(blob.type)) return blob;
  return new Blob([blob], {
    type: head[0] === 0x1a && head[1] === 0x45 ? 'video/webm' : 'video/mp4',
  });
}
async function cut(w: Want, onProgress: (ratio: number) => void): Promise<Film> {
  const blob = await assets.get(w.id);
  if (!blob) throw new Error('找不到這段影片（瀏覽器的資料可能已經清掉），請重新放。');
  const head = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
  if (detectImageType(head)) {
    const anim = await decodeAnimatedImage(blob, { maxFrames: MAX_FRAMES });
    const delays = anim.frames.map((f) => f.delayMs);
    const duration = Math.max(0.05, animationTimeline(delays).total / 1000);
    const { from, span, count } = cutOf(duration, w);
    const made = new Map<number, HTMLCanvasElement>();
    const frame = (i: number) => {
      let c = made.get(i);
      if (!c) {
        c = makeCanvas(anim.width, anim.height) as HTMLCanvasElement;
        c.getContext('2d')!.putImageData(
          new ImageData(anim.frames[i]!.rgba, anim.width, anim.height),
          0,
          0,
        );
        made.set(i, c);
      }
      return c;
    };
    return {
      frames: Array.from({ length: count }, (_, i) =>
        frame(frameAtTime(delays, (from + ((i + 0.5) * span) / count) * 1000)),
      ),
      duration: span,
    };
  }
  const grabber = createVideoGrabber(asVideo(blob, head));
  try {
    const video = await grabber.ready;
    const { from, span, count } = cutOf(video.duration, w);
    const size = fitWithin(video.width, video.height, MAX_SIDE, MAX_SIDE);
    const frames: HTMLCanvasElement[] = [];
    for (let i = 0; i < count; i++) {
      const c = makeCanvas(size.width, size.height) as HTMLCanvasElement;
      await grabber.frameAt(from + ((i + 0.5) * span) / count, (v) =>
        drawVideoFrame(c.getContext('2d')!, v),
      );
      frames.push(c);
      onProgress((i + 1) / count);
    }
    return { frames, duration: span };
  } finally {
    grabber.close();
  }
}

/** 影片很佔記憶體：只留最近用到的幾段 */
const KEEP = 4;
const made = new Map<string, Promise<Film>>();
export function loadFilm(w: Want, onProgress: (ratio: number) => void = () => {}): Promise<Film> {
  const key = keyOf(w);
  let p = made.get(key);
  if (p) made.delete(key);
  else {
    p = cut(w, onProgress);
    p.catch(() => made.delete(key));
  }
  made.set(key, p);
  while (made.size > KEEP) made.delete(made.keys().next().value!);
  return p;
}
/** 匯出前把每一段都準備好 */
export async function loadFilms(d: CineDoc): Promise<Map<string, Film>> {
  const out = new Map<string, Film>();
  for (const s of d.spots) {
    const w = s.on ? wantOf(s, d.seconds) : null;
    if (w) out.set(s.id, await loadFilm(w));
  }
  return out;
}

/** 預覽用：設定改了先播舊的那一段，新的好了再換 */
export function useFilms(d: CineDoc): {
  films: ReadonlyMap<string, Film>;
  /** 正在準備的進度 0～1；沒有時 null */
  busy: number | null;
  error: string;
} {
  const wants = d.spots.flatMap((s) => {
    const w = wantOf(s, d.seconds);
    return w ? [{ spot: s.id, w }] : [];
  });
  const key = JSON.stringify(wants);
  const [state, setState] = useState<{
    films: ReadonlyMap<string, Film>;
    busy: number | null;
    error: string;
  }>(() => ({ films: new Map(), busy: null, error: '' }));
  const first = useRef(true);
  useEffect(() => {
    const list = JSON.parse(key) as typeof wants;
    let alive = true;
    const run = async () => {
      const films = new Map<string, Film>();
      let error = '';
      for (const [i, v] of list.entries())
        try {
          const film = await loadFilm(v.w, (r) => {
            if (alive) setState((s) => ({ ...s, busy: (i + r) / list.length }));
          });
          films.set(v.spot, film);
        } catch (e) {
          error = e instanceof Error ? e.message : '讀不了這段影片。';
        }
      if (alive) setState({ films, busy: null, error });
    };
    /* 拖滑桿時不要每動一下就重抽 */
    const t = setTimeout(() => void run(), first.current ? 0 : 350);
    first.current = false;
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [key]);
  return state;
}
