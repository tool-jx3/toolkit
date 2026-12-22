/**
 * 背景圖存進這個工具自己的資產庫（IndexedDB），地圖裡只記 id。
 * 太大的圖先縮到長邊 IMAGE_MAX_SIDE；還在讀的時候按匯出、存檔會等它讀完。
 */
import { type AddedImage, addImageFile, createAssetStore } from '@/core/assets';
import { pageImageSaves } from '@/core/storage';
import { IMAGE_MAX_SIDE, TOOL_ID } from './model';

const TYPES = ['png', 'jpeg', 'webp'];
/** 選檔案時收的格式（有些系統只認副檔名） */
export const IMAGE_ACCEPT = [
  ...TYPES.map((t) => `image/${t}`),
  '.jpg',
  ...TYPES.map((t) => `.${t}`),
].join();

export const assets = createAssetStore(TOOL_ID);

/** 讀好一張之後交給 put（放進地圖） */
export async function loadBackdrop(file: File, put: (img: AddedImage) => void): Promise<void> {
  const reading = async () => put(await addImageFile(assets, file, { maxSide: IMAGE_MAX_SIDE }));
  await pageImageSaves().track(reading());
}
