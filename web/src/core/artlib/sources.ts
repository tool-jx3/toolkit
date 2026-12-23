/** 內建圖片的載入：館藏圖下載、程式畫的景在背景算；同一張只做一次 */
import { useEffect, useMemo, useState } from 'react';
import { type DrawableImage, loadImage, makeCanvas } from '@/core/image';
import { type WorkerHandle, wrapWorker } from '@/core/worker';
import { artUrl, findArt } from './arts';
import { PLATES, parsePlate } from './photo';
import type { PlateApi } from './photo/plate.worker';

const ready = new Map<string, DrawableImage>();
const loading = new Map<string, Promise<void>>();
let worker: WorkerHandle<PlateApi> | null = null;

export const isBuiltin = (art: string): boolean => !!findArt(art) || !!parsePlate(art);
export const artLabel = (art: string): string => {
  const p = parsePlate(art);
  return p ? PLATES[p.id]![0] : (findArt(art)?.label ?? '');
};
async function fetchArt(art: string): Promise<void> {
  const url = artUrl(art);
  if (url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('內建的圖下載失敗。');
    ready.set(art, await loadImage(await r.blob()));
    return;
  }
  const p = parsePlate(art);
  if (!p) return;
  worker ??= wrapWorker<PlateApi>(
    new Worker(new URL('./photo/plate.worker.ts', import.meta.url), { type: 'module' }),
  );
  const got = await worker.api.plate(p.id, p.seed);
  if (!got) return;
  const canvas = makeCanvas(got.width, got.height);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  ctx?.putImageData(
    new ImageData(got.data as Uint8ClampedArray<ArrayBuffer>, got.width, got.height),
    0,
    0,
  );
  ready.set(art, canvas);
}
export const peekArt = (art: string): DrawableImage | undefined => ready.get(art);
export function loadArt(art: string): Promise<void> {
  if (ready.has(art) || !isBuiltin(art)) return Promise.resolve();
  let p = loading.get(art);
  if (!p) {
    p = fetchArt(art).finally(() => loading.delete(art));
    loading.set(art, p);
  }
  return p;
}
/** 用到的內建圖；讀好一張就重算一次。failed＝有讀不到的 */
export function useArts(list: readonly string[]): {
  tick: number;
  pending: number;
  failed: boolean;
} {
  const key = [...new Set(list.filter(isBuiltin))].sort().join('|');
  const [tick, setTick] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setFailed(false);
    for (const art of key ? key.split('|') : []) {
      if (ready.has(art)) continue;
      loadArt(art).then(
        () => live && setTick((n) => n + 1),
        () => live && setFailed(true),
      );
    }
    return () => {
      live = false;
    };
  }, [key]);
  return useMemo(
    () => ({
      tick,
      pending: key ? key.split('|').filter((a) => !ready.has(a)).length : 0,
      failed,
    }),
    [key, tick, failed],
  );
}
