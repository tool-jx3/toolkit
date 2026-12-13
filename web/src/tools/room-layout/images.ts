/**
 * 圖片（規格 F25、F26、F45～F49、3.8）：資產庫、加入圖片（原樣保留，動態 PNG 不重新編碼）、
 * 背景與前景的照片（自動壓到 1 MB 以下）。
 */
import { createAssetStore } from '@/core/assets';
import { canvasToBlob, detectImageType, loadImage, resizeImage } from '@/core/image';
import { type ImageRef, TOOL_ID } from './model';

export const assets = createAssetStore(TOOL_ID);

/** 背景、前景的照片：小於這個大小（位元組）；長邊上限 */
export const PHOTO_MAX_BYTES = 1_000_000;
export const PHOTO_MAX_SIDE = 2400;
/** 加入的圖片超過這個大小時提醒（CCFOLIA 每張的上限是 5 MB；手機讀大圖吃力） */
export const IMAGE_WARN_BYTES = 1_000_000;

export class ImageReadError extends Error {
  constructor(readonly fileName: string) {
    super(fileName);
  }
}

/** 讀得懂的格式：PNG、APNG、JPEG、WebP、GIF（第一格） */
const ACCEPTED = new Set(['png', 'apng', 'jpeg', 'webp', 'gif']);
export const IMAGE_ACCEPT =
  'image/png,image/apng,image/jpeg,image/webp,image/gif,.png,.apng,.jpg,.jpeg,.webp,.gif';

async function headOf(blob: Blob): Promise<Uint8Array> {
  /* APNG 的 acTL 在第一個 IDAT 之前，前面 64 KB 就夠（文字區塊很大時再讀整個檔） */
  const head = new Uint8Array(await blob.slice(0, 65536).arrayBuffer());
  return head;
}

/** 加入一張圖：原樣存進資產庫（不縮小、不重新編碼；動態 PNG 照樣是動態的） */
export async function addRawImage(
  file: Blob,
  name = file instanceof File ? file.name : '',
): Promise<{
  ref: ImageRef;
  persisted: boolean;
}> {
  let kind: string | null;
  try {
    kind = detectImageType(await headOf(file));
    if (kind === 'png' && file.size > 65536) {
      /* 很大的 PNG：acTL 可能在 64 KB 之後（前面有很大的文字區塊） */
      kind = detectImageType(new Uint8Array(await file.arrayBuffer()));
    }
  } catch {
    throw new ImageReadError(name);
  }
  if (!kind || !ACCEPTED.has(kind)) throw new ImageReadError(name);
  let bmp: ImageBitmap;
  try {
    bmp = await loadImage(file);
  } catch {
    throw new ImageReadError(name);
  }
  const { width, height } = bmp;
  bmp.close?.();
  if (width < 1 || height < 1) throw new ImageReadError(name);
  const added = await assets.add(file);
  return {
    ref: {
      id: added.id,
      name,
      width,
      height,
      bytes: file.size,
      ...(kind === 'apng' ? { apng: true } : {}),
    },
    persisted: added.persisted,
  };
}

/**
 * 照片壓到 PHOTO_MAX_BYTES 以下：已經夠小、長邊不超過上限的 JPEG／WebP／PNG 原樣用；
 * 否則長邊縮到 2400 以內，WebP（不支援時 JPEG）品質 0.9 → 0.82 → 0.74 → 0.66 → 0.58，還是太大就再縮 0.8 倍（最多 4 次）。
 */
export async function compressPhoto(
  file: Blob,
): Promise<{ blob: Blob; width: number; height: number; compressed: boolean }> {
  const bmp = await loadImage(file);
  try {
    const kind = detectImageType(await headOf(file));
    const long = Math.max(bmp.width, bmp.height);
    if (
      file.size < PHOTO_MAX_BYTES &&
      long <= PHOTO_MAX_SIDE &&
      (kind === 'jpeg' || kind === 'webp' || kind === 'png')
    ) {
      return { blob: file, width: bmp.width, height: bmp.height, compressed: false };
    }
    let k = Math.min(1, PHOTO_MAX_SIDE / long);
    let best: { blob: Blob; width: number; height: number } | null = null;
    for (let pass = 0; pass < 5; pass++) {
      const w = Math.max(1, Math.round(bmp.width * k));
      const h = Math.max(1, Math.round(bmp.height * k));
      const canvas = resizeImage(bmp, w, h, { quality: 'smooth' });
      for (const q of [0.9, 0.82, 0.74, 0.66, 0.58]) {
        let blob = await canvasToBlob(canvas, 'image/webp', q);
        if (blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg', q);
        best = { blob, width: w, height: h };
        if (blob.size < PHOTO_MAX_BYTES) return { ...best, compressed: true };
      }
      k *= 0.8;
    }
    return { ...(best as { blob: Blob; width: number; height: number }), compressed: true };
  } finally {
    bmp.close?.();
  }
}

/** 背景、前景的照片：壓好再放進資產庫 */
export async function addPhoto(
  file: Blob,
  name = file instanceof File ? file.name : '',
): Promise<{ ref: ImageRef; persisted: boolean; compressed: boolean; originalBytes: number }> {
  let out: Awaited<ReturnType<typeof compressPhoto>>;
  try {
    out = await compressPhoto(file);
  } catch {
    throw new ImageReadError(name);
  }
  const added = await assets.add(out.blob);
  return {
    ref: { id: added.id, name, width: out.width, height: out.height, bytes: out.blob.size },
    persisted: added.persisted,
    compressed: out.compressed,
    originalBytes: file.size,
  };
}

/** 一張 PNG（挖洞的結果）存進資產庫 */
export async function addEditedPng(blob: Blob, name: string, width: number, height: number) {
  const added = await assets.add(blob);
  return {
    ref: { id: added.id, name, width, height, bytes: blob.size } satisfies ImageRef,
    persisted: added.persisted,
  };
}
