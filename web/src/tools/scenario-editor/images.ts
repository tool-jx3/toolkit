/**
 * 圖片檔的讀入（F150、F165、F213）。
 */
import { pickFiles, readAsDataUrl } from '@/core/files';
import { pageImageSaves } from '@/core/storage';
import { IMAGE_MAX_SIDE } from './model/image';

export interface ReadImage {
  /** data URL */
  data: string;
  /** 長寬比（高 ÷ 寬）；讀不出尺寸時 0 */
  ar: number;
}

/** 縮小後的尺寸：長邊超過 max 時等比縮到 max（四捨五入） */
export function fitSide(w: number, h: number, max = IMAGE_MAX_SIDE): { w: number; h: number } {
  if (Math.max(w, h) <= max) return { w, h };
  const r = max / Math.max(w, h);
  return { w: Math.round(w * r), h: Math.round(h * r) };
}

/** 存成 PNG 的格式（其他存成 JPEG） */
export const keepsPng = (type: string): boolean => /png|gif|webp|svg/i.test(type);

function decode(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = url;
  });
}

/**
 * 讀圖片檔：長邊超過 1600 px 時縮小；PNG、GIF、WebP、SVG 存成 PNG，其他存成 JPEG（品質 0.85）；
 * 無法轉換的格式照原檔、長寬比未知。
 * （以 <img> 畫進畫布，縮小的畫質與舊版相同。）
 */
export async function readImageFile(file: File): Promise<ReadImage> {
  const raw = await readAsDataUrl(file);
  const im = await decode(raw);
  if (!im?.naturalWidth) return { data: raw, ar: 0 };
  const ar = im.naturalHeight / im.naturalWidth;
  const { w, h } = fitSide(im.naturalWidth, im.naturalHeight);
  try {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return { data: raw, ar };
    ctx.drawImage(im, 0, 0, w, h);
    return { data: c.toDataURL(keepsPng(file.type) ? 'image/png' : 'image/jpeg', 0.85), ar };
  } catch {
    return { data: raw, ar };
  }
}

let given: File | null = null;

/** 用「我的圖」裡的圖做一件本來要選檔的事：`fn` 裡的 pickImage、pickRawImage 直接拿到這張圖，不開選檔視窗 */
export async function withImage(file: File, fn: () => Promise<unknown>): Promise<void> {
  given = file;
  try {
    await fn();
  } finally {
    given = null;
  }
}

/**
 * 選一張圖片（取消時 null）。選好之後讀圖、縮小的這段登記在 pageImageSaves（存檔前會等它；2026-12-10）：
 * 呼叫的人拿到圖之後同步寫進內容，所以登記到下一輪（setTimeout 0）才結束，存檔不會插在讀好和寫進去之間。
 */
export async function pickImage(): Promise<ReadImage | null> {
  const file = given ?? (await pickFiles({ accept: 'image/*' }))[0];
  given = null;
  if (!file) return null;
  const read = readImageFile(file);
  void pageImageSaves().track(
    read.then((img) => new Promise<ReadImage>((done) => setTimeout(() => done(img), 0))),
  );
  return read;
}

/** 背景圖：不縮小（大小交給呼叫端確認） */
export async function pickRawImage(): Promise<File | null> {
  const file = given ?? (await pickFiles({ accept: 'image/*' }))[0];
  given = null;
  return file ?? null;
}

/** 背景圖超過 2.5 MB 時先確認（1 MB＝10⁶；2026-12-10 以前 2.5 × 1024²） */
export const BG_WARN_BYTES = 2_500_000;
