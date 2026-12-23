/** 自己放的圖：白邊要用的單色剪影（同一張圖、同一個顏色只做一次） */
import { makeCanvas } from '@/core/image';
import type { StickerImage } from './art';

export function stickerImage(bitmap: ImageBitmap): StickerImage {
  const made = new Map<string, CanvasImageSource>();
  return {
    source: bitmap,
    width: bitmap.width,
    height: bitmap.height,
    tint: (color) => {
      const old = made.get(color);
      if (old) return old;
      const canvas = makeCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, bitmap.width, bitmap.height);
      }
      if (made.size > 8) made.clear();
      made.set(color, canvas);
      return canvas;
    },
  };
}
