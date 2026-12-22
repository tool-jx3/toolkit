/**
 * 畫招牌的底層：圖層（以單位座標畫、照倍率換成像素）、逐像素上色、柔化、投影。
 * 不用 ctx.filter（Safari 沒有），柔化自己算：縮小、方框模糊三次、再放大，每個瀏覽器的結果一樣。
 */
import { makeCanvas } from '@/core/image';

/**
 * 可以分段做的工作：做一小段就 yield 一次，畫的人（預覽、匯出）決定要不要停下來讓頁面處理輸入。
 * 停在哪裡都不影響結果：每一段算的東西和一次做完的一樣。
 */
export type Work<T> = Generator<void, T>;

/** 一次做完，不停 */
export function finish<T>(work: Work<T>): T {
  for (;;) {
    const r = work.next();
    if (r.done) return r.value;
  }
}

/** 逐列算的時候，每幾列 yield 一次 */
export const BAND = 24;

export type Canvas = HTMLCanvasElement | OffscreenCanvas;
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 一張圖層：ctx 用畫面的單位座標；px、py 是左上角在整張圖的像素位置（整數） */
export interface Sheet {
  canvas: Canvas;
  ctx: Ctx;
  /** 每單位幾 px */
  k: number;
  px: number;
  py: number;
  w: number;
  h: number;
}

export function context(canvas: Canvas, read = false): Ctx {
  const ctx = canvas.getContext('2d', { willReadFrequently: read }) as Ctx | null;
  if (!ctx) throw new Error('無法建立畫布');
  return ctx;
}

/** 蓋住 box 的圖層（單位座標；邊緣對到整數像素） */
export function sheet(box: Box, k: number, read = true): Sheet {
  const px = Math.floor(box.x * k);
  const py = Math.floor(box.y * k);
  const w = Math.max(1, Math.ceil((box.x + box.w) * k) - px);
  const h = Math.max(1, Math.ceil((box.y + box.h) * k) - py);
  const canvas = makeCanvas(w, h);
  const ctx = context(canvas, read);
  ctx.setTransform(k, 0, 0, k, -px, -py);
  return { canvas, ctx, k, px, py, w, h };
}

/** 和 like 同樣範圍的空圖層 */
export function sameSheet(like: Sheet, read = true): Sheet {
  const canvas = makeCanvas(like.w, like.h);
  const ctx = context(canvas, read);
  ctx.setTransform(like.k, 0, 0, like.k, -like.px, -like.py);
  return { ...like, canvas, ctx };
}

export function copySheet(from: Sheet): Sheet {
  const to = sameSheet(from);
  stamp(to, from);
  return to;
}

/** 以像素對像素疊上另一張圖層（兩張的倍率相同） */
export function stamp(
  to: Sheet,
  from: Sheet,
  mode: GlobalCompositeOperation = 'source-over',
  alpha = 1,
): void {
  const { ctx } = to;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = alpha;
  ctx.drawImage(from.canvas, from.px - to.px, from.py - to.py);
  ctx.restore();
}

/** 用像素座標畫（不受單位座標影響） */
export function raw(s: Sheet, draw: (ctx: Ctx) => void): void {
  s.ctx.save();
  s.ctx.setTransform(1, 0, 0, 1, 0, 0);
  draw(s.ctx);
  s.ctx.restore();
}

export type Rgb = [number, number, number];

export function hexRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgbCss = (c: readonly number[], a = 1): string =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;

