/** 從照片做姿勢（規格 3.10）：照片只留在這一頁的記憶體裡，不存檔、不進「我的圖」、不傳出去。 */
import { useSyncExternalStore } from 'react';
import { bodyFromPerson, type Person, type PhotoPose, poseFromPerson } from '@/core/doll/photo';
import { matchCamera, type PhotoRect, photoRect } from '@/core/doll/photoView';
import type { Look } from '@/core/doll/stage';
import { loadImage } from '@/core/image';
import { currentFigure, look } from './actions';
import {
  ASPECTS,
  type Aspect,
  aspectOf,
  type DollDoc,
  FIGURE_COLORS,
  type Figure,
  newId,
  plainFigure,
  tool,
} from './model';
import { holdLook, patchView } from './session';

export interface Picture {
  /** 縮到 1600 px 以內、轉正的照片 */
  canvas: HTMLCanvasElement;
  url: string;
}
const LONG = 1600;
export async function openPicture(file: Blob): Promise<Picture> {
  const bmp = await loadImage(file);
  const k = Math.min(1, LONG / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bmp.width * k));
  canvas.height = Math.max(1, Math.round(bmp.height * k));
  canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return pictureOf(canvas);
}
export async function pictureOf(canvas: HTMLCanvasElement): Promise<Picture> {
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.92));
  if (!blob) throw new Error('無法讀取這張圖片');
  return { canvas, url: URL.createObjectURL(blob) };
}
export const pictureAspect = (p: Picture): number => p.canvas.width / p.canvas.height;

/* ---------- 疊在預覽上的照片 ---------- */

export interface Overlay {
  picture: Picture;
  /** 照這張照片擺的人；只放照片來對照時是空的 */
  people: { figure: string; person: Person }[];
  pitch: number;
  /** 照片的角度；null＝沒有認出人 */
  look: Look | null;
  rect: PhotoRect;
  show: boolean;
  /** 百分比 */
  opacity: number;
  size: number;
  x: number;
  y: number;
}
let now: Overlay | null = null;
const watchers = new Set<() => void>();
const put = (v: Overlay | null) => {
  if (now && now.picture !== v?.picture) URL.revokeObjectURL(now.picture.url);
  now = v;
  for (const w of watchers) w();
};
const watch = (w: () => void) => {
  watchers.add(w);
  return () => {
    watchers.delete(w);
  };
};
export const overlayNow = (): Overlay | null => now;
export const useOverlay = (): Overlay | null => useSyncExternalStore(watch, overlayNow, () => null);
export const patchOverlay = (v: Partial<Overlay>): void => {
  if (now) put({ ...now, ...v });
};
export const removeOverlay = (): void => put(null);
const SHOWN = { show: true, opacity: 45, size: 100, x: 0, y: 0 } as const;

/** 只把照片疊上去，不改人偶 */
export function showPicture(picture: Picture): void {
  put({
    picture,
    people: [],
    pitch: 0,
    look: null,
    rect: photoRect([], pictureAspect(picture), aspectOf(tool.now().aspect)),
    ...SHOWN,
  });
}

/** 鏡頭已經不是照片的角度：照片疊著也對不起來，先收起來 */
export function turnedAway(o: Overlay, l: Look | null): boolean {
  if (!o.look || !l) return false;
  const turn = Math.abs(((l.yaw - o.look.yaw + 540) % 360) - 180);
  const at = Math.hypot(...l.at.map((v, i) => v - o.look!.at[i]!));
  return (
    turn > 1.5 ||
    Math.abs(l.pitch - o.look.pitch) > 1.5 ||
    Math.abs(l.far / o.look.far - 1) > 0.02 ||
    Math.abs(l.fov - o.look.fov) > 0.5 ||
    at > 2
  );
}
/** 轉回照片的角度（人偶改過、換過比例也重新對一次） */
export function backToPicture(): void {
  const d = tool.now();
  if (!now?.look) return;
  const pairs = now.people.flatMap(({ figure, person }) => {
    const f = d.figures.find((v) => v.id === figure);
    return f ? [{ f, person }] : [];
  });
  const aspect = aspectOf(d.aspect);
  const people = pairs.map((v) => v.person);
  const rect = photoRect(people, pictureAspect(now.picture), aspect);
  const m = matchCamera(
    pairs.map((v) => v.f),
    people,
    rect,
    aspect,
    now.look,
  );
  if (m) {
    put({ ...now, rect, look: m.look, show: true });
    look(m.look);
  } else look(now.look);
}

