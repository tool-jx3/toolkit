/**
 * 效果用的圖（2026-12-05）：資產庫的圖 → 畫面大小的像素（裁切填滿、置中）。預覽與匯出共用。
 * 縮放交給瀏覽器的 canvas（平滑），所以有圖的時候各瀏覽器匯出的像素可能差一點點。
 */
import { coverScale, makeCanvas } from '@/core/image';
import type { PixelSource } from './fxlayer';
import { assets } from './previewStore';

/** 資產庫的圖 → 畫面大小的像素（裁切填滿、置中）；讀不到時 null */
export async function loadEffectImage(
  id: string,
  width: number,
  height: number,
): Promise<PixelSource | null> {
  const bmp = await assets.bitmap(id).catch(() => undefined);
  if (!bmp) return null;
  const c = makeCanvas(width, height);
  const ctx = c.getContext('2d', { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) return null;
  const s = coverScale({ width: bmp.width, height: bmp.height }, width, height);
  const w = bmp.width * s;
  const h = bmp.height * s;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, (width - w) / 2, (height - h) / 2, w, h);
  const data = ctx.getImageData(0, 0, width, height).data;
  return { width, height, data };
}
