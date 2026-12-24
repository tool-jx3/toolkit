/** 底座上的名字：先畫成黑白圖，再算每一格離筆畫多遠（mm，裡面是負的）。 */
import type { Plate } from './base';

const STEP = 0.1;
/** 字高（mm） */
const TALL = 3;
const FAR = 14;

/** 黑白圖 → 距離；far：最遠算到幾格 */
export function distances(
  on: ArrayLike<number>,
  cols: number,
  rows: number,
  far = FAR,
): Float32Array {
  const out = new Float32Array(cols * rows);
  const at = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < cols && y < rows && (on[y * cols + x] as number) > 127;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const me = at(x, y);
      let best = far * far;
      for (let j = -far; j <= far; j++) {
        if (j * j >= best) continue;
        for (let i = -far; i <= far; i++) {
          const d = i * i + j * j;
          if (d < best && at(x + i, y + j) !== me) best = d;
        }
      }
      out[y * cols + x] = (Math.sqrt(best) - 0.5) * (me ? -1 : 1);
    }
  return out;
}
export function namePlate(name: string): Plate | null {
  const text = name.trim();
  if (!text || typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const rows = Math.round(TALL / STEP) + 6;
  const font = `900 ${rows - 6}px 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif`;
  ctx.font = font;
  const cols = Math.min(900, Math.ceil(ctx.measureText(text).width) + 8);
  canvas.width = cols;
  canvas.height = rows;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cols / 2, rows / 2 + 1, cols - 4);
  const { data } = ctx.getImageData(0, 0, cols, rows);
  const on = new Uint8Array(cols * rows).map((_, i) => data[i * 4 + 3] as number);
  const d = distances(on, cols, rows);
  return {
    width: cols * STEP,
    height: rows * STEP,
    step: STEP,
    cols,
    rows,
    data: d.map((v) => v * STEP),
  };
}
