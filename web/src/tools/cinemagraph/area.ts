/** 一個地方的範圍 → 遮罩：形狀、挑像素、補上與擦掉、邊緣柔和。每種大小各算一次。 */
import { parseColor } from '@/core/color';
import { distanceField, makeCanvas } from '@/core/image';
import { blurCanvas } from '@/core/scene';
import type { Layer } from '@/core/vector/stage';
import { KIND } from './kinds';
import type { Spot, Stroke } from './model';
import { type Box, boxOf, clamp, curveAt, ease, type Pt, pickPixel, roundPoly } from './rules';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export const ctxOf = (c: Layer, read = false): Ctx => {
  const ctx = c.getContext('2d', { willReadFrequently: read }) as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return ctx;
};
export const sheet = (w: number, h: number): Layer =>
  makeCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
export const rgbOf = (hex: string): [number, number, number] => {
  const c = parseColor(hex);
  return c ? [c.r, c.g, c.b] : [255, 255, 255];
};

/** 要動的圖，畫成要輸出的大小 */
export class Plate {
  readonly U: number;
  readonly canvas: Layer;
  private data: Uint8ClampedArray | null = null;
  private solid: boolean | null = null;
  constructor(
    image: CanvasImageSource,
    readonly W: number,
    readonly H: number,
  ) {
    this.U = Math.max(W, H);
    this.canvas = sheet(W, H);
    const x = ctxOf(this.canvas, true);
    x.imageSmoothingQuality = 'high';
    x.drawImage(image, 0, 0, W, H);
  }
  get rgba(): Uint8ClampedArray {
    if (!this.data) this.data = ctxOf(this.canvas, true).getImageData(0, 0, this.W, this.H).data;
    return this.data;
  }
  /** 整張都不透明 */
  get opaque(): boolean {
    if (this.solid === null) {
      const d = this.rgba;
      this.solid = true;
      for (let i = 3; i < d.length; i += 4)
        if (d[i]! < 255) {
          this.solid = false;
          break;
        }
    }
    return this.solid;
  }
  /** 一塊的複本；四周多 pad，超出圖的地方拿最近的邊補 */
  crop(b: Box, pad = 0): Layer {
    const c = sheet(b.w + pad * 2, b.h + pad * 2);
    const x = ctxOf(c, true);
    if (pad) {
      const [l, t] = [Math.max(0, b.x - pad), Math.max(0, b.y - pad)];
      const [r, m] = [Math.min(this.W, b.x + b.w + pad), Math.min(this.H, b.y + b.h + pad)];
      x.drawImage(this.canvas, l, t, r - l, m - t, 0, 0, c.width, c.height);
    }
    x.drawImage(this.canvas, pad - b.x, pad - b.y);
    return c;
  }
}

export interface Area extends Box {
  mask: Layer;
  /** 0～255 */
  alpha: Uint8Array;
}

/** 範圍的外框（像素）：screen、steam 照自己的形狀 */
export function outline(s: Spot, W: number, H: number): Pt[] {
  const pts = s.points.map(([x, y]): Pt => [x * W, y * H]);
  if (KIND[s.kind].area === 'path') {
    const far = steamWidth(s, Math.max(W, H));
    const left: Pt[] = [];
    const right: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const [x, y] = curveAt(pts, u);
      const [a, b] = [curveAt(pts, Math.max(0, u - 0.02)), curveAt(pts, Math.min(1, u + 0.02))];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
      const w = far * (0.35 + 0.65 * u);
      left.push([x + nx * w, y + ny * w]);
      right.unshift([x - nx * w, y - ny * w]);
    }
    return [...left, ...right];
  }
  return KIND[s.kind].area === 'shape' && s.round ? roundPoly(pts) : pts;
}
export const steamWidth = (s: Spot, U: number): number => U * (0.015 + 0.0011 * s.n.size!);

export function trace(x: Ctx, pts: readonly Pt[]): void {
  x.beginPath();
  for (const [i, [a, b]] of pts.entries()) {
    if (i) x.lineTo(a, b);
    else x.moveTo(a, b);
  }
  x.closePath();
}
function paintStroke(x: Ctx, s: Stroke, W: number, H: number): void {
  x.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
  x.lineWidth = Math.max(1, s.size * Math.max(W, H));
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.beginPath();
  const p = s.points;
  x.moveTo(p[0]! * W, p[1]! * H);
  if (p.length === 2) x.lineTo(p[0]! * W + 0.01, p[1]! * H);
  for (let i = 2; i < p.length; i += 2) x.lineTo(p[i]! * W, p[i + 1]! * H);
  x.stroke();
  x.globalCompositeOperation = 'source-over';
}

