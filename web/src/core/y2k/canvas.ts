/** 一個圖案套好質感、裁得剛剛好的透明畫布（素材庫、別的工具用） */
import { makeCanvas } from '@/core/image';
import { frameOf } from '@/core/path/clip';
import { drawPicture } from '@/core/vector';
import { finished, type Look, spread } from './finish';
import { pieceShape } from './pieces/catalog';

/** 長邊剛好 side px */
export function pieceCanvas(id: string, look: Look, side: number) {
  const a = pieceShape(id);
  const b = frameOf(a);
  const [l, t, r, u] = spread(look);
  const [w, h] = [b.w + l + r + 2, b.h + t + u + 2];
  const k = side / Math.max(w, h);
  const canvas = makeCanvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  drawPicture(
    ctx,
    {
      width: w,
      height: h,
      items: [
        { type: 'group', x: l + 1 - b.x, y: t + 1 - b.y, items: finished(a, look, { scale: k }) },
      ],
    },
    k,
  );
  return canvas;
}
