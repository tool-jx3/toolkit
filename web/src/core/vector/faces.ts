/**
 * 圖上的字型替換（2026-12-24）：使用者在「圖上的字型」把某一種字型換成別的，之後這一頁畫的每一張圖
 * （預覽、匯出、列印、動畫）都換。工具照舊寫自己的 `family`，不用知道有沒有換。
 *
 * - 一頁只有一個工具、一份文件，所以替換表放在模組裡；由 `DocToolShell` 設定（`@/ui/usePictureFaces`）。
 * - 以 `family` 的第一個字型名稱認（`faceKey`）；沒有寫 family 的是 `DEFAULT_FACE`。
 * - 換上比較寬的字型時縮小到原本的寬度，不會超出框。
 * - 字還沒載入時先用備用字型畫，載好後 `facesVersion` 加 1，預覽重畫；匯出前先 `await facesReady(…)`。
 */
import type { Picture, Shape } from './index';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type TextShape = Extract<Shape, { type: 'text' }>;

export interface PictureFace {
  /** CSS 的 font-family */
  css: string;
  /** 這個字型最接近的字重 */
  weight: (wanted: number) => number;
  load: (weight: number, chars: string) => Promise<unknown>;
}

export const DEFAULT_FACE = 'Noto Sans TC';
/** 字型清單的第一個名稱（去掉引號） */
export const faceKey = (family?: string): string =>
  family?.split(',')[0]?.replace(/["']/g, '').trim() || DEFAULT_FACE;

let faces: ReadonlyMap<string, PictureFace> = new Map();
let version = 0;
const listeners = new Set<() => void>();
const changed = () => {
  version++;
  for (const l of listeners) l();
};
export const facesVersion = (): number => version;
export function onFacesChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function setPictureFaces(next: ReadonlyMap<string, PictureFace>): void {
  if (next === faces || (!next.size && !faces.size)) return;
  faces = next;
  changed();
}

/* ---------- 載入 ---------- */

const asked = new Map<string, Set<string>>();
const loading = new Set<Promise<unknown>>();
function need(face: PictureFace, weight: number, text: string): void {
  const key = `${weight} ${face.css}`;
  let had = asked.get(key);
  if (!had) {
    had = new Set();
    asked.set(key, had);
  }
  const chars = [...new Set(text)].filter((c) => !had.has(c));
  if (!chars.length) return;
  for (const c of chars) had.add(c);
  const work = face
    .load(weight, chars.join(''))
    .catch(() => {})
    .finally(() => {
      loading.delete(work);
      /* 同時好幾批字：最後一批好了再重畫一次 */
      if (!loading.size) changed();
    });
  loading.add(work);
}

function eachText(items: readonly Shape[], visit: (s: TextShape) => void): void {
  for (const s of items) {
    if (s.type === 'text') visit(s);
    else if (s.type === 'group') eachText(s.items, visit);
  }
}

/** 這些圖要用的字都載好（沒有替換時馬上回來）；圖由函式給，沒有替換時不用畫 */
export async function facesReady(pictures: () => Iterable<Picture>): Promise<void> {
  if (!faces.size) return;
  for (const p of pictures())
    eachText(p.items, (s) => {
      const face = faces.get(faceKey(s.family));
      if (face) need(face, face.weight(s.weight ?? 400), s.text);
    });
  await Promise.all(loading);
}

/** 圖上用到哪幾種字型，字佔得最多的排前面（只有符號、空白的不算） */
export function pictureFaces(pictures: readonly Picture[]): string[] {
  const area = new Map<string, number>();
  for (const p of pictures)
    eachText(p.items, (s) => {
      const letters = s.text.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
      if (!letters) return;
      const key = faceKey(s.family);
      area.set(key, (area.get(key) ?? 0) + letters * s.size ** 2);
    });
  return [...area].sort((a, b) => b[1] - a[1]).map(([key]) => key);
}

/* ---------- 畫的時候 ---------- */

let ruler: Ctx | null | undefined;
function rulerCtx(): Ctx | null {
  if (ruler === undefined)
    ruler =
      typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1).getContext('2d') : null;
  return ruler;
}

/** 這段字實際要用的字型；沒有替換時是原本的 */
export function textFace(
  s: TextShape,
  fallback: string,
  ctx: Ctx | null = rulerCtx(),
): { family: string; weight: number; size: number } {
  const family = s.family ?? fallback;
  const weight = s.weight ?? 400;
  const face = faces.size ? faces.get(faceKey(s.family)) : undefined;
  if (!face) return { family, weight, size: s.size };
  const w = face.weight(weight);
  need(face, w, s.text);
  let size = s.size;
  if (ctx && s.size > 0 && s.text) {
    ctx.font = `${weight} ${s.size}px ${family}`;
    const was = ctx.measureText(s.text).width;
    ctx.font = `${w} ${s.size}px ${face.css}`;
    const now = ctx.measureText(s.text).width;
    if (was > 0 && now > was * 1.01) size = (s.size * was) / now;
  }
  return { family: face.css, weight: w, size };
}

/* ---------- 預覽上正在看的圖 ---------- */

const NONE: readonly string[] = [];
const shown = new Map<object, readonly string[]>();
let union: readonly string[] = NONE;
/** 預覽登記自己用到的字型；回傳取消登記 */
export function showFaces(keys: readonly string[]): () => void {
  const id = {};
  const update = () => {
    const next = [...new Set([...shown.values()].flat())];
    if (next.join('\n') === union.join('\n')) return;
    union = next.length ? next : NONE;
    for (const l of listeners) l();
  };
  shown.set(id, keys);
  update();
  return () => {
    shown.delete(id);
    update();
  };
}
export const shownFaces = (): readonly string[] => union;
