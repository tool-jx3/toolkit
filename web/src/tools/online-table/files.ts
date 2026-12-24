/** 圖與音檔：存在這個瀏覽器的資產庫，畫面用網址顯示；還沒收到的先跟開房的人要 */
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { addImageFile, createAssetStore } from '@/core/assets';
import { MAX_FILE } from '@/core/peer';
import { mapUrl } from './maps';
import { TOOL_ID } from './model';

export const assets = createAssetStore(TOOL_ID);

/** 收到新檔案時加一，等圖的元件跟著再找一次 */
const useArrivals = create<{ n: Record<string, number> }>(() => ({ n: {} }));
export const arrived = (id: string): void =>
  useArrivals.setState((s) => ({ n: { ...s.n, [id]: (s.n[id] ?? 0) + 1 } }));

let ask: (ids: string[]) => void = () => {};
let batch: string[] = [];
export const setAsker = (fn: (ids: string[]) => void): void => {
  ask = fn;
};
function want(id: string): void {
  if (batch.includes(id)) return;
  batch.push(id);
  if (batch.length === 1)
    setTimeout(() => {
      const ids = batch;
      batch = [];
      ask(ids);
    }, 30);
}
/** 斷線重連後：畫面上還沒有的圖再要一次 */
export const askAgain = (): void =>
  useArrivals.setState((s) => ({ n: { ...s.n, '*': (s.n['*'] ?? 0) + 1 } }));

/** 一張圖（或音檔）的網址；還沒有時是空字串 */
export function useFileUrl(ref: string): string {
  const id = ref.startsWith('a:') ? ref.slice(2) : '';
  const n = useArrivals((s) => (id ? `${s.n[id] ?? 0}/${s.n['*'] ?? 0}` : ''));
  const [url, setUrl] = useState<{ ref: string; url: string }>({ ref: '', url: '' });
  // biome-ignore lint/correctness/useExhaustiveDependencies: 收到新檔案（n 變了）時要再找一次
  useEffect(() => {
    let live = true;
    const done = (v: string) => {
      if (live) setUrl({ ref, url: v });
    };
    if (id)
      void assets.url(id).then((v) => {
        if (v) done(v);
        else want(id);
      });
    else if (ref.startsWith('map:')) void mapUrl(ref).then(done);
    return () => {
      live = false;
    };
  }, [ref, id, n]);
  return url.ref === ref ? url.url : '';
}

/** 放進一張圖（太大先縮小），回傳 `a:<代號>` */
export async function addPicture(file: Blob, maxSide = 1400): Promise<string> {
  const { ref } = await addImageFile(assets, file, { maxSide });
  return `a:${ref.id}`;
}
export async function addSound(file: File): Promise<string> {
  if (file.size > MAX_FILE) throw new Error('音檔太大了，請用 24 MB 以下的');
  if (!/^audio\//.test(file.type)) throw new Error('請選音檔（MP3、OGG、M4A、WAV）');
  const { id } = await assets.add(file);
  return `a:${id}`;
}
