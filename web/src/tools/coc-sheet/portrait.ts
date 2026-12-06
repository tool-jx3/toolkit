/**
 * 頭像：資產庫的原圖依裁切範圍畫成頭像框比例的圖（最寬 640 px），給預覽、列印、PNG 用的物件網址。
 */
import { useEffect, useState } from 'react';
import { useAssetBitmap } from '@/core/assets';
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

/** 裁好的頭像（物件網址；沒有頭像、圖片讀不到時 null） */
export function usePortraitUrl(portrait: Portrait | null): string | null {
  const bitmap = useAssetBitmap(assets, portrait?.assetId ?? null);
  const [url, setUrl] = useState<string | null>(null);
  const crop = portrait?.crop;
  const key = crop ? `${crop.x},${crop.y},${crop.width},${crop.height}` : '';
  // biome-ignore lint/correctness/useExhaustiveDependencies: 裁切範圍以 key 比較
  useEffect(() => {
    if (!bitmap || !crop) {
      setUrl(null);
      return;
    }
    let alive = true;
    let made: string | null = null;
    const { width, height } = portraitSize(crop);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
    canvasToBlob(canvas, 'image/png')
      .then((blob) => {
        if (!alive) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch(() => alive && setUrl(null));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [bitmap, key]);
  return url;
}
