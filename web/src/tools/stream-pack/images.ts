/**
 * 自己的圖（背景圖、名單的頭像）：縮到上限後存進圖片庫（@/core/assets），資料裡只記 id。
 * 預覽用物件網址；離線包與 PNG 用 data URL（單檔 HTML 不能指到別的檔）。
 */
import { useEffect, useMemo, useState } from 'react';
import { type AssetImageRef, addImageFile, createAssetStore, ImageLoadError } from '@/core/assets';
import { pickFiles, readAsDataUrl } from '@/core/files';
import { pageImageSaves } from '@/core/storage';
import { TOOL_ID } from './model';

export const packAssets = createAssetStore(TOOL_ID);
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/avif';

export type StoreResult =
  | { ok: true; ref: AssetImageRef; persisted: boolean }
  | { ok: false; name: string };

/** 存一張圖、把結果交給 apply（整段登記起來，匯出與存專案檔前會等它） */
export function storeImage(
  file: File,
  maxSide: number,
  apply: (r: StoreResult) => void,
): Promise<void> {
  const work = async () => {
    try {
      const r = await addImageFile(packAssets, file, { maxSide });
      apply({ ok: true, ref: r.ref, persisted: r.persisted });
    } catch (e) {
      apply({ ok: false, name: e instanceof ImageLoadError ? e.fileName || file.name : file.name });
    }
  };
  return pageImageSaves().track(work());
}

/** 按鈕選一張圖 */
export async function chooseImage(maxSide: number, apply: (r: StoreResult) => void): Promise<void> {
  const [file] = await pickFiles({ accept: IMAGE_ACCEPT });
  if (file) await storeImage(file, maxSide, apply);
}

/** 預覽用：id → 物件網址（讀好才有）；missing 是讀不到的 id */
export function useImageUrls(ids: readonly string[]): {
  urlOf: (id: string) => string | undefined;
  missing: boolean;
} {
  const key = [...new Set(ids)].sort().join(',');
  const [state, setState] = useState<{ urls: ReadonlyMap<string, string>; missing: boolean }>({
    urls: new Map(),
    missing: false,
  });
  useEffect(() => {
    let alive = true;
    const list = key ? key.split(',') : [];
    void Promise.all(
      list.map(async (id) => [id, await packAssets.url(id).catch(() => undefined)] as const),
    ).then((found) => {
      if (!alive) return;
      setState({
        urls: new Map(found.filter((x): x is [string, string] => !!x[1])),
        missing: found.some((x) => !x[1]),
      });
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return useMemo(
    () => ({ urlOf: (id: string) => state.urls.get(id), missing: state.missing }),
    [state],
  );
}

/** 匯出用：id → data URL（讀不到的不在裡面） */
export async function imageDataUrls(ids: readonly string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const id of new Set(ids)) {
    const blob = await packAssets.get(id);
    if (blob) out.set(id, await readAsDataUrl(blob));
  }
  return out;
}
