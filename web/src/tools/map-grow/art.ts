import type { Picture } from '@/core/vector';
import { line } from '@/core/vector/kit';
import type { Grown } from '@/core/wfc';
import type { PictureClip } from '@/ui/PictureMotion';
import { fixedOf, type GrowDoc } from './model';
import { fillLost, joinLost } from './reach';
import { type Drawing, type Pixels, render } from './render';

/** 走不到的地方照設定處理；回傳新的格子 */
export function finished(d: GrowDoc, g: Grown): Int32Array {
  if (d.reach === 'keep' || !g.complete) return g.cells;
  const pins = fixedOf({ ...d, fence: false });
  return (d.reach === 'join' ? joinLost : fillLost)(g.cells, g.width, g.height, d.palette, pins);
}
export function toCanvas(p: Pixels): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = p.width;
  c.height = p.height;
  c.getContext('2d')?.putImageData(
    new ImageData(p.data as Uint8ClampedArray<ArrayBuffer>, p.width, p.height),
    0,
    0,
  );
  return c;
}
export const drawingOf = (
  d: Pick<GrowDoc, 'palette' | 'style' | 'seed' | 'blank'>,
  g: { width: number; height: number; cells: ArrayLike<number> },
  cell: number,
): Drawing => ({
  width: g.width,
  height: g.height,
  cells: g.cells,
  palette: d.palette,
  cell,
  style: d.style,
  seed: d.seed,
  blank: d.blank,
});
/** 一邊最長（瀏覽器的畫布有上限） */
export const MAX_SIDE = 8192;
export const cellOf = (d: GrowDoc): number =>
  Math.min(d.cell, Math.floor(MAX_SIDE / Math.max(d.width, d.height)));
export function mapPicture(d: GrowDoc, art: HTMLCanvasElement): Picture {
  const { width, height } = art;
  const cell = width / d.width;
  const p = { stroke: d.gridColor, width: Math.max(1, cell / 32), opacity: 0.45 };
  return {
    width,
    height,
    items: [
      { type: 'image', source: art, x: 0, y: 0, w: width, h: height },
      ...(d.grid
        ? [
            ...Array.from({ length: d.width - 1 }, (_, i) =>
              line((i + 1) * cell, 0, (i + 1) * cell, height, p),
            ),
            ...Array.from({ length: d.height - 1 }, (_, i) =>
              line(0, (i + 1) * cell, width, (i + 1) * cell, p),
            ),
          ]
        : []),
    ],
  };
}
/** 長出來的過程：照決定的順序一格一格出現，最後停一下 */
export function growClip(
  d: Pick<GrowDoc, 'seconds' | 'blank' | 'palette'>,
  g: Grown,
  art: HTMLCanvasElement,
): PictureClip {
  const k = Math.min(1, 1200 / Math.max(art.width, art.height));
  const cell = Math.max(2, Math.round((art.width / g.width) * k));
  const width = cell * g.width;
  const height = cell * g.height;
  /* 名次：同一步決定的一起出現 */
  const steps = [...new Set(g.order)].sort((a, b) => a - b);
  const rank = new Map(steps.map((s, i) => [s, i / Math.max(1, steps.length)]));
  const at = Array.from(g.order, (o) => rank.get(o)!);
  const grow = Math.max(0.5, d.seconds - 1.2);
  return {
    width,
    height,
    duration: d.seconds,
    loop: false,
    frame: () => ({ width, height, items: [] }),
    render: (ctx, t) => {
      const now = t / grow;
      ctx.drawImage(art, 0, 0, width, height);
      if (now >= 1.06) return;
      ctx.fillStyle = d.blank;
      for (let i = 0; i < at.length; i++) {
        const age = now - at[i]!;
        const x = (i % g.width) * cell;
        const y = Math.floor(i / g.width) * cell;
        if (age < 0) ctx.fillRect(x, y, cell, cell);
        else if (age < 0.05) {
          /* 剛決定的亮一下 */
          ctx.fillStyle = `rgba(255,248,214,${(1 - age / 0.05) * 0.8})`;
          ctx.fillRect(x, y, cell, cell);
          ctx.fillStyle = d.blank;
        }
      }
    },
  };
}
export const draw = render;
