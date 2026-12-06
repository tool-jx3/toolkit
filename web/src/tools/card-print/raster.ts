/**
 * 卡牌 PDF 的圖片來源（瀏覽器；Worker 與主執行緒都能用）：JPEG 與不透明的 RGB／灰階 PNG 照原檔；
 * 有透明的 PNG 與其他格式（WebP、GIF、AVIF、BMP）鋪在白底上重新存成 PNG（印在白紙上看起來一樣，
 * 而且可以不解碼直接放進 PDF，見 pngImage.ts）；出血的延伸邊緣從原圖切一塊，同樣鋪白底。
 */

import type { ImageSource } from './cardsPdf';
import type { Rect } from './geometry';
import { pngPassthrough } from './pngImage';

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47];

export function sniffType(bytes: Uint8Array): 'png' | 'jpg' | null {
  if (PNG_SIG.every((b, i) => bytes[i] === b)) return 'png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  return null;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 白底、不透明的畫布 */
function whiteContext(c: OffscreenCanvas | HTMLCanvasElement): Ctx {
  const ctx = c.getContext('2d', { alpha: false }) as Ctx | null;
  if (!ctx) throw new Error('no 2d context');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  return ctx;
}

function canvas(w: number, h: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

async function toPng(c: OffscreenCanvas | HTMLCanvasElement): Promise<Uint8Array> {
  const blob =
    'convertToBlob' in c
      ? await c.convertToBlob({ type: 'image/png' })
      : await new Promise<Blob>((resolve, reject) =>
          c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'),
        );
  return new Uint8Array(await blob.arrayBuffer());
}

const KEEP_BITMAPS = 3;

/** blobs：圖片 id → 原檔 */
export function blobImageSource(blobs: ReadonlyMap<string, Blob>): ImageSource {
  /* 解碼後的圖只留最近用到的幾張（一張 2048 px 的圖約 23 MB；同一張卡的切邊緊接著要用） */
  const bitmaps = new Map<string, Promise<ImageBitmap>>();
  const bitmap = (id: string) => {
    let hit = bitmaps.get(id);
    if (hit) {
      bitmaps.delete(id);
      bitmaps.set(id, hit);
      return hit;
    }
    const blob = blobs.get(id);
    if (!blob) return Promise.reject(new Error(`missing image ${id}`));
    hit = createImageBitmap(blob);
    bitmaps.set(id, hit);
    while (bitmaps.size > KEEP_BITMAPS) {
      const oldest = bitmaps.keys().next().value as string;
      void bitmaps.get(oldest)?.then((b) => b.close());
      bitmaps.delete(oldest);
    }
    return hit;
  };
  return {
    async encoded(id) {
      const blob = blobs.get(id);
      if (!blob) throw new Error(`missing image ${id}`);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const type = sniffType(bytes);
      if (type === 'jpg' || (type === 'png' && pngPassthrough(bytes))) return { bytes, type };
      const bmp = await bitmap(id);
      const c = canvas(bmp.width, bmp.height);
      whiteContext(c).drawImage(bmp, 0, 0);
      return { bytes: await toPng(c), type: 'png' };
    },
    async crop(id, r: Rect) {
      const bmp = await bitmap(id);
      const c = canvas(Math.max(1, r.w), Math.max(1, r.h));
      whiteContext(c).drawImage(bmp, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
      return toPng(c);
    },
  };
}
