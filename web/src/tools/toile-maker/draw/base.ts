/** 畫布的小工具與畫線的共用函式 */
import { makeCanvas } from '@/core/image';

export type Ctx = CanvasRenderingContext2D;
export type Layer = HTMLCanvasElement | OffscreenCanvas;
export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const step = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export function layer(w: number, h: number, read = false): [Layer, Ctx] {
  const c = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const ctx = c.getContext('2d', { willReadFrequently: read }) as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}
export const img = (c: Layer): CanvasImageSource => c as CanvasImageSource;
export const rgb = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgba = (hex: string, a: number): string => `rgba(${rgb(hex).join(',')},${a})`;
/** 整張換成一個顏色，透明度不動 */
export function tint(ctx: Ctx, color: string): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}
/** 糊掉：縮小再放大（Safari 沒有 ctx.filter）。amount＝縮成幾分之一 */
export function soften(c: Layer, amount: number): Layer {
  let cur = c;
  let { width: w, height: h } = c;
  const steps = Math.max(1, Math.round(Math.log2(amount)));
  const sizes: [number, number][] = [[w, h]];
  for (let i = 0; i < steps; i++) {
    w = Math.max(1, Math.round(w / 2));
    h = Math.max(1, Math.round(h / 2));
    sizes.push([w, h]);
    const [n, ctx] = layer(w, h);
    ctx.drawImage(img(cur), 0, 0, w, h);
    cur = n;
  }
  for (let i = steps - 1; i >= 0; i--) {
    const [n, ctx] = layer(...sizes[i]!);
    ctx.drawImage(img(cur), 0, 0, n.width, n.height);
    cur = n;
  }
  return cur;
}
/** 留最近用到的幾個 */
export class Cache<T> {
  private readonly map = new Map<string, T>();
  constructor(private readonly limit: number) {}
  get(key: string, make: () => T): T {
    const hit = this.map.get(key);
    if (hit !== undefined) {
      this.map.delete(key);
      this.map.set(key, hit);
      return hit;
    }
    const v = make();
    this.map.set(key, v);
    for (const k of this.map.keys()) {
      if (this.map.size <= this.limit) break;
      this.map.delete(k);
    }
    return v;
  }
}
