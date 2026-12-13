/**
 * 挖洞（規格 F55～F58、3.9）：圖片上的前景窗範圍（照部件的位置、大小、翻轉換算）與復原的步數上限。
 */
import { boardTopLeft, GRID_PX } from '@/ccfolia';
import type { ImageItem, Room } from './model';

/** 復原最多 30 步；圖很大時照記憶體上限（約 128 MB）減少 */
export const CUTOUT_UNDO_MAX = 30;
export const CUTOUT_UNDO_BYTES = 128 * 1024 * 1024;

export function cutoutUndoLimit(width: number, height: number): number {
  const per = Math.max(1, width * height * 4);
  return Math.max(2, Math.min(CUTOUT_UNDO_MAX, Math.floor(CUTOUT_UNDO_BYTES / per)));
}

/**
 * 前景窗在這張圖上的位置（圖的 px，取整）：
 * 窗在盤面上的左上角（本站 board.ts：−W/2、−H/2）減去部件的左上角，乘上「圖的 px ÷ 盤面 px」；
 * 部件左右（上下）翻轉時，洞的位置在原圖上也左右（上下）對調。
 */
export function holeOnImage(
  it: Pick<ImageItem, 'x' | 'y' | 'width' | 'height' | 'flipH' | 'flipV'>,
  room: Pick<Room, 'fieldWidth' | 'fieldHeight'>,
  imgW: number,
  imgH: number,
): { x: number; y: number; width: number; height: number } {
  const tl = boardTopLeft(room.fieldWidth, room.fieldHeight);
  const rx = imgW / (it.width * GRID_PX);
  const ry = imgH / (it.height * GRID_PX);
  let x = Math.round((tl.x - it.x) * GRID_PX * rx);
  let y = Math.round((tl.y - it.y) * GRID_PX * ry);
  const width = Math.round(room.fieldWidth * GRID_PX * rx);
  const height = Math.round(room.fieldHeight * GRID_PX * ry);
  if (it.flipH) x = imgW - (x + width);
  if (it.flipV) y = imgH - (y + height);
  return { x, y, width, height };
}

/** 洞有沒有蓋到圖 */
export const holeTouchesImage = (
  h: { x: number; y: number; width: number; height: number },
  w: number,
  hh: number,
): boolean => h.x < w && h.y < hh && h.x + h.width > 0 && h.y + h.height > 0;
