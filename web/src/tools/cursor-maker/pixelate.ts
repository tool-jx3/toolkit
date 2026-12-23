/** 自己的圖變成像素：去掉透明的邊、縮小、減色，放到小人的位置 */
import { kmeansPalette, nearestPaletteColor } from '@/core/image/kmeans';
import { ell, from, grow, type Mask, N, Pix, sub } from './pix';

export interface PixelSource {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
export const SHAPES = ['auto', 'circle', 'round'] as const;
export interface PixelateOptions {
  /** 長邊幾點 */
  size: number;
  /** 幾種顏色；0＝不減 */
  colors: number;
  /** 沒有去背的圖可以切成圓形、圓角 */
  shape: (typeof SHAPES)[number];
  /** 外圍描一圈深色 */
  outline: boolean;
}
/** 不透明的範圍 */
export function bounds({ width, height, data }: PixelSource) {
  let [x0, y0, x1, y1] = [width, height, -1, -1];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3]! > 24) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return x1 < 0 ? null : { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

export function pixelate(src: PixelSource, o: PixelateOptions, place: 'figure' | 'center'): Pix {
  const p = new Pix();
  let b = bounds(src);
  if (!b) return p;
  if (o.shape !== 'auto') {
    /* 切成圓形、圓角時取中間的正方形 */
    const s = Math.min(b.width, b.height);
    b = { x: b.x + ((b.width - s) >> 1), y: b.y + ((b.height - s) >> 1), width: s, height: s };
  }
  /* 本來就是小張的像素畫：一點不動 */
  const long = Math.max(b.width, b.height);
  const k = long <= o.size ? 1 : o.size / long;
  const w = Math.max(1, Math.round(b.width * k));
  const h = Math.max(1, Math.round(b.height * k));
  const small = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [x0, x1] = [
        b.x + Math.floor((x * b.width) / w),
        b.x + Math.max(Math.floor((x * b.width) / w) + 1, Math.ceil(((x + 1) * b.width) / w)),
      ];
      const [y0, y1] = [
        b.y + Math.floor((y * b.height) / h),
        b.y + Math.max(Math.floor((y * b.height) / h) + 1, Math.ceil(((y + 1) * b.height) / h)),
      ];
      let [r, g, bl, a, n] = [0, 0, 0, 0, 0];
      for (let j = y0; j < y1; j++)
        for (let i = x0; i < x1; i++) {
          const q = (j * src.width + i) * 4;
          const al = src.data[q + 3]!;
          r += src.data[q]! * al;
          g += src.data[q + 1]! * al;
          bl += src.data[q + 2]! * al;
          a += al;
          n++;
        }
      if (a / n < 110) continue;
      small.set([r / a, g / a, bl / a, 255], (y * w + x) * 4);
    }
  if (o.colors) {
    const palette = kmeansPalette({ data: small }, o.colors, { minShare: 0 });
    for (let i = 0; i < small.length; i += 4) {
      if (!small[i + 3]) continue;
      const c = nearestPaletteColor(palette, [small[i]!, small[i + 1]!, small[i + 2]!]);
      if (c) small.set(c.rgb, i);
    }
  }
  const ox = Math.round((place === 'figure' ? 38 : 31) - w / 2 + 0.5);
  const oy = place === 'figure' ? 62 - h : Math.round(31.5 - h / 2);
  const cut: Mask | null =
    o.shape === 'circle'
      ? ell(ox + (w - 1) / 2, oy + (h - 1) / 2, w / 2, h / 2)
      : o.shape === 'round'
        ? from((x, y) => {
            const c = Math.max(2, w * 0.18);
            const dx = Math.max(ox + c - x - 0.5, x + 0.5 - (ox + w - c), 0);
            const dy = Math.max(oy + c - y - 0.5, y + 0.5 - (oy + h - c), 0);
            return dx * dx + dy * dy <= c * c;
          })
        : null;
  const px = new Uint32Array(small.buffer);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const tx = x + ox;
      const ty = y + oy;
      if (tx < 0 || tx >= N || ty < 0 || ty >= N) continue;
      const v = px[y * w + x]!;
      if (v >>> 24 && (!cut || cut[ty * N + tx])) p.data[ty * N + tx] = v;
    }
  if (o.outline) {
    const m = p.mask();
    p.paint(sub(grow(m), m), '#2a2030');
  }
  return p;
}
