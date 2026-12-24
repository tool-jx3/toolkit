/**
 * 自己的圖：圖存在資產庫（IndexedDB），地圖上只存 id。畫的時候要同步拿得到，所以先用 `loadImages` 讀好；
 * 還沒讀好（或讀不到）時畫一個虛線框，不會整張地圖畫不出來。
 */
import { createAssetStore, loadAssetBitmaps } from '@/core/assets';
import { imageBox, type MapImage, type WorldDoc } from '../model/types';

export const assets = createAssetStore('world-map');

/** 讀好這張地圖用到的圖（匯出前、開頁、換了地圖之後）；都讀過時馬上結束 */
export async function loadImages(doc: Pick<WorldDoc, 'images'>): Promise<void> {
  const wait = doc.images.filter((v) => !assets.peekBitmap(v.id)).map((v) => v.id);
  if (!wait.length) return;
  const got = await loadAssetBitmaps(assets, wait);
  if (got.size) for (const fn of listeners) fn();
}
const listeners = new Set<() => void>();
/** 有圖讀好了（畫布、小地圖重畫） */
export function onImages(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** 畫在原點（圖的中央） */
export function drawOwnImage(
  ctx: CanvasRenderingContext2D,
  size: number,
  id: string,
  images: readonly MapImage[],
): void {
  const info = images.find((v) => v.id === id) ?? { width: 1, height: 1 };
  const { w, h } = imageBox(size, info);
  const bitmap = assets.peekBitmap(id);
  if (bitmap) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);
    return;
  }
  ctx.save();
  ctx.globalAlpha *= 0.6;
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}
