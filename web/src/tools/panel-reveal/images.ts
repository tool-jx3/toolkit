/** 要用到畫布的部分：圖的透明度、把蓋子做成一張點陣圖（照圖的形狀裁掉） */
import { makeCanvas } from '@/core/image';
import { drawPicture } from '@/core/vector';
import { type Bitmap, path, polygon } from '@/core/vector/kit';
import { coverShapes, frontShapes } from './art';
import type { AlphaGrid, Panel } from './cuts';
import { type PanelDoc, sizeOf } from './model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const ctxOf = (c: HTMLCanvasElement | OffscreenCanvas): Ctx | null =>
  c.getContext('2d') as Ctx | null;

export function alphaGrid(img: Bitmap): AlphaGrid | null {
  const k = 120 / Math.max(img.width, img.height);
  const cols = Math.max(1, Math.round(img.width * k));
  const rows = Math.max(1, Math.round(img.height * k));
  const g = ctxOf(makeCanvas(cols, rows));
  if (!g) return null;
  g.drawImage(img.source, 0, 0, cols, rows);
  const px = g.getImageData(0, 0, cols, rows).data;
  return { cols, rows, data: Uint8Array.from({ length: cols * rows }, (_, i) => px[i * 4 + 3]!) };
}
export function coverBitmap(
  d: PanelDoc,
  img: Bitmap | null,
  list: readonly Panel[],
): Bitmap | null {
  const { w, h } = sizeOf(d);
  const c = makeCanvas(w, h);
  const g = ctxOf(c);
  if (!g) return null;
  const draw = (items: Parameters<typeof drawPicture>[1]['items']) =>
    drawPicture(g, { width: w, height: h, items });
  if (d.cover === 'mosaic') {
    /* 縮到很小再放大：看得出顏色，看不出是什麼 */
    const k = 18 / Math.max(w, h);
    const s = makeCanvas(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    const sg = ctxOf(s);
    if (sg) {
      drawPicture(sg, { width: w, height: h, items: frontShapes(d, img) }, s.width / w);
      g.imageSmoothingEnabled = false;
      g.drawImage(s, 0, 0, w, h);
      g.imageSmoothingEnabled = true;
    }
  } else if (d.cover === 'shade') {
    draw(frontShapes(d, img));
    g.fillStyle = d.color;
    g.globalAlpha = d.alpha ? 1 : 0.9;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
  } else draw(coverShapes(d));
  if (d.alpha && img) {
    draw(
      list.map((p) => path(polygon(p.poly), { stroke: d.edge, width: d.edgeWidth, join: 'round' })),
    );
    g.globalCompositeOperation = 'destination-in';
    /* 半透明的邊緣畫兩次，蓋子才不會漏出一圈圖 */
    g.drawImage(img.source, 0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  return { source: c, width: w, height: h };
}
