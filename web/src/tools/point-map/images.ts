/**
 * 背景圖：存進資產庫（IndexedDB），文件只記 id；長邊超過 3000 px 時縮小。
 * 讀圖的工作登記在 pageImageSaves，匯出、存專案檔前會等它。
 */
import { type AddedImage, addImageFile, createAssetStore } from '@/core/assets';
import { pageImageSaves } from '@/core/storage';
import { IMAGE_MAX_SIDE, TOOL_ID } from './model';

export const assets = createAssetStore(TOOL_ID);

export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';

/** 讀一張圖，讀好之後在同一段工作裡放進文件（apply） */
export function loadBackdrop(file: File, apply: (img: AddedImage) => void): Promise<void> {
  return pageImageSaves().track(
    addImageFile(assets, file, { maxSide: IMAGE_MAX_SIDE }).then(apply),
  );
}
