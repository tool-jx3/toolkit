/** 自己的圖變成像素：去掉透明的邊、縮小、減色，放到小人的位置 */
import { kmeansPalette, nearestPaletteColor } from '@/core/image/kmeans';
import { bounds, type PixelSource, shrink } from '@/core/pixel/shrink';
import { ell, from, grow, type Mask, N, Pix, sub } from './pix';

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
export function pixelate(src: PixelSource, o: PixelateOptions, place: 'figure' | 'center'): Pix {
  const p = new Pix();
  let b = bounds(src);
  if (!b) return p;
  if (o.shape !== 'auto') {
    /* 切成圓形、圓角時取中間的正方形 */
    const s = Math.min(b.width, b.height);
    b = { x: b.x + ((b.width - s) >> 1), y: b.y + ((b.height - s) >> 1), width: s, height: s };
  }
  const { width: w, height: h, data: small } = shrink(src, b, o.size);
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
