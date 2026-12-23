/** 64 × 64 的一格 → 各種大小的游標圖。小尺寸時符號照原來的大小畫，只縮小人，尖端才看得清楚 */
import { type Card, renderFrame, type Scene } from './compose';
import { isSizeRole, type Role } from './parts';
import { N, type Pix } from './pix';

/** 一張圖：顏色 0xAABBGGRR（位元組順序就是 RGBA） */
export interface Bitmap {
  size: number;
  data: Uint32Array;
  hot: readonly [number, number];
}
/** Windows 的指標大小 1、2、3、5、7（螢幕縮放 100% 時） */
export const SIZES = [32, 48, 64, 96, 128] as const;
export type Size = (typeof SIZES)[number];

/** 照面積平均（顏色照透明度加權），放大就是整數倍的點再平均 */
export function resample(src: Uint32Array, size: number): Uint32Array {
  if (size === N) return src.slice();
  const out = new Uint32Array(size * size);
  const k = N / size;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [x0, x1, y0, y1] = [x * k, (x + 1) * k, y * k, (y + 1) * k];
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = Math.floor(y0); sy < y1 - 1e-6; sy++)
        for (let sx = Math.floor(x0); sx < x1 - 1e-6; sx++) {
          const w =
            (Math.min(x1, sx + 1) - Math.max(x0, sx)) * (Math.min(y1, sy + 1) - Math.max(y0, sy));
          const v = src[sy * N + sx]!;
          const q = (v >>> 24) * w;
          r += (v & 255) * q;
          g += ((v >>> 8) & 255) * q;
          b += ((v >>> 16) & 255) * q;
          a += q;
        }
      if (a < 1e-6) continue;
      const alpha = Math.round(a / (k * k));
      if (alpha)
        out[y * size + x] =
          ((alpha << 24) |
            (Math.round(b / a) << 16) |
            (Math.round(g / a) << 8) |
            Math.round(r / a)) >>>
          0;
    }
  return out;
}

export function bitmapOf(
  scene: Scene,
  role: Role,
  card: Card,
  t: number,
  size: number,
  image?: Pix | null,
): Bitmap {
  if (size >= N || isSizeRole(role)) {
    const { pix, hot } = renderFrame(scene, role, card, t, image);
    const k = size / N;
    return {
      size,
      data: resample(pix.data, size),
      hot: [Math.floor((hot[0] + 0.5) * k), Math.floor((hot[1] + 0.5) * k)],
    };
  }
  const body = renderFrame(scene, role, card, t, image, 'body');
  const mark = renderFrame(scene, role, card, t, image, 'mark');
  const data = resample(body.pix.data, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const v = mark.pix.data[y * N + x]!;
      if (v >>> 24) data[y * size + x] = v;
    }
  return { size, data, hot: mark.hot };
}