/* ---------- 照片裡的人 → 人偶 ---------- */

export interface Plan {
  figures: Figure[];
  /** figures 裡照照片擺的那幾個 */
  posed: { figure: string; person: Person }[];
  aspect: Aspect;
  look: Look | null;
  rect: PhotoRect;
  guessed: PhotoPose['guessed'];
}
const nearestAspect = (a: number): Aspect =>
  [...ASPECTS].sort(
    (x, y) => Math.abs(Math.log(aspectOf(x) / a)) - Math.abs(Math.log(aspectOf(y) / a)),
  )[0]!;

/** 選一個人：套到選到的人偶上，其他人留著。選好幾個：全部換成照片裡的人（體型與顏色留著） */
export function planPhoto(
  picture: Picture,
  picks: readonly Person[],
  { pitch, proportions }: { pitch: number; proportions: boolean },
  d: DollDoc = tool.now(),
): Plan {
  const aspect = nearestAspect(pictureAspect(picture));
  const main = currentFigure(d);
  const many = picks.length > 1;
  const poses: PhotoPose[] = [];
  const made = picks.map((person, i): Figure => {
    const spare = FIGURE_COLORS[i % FIGURE_COLORS.length]!;
    const old = many ? (d.figures[i] ?? plainFigure(newId('f'), spare)) : main;
    const body = proportions ? bodyFromPerson(person, old.body) : old.body;
    const p = poseFromPerson(person, { pitch, body });
    poses.push(p);
    const hand = (s: 'L' | 'R') => (old.held[s].kind === 'none' ? p.hands[s] : old.hands[s]);
    return {
      ...old,
      body,
      pose: '',
      joints: p.joints,
      hip: p.hip,
      lift: 0,
      hands: { L: hand('L'), R: hand('R') },
      bond: null,
      ...(many ? { x: 0, z: 0, turn: Math.round(poses[0]!.yaw - p.yaw) } : null),
    };
  });
  const rect = photoRect(picks, pictureAspect(picture), aspectOf(aspect));
  const yaw = (poses[0]?.yaw ?? 0) + (many ? 0 : main.turn);
  const m = made.length ? matchCamera(made, picks, rect, aspectOf(aspect), { yaw, pitch }) : null;
  const round = (v: number) => Math.round(Math.max(-400, Math.min(400, v)) * 10) / 10 || 0;
  const placed = made.map((f, i) => {
    const at = m?.places[i];
    return i && at ? { ...f, x: round(at.x), z: round(at.z) } : f;
  });
  return {
    figures: many ? placed : d.figures.map((f) => (f.id === main.id ? (placed[0] ?? f) : f)),
    posed: placed.map((f, i) => ({ figure: f.id, person: picks[i]! })),
    aspect,
    look: m?.look ?? null,
    rect,
    guessed: {
      legs: poses.some((p) => p.guessed.legs),
      arms: poses.some((p) => p.guessed.arms),
    },
  };
}
export function applyPhoto(picture: Picture, plan: Plan, pitch: number): void {
  if (tool.now().aspect !== plan.aspect) holdLook(true);
  tool.edit((d) => {
    d.figures = plan.figures;
    d.aspect = plan.aspect;
  });
  put({
    picture,
    people: plan.posed,
    pitch,
    look: plan.look,
    rect: plan.rect,
    ...SHOWN,
  });
  patchView({ figure: plan.posed[0]!.figure, kind: 'doll' });
  if (plan.look) look(plan.look);
}
