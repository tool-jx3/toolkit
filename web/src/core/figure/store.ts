/** 範例的圖放進工具的資產庫（和使用者自己選檔時同一段程式） */
import { type AssetImageRef, type AssetStore, addImageFile } from '@/core/assets';
import { pageImageSaves } from '@/core/storage';

/** 依順序回傳圖片的紀錄；登記在 `pageImageSaves`，匯出、存專案檔前會等它 */
export const storeSampleImages = (
  assets: AssetStore,
  files: readonly Promise<File>[],
  maxSide?: number,
): Promise<AssetImageRef[]> =>
  pageImageSaves().track(
    Promise.all(files.map(async (f) => (await addImageFile(assets, await f, { maxSide })).ref)),
  );
