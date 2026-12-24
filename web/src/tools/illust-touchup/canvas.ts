/** 畫布的小工具 */
import { makeCanvas } from '@/core/image';

export type Canvas = HTMLCanvasElement;
export const sheet = (w: number, h: number): Canvas =>
  makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) as Canvas;
export const ctxOf = (c: Canvas, read = false): CanvasRenderingContext2D => {
  const g = c.getContext('2d', { willReadFrequently: read });
  if (!g) throw new Error('這個瀏覽器沒辦法建立畫布（圖可能太大）。');
  return g;
};
export const putPixels = (
  c: Canvas,
  rgba: Uint8ClampedArray<ArrayBuffer>,
  w: number,
  h: number,
): Canvas => {
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  ctxOf(c).putImageData(new ImageData(rgba, w, h), 0, 0);
  return c;
};
/** 等比縮到長邊不超過 side（本來就小的原樣回傳） */
export function shrinkTo(c: Canvas, side: number): Canvas {
  const k = side / Math.max(c.width, c.height);
  if (k >= 1) return c;
  const out = sheet(c.width * k, c.height * k);
  const g = ctxOf(out);
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, 0, 0, out.width, out.height);
  return out;
}
