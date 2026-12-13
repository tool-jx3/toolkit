/**
 * PNG（規格 F90～F92、3.11）：整個房間合成一張——範圍是前景窗與一開始顯示的部件的聯集（至少 10 × 10 格），
 * 每格 24 px（或 2 倍 48 px），不加浮水印；透明備忘不畫，隱藏待機的部件不畫。
 */
import { loadAssetBitmaps } from '@/core/assets';
import { canvasToBlob, makeCanvas } from '@/core/image';
import type { DrawEnv } from './draw/items';
import { drawBackground, drawScene, roomBounds } from './draw/scene';
import { ensureDocFonts } from './fonts';
import { assets } from './images';
import { type Doc, docAssetIds } from './model';
import { S } from './strings';
import { activePalette } from './themes';

/** 一邊最多幾 px、總像素上限（大部分瀏覽器的畫布上限以內） */
export const PNG_MAX_SIDE = 16384;
export const PNG_MAX_PIXELS = 40_000_000;

export function pngSize(d: Doc, scale: 1 | 2): { width: number; height: number; ok: boolean } {
  const b = roomBounds(d, false);
  const width = Math.round(b.width * 24 * scale);
  const height = Math.round(b.height * 24 * scale);
  return {
    width,
    height,
    ok: width <= PNG_MAX_SIDE && height <= PNG_MAX_SIDE && width * height <= PNG_MAX_PIXELS,
  };
}

export async function renderRoomPng(
  d: Doc,
  scale: 1 | 2,
): Promise<{ blob: Blob; width: number; height: number }> {
  const size = pngSize(d, scale);
  if (!size.ok) throw new Error(scale === 2 ? S.png.tooBigHi : S.png.tooBig);
  await ensureDocFonts(d);
  const bitmaps = await loadAssetBitmaps(assets, docAssetIds(d));
  const env: DrawEnv = {
    palette: activePalette(d),
    room: d.room,
    image: (id) => bitmaps.get(id),
    editor: false,
  };
  const cellPx = 24 * scale;
  const b = roomBounds(d, false);
  const canvas = makeCanvas(size.width, size.height);
  const ctx = canvas.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(-b.x * cellPx, -b.y * cellPx);
  drawBackground(ctx, d, env, b, cellPx);
  drawScene(ctx, d, env, { cellPx });
  const blob = await canvasToBlob(canvas, 'image/png');
  return { blob, width: size.width, height: size.height };
}

/** 檔名：房間版面_YYYYMMDD.png */
export function pngFileName(now = new Date()): string {
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${S.png.fileWord}_${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}.png`;
}