export const mixRgb = (a: readonly number[], b: readonly number[], t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** 亮度（0～1） */
export const lumaOf = (c: readonly number[]): number =>
  (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255;

/** 相對亮度（WCAG 的算法，0～1） */
function luminance(c: readonly number[]): number {
  const [r, g, b] = [0, 1, 2].map((i) => {
    const v = c[i] / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

/** 兩個顏色的對比（1～21） */
export function contrastOf(a: readonly number[], b: readonly number[]): number {
  const [p, q] = [luminance(a), luminance(b)];
  return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05);
}

/** 小字的顏色：和底色的對比不到 ratio 時，往白或黑（哪邊比較遠就往哪邊）調到夠 */
export function legible(ink: Rgb, ground: Rgb, ratio: number): Rgb {
  const to: Rgb =
    contrastOf(WHITE_INK, ground) > contrastOf(DARK_INK, ground) ? WHITE_INK : DARK_INK;
  for (let t = 0; t < 1; t += 0.05) {
    const c = mixRgb(ink, to, t);
    if (contrastOf(c, ground) >= ratio) return c;
  }
  return to;
}
const WHITE_INK: Rgb = [255, 250, 236];
const DARK_INK: Rgb = [20, 14, 10];

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** a～b 之間從 0 平滑到 1 */
export function ramp(v: number, a: number, b: number): number {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/* ---------- 逐像素 ---------- */

export interface PixelRow {
  /** RGBA */
  data: Uint8ClampedArray;
  /** 這一列在 data 的起點 */
  at: number;
  /** 幾個像素 */
  n: number;
  /** 第一個像素的中心與這一列的 y（單位座標） */
  x: number;
  y: number;
  /** 每個像素幾單位 */
  step: number;
  /** 第幾列 */
  row: number;
}

/** 一列一列改像素：讀出來、改、寫回去 */
export function* shade(s: Sheet, paint: (row: PixelRow) => void): Work<void> {
  const img = s.ctx.getImageData(0, 0, s.w, s.h);
  const step = 1 / s.k;
  for (let row = 0; row < s.h; row++) {
    if (row % BAND === 0) yield;
    paint({
      data: img.data,
      at: row * s.w * 4,
      n: s.w,
      x: (s.px + 0.5) * step,
      y: (s.py + row + 0.5) * step,
      step,
      row,
    });
  }
  yield;
  s.ctx.putImageData(img, 0, 0);
}

/** 圖層的不透明度（0～1） */
export function alphaOf(s: Sheet): Field {
  const { data } = s.ctx.getImageData(0, 0, s.w, s.h);
  const out = new Float32Array(s.w * s.h);
  for (let i = 0, p = 3; i < out.length; i++, p += 4) out[i] = data[p] / 255;
  return out;
}

/* ---------- 柔化 ---------- */

type Field = Float32Array<ArrayBuffer>;

/** 左右方向的方框模糊（邊緣外當作 0） */
function blurRows(src: Field, dst: Field, w: number, h: number, r: number): void {
  const inv = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const at = y * w;
    let sum = 0;
    for (let i = 0; i <= r && i < w; i++) sum += src[at + i];
    for (let i = 0; i < w; i++) {
      dst[at + i] = sum * inv;
      if (i + r + 1 < w) sum += src[at + i + r + 1];
      if (i >= r) sum -= src[at + i - r];
    }
  }
}

/** 上下方向：一次處理一整列，每一欄各記一個和（比一欄一欄走快） */
function blurColumns(src: Field, dst: Field, w: number, h: number, r: number): void {
  const inv = 1 / (2 * r + 1);
  const sum = new Float32Array(w);
  for (let y = 0; y <= r && y < h; y++)
    for (let i = 0, at = y * w; i < w; i++) sum[i] += src[at + i];
  for (let y = 0; y < h; y++) {
    const at = y * w;
    for (let i = 0; i < w; i++) dst[at + i] = sum[i] * inv;
    if (y + r + 1 < h) for (let i = 0, add = (y + r + 1) * w; i < w; i++) sum[i] += src[add + i];
    if (y >= r) for (let i = 0, sub = (y - r) * w; i < w; i++) sum[i] -= src[sub + i];
  }
}

/** 方框模糊三次（接近高斯）；r 是像素。不改 f */
export function blurField(f: Field, w: number, h: number, r: number): Field {
  const n = Math.round(r);
  if (n < 1) return f;
  const a = new Float32Array(f.length);
  const b = new Float32Array(f.length);
  for (let i = 0; i < 3; i++) {
    blurRows(i ? b : f, a, w, h, n);
    blurColumns(a, b, w, h, n);
  }
  return b;
}

/** 縮成幾分之一（取平均） */
function shrinkField(
  f: Field,
  w: number,
  h: number,
  n: number,
): { data: Field; w: number; h: number } {
  const sw = Math.ceil(w / n);
  const sh = Math.ceil(h / n);
  const data = new Float32Array(sw * sh);
  for (let y = 0; y < h; y++) {
    const to = Math.floor(y / n) * sw;
    for (let x = 0, at = y * w; x < w; x++) data[to + Math.floor(x / n)] += f[at + x];
  }
  const inv = 1 / (n * n);
  for (let i = 0; i < data.length; i++) data[i] *= inv;
  return { data, w: sw, h: sh };
}

/** 低解析度的一格資料（柔和的東西用）：以單位座標取樣 */
export interface Soft {
  data: Field;
  w: number;
  h: number;
  /** 左上角與每格幾單位 */
  x: number;
  y: number;
  cell: number;
}

/** 把一張不透明度縮小、柔化。r 是單位 */
export function soften(alpha: Field, s: Sheet, r: number): Soft {
  const f = Math.max(1, Math.floor((r * s.k) / 2.5));
  const small = shrinkField(alpha, s.w, s.h, f);
  return {
    data: blurField(small.data, small.w, small.h, (r * s.k) / f / 1.7),
    w: small.w,
    h: small.h,
    x: s.px / s.k,
    y: s.py / s.k,
    cell: f / s.k,
  };
}

/** 從低解析度的資料取一列（雙線性） */
export function softRow(
  out: Float32Array,
  f: Soft,
  n: number,
  x: number,
  y: number,
  step: number,
): void {
  const v = Math.min(f.h - 1, Math.max(0, (y - f.y) / f.cell - 0.5));
  const y0 = Math.floor(v);
  const y1 = Math.min(f.h - 1, y0 + 1);
  const fy = v - y0;
  const r0 = y0 * f.w;
  const r1 = y1 * f.w;
  const last = f.w - 1;
  for (let i = 0; i < n; i++) {
    const u = Math.min(last, Math.max(0, (x + i * step - f.x) / f.cell - 0.5));
    const x0 = Math.floor(u);
    const x1 = x0 < last ? x0 + 1 : x0;
    const fx = u - x0;
    const a = f.data[r0 + x0] + (f.data[r0 + x1] - f.data[r0 + x0]) * fx;
    const b = f.data[r1 + x0] + (f.data[r1 + x1] - f.data[r1 + x0]) * fx;
    out[i] = a + (b - a) * fy;
  }
}

/** 發光的面 → 發出來的光：亮度當作不透明度、顏色提到最亮（暗的地方不發光，半透明的光暈才不會發黑） */
export function toEmission(s: Sheet): void {
  const img = s.ctx.getImageData(0, 0, s.w, s.h);
  const d = img.data;
  for (let p = 0; p < d.length; p += 4) {
    const v = Math.max(d[p], d[p + 1], d[p + 2]);
    if (v > 0) {
      const f = 255 / v;
      d[p] *= f;
      d[p + 1] *= f;
      d[p + 2] *= f;
    }
    d[p + 3] = (d[p + 3] * v) / 255;
  }
  s.ctx.putImageData(img, 0, 0);
}

/**
 * 光暈：把圖層的顏色往外散開，放進 area 大小的低解析度圖層（預乘的顏色，透明處沒有黑邊）。
 * parts＝幾層不同半徑（單位）與強度；結果的顏色是散開後的顏色、不透明度是光的強度。
 */
export function* halo(
  sources: readonly Sheet[],
  area: Box,
  parts: readonly { r: number; gain: number }[],
  k: number,
): Work<Sheet> {
  /* 半徑小的算得細一點：最小的那一層決定解析度，但不超過每單位 0.4 px */
  const small = Math.min(k, 0.4, 3 / Math.min(...parts.map((p) => p.r)));
  const base = sheet(area, small);
  base.ctx.imageSmoothingQuality = 'high';
  for (const s of sources)
    base.ctx.drawImage(shrunk(s, small), s.px / s.k, s.py / s.k, s.w / s.k, s.h / s.k);
  const n = base.w * base.h;
  const img = base.ctx.getImageData(0, 0, base.w, base.h);
  const from = [0, 1, 2, 3].map(() => new Float32Array(n));
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const a = img.data[p + 3] / 255;
    from[0][i] = (img.data[p] / 255) * a;
    from[1][i] = (img.data[p + 1] / 255) * a;
    from[2][i] = (img.data[p + 2] / 255) * a;
    from[3][i] = a;
  }
  const sum = from.map(() => new Float32Array(n));
  const line = new Float32Array(base.w);
  for (const { r, gain } of parts) {
    /* 半徑大的先縮小再模糊：看不出差別，快很多 */
    const f = Math.max(1, Math.floor((r * small) / 1.7 / 3));
    for (let c = 0; c < 4; c++) {
      yield;
      const q =
        f > 1 ? shrinkField(from[c], base.w, base.h, f) : { data: from[c], w: base.w, h: base.h };
      const b = blurField(q.data, q.w, q.h, (r * small) / 1.7 / f);
      const to = sum[c];
      if (f === 1) {
        for (let i = 0; i < n; i++) to[i] += b[i] * gain;
        continue;
      }
      const wide: Soft = { data: b, w: q.w, h: q.h, x: 0, y: 0, cell: f };
      for (let y = 0; y < base.h; y++) {
        softRow(line, wide, base.w, 0.5, y + 0.5, 1);
        for (let i = 0, at = y * base.w; i < base.w; i++) to[at + i] += line[i] * gain;
      }
    }
  }
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const a = sum[3][i];
    if (a <= 0.0005) {
      img.data[p + 3] = 0;
      continue;
    }
    img.data[p] = (sum[0][i] / a) * 255;
    img.data[p + 1] = (sum[1][i] / a) * 255;
    img.data[p + 2] = (sum[2][i] / a) * 255;
    /* 很亮的地方不要一整片同一個顏色：慢慢接近 1 */
    img.data[p + 3] = 255 * (1 - Math.exp(-a));
  }
  base.ctx.putImageData(img, 0, 0);
  return base;
}

/** 縮小很多時一次減半（直接縮小會漏掉細線） */
function shrunk(s: Sheet, k: number): Canvas {
  let from: Canvas = s.canvas;
  let ratio = k / s.k;
  while (ratio < 0.5) {
    const c = makeCanvas(from.width / 2, from.height / 2);
    const x = context(c);
    x.imageSmoothingQuality = 'high';
    x.drawImage(from, 0, 0, c.width, c.height);
    from = c;
    ratio *= 2;
  }
  return from;
}

/** 影子：圖層的形狀塗黑、柔化、位移。回傳只有黑色與不透明度的圖層 */
export function shadowOf(s: Sheet, r: number, dx: number, dy: number, alpha: number): Sheet {
  const pad = r * 2.5;
  const area: Box = {
    x: s.px / s.k + dx - pad,
    y: s.py / s.k + dy - pad,
    w: s.w / s.k + pad * 2,
    h: s.h / s.k + pad * 2,
  };
  const small = Math.min(s.k, 3 / r);
  const out = sheet(area, small);
  out.ctx.imageSmoothingQuality = 'high';
  out.ctx.drawImage(shrunk(s, small), s.px / s.k + dx, s.py / s.k + dy, s.w / s.k, s.h / s.k);
  const a = blurField(alphaOf(out), out.w, out.h, (r * small) / 1.7);
  const img = out.ctx.createImageData(out.w, out.h);
  for (let i = 0, p = 3; i < a.length; i++, p += 4) img.data[p] = a[i] * alpha * 255;
  out.ctx.putImageData(img, 0, 0);
  return out;
}

/** 把任何倍率的圖層畫到另一張圖層上原本的位置（低解析度的光暈、影子用） */
export function spread(
  to: Sheet,
  from: Sheet,
  mode: GlobalCompositeOperation = 'source-over',
  alpha = 1,
): void {
  const { ctx } = to;
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(from.canvas, from.px / from.k, from.py / from.k, from.w / from.k, from.h / from.k);
  ctx.restore();
}

/* ---------- 形狀 ---------- */

/** 圓角長方形的路徑（接在目前的路徑後面） */
export function roundBox(ctx: Ctx, b: Box, r: number): void {
  const q = Math.max(0, Math.min(r, b.w / 2, b.h / 2));
  ctx.moveTo(b.x + q, b.y);
  ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, q);
  ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, q);
  ctx.arcTo(b.x, b.y + b.h, b.x, b.y, q);
  ctx.arcTo(b.x, b.y, b.x + b.w, b.y, q);
  ctx.closePath();
}

export function fillBox(ctx: Ctx, b: Box, r: number, fill: string | CanvasGradient): void {
  ctx.beginPath();
  roundBox(ctx, b, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeBox(ctx: Ctx, b: Box, r: number, width: number, color: string): void {
  ctx.beginPath();
  roundBox(ctx, b, r);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export const inset = (b: Box, d: number, e = d): Box => ({
  x: b.x + d,
  y: b.y + e,
  w: b.w - d * 2,
  h: b.h - e * 2,
});

/** 到圓角長方形邊緣的距離（裡面是正的） */
export function edgeDistance(b: Box, r: number, x: number, y: number): number {
  const qx = Math.abs(x - (b.x + b.w / 2)) - b.w / 2 + r;
  const qy = Math.abs(y - (b.y + b.h / 2)) - b.h / 2 + r;
  const ox = qx > 0 ? qx : 0;
  const oy = qy > 0 ? qy : 0;
  return r - Math.sqrt(ox * ox + oy * oy) - Math.min(0, Math.max(qx, qy));
}

export function linear(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: readonly (readonly [number, string])[],
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function radial(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  stops: readonly (readonly [number, string])[],
): CanvasGradient {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}
