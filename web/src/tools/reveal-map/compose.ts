/**
 * 把「揭開的部分」從地圖上取出來：圖乘上遮罩的透明度，沒揭開的像素變成完全透明（RGB 也是 0）。
 * 玩家視窗的小塊與匯出的 PNG 都經過這裡；放大遮罩一律用雙線性（`low`）——貼著蓋著的那一格透明度是 0
 * （fog.alphaOf），雙線性不會超出去，沒揭開的像素不會有一絲原圖的顏色。
 */
import { type DrawableImage, makeCanvas } from '@/core/image';
import type { Ctx } from './draw';
import type { Mask } from './fog';

export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

export function context(c: AnyCanvas, options?: CanvasRenderingContext2DSettings): Ctx {
  const ctx = c.getContext('2d', options) as Ctx | null;
  if (!ctx) throw new Error('無法建立畫布');
  return ctx;
}

/** 透明度（0～255）→ 只有 alpha 的影像；`invert` 是相反的（蓋著的地方不透明） */
export function alphaImage(alpha: Uint8Array, w: number, h: number, invert = false): ImageData {
  const img = new ImageData(w, h);
  const px = img.data;
  for (let i = 0, p = 3; i < alpha.length; i++, p += 4) px[p] = invert ? 255 - alpha[i] : alpha[i];
  return img;
}

export interface CutInput {
  image: DrawableImage;
  /** 遮罩大小的畫布，alpha＝揭開的透明度 */
  alpha: AnyCanvas;
  /** 整張輸出的大小 */
  width: number;
  height: number;
  /** 只做這一塊（輸出的 px） */
  box: { x: number; y: number; w: number; h: number };
}

/** 取出揭開的部分（輸出一塊 w × h 的畫布；`into` 給了就重用） */
export function cutRevealed(input: CutInput, into?: AnyCanvas): AnyCanvas {
  const { image, alpha, width, height, box } = input;
  const out = into ?? makeCanvas(box.w, box.h);
  if (out.width !== box.w) out.width = box.w;
  if (out.height !== box.h) out.height = box.h;
  const ctx = context(out);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, box.w, box.h);
  ctx.setTransform(1, 0, 0, 1, -box.x, -box.y);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = width < image.width ? 'high' : 'low';
  ctx.drawImage(image, 0, 0, width, height);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.imageSmoothingQuality = 'low';
  ctx.drawImage(alpha, 0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return out;
}

/**
 * 送出去之前再擦一次：遮罩說沒揭開的像素，RGBA 直接寫成 0（不靠瀏覽器放大的方式剛好對）。
 * `data` 是整張 width × height 裡從 (x, y) 開始的 w × h 一塊。
 */
export function wipeHidden(
  data: Uint8ClampedArray,
  { x, y, w, h }: CutInput['box'],
  sheet: { width: number; height: number },
  mask: Mask,
  size: { width: number; height: number },
): void {
  const px = new Uint32Array(data.buffer, data.byteOffset, w * h);
  const col = new Uint32Array(w);
  for (let i = 0; i < w; i++) col[i] = Math.floor(((x + i + 0.5) * size.width) / sheet.width);
  for (let j = 0; j < h; j++) {
    const row = Math.floor(((y + j + 0.5) * size.height) / sheet.height) * size.width;
    for (let i = 0; i < w; i++) if (!mask[row + col[i]]) px[j * w + i] = 0;
  }
}
