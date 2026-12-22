/** 讀圖與畫字（要用到 canvas 的部分）：圖檔 → 縮小的灰階照片、文字 → 像素字的格子 */
import { bundledFontStack, loadBundledFont } from '@/core/fonts/bundled';
import { makeCanvas } from '@/core/image';
import { graphemes } from './letters';
import type { Photo } from './model';
import { PICTURE_MAX } from './nonogram';
import { GLYPH, grayOf, PHOTO_MAX, pixelLines } from './picture';

export function photoFromImage(
  image: CanvasImageSource,
  width: number,
  height: number,
  name: string,
): Photo {
  const k = Math.min(1, PHOTO_MAX / Math.max(width, height));
  const w = Math.max(1, Math.round(width * k));
  const h = Math.max(1, Math.round(height * k));
  const ctx = makeCanvas(w, h).getContext('2d') as CanvasRenderingContext2D;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, w, h);
  return grayOf(ctx.getImageData(0, 0, w, h).data, w, h, name);
}

export type PixelTextResult =
  | { ok: true; cols: number; rows: number; bits: string }
  | { ok: false; reason: 'empty' | 'long' | 'font' };

/** 一個像素畫成幾 px（取中間那一點，避開邊緣的反鋸齒） */
const ZOOM = 8;

/** 文字 → 格子：俐方體 11 號（一個中文字 11 格，字身含字距 12 格），上下左右留一格 */
export async function pixelText(text: string): Promise<PixelTextResult> {
  const lines = pixelLines(text);
  if (!lines.some((l) => l.trim())) return { ok: false, reason: 'empty' };
  if (lines.length > 3) return { ok: false, reason: 'long' };
  if (!(await loadBundledFont('cubic-11'))) return { ok: false, reason: 'font' };
  const wide = 3 * GLYPH + 4;
  const tall = lines.length * (GLYPH + 1) + 6;
  const ctx = makeCanvas(wide * ZOOM, tall * ZOOM).getContext('2d', {
    willReadFrequently: true,
  }) as CanvasRenderingContext2D;
  ctx.font = `${GLYPH * ZOOM}px ${bundledFontStack('cubic-11')}`;
  ctx.textBaseline = 'alphabetic';
  const widths = lines.map((line) =>
    graphemes(line).map((ch) => Math.max(1, Math.round(ctx.measureText(ch).width / ZOOM))),
  );
  const totals = widths.map((w) => w.reduce((a, b) => a + b, 0));
  const most = Math.max(...totals);
  lines.forEach((line, i) => {
    let x = 1 + Math.floor((most - totals[i]) / 2);
    graphemes(line).forEach((ch, j) => {
      ctx.fillText(ch, x * ZOOM, (GLYPH + i * (GLYPH + 1)) * ZOOM);
      x += widths[i][j];
    });
  });
  const px = ctx.getImageData(0, 0, wide * ZOOM, tall * ZOOM).data;
  const on = (c: number, r: number) =>
    px[((r * ZOOM + ZOOM / 2) * wide * ZOOM + c * ZOOM + ZOOM / 2) * 4 + 3] > 127;
  let [x0, y0, x1, y1] = [wide, tall, -1, -1];
  for (let r = 0; r < tall; r++)
    for (let c = 0; c < wide; c++)
      if (on(c, r)) {
        x0 = Math.min(x0, c);
        x1 = Math.max(x1, c);
        y0 = Math.min(y0, r);
        y1 = Math.max(y1, r);
      }
  if (x1 < 0) return { ok: false, reason: 'empty' };
  const cols = Math.max(5, x1 - x0 + 3);
  const rows = Math.max(5, y1 - y0 + 3);
  if (cols > PICTURE_MAX || rows > PICTURE_MAX) return { ok: false, reason: 'long' };
  let bits = '';
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const [x, y] = [x0 - 1 + c, y0 - 1 + r];
      bits += x >= 0 && y >= 0 && x < wide && y < tall && on(x, y) ? '1' : '0';
    }
  return { ok: true, cols, rows, bits };
}
