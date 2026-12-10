/**
 * 頭像：資產庫的原圖依裁切範圍畫成頭像框比例的圖（最寬 640 px），給預覽、列印、PNG 用的物件網址。
 * 列印與匯出 PNG 畫的是預覽的頁面，頭像的網址在換圖、改範圍之後才非同步做好：輸出前用 previewPortraitReady
 * 等預覽換上這張角色卡的頭像（2026-12-09，規格 D 項「套用後馬上輸出」）。
 */
import { useEffect, useLayoutEffect, useState } from 'react';
import { canvasToBlob, type Rect } from '@/core/image';
import { PORTRAIT_ASPECT, type Portrait } from './model';
import { assets } from './store';

/** 頭像圖的最大寬度（px；A4 上約 36 mm 寬，約 450 dpi） */
export const PORTRAIT_MAX_WIDTH = 640;

/** 裁切後的輸出尺寸（寬 ≤ 640，比例固定 13：16） */
export function portraitSize(crop: Rect): { width: number; height: number } {
  const width = Math.max(1, Math.min(PORTRAIT_MAX_WIDTH, Math.round(crop.width)));
  return { width, height: Math.max(1, Math.round(width / PORTRAIT_ASPECT)) };
}

/** PNG 嵌入角色卡時的頭像寬度上限（px；2026-12-05） */
export const EMBED_PORTRAIT_WIDTH = 320;

/**
 * 嵌進 PNG 的頭像（規格 3.13）：裁好的範圍縮到寬最多 320 px，存成 WebP（品質 0.85；瀏覽器不能存 WebP 時是 PNG）。
 * 沒有頭像、讀不到時 null。
 */
export async function portraitForEmbed(
  portrait: Portrait | null,
): Promise<{ type: string; bytes: Uint8Array } | null> {
  if (!portrait) return null;
  const bitmap = await assets.bitmap(portrait.assetId);
  if (!bitmap) return null;
  const { crop } = portrait;
  const width = Math.max(1, Math.min(EMBED_PORTRAIT_WIDTH, Math.round(crop.width)));
  const height = Math.max(1, Math.round(width / PORTRAIT_ASPECT));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  const blob = await canvasToBlob(canvas, 'image/webp', 0.85);
  return { type: blob.type || 'image/png', bytes: new Uint8Array(await blob.arrayBuffer()) };
}

/** 頭像的識別（資產 id＋裁切範圍；沒有頭像是空字串） */
export function portraitKey(portrait: Portrait | null): string {
  if (!portrait) return '';
  const c = portrait.crop;
  return `${portrait.assetId}|${c.x},${c.y},${c.width},${c.height}`;
}

/*
 * 預覽現在顯示的頭像（portraitKey；圖片讀不到、畫不出來時也是那張的 key＝「已經跟上，只是沒有圖」）。
 * null＝沒有預覽（不必等）。usePortraitUrl(…, true) 在畫面換好之後寫進來。
 */
let previewShown: string | null = null;
const previewListeners = new Set<() => void>();
function setPreviewShown(key: string | null): void {
  previewShown = key;
  for (const f of [...previewListeners]) f();
}

/** 預覽的頭像最多等多久（毫秒；正常不會等到，只是保險） */
const PREVIEW_WAIT_MS = 10_000;

/** 預覽已經換上這個頭像了嗎（沒有預覽時也算；同步的檢查，要不要顯示「準備中」用） */
export function previewPortraitShown(portrait: Portrait | null): boolean {
  return previewShown === null || previewShown === portraitKey(portrait);
}

/**
 * 等預覽換上這個頭像（列印、匯出 PNG 前；2026-12-09）。已經是這張、沒有預覽時馬上結束。
 * 回傳 false＝等了 PREVIEW_WAIT_MS 還沒換上（照常輸出，呼叫的人提示頭像可能是舊的）。
 */
export async function previewPortraitReady(portrait: Portrait | null): Promise<boolean> {
  if (previewPortraitShown(portrait)) return true;
  return new Promise<boolean>((resolve) => {
    const finish = (ok: boolean) => {
      window.clearTimeout(timer);
      previewListeners.delete(check);
      resolve(ok);
    };
    const check = () => {
      if (previewPortraitShown(portrait)) finish(true);
    };
    const timer = window.setTimeout(() => finish(false), PREVIEW_WAIT_MS);
    previewListeners.add(check);
  });
}

/**
 * 裁好的頭像（物件網址；沒有頭像、圖片讀不到時 null）。preview＝這是預覽頁面上的那一份
 * （畫面換好之後記下來，previewPortraitReady 用）。
 */
export function usePortraitUrl(portrait: Portrait | null, preview = false): string | null {
  const [shown, setShown] = useState<{ key: string; url: string | null }>({ key: '', url: null });
  const key = portraitKey(portrait);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 頭像以 key（資產 id＋範圍）比較
  useEffect(() => {
    if (!portrait) {
      setShown({ key: '', url: null });
      return;
    }
    let alive = true;
    let made: string | null = null;
    const { assetId, crop } = portrait;
    const hit = assets.peekBitmap(assetId);
    /* 換了一張還沒讀進來的圖：先不顯示（同以前），讀好再換上 */
    if (!hit) setShown((s) => (s.url === null && s.key === '' ? s : { key: '', url: null }));
    const fail = () => {
      if (alive) setShown({ key, url: null });
    };
    void (async () => {
      const bitmap = hit ?? (await assets.bitmap(assetId).catch(() => undefined));
      if (!alive) return;
      if (!bitmap) return fail();
      const { width, height } = portraitSize(crop);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return fail();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
      const blob = await canvasToBlob(canvas, 'image/png');
      if (!alive) return;
      made = URL.createObjectURL(blob);
      setShown({ key, url: made });
    })().catch(fail);
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [key]);
  /* 預覽：畫面換好之後（同一次 commit 裡）記下現在顯示的是哪一張；卸載時說「沒有預覽」 */
  useLayoutEffect(() => {
    if (preview) setPreviewShown(shown.key);
  }, [preview, shown.key]);
  useLayoutEffect(() => {
    if (!preview) return;
    return () => setPreviewShown(null);
  }, [preview]);
  return shown.url;
}
