/**
 * 圖上的字型替換（2026-12-24）：使用者在「圖上的字型」把某一種字型換成別的，之後這一頁畫的每一張圖
 * （預覽、匯出、列印、動畫）都換。工具照舊寫自己的 `family`，不用知道有沒有換。
 *
 * - 一頁只有一個工具、一份文件，所以替換表放在模組裡；由外框設定（`@/ui/usePictureFaces`）。
 * - 以 `family` 的第一個字型名稱認（`faceKey`）；沒有寫 family 的是 `DEFAULT_FACE`。
 * - 畫 `@/core/vector` 圖案的走 `textFace`（vector/faces.ts）；自己在畫布上寫字的走這裡的 `faceFont`。
 * - 字還沒載入時先用備用字型畫，載好後 `facesVersion` 加 1，預覽重畫。
 */

export interface PictureFace {
  family: string;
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
  swapped.clear();
  for (const l of listeners) l();
};
export const facesVersion = (): number => version;
/** 逾時之後才載好的字型（`core/fonts` 呼叫）：已經用備用字型畫好的圖重畫 */
export const facesArrived = changed;
export function onFacesChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function setPictureFaces(next: ReadonlyMap<string, PictureFace>): void {
  if (next === faces || (!next.size && !faces.size)) return;
  faces = next;
  changed();
  for (const [key, face] of faces)
    for (const [weight, chars] of wanted.get(key) ?? [])
      needFace(face, face.weight(weight), [...chars].join(''));
}
export const swappedFace = (family?: string): PictureFace | undefined =>
  faces.size ? faces.get(faceKey(family)) : undefined;
export const hasSwaps = (): boolean => faces.size > 0;

/* ---------- 載入 ---------- */

const asked = new Map<string, Set<string>>();
const loading = new Set<Promise<unknown>>();
/** 有沒有哪一批沒載成 */
let failed = false;
export function needFace(face: PictureFace, weight: number, text: string): void {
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
    .catch(() => false)
    .then((ok) => {
      if (ok === false) failed = true;
    })
    .finally(() => {
      loading.delete(work);
      /* 同時好幾批字：最後一批好了再重畫一次 */
      if (!loading.size) changed();
    });
  loading.add(work);
}
/** 恢復連線：有沒載成的就全部重新要一次（`core/fonts` 呼叫） */
export function retryFaces(): void {
  if (!failed) return;
  failed = false;
  asked.clear();
  changed();
  for (const [key, face] of faces)
    for (const [weight, chars] of wanted.get(key) ?? [])
      needFace(face, face.weight(weight), [...chars].join(''));
}
export const facesLoaded = (): Promise<unknown> => Promise.all(loading);

/** 每一種原本的字型要過哪些字：之後才換字型時，照這份載入新的字型 */
const wanted = new Map<string, Map<number, Set<string>>>();
/** `ensureFont` 每次都告訴這裡；這個字型被換掉時，一起等換上的字型載好 */
export function wantChars(family: string, weight: number, text: string | undefined): unknown {
  if (!text) return undefined;
  const key = faceKey(family);
  let weights = wanted.get(key);
  if (!weights) {
    weights = new Map();
    wanted.set(key, weights);
  }
  let chars = weights.get(weight);
  if (!chars) {
    chars = new Set();
    weights.set(weight, chars);
  }
  for (const c of text) chars.add(c);
  const face = faces.get(key);
  if (!face) return undefined;
  needFace(face, face.weight(weight), text);
  return facesLoaded();
}

/* ---------- 自己在畫布上寫字的工具 ---------- */

const CSS_FONT = /^(italic |normal )?(?:(\d{1,4}|bold|normal) )?([\d.e-]+px(?:\/\S+)?) (.+)$/s;
/** 換過的 ctx.font（同一個字串每畫一個字就要一次） */
const swapped = new Map<string, string>();

/**
 * 自己在畫布上寫字的工具：`ctx.font = faceFont('700 20px "Noto Sans TC", …')`。
 * 登記用到的字型（「圖上的字型」才列得出來）；使用者換掉了就回傳換好的，沒換時原樣回傳。
 * 量寬度也用同一個字串，換行與縮放才會跟著新的字型。要用的字照舊先 `ensureFont(原本的字型, …)`；
 * 沒有另外載入字型的地方把字給 `text`。
 */
export function faceFont(css: string, text?: string): string {
  const had = swapped.get(css);
  if (had !== undefined && text === undefined) return had;
  const m = CSS_FONT.exec(css);
  if (!m) return css;
  const [, slant = '', weight, size, family] = m as unknown as [
    string,
    string | undefined,
    string | undefined,
    string,
    string,
  ];
  const key = faceKey(family);
  drawn(key);
  const face = faces.get(key);
  let out = css;
  if (face) {
    const w = face.weight(weight === 'bold' ? 700 : Number(weight) || 400);
    if (text) needFace(face, w, text);
    out = `${slant}${w} ${size} ${face.css}`;
  }
  if (swapped.size > 2000) swapped.clear();
  swapped.set(css, out);
  return out;
}

/** 不是畫布的地方（畫面上的文字、SVG 的 font-family）：這種字型現在實際用哪一個，也登記用到它 */
export function faceOf(family: string, weight = 400): { family: string; weight: number } {
  const key = faceKey(family);
  drawn(key);
  const face = faces.get(key);
  return face ? { family: face.css, weight: face.weight(weight) } : { family, weight };
}

const drawnKeys = new Set<string>();
let telling = false;
/** 可能在 React 畫畫面的途中叫到，所以晚一點才通知 */
function drawn(key: string): void {
  if (drawnKeys.has(key)) return;
  drawnKeys.add(key);
  if (telling) return;
  telling = true;
  queueMicrotask(() => {
    telling = false;
    showFaces(DRAWN, [...drawnKeys]);
  });
}

/* ---------- 預覽上正在看的圖 ---------- */

const DRAWN = {};
const NONE: readonly string[] = [];
const shown = new Map<object, readonly string[]>();
let union: readonly string[] = NONE;
/** 預覽（id）登記自己用到的字型；keys 是 null 時取消登記 */
export function showFaces(id: object, keys: readonly string[] | null): void {
  if (keys) shown.set(id, keys);
  else shown.delete(id);
  const next = [...new Set([...shown.values()].flat())];
  if (next.join('\n') === union.join('\n')) return;
  union = next.length ? next : NONE;
  for (const l of listeners) l();
}
export const shownFaces = (): readonly string[] => union;
