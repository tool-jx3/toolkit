/**
 * 自己的地圖（規格 F31～F34、3.11）：1～2 張 PNG／JPEG／WebP；長邊超過 2400 px 時縮小後存進資產庫（core/assets）。
 * 一次放一張＝兩邊共用；兩張＝A、B 各一張（檔名有 _A／_B、after／before 等時照檔名，否則照順序）；
 * 也可以只換某一邊。這段工作登記在 pageImageSaves（匯出、存專案檔前會等它）。
 */
import { addImageFile, createAssetStore, ImageLoadError } from '@/core/assets';
import { pageImageSaves } from '@/core/storage';
import { IMAGE_MAX_SIDE, type MapImage, type Side, TOOL_ID } from './model';

export const mapAssets = createAssetStore(TOOL_ID);

export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';

const OK_TYPE = /^image\/(png|jpeg|webp)$/;
const OK_EXT = /\.(png|jpe?g|webp)$/i;
export const isMapImageFile = (f: File): boolean => OK_TYPE.test(f.type) || OK_EXT.test(f.name);

const stem = (name: string) => name.replace(/\.[^.]+$/, '').toLowerCase();
/** 檔名的最後一段是 A 的記號（a、after、now、present、現在）或 B 的記號（b、before、past、過去） */
const MARK_A = /(^|[_\-\s.(（])(a|after|now|present|現在|現代)[)）]?$/i;
const MARK_B = /(^|[_\-\s.(（])(b|before|past|過去|從前)[)）]?$/i;

/** 兩張圖的順序：檔名有記號時照記號（第一張是 B 或第二張是 A 時對調），否則照選的順序 */
export function orderForSides<T extends { name: string }>(pair: readonly [T, T]): [T, T] {
  const [x, y] = pair;
  if (MARK_B.test(stem(x.name)) || MARK_A.test(stem(y.name))) return [y, x];
  return [x, y];
}

export interface AddResult {
  /** 放上的圖（A、B）；只換一邊時另一邊是 undefined */
  images: [MapImage | undefined, MapImage | undefined];
  failed: string[];
  /** 選太多張時是選了幾張（沒有超過時是 0） */
  tooMany: number;
  notPersisted: boolean;
}

async function store(file: File): Promise<{ ref: MapImage; persisted: boolean }> {
  const r = await addImageFile(mapAssets, file, { maxSide: IMAGE_MAX_SIDE });
  return { ref: r.ref, persisted: r.persisted };
}

/**
 * 讀圖存進資產庫（不寫進題目；寫進題目由 apply 做，回傳它的結果）。
 * target：'both'＝一張共用、兩張各一；Side＝只換那一邊（只用第一張）。
 */
export function loadMapImages<R>(
  files: readonly File[],
  target: 'both' | Side,
  apply: (r: AddResult) => R,
): Promise<R> {
  return pageImageSaves().track(loadNow(files, target, apply));
}

async function loadNow<R>(
  files: readonly File[],
  target: 'both' | Side,
  apply: (r: AddResult) => R,
): Promise<R> {
  const usable = files.filter(isMapImageFile);
  const failed = files.filter((f) => !isMapImageFile(f)).map((f) => f.name);
  const take = target === 'both' ? usable.slice(0, 2) : usable.slice(0, 1);
  const tooMany = usable.length > take.length ? usable.length : 0;
  const ordered = take.length === 2 ? orderForSides([take[0], take[1]]) : take;
  const loaded: MapImage[] = [];
  let notPersisted = false;
  for (const f of ordered) {
    try {
      const r = await store(f);
      loaded.push(r.ref);
      if (!r.persisted) notPersisted = true;
    } catch (e) {
      failed.push(e instanceof ImageLoadError ? e.fileName || f.name : f.name);
    }
  }
  let images: AddResult['images'] = [undefined, undefined];
  if (target === 'both') {
    if (loaded.length === 2) images = [loaded[0], loaded[1]];
    else if (loaded.length === 1) images = [loaded[0], loaded[0]];
  } else if (loaded.length) {
    images = target === 0 ? [loaded[0], undefined] : [undefined, loaded[0]];
  }
  return apply({ images, failed, tooMany, notPersisted });
}
