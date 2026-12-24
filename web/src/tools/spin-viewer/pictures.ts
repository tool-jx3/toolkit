/** 放進來的圖（規格 3.2）：去掉素色背景、裁掉空白、縮到同樣高度、把一張三視圖切開 */
import {
  colorKeyMask,
  decontaminate,
  estimateBackground,
  makeCanvas,
  opaqueBounds,
} from '@/core/image';
import { drawPicture } from '@/core/vector';
import { PRESET_BY_ID } from '@/tools/chara-prompt/presets';
import { turned } from '@/tools/chara-prompt/sheet';
import type { CastId, Rect, Side } from './model';
import type { Plane } from './solid';

export type Canvas = HTMLCanvasElement;
type Drawable = ImageBitmap | Canvas;
export const canvasOf = (w: number, h: number): Canvas =>
  makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) as Canvas;
export const penFor = (c: Canvas, read = false): CanvasRenderingContext2D => {
  const g = c.getContext('2d', { willReadFrequently: read });
  if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
  g.imageSmoothingQuality = 'high';
  return g;
};

/** 圖的四邊有沒有透明的地方（已經去背了） */
function hasHole({ data, width: w, height: h }: ImageData): boolean {
  let clear = 0;
  let all = 0;
  const see = (x: number, y: number) => {
    all++;
    if (data[(y * w + x) * 4 + 3]! < 128) clear++;
  };
  for (let x = 0; x < w; x += 2) {
    see(x, 0);
    see(x, h - 1);
  }
  for (let y = 0; y < h; y += 2) {
    see(0, y);
    see(w - 1, y);
  }
  return clear > all * 0.02;
}
export interface Keyed {
  /** 有沒有去掉背景；四邊不是同一個顏色時去不掉 */
  state: 'clear' | 'keyed' | 'busy' | 'off';
}
/** 就地去背。`color` 給了就用它（影片每一格用同一個背景色才不會閃） */
export function keyOut(
  c: Canvas,
  tolerance: number,
  color?: [number, number, number],
): Keyed['state'] {
  const g = penFor(c, true);
  const d = g.getImageData(0, 0, c.width, c.height);
  if (hasHole(d)) return 'clear';
  const bg = estimateBackground(d.data, c.width, c.height, 3);
  if (!color && bg.ratio < 0.45) return 'busy';
  const key = color ?? bg.color;
  const mask = colorKeyMask(d.data, c.width, c.height, { color: key, tolerance, softness: 8 });
  const clean = decontaminate(d.data, mask, key, { width: c.width, height: c.height, edge: 1 });
  for (let i = 0; i < mask.length; i++)
    clean[i * 4 + 3] = Math.round((clean[i * 4 + 3]! * mask[i]!) / 255);
  g.putImageData(new ImageData(clean, c.width, c.height), 0, 0);
  return 'keyed';
}

/** 一張圖：最長邊縮到 max 以內，照設定去背 */
export function prepared(
  img: Drawable,
  key: boolean,
  tolerance: number,
  max = 1600,
): { canvas: Canvas; state: Keyed['state'] } {
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = canvasOf(img.width * k, img.height * k);
  penFor(canvas, true).drawImage(img, 0, 0, canvas.width, canvas.height);
  return { canvas, state: key ? keyOut(canvas, tolerance) : 'off' };
}
export function boundsOf(c: Canvas): Rect | null {
  const r = opaqueBounds(penFor(c, true).getImageData(0, 0, c.width, c.height), 40);
  return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
}
/** 裁掉四周的空白、縮放到 h 高；整張都是空的時 null */
export function trimmed(c: Canvas, h: number, mirror = false): Canvas | null {
  const b = boundsOf(c);
  if (!b) return null;
  const out = canvasOf((b.w * h) / b.h, h);
  const g = penFor(out, true);
  if (mirror) {
    g.translate(out.width, 0);
    g.scale(-1, 1);
  }
  g.drawImage(c, b.x, b.y, b.w, b.h, 0, 0, out.width, h);
  return out;
}
export const planeOf = (c: Canvas): Plane => {
  const d = penFor(c, true).getImageData(0, 0, c.width, c.height);
  return { width: c.width, height: c.height, data: d.data };
};

/** 內建的人物；側面轉成朝右 */
export function castPicture(who: CastId, side: Side, h: number): Canvas {
  const chara = PRESET_BY_ID.get(who)!.chara;
  const k = Math.max(1, (h / 1000) * 1.3);
  const c = canvasOf(1000 * k, 1300 * k);
  drawPicture(
    penFor(c, true),
    {
      width: 1000,
      height: 1300,
      items: [{ type: 'group', x: 500, y: 200, scale: 1.02, items: turned(chara, side) }],
    },
    k,
  );
  return trimmed(c, h, side === 'side')!;
}

/**
 * 一張三視圖切成一個一個人：找整欄都空白的地方。離得很近的零碎（手上的東西、影子）併進旁邊的人。
 */
export function splitSheet(c: Canvas): Rect[] {
  const { width: w, height: h } = c;
  const { data } = penFor(c, true).getImageData(0, 0, w, h);
  const full = new Uint32Array(w);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]! > 60) full[x]!++;
  return peopleIn(full, h).map(([a, b]) => ({ x: a, y: 0, w: b - a, h }));
}
/** full＝每一欄有幾個點；回傳每個人的左右範圍 */
export function peopleIn(full: ArrayLike<number>, h: number): [number, number][] {
  const w = full.length;
  const runs: { a: number; b: number; ink: number }[] = [];
  const least = Math.max(1, h * 0.003);
  for (let x = 0; x < w; x++) {
    if (full[x]! <= least) continue;
    const last = runs.at(-1);
    if (last && x - last.b <= Math.max(1, w * 0.004)) {
      last.b = x + 1;
      last.ink += full[x]!;
    } else runs.push({ a: x, b: x + 1, ink: full[x]! });
  }
  const most = Math.max(0, ...runs.map((r) => r.ink));
  const out = runs.filter((r) => r.ink >= most * 0.22);
  for (const r of runs) {
    if (out.includes(r) || r.ink < most * 0.01) continue;
    const gap = (o: (typeof runs)[number]) => Math.max(o.a - r.b, r.a - o.b);
    const near = [...out].sort((p, q) => gap(p) - gap(q))[0];
    if (near && gap(near) < w * 0.03) {
      near.a = Math.min(near.a, r.a);
      near.b = Math.max(near.b, r.b);
    }
  }
  return out.map((r) => [r.a, r.b]);
}
export function cut(c: Canvas, r: Rect): Canvas {
  const out = canvasOf(r.w, r.h);
  penFor(out, true).drawImage(c, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
  return out;
}
