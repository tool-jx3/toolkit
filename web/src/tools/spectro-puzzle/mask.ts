/** 要藏的字、圖案或圖片 → 灰階的圖（每一列一個頻率） */
import { makeCanvas } from '@/core/image';
import {
  drawPicture,
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
} from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import type { Mask } from './dsp';
import type { SpectroDoc } from './model';

const FAMILY = { sans: PICTURE_FONT, serif: PICTURE_SERIF, mono: PICTURE_MONO } as const;
type MaskDoc = Pick<
  SpectroDoc,
  'source' | 'text' | 'font' | 'emblem' | 'invert' | 'rows' | 'seconds'
>;

/** 每一欄至少這麼多毫秒：再短，頻譜圖也分不出來 */
const COLUMN_MS = 12;

function artPicture(d: MaskDoc): Picture {
  if (d.source === 'emblem')
    return {
      width: 120,
      height: 110,
      items: [emblem(d.emblem, 60, 55, 100, { fill: '#ffffff', line: '#000000', lineWidth: 5 })],
    };
  const lines = (d.text.trim() || ' ').split('\n').slice(0, 4);
  const size = 100;
  const width = Math.max(...lines.map((l) => estimateTextWidth(l, size)), size) + 40;
  return {
    width,
    height: lines.length * size * 1.25 + 10,
    items: lines.map((text, i) => ({
      type: 'text' as const,
      x: width / 2,
      y: (i + 0.5) * size * 1.25 + 5,
      text,
      size,
      weight: 700,
      anchor: 'middle' as const,
      family: FAMILY[d.font],
      fill: '#ffffff',
    })),
  };
}

export function buildMask(d: MaskDoc, bitmap: ImageBitmap | null): Mask {
  const rows = Math.round(d.rows);
  const pic = d.source === 'image' ? null : artPicture(d);
  const w = pic?.width ?? bitmap?.width ?? 1;
  const h = pic?.height ?? bitmap?.height ?? 1;
  const most = Math.floor((d.seconds * 1000) / COLUMN_MS);
  const cols = Math.max(8, Math.min(most, Math.round((rows * w) / h), 1024));
  /* 先畫大再縮小，邊緣才會平順 */
  const k = 3;
  const c = makeCanvas(cols * k, rows * k);
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, c.width, c.height);
  if (pic) {
    const t = makeCanvas(Math.round((rows * k * w) / h), rows * k);
    drawPicture(t.getContext('2d') as CanvasRenderingContext2D, pic, (rows * k) / h);
    ctx.drawImage(t as CanvasImageSource, 0, 0, c.width, c.height);
  } else if (bitmap) ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  const data = new Float32Array(cols * rows);
  for (let y = 0; y < rows * k; y++)
    for (let x = 0; x < cols * k; x++) {
      const o = (y * cols * k + x) * 4;
      const v =
        ((px[o] as number) * 0.3 + (px[o + 1] as number) * 0.59 + (px[o + 2] as number) * 0.11) /
        255;
      const i = Math.floor(y / k) * cols + Math.floor(x / k);
      data[i] = (data[i] as number) + v / (k * k);
    }
  for (let i = 0; i < data.length; i++) {
    const v = d.invert ? 1 - (data[i] as number) : (data[i] as number);
    /* 暗的地方完全沒有聲音，亮的地方拉開 */
    data[i] = v < 0.06 ? 0 : v ** 1.5;
  }
  return { cols, rows, data };
}
