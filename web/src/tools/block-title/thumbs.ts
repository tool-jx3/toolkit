/** 縮圖：材質與光澤當場畫；範本是事先拍好的（thumbs/<編號>.webp，怎麼重拍見規格）。 */
import { iconPicture } from './glyphs';
import type { Cells } from './letters';
import { type LayerDoc, layerFrom } from './model';
import { paintSkin } from './paint';

const THUMBS = import.meta.glob<string>('./thumbs/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
export const sampleThumb = (id: string): string | undefined => THUMBS[`./thumbs/${id}.webp`];

const [W, H] = [8, 5];
/** 左上、右下各缺一角的一塊 */
const BRICK: Cells = {
  w: W,
  h: H,
  cells: Uint8Array.from({ length: W * H }, (_, i) => (i === 0 || i === W * H - 1 ? 0 : 1)),
};
export const SWATCH = { width: 104, height: 76 };
const spare = () => {
  const c = document.createElement('canvas');
  return [c, c.getContext('2d') as CanvasRenderingContext2D] as const;
};
/** 一塊這種材質的方塊：正面加上看得到的底面 */
export function drawSwatch(ctx: CanvasRenderingContext2D, l: LayerDoc) {
  const s = paintSkin(l, BRICK, 0, 1.6);
  const [c, x] = spare();
  c.width = s.w;
  c.height = s.h;
  x.putImageData(new ImageData(s.data, s.w, s.h), 0, 0);
  const cell = 12;
  const [x0, y0] = [(SWATCH.width - W * cell) / 2, 3];
  const [fw, deep] = [W * cell, 8];
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = l.outlineColor;
  ctx.fillRect(x0 - 3, y0 + cell - 3, cell + 6, H * cell + deep - cell + 6);
  ctx.fillRect(x0 + cell - 3, y0 - 3, fw - cell * 2 + 6, H * cell + deep + 6);
  ctx.fillRect(x0 + fw - cell - 3, y0 - 3, cell + 6, (H - 1) * cell + deep + 6);
  const [sx, sy] = s.sides.bottom;
  const under = (from: number, to: number, y: number) =>
    ctx.drawImage(
      c,
      sx + from * s.t,
      sy,
      (to - from) * s.t,
      s.deep,
      x0 + from * cell,
      y,
      (to - from) * cell,
      deep,
    );
  under(0, W - 1, y0 + H * cell);
  under(W - 1, W, y0 + (H - 1) * cell);
  const front = (x1: number, y1: number, x2: number, y2: number) =>
    ctx.drawImage(
      c,
      s.front[0] + x1 * s.t,
      s.front[1] + y1 * s.t,
      (x2 - x1) * s.t,
      (y2 - y1) * s.t,
      x0 + x1 * cell,
      y0 + y1 * cell,
      (x2 - x1) * cell,
      (y2 - y1) * cell,
    );
  front(1, 0, W, 1);
  front(0, 1, W, H - 1);
  front(0, H - 1, W - 1, H);
}
export const textureSeed = (id: LayerDoc['tex']): LayerDoc => layerFrom({ id: 't', tex: id });

export const ICON_THUMB = 56;
export function drawIcon(ctx: CanvasRenderingContext2D, id: string) {
  const p = iconPicture(id);
  if (!p) return;
  const k = Math.floor(ICON_THUMB / Math.max(p.w, p.h, 27));
  const [x0, y0] = [(ICON_THUMB - p.w * k) / 2, (ICON_THUMB - p.h * k) / 2].map(Math.floor) as [
    number,
    number,
  ];
  p.cells.forEach((v, i) => {
    if (!v) return;
    ctx.fillStyle = p.colors[i] as string;
    ctx.fillRect(x0 + (i % p.w) * k, y0 + Math.floor(i / p.w) * k, k, k);
  });
}
