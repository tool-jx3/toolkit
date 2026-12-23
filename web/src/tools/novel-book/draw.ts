/** 把一頁的圖形畫到畫布上 */
import type { FontValue } from '@/core/fonts';
import type { Book } from './book';
import { drawPage } from './book';
import { canvasFont } from './fonts';
import type { Op } from './ops';

export interface Colors {
  paper: string;
  ink: string;
}

export function paintOps(
  ctx: CanvasRenderingContext2D,
  ops: readonly Op[],
  o: {
    font: FontValue;
    central: number;
    measure: Book['env']['measure'];
    colors: Colors;
    images: ReadonlyMap<string, CanvasImageSource>;
    gray?: boolean;
  },
): void {
  const base = ctx.getTransform();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let font = '';
  for (const op of ops) {
    if (op.k === 'i') {
      const img = o.images.get(op.id);
      if (!img) continue;
      ctx.imageSmoothingQuality = 'high';
      if (o.gray) ctx.filter = 'grayscale(1)';
      ctx.drawImage(img, op.x, op.y, op.w, op.h);
      if (o.gray) ctx.filter = 'none';
      continue;
    }
    ctx.fillStyle = o.colors[op.tone];
    if (op.k === 'r') ctx.fillRect(op.x, op.y, op.w, op.h);
    else if (op.k === 'c') {
      ctx.beginPath();
      ctx.arc(op.x, op.y, op.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const f = canvasFont(o.font, op.size, op.bold);
      if (f !== font) {
        ctx.font = f;
        font = f;
      }
      if (op.mirror !== undefined) {
        ctx.translate(op.mirror * 2, 0);
        ctx.scale(-1, 1);
      }
      ctx.translate(op.x, op.y);
      if (op.turn) ctx.rotate(Math.PI / 2);
      if (op.sx !== 1) ctx.scale(op.sx, 1);
      ctx.fillText(op.ch, (-o.measure(op.ch, op.bold).w * op.size) / 2, o.central * op.size);
      ctx.setTransform(base);
    }
  }
}

/** 一頁畫成 scale 倍的畫布（只有裁切後的大小，不含出血） */
export function pageCanvas(
  b: Book,
  index: number,
  scale: number,
  o: {
    colors: Colors;
    images: ReadonlyMap<string, CanvasImageSource>;
    canvas?: HTMLCanvasElement;
    gray?: boolean;
  },
): HTMLCanvasElement {
  const canvas = o.canvas ?? document.createElement('canvas');
  const w = Math.max(1, Math.round(b.geo.w * scale));
  const h = Math.max(1, Math.round(b.geo.h * scale));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = o.colors.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(w / b.geo.w, 0, 0, h / b.geo.h, 0, 0);
  paintOps(ctx, drawPage(b, index).ops, {
    font: b.doc.text.font,
    central: b.env.central,
    measure: b.env.measure,
    ...o,
  });
  return canvas;
}
