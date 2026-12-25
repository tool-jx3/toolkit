/** 圖片：自己放的在資產庫；範例的人物要用時現畫，風景與物品是素材庫的 */
import { useEffect, useMemo, useState } from 'react';
import { createAssetStore, useAssetBitmaps } from '@/core/assets';
import { loadSample, type SampleSpec } from '@/core/figure/sample';
import { readAsDataUrl } from '@/core/files';
import { ART, isBuiltIn, PERSON, PERSON_H, PERSON_W, TOOL_ID } from './model';

export const assets = createAssetStore(TOOL_ID);

const specOf = (id: string): SampleSpec => ({
  person: id.slice(PERSON.length),
  view: 'half',
  height: PERSON_H,
  ratio: PERSON_W / PERSON_H,
});
const isPerson = (id: string) => id.startsWith(PERSON);

const artFile = async (id: string): Promise<string> =>
  (await import('@/core/artlib/arts')).artUrl(id.slice(ART.length)) ?? '';

const drawn = new Map<string, Promise<string>>();
/** 一張圖的網址；`file` 時一律是可以寫進檔案的 data: 網址。找不到時是空字串 */
export async function imageUrl(id: string, file = false): Promise<string> {
  if (!id) return '';
  if (isPerson(id)) {
    const old = drawn.get(id);
    if (old) return old;
    const job = loadSample(specOf(id)).then((c) => c?.toDataURL('image/webp', 0.9) ?? '');
    drawn.set(id, job);
    return job;
  }
  try {
    if (id.startsWith(ART)) {
      const url = await artFile(id);
      return file && url ? await readAsDataUrl(await (await fetch(url)).blob()) : url;
    }
    if (!file) return (await assets.url(id)) ?? '';
    const blob = await assets.get(id);
    return blob ? await readAsDataUrl(blob) : '';
  } catch {
    return '';
  }
}

/** 好幾張圖的網址；全部讀好之前是 null */
export function useImageUrls(ids: readonly string[]): string[] | null {
  const key = ids.join('\n');
  const [got, setGot] = useState<{ key: string; urls: string[] } | null>(null);
  useEffect(() => {
    let alive = true;
    void Promise.all((key ? key.split('\n') : []).map((id) => imageUrl(id))).then((urls) => {
      if (alive) setGot({ key, urls });
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return got?.key === key ? got.urls : null;
}
export const useImageUrl = (id: string): string | null =>
  useImageUrls(useMemo(() => [id], [id]))?.[0] ?? null;

async function builtInBitmap(id: string): Promise<CanvasImageSource | null> {
  if (isPerson(id)) return loadSample(specOf(id));
  const url = await artFile(id);
  return url ? createImageBitmap(await (await fetch(url)).blob()) : null;
}

/** 畫布用的圖：資產庫的＋內建的 */
export function useBitmaps(ids: readonly string[]): Map<string, CanvasImageSource> {
  const own = useMemo(() => ids.filter((x) => !isBuiltIn(x)), [ids]);
  const { bitmaps } = useAssetBitmaps(assets, own);
  const rest = ids.filter(isBuiltIn).join('\n');
  const [made, setMade] = useState<ReadonlyMap<string, CanvasImageSource>>(new Map());
  useEffect(() => {
    let alive = true;
    const list = rest ? rest.split('\n') : [];
    void Promise.all(list.map((id) => builtInBitmap(id).catch(() => null))).then((got) => {
      if (!alive) return;
      const next = new Map<string, CanvasImageSource>();
      list.forEach((id, i) => {
        const b = got[i];
        if (b) next.set(id, b);
      });
      setMade(next);
    });
    return () => {
      alive = false;
    };
  }, [rest]);
  return useMemo(() => new Map([...bitmaps, ...made]), [bitmaps, made]);
}
