import { hasVisiblePixels } from '../model/sheet';
import type { Rect } from '../model/types';

/** 這張圖的某一塊有沒有看得到的像素（不太大的圖整張讀一次，太大的圖一段一段讀） */
export function visibility(bitmap: ImageBitmap): (r: Rect) => boolean {
  const { width, height } = bitmap;
  if (width * height <= 16_777_216) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return () => true;
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, width, height).data;
    c.width = 1;
    c.height = 1;
    return (r) => hasVisiblePixels(data, width, r);
  }
  return (r) => {
    const [x, y, w, h] = r;
    const rows = Math.max(1, Math.floor(1_000_000 / w));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = Math.min(rows, h);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return true;
    for (let y0 = 0; y0 < h; y0 += rows) {
      const bh = Math.min(rows, h - y0);
      ctx.clearRect(0, 0, w, c.height);
      ctx.drawImage(bitmap, x, y + y0, w, bh, 0, 0, w, bh);
      if (hasVisiblePixels(ctx.getImageData(0, 0, w, bh).data, w, [0, 0, w, bh])) return true;
    }
    return false;
  };
}
