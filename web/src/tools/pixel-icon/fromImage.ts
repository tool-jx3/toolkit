/** 自己的圖 → 28 × 28 的圖示：去掉底色、縮小、每格換成最接近的顏色 */
import { colorKeyMask, estimateBackground } from '@/core/image/colorkey';
import { bounds, type PixelSource, shrink } from '@/core/pixel/shrink';
import { ICON_SIZE as N } from '@/core/pixelicon/catalog';
import type { IconColors } from '@/core/pixelicon/ramps';
import { codeColors } from '@/core/pixelicon/raster';
import { outlined } from './draw';

export interface FromImage {
  /** 去掉四周的底色 */
  cut: boolean;
  /** 外面描一圈 */
  outline: boolean;
}
export function imageCells(src: PixelSource, colors: IconColors, o: FromImage): Uint8Array | null {
  const { width: w, height: h } = src;
  const data = src.data.slice();
  const opaque = [0, w - 1, w * (h - 1), w * h - 1].every((i) => data[i * 4 + 3]! > 250);
  if (o.cut && opaque) {
    const bg = estimateBackground(data, w, h);
    const mask = colorKeyMask(data, w, h, { color: bg.color, tolerance: 9, softness: 0 });
    for (let i = 0; i < mask.length; i++) if (!mask[i]) data[i * 4 + 3] = 0;
  }
  const clean = { width: w, height: h, data };
  const box = bounds(clean);
  if (!box) return null;
  const small = shrink(clean, box, o.outline ? N - 2 : N);
  const table = codeColors(colors).map((c) => {
    const n = Number.parseInt(c.slice(1), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
  });
  const cells = new Uint8Array(N * N);
  const ox = Math.floor((N - small.width) / 2);
  const oy = Math.floor((N - small.height) / 2);
  for (let y = 0; y < small.height; y++)
    for (let x = 0; x < small.width; x++) {
      const i = (y * small.width + x) * 4;
      if (!small.data[i + 3]) continue;
      const [r, g, b] = [small.data[i]!, small.data[i + 1]!, small.data[i + 2]!];
      let best = 1;
      let low = Number.POSITIVE_INFINITY;
      for (let c = 1; c < table.length; c++) {
        const [tr, tg, tb] = table[c]!;
        /* 眼睛對紅、綠、藍的敏感度不同（redmean） */
        const m = (r + tr) / 2;
        const v =
          (2 + m / 256) * (r - tr) ** 2 + 4 * (g - tg) ** 2 + (2 + (255 - m) / 256) * (b - tb) ** 2;
        if (v < low) {
          low = v;
          best = c;
        }
      }
      cells[(y + oy) * N + x + ox] = best;
    }
  return o.outline ? outlined(cells) : cells;
}
