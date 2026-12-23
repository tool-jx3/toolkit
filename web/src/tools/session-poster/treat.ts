/** 把使用者的圖處理成海報的風格：兩色調、網點、像素、點描、版畫線條。結果是一張畫布，尺寸照放進去的大小 */
import { makeCanvas } from '@/core/image';
import type { Bitmap } from '@/core/vector/kit';

export type Treat = 'plain' | 'duo' | 'halftone' | 'pixel' | 'stipple' | 'engrave' | 'cut';
type Ink = readonly [dark: string, light: string, mid?: string];

const rgb = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
const MAX = 1100;
/** 4×4 的有序抖動 */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

export function treat(img: Bitmap, how: Treat, ink: Ink): Bitmap {
  if (how === 'plain') return img;
  const cell = how === 'pixel' ? 9 : 1;
  const k = Math.min(1, MAX / Math.max(img.width, img.height)) / cell;
  const [w, h] = [Math.max(2, Math.round(img.width * k)), Math.max(2, Math.round(img.height * k))];
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d', {
    willReadFrequently: true,
  }) as CanvasRenderingContext2D | null;
  if (!ctx) return img;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img.source, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const p = data.data;
  /* 先把明暗拉滿，太暗或太灰的照片也看得出形狀 */
  const lum = new Float32Array(w * h);
  const seen: number[] = [];
  for (let i = 0; i < lum.length; i++) {
    lum[i] = (p[i * 4]! * 0.299 + p[i * 4 + 1]! * 0.587 + p[i * 4 + 2]! * 0.114) / 255;
    if (i % 37 === 0 && p[i * 4 + 3]! > 128) seen.push(lum[i]!);
  }
  seen.sort((a, b) => a - b);
  const lo = seen[Math.floor(seen.length * 0.03)] ?? 0;
  const hi = Math.max(lo + 0.05, seen[Math.floor(seen.length * 0.97)] ?? 1);
  const [dark, light, mid] = [rgb(ink[0]), rgb(ink[1]), rgb(ink[2] ?? ink[0])];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = Math.min(1, Math.max(0, (lum[i]! - lo) / (hi - lo)));
      let c: readonly number[];
      if (how === 'duo') {
        const t = v * v * (3 - 2 * v);
        c = dark.map((a, n) => a + (light[n]! - a) * t);
      } else if (how === 'pixel') {
        const t = v + (BAYER[(y % 4) * 4 + (x % 4)]! - 0.5) * 0.34;
        c = t < 0.36 ? dark : t < 0.7 ? mid : light;
      } else if (how === 'halftone') {
        const [s, a] = [7.5, Math.PI / 4];
        const [u, q] = [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];
        const d = (Math.cos((u * Math.PI * 2) / s) + Math.cos((q * Math.PI * 2) / s)) / 4 + 0.5;
        c = d * 0.92 + 0.04 > v ? dark : light;
      } else if (how === 'stipple') {
        const n =
          Math.abs(
            Math.sin(Math.floor(x / 2) * 12.9898 + Math.floor(y / 2) * 78.233) * 43758.5453,
          ) % 1;
        c = n * 0.86 + 0.07 > v ? dark : light;
      } else if (how === 'engrave') {
        const wave = Math.sin(x * 0.02) * 5 + (v - 0.5) * 7;
        const d = Math.abs(((((y + wave) % 6) + 6) % 6) - 3) / 3;
        c = d < 1 - v * 1.12 + 0.03 ? dark : light;
      } else c = v < 0.34 ? dark : v < 0.62 ? mid : light;
      p[i * 4] = c[0]!;
      p[i * 4 + 1] = c[1]!;
      p[i * 4 + 2] = c[2]!;
      if (how !== 'duo') p[i * 4 + 3] = p[i * 4 + 3]! > 110 ? 255 : 0;
    }
  ctx.putImageData(data, 0, 0);
  if (cell === 1) return { source: canvas, width: w, height: h };
  const big = makeCanvas(w * cell, h * cell);
  const g = big.getContext('2d') as CanvasRenderingContext2D | null;
  if (!g) return img;
  g.imageSmoothingEnabled = false;
  g.drawImage(canvas, 0, 0, w * cell, h * cell);
  return { source: big, width: w * cell, height: h * cell };
}