export function areaOf(plate: Plate, s: Spot): Area | null {
  const { W, H, U } = plate;
  const spec = KIND[s.kind];
  const soft = (s.soft / 1000) * U;
  const pts = outline(s, W, H);
  const add = s.strokes
    .filter((v) => !v.erase)
    .flatMap((v) => {
      const r = (v.size * U) / 2;
      const out: Pt[] = [];
      for (let i = 0; i < v.points.length; i += 2) {
        const [x, y] = [v.points[i]! * W, v.points[i + 1]! * H];
        out.push([x - r, y - r], [x + r, y + r]);
      }
      return out;
    });
  const b = boxOf([...pts, ...add]);
  const pad = 2 + soft * 2.5;
  const x0 = clamp(Math.floor(b.x - pad), 0, W);
  const y0 = clamp(Math.floor(b.y - pad), 0, H);
  const w = clamp(Math.ceil(b.x + b.w + pad), 0, W) - x0;
  const h = clamp(Math.ceil(b.y + b.h + pad), 0, H) - y0;
  if (w < 2 || h < 2) return null;
  const mask = sheet(w, h);
  const x = ctxOf(mask, true);
  x.translate(-x0, -y0);
  x.fillStyle = '#fff';
  x.strokeStyle = '#fff';
  trace(x, pts);
  x.fill();
  if (spec.area === 'shape' && s.pick !== 'all') {
    const img = x.getImageData(0, 0, w, h);
    const base = plate.rgba;
    const color = rgbOf(s.pickColor);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const o = (j * w + i) * 4 + 3;
        if (!img.data[o]) continue;
        const q = ((y0 + j) * W + x0 + i) * 4;
        img.data[o] = Math.round(
          img.data[o]! *
            pickPixel(s.pick, s.pickLevel, color, base[q]!, base[q + 1]!, base[q + 2]!),
        );
      }
    x.putImageData(img, 0, 0);
  }
  for (const v of s.strokes) paintStroke(x, v, W, H);
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (soft > 0.3) blurCanvas(mask, soft);
  const data = x.getImageData(0, 0, w, h).data;
  const alpha = new Uint8Array(w * h);
  let any = false;
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = data[i * 4 + 3]!;
    any ||= alpha[i]! > 0;
  }
  return any ? { x: x0, y: y0, w, h, mask, alpha } : null;
}

/** 離範圍的邊多深：邊上 0、進去 far 像素以後 1。圖自己的邊不算邊 */
export function depthOf(a: Area, far: number): Float32Array {
  const out = new Uint8Array(a.w * a.h);
  for (let i = 0; i < out.length; i++) out[i] = a.alpha[i]! < 100 ? 1 : 0;
  const d = distanceField(out, a.w, a.h);
  for (let i = 0; i < d.length; i++) d[i] = ease(d[i]! / Math.max(1, far));
  return d;
}

/** 只留下範圍裡的，貼到畫面上 */
export function stamp(
  out: Ctx,
  layer: Layer,
  a: Area,
  alpha = 1,
  mode: GlobalCompositeOperation = 'source-over',
): void {
  const x = ctxOf(layer);
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(a.mask, 0, 0);
  x.restore();
  out.save();
  out.globalAlpha = alpha;
  out.globalCompositeOperation = mode;
  out.drawImage(layer, a.x, a.y);
  out.restore();
}
export function wipe(layer: Layer): Ctx {
  const x = ctxOf(layer);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
  x.clearRect(0, 0, layer.width, layer.height);
  return x;
}
/** 範圍往外暈開的光（四分之一大小） */
export function halo(a: Area, U: number, spread: number, color: string) {
  const q = 4;
  const pad = Math.ceil(spread * U * 2.2);
  const c = sheet((a.w + pad * 2) / q, (a.h + pad * 2) / q);
  const x = ctxOf(c);
  x.drawImage(a.mask, pad / q, pad / q, a.w / q, a.h / q);
  blurCanvas(c, (spread * U) / q);
  const tint = (by: string) => {
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = by;
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
  };
  tint(color);
  return {
    tint,
    draw(out: Ctx, alpha: number): void {
      if (alpha <= 0.003) return;
      out.save();
      out.globalCompositeOperation = 'screen';
      out.globalAlpha = Math.min(1, alpha);
      out.imageSmoothingQuality = 'high';
      out.drawImage(c, a.x - pad, a.y - pad, c.width * q, c.height * q);
      out.restore();
    },
  };
}
