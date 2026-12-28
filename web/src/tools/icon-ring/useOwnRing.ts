/** 自己放的外框圖：量洞、需要時挖空。算好的留著，換回來不用重算 */
import { useMemo } from 'react';
import type { OwnRing } from './compose';
import { clearBackground, covered, type Matte, measureOpening, usable } from './opening';

export interface ReadyRing extends OwnRing {
  /** clear：原本就有洞；cut：自動挖空了；stuck：挖不出來，照原圖用 */
  state: 'clear' | 'cut' | 'stuck';
}
function prepare(bitmap: ImageBitmap, matte: Matte): ReadyRing {
  const { width, height } = bitmap;
  const plain = { source: bitmap, width, height };
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { ...plain, opening: null, state: 'stuck' };
  ctx.drawImage(bitmap, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height);
  if (!covered(pixels)) return { ...plain, opening: measureOpening(pixels), state: 'clear' };
  clearBackground(pixels, matte);
  if (!usable(pixels)) return { ...plain, opening: null, state: 'stuck' };
  ctx.putImageData(pixels, 0, 0);
  return { source: canvas, width, height, opening: measureOpening(pixels), state: 'cut' };
}
export const useOwnRing = (bitmap: ImageBitmap | undefined, matte: Matte): ReadyRing | null =>
  useMemo(() => (bitmap ? prepare(bitmap, matte) : null), [bitmap, matte]);
