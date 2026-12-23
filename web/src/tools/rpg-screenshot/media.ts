/**
 * 圖片的載入（F01～F04、F13、F31）：選檔、拖放、貼上都走這裡——只用第一張圖片 → 放進資產庫（原檔）→ 解碼確認 → 換上。
 * 同一批檔案的問題整理成一則通知（不是圖片、讀不到、第二張以後沒有用、存不進瀏覽器）。
 * 範例圖是共用的示意場景（本站自己畫的 SVG）畫成 960 × 540 的 PNG。
 */
import { useEffect, useState } from 'react';
import { splitImageFiles } from '@/core/assets';
import { canvasToBlob, loadImage, makeCanvas } from '@/core/image';
import { pageImageSaves } from '@/core/storage';
import { STAGE_SCENE_SVG } from '@/ui';
import type { ImageRef } from './model';
import { assets, setBackground, setCastImage, setFace } from './store';
import { S } from './strings';

export interface BatchNotice {
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
}

/** 讀一張圖放進資產庫並解碼；失敗時回傳原因 */
async function storeImage(
  file: Blob,
  name: string,
): Promise<{ ok: true; ref: ImageRef; persisted: boolean } | { ok: false; reason: string }> {
  let added: { id: string; persisted: boolean };
  try {
    added = await assets.add(file);
  } catch {
    return { ok: false, reason: S.readError(name) };
  }
  let bitmap: ImageBitmap | undefined;
  try {
    bitmap = await assets.bitmap(added.id);
  } catch {
    bitmap = undefined;
  }
  if (!bitmap?.width || !bitmap.height) {
    await assets.remove(added.id).catch(() => undefined);
    return { ok: false, reason: S.decodeError(name) };
  }
  return {
    ok: true,
    ref: { id: added.id, name, width: bitmap.width, height: bitmap.height },
    persisted: added.persisted,
  };
}

/** 貼上的圖（瀏覽器給的檔名是空的或 image.png）的名稱 */
const displayName = (f: File) => (!f.name || f.name === 'image.png' ? S.pastedName : f.name);

/** 選檔、拖放、貼上：用第一張圖片；回傳要顯示的通知（沒有要說的時 null） */
async function loadFiles(
  files: readonly File[],
  apply: (ref: ImageRef) => void,
  failedTitle: string,
  appliedTitle: (name: string) => string,
): Promise<BatchNotice | null> {
  if (!files.length) return null;
  const notes: string[] = [];
  const { images, others } = await splitImageFiles(files);
  const first = images[0];
  for (const f of others) notes.push(S.notImage(f.name));
  const extra = images.slice(1);
  if (extra.length) notes.push(S.onlyFirst(extra.map((f) => f.name).join('」「')));
  if (!first) return { title: failedTitle, description: notes.join('；'), tone: 'danger' };
  const name = displayName(first);
  const r = await storeImage(first, name);
  if (!r.ok)
    return { title: failedTitle, description: [r.reason, ...notes].join('；'), tone: 'danger' };
  apply(r.ref);
  if (!r.persisted) notes.push(S.imageNotSaved);
  if (!notes.length) return null;
  return { title: appliedTitle(name), description: notes.join('；'), tone: 'warning' };
}

/* 存圖、換上的這段登記在 pageImageSaves：匯出、複製、存專案檔前會等它（2026-12-10） */
export const loadBackgroundFiles = (files: readonly File[]) =>
  pageImageSaves().track(loadFiles(files, setBackground, S.bgFailed, S.bgApplied));

export const loadFaceFiles = (files: readonly File[]) =>
  pageImageSaves().track(loadFiles(files, setFace, S.faceFailed, S.faceApplied));

export const loadCastFiles = (id: string, files: readonly File[]) =>
  pageImageSaves().track(
    loadFiles(files, (ref) => setCastImage(id, ref), S.castFailed, S.castApplied),
  );

/**
 * 範例圖：示意場景畫成 960 × 540 的 PNG，當背景圖。畫圖、存圖、換上的這段登記在 pageImageSaves
 * （按下之後馬上匯出、複製、存專案檔時等它；2026-12-10，第三批）。
 */
export function loadSampleBackground(): Promise<BatchNotice | null> {
  return pageImageSaves().track(loadSampleBackgroundNow());
}

async function loadSampleBackgroundNow(): Promise<BatchNotice | null> {
  try {
    const svg = STAGE_SCENE_SVG.replace('<svg ', '<svg width="960" height="540" ');
    const bmp = await loadImage(new Blob([svg], { type: 'image/svg+xml' }));
    const c = makeCanvas(960, 540);
    const ctx = c.getContext('2d') as CanvasRenderingContext2D | null;
    if (!ctx) throw new Error('canvas');
    ctx.drawImage(bmp, 0, 0, 960, 540);
    const blob = await canvasToBlob(c, 'image/png');
    const r = await storeImage(blob, S.sampleName);
    if (!r.ok) return { title: S.bgFailed, description: r.reason, tone: 'danger' };
    setBackground(r.ref);
    return r.persisted
      ? null
      : { title: S.bgApplied(S.sampleName), description: S.imageNotSaved, tone: 'warning' };
  } catch {
    return { title: S.bgFailed, description: S.sampleFailed, tone: 'danger' };
  }
}

/* ---------- 畫圖用的 <img> ---------- */

/**
 * 像素化從 <img> 取樣（不是 ImageBitmap）：瀏覽器畫布縮小 <img> 與 ImageBitmap 的取樣方式不同（Chromium 實測，
 * 1200 × 900 縮成 136 × 104 有 2 萬多個值不同），原作畫的是 <img>，照做才會逐像素相同。依資產 id 快取。
 */
const elements = new Map<string, Promise<HTMLImageElement | null>>();

export function assetElement(id: string): Promise<HTMLImageElement | null> {
  let p = elements.get(id);
  if (!p) {
    p = (async () => {
      const url = await assets.url(id).catch(() => undefined);
      if (!url) return null;
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
      } catch {
        return null;
      }
      return img.naturalWidth > 0 ? img : null;
    })();
    const mine = p;
    void mine.then((v) => {
      if (!v && elements.get(id) === mine) elements.delete(id);
    });
    elements.set(id, p);
  }
  return p;
}

/** 資產的 <img>（還沒載好、沒有 id、讀不到時 null） */
export function useAssetElement(id: string | null | undefined): HTMLImageElement | null {
  const [state, setState] = useState<{ id: string | null; img: HTMLImageElement | null }>({
    id: null,
    img: null,
  });
  useEffect(() => {
    let alive = true;
    if (!id) {
      setState({ id: null, img: null });
      return;
    }
    void assetElement(id).then((img) => {
      if (alive) setState({ id, img });
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return state.id === id ? state.img : null;
}

/** 立繪用的 <img>：都載好的放在表裡；讀不到的 id 交給 onMissing */
export function useCastElements(
  ids: readonly string[],
  onMissing: (id: string) => void,
): ReadonlyMap<string, HTMLImageElement> {
  const [map, setMap] = useState<ReadonlyMap<string, HTMLImageElement>>(() => new Map());
  const key = ids.join('\n');
  // biome-ignore lint/correctness/useExhaustiveDependencies: onMissing 是固定的函式，ids 用 key 比
  useEffect(() => {
    let alive = true;
    const list = key ? key.split('\n') : [];
    void Promise.all(list.map(async (id) => [id, await assetElement(id)] as const)).then((all) => {
      if (!alive) return;
      setMap(new Map(all.flatMap(([id, img]) => (img ? [[id, img] as const] : []))));
      for (const [id, img] of all) if (!img) onMissing(id);
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return map;
}
