/**
 * 一面的圖案 → 剪影（規格 3.3）：字、符號、圖片在畫布上畫成大張的灰階，再交給 mask.ts。
 * 同一面、同樣的設定只算一次（換別面時不重算）。
 */
import { createAssetStore } from '@/core/assets';
import { ensureFont, fontCss } from '@/core/fonts';
import { imageSize } from '@/core/image';
import { readBits } from './drawing';
import { glyphById } from './glyphs';
import { cutImage, drawnToMask, type Ink, inkToMask, suggestCut } from './mask';
import { type FaceSource, TOOL_ID } from './model';

export const images = createAssetStore(TOOL_ID);

/** 圖片放進來時的長邊上限（剪影用不到更細） */
export const IMAGE_MAX_SIDE = 1024;
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp';

/** 字、符號畫多大（px） */
const LARGE = 640;

function sheet(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('無法建立畫布');
  return { canvas, ctx };
}

function inkOf({ canvas, ctx }: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }): Ink {
  const { width, height } = canvas;
  const rgba = ctx.getImageData(0, 0, width, height).data;
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4 + 3];
  return { width, height, data };
}

/** 文字：橫排一行，或直排一字一列（每個字拉成一樣寬） */
async function textInk(f: FaceSource): Promise<Ink | null> {
  const chars = [...f.text.trim()];
  if (!chars.length) return null;
  await ensureFont(f.font.family, f.font.weight, f.text);
  const lines = f.stacked ? chars.filter((c) => c.trim()) : [chars.join('')];
  const px = Math.round(LARGE / Math.max(1, f.stacked ? lines.length * 0.6 : 1.2));
  const probe = sheet(1, 1).ctx;
  probe.font = fontCss(f.font, px);
  const boxes = lines.map((line) => {
    const m = probe.measureText(line);
    return {
      line,
      left: m.actualBoundingBoxLeft,
      up: m.actualBoundingBoxAscent,
      width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
      height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
    };
  });
  const drawn = boxes.filter((b) => b.width > 0 && b.height > 0);
  if (!drawn.length) return null;
  const gap = f.stacked ? px * 0.1 : 0;
  const width = Math.min(8000, Math.max(...drawn.map((b) => b.width)));
  const page = sheet(
    width + 4,
    drawn.reduce((s, b) => s + b.height + gap, 4),
  );
  page.ctx.font = fontCss(f.font, px);
  let y = 2;
  for (const b of drawn) {
    page.ctx.save();
    page.ctx.translate(2, y);
    page.ctx.scale(width / b.width, 1);
    page.ctx.fillText(b.line, b.left, b.up);
    page.ctx.restore();
    y += b.height + gap;
  }
  return inkOf(page);
}

function glyphInk(id: string): Ink {
  const page = sheet(LARGE, LARGE);
  page.ctx.scale(LARGE / 100, LARGE / 100);
  page.ctx.fill(new Path2D(glyphById(id).d), 'evenodd');
  return inkOf(page);
}

async function pixelsOf(id: string): Promise<ImageData | null> {
  const bitmap = await images.bitmap(id).catch(() => undefined);
  if (!bitmap) return null;
  const { width, height } = imageSize(bitmap);
  const page = sheet(width, height);
  page.ctx.drawImage(bitmap, 0, 0);
  return page.ctx.getImageData(0, 0, width, height);
}

/** 放進來的圖建議照透明還是照明暗切 */
export async function suggestFor(id: string): Promise<FaceSource['cut'] | null> {
  const px = await pixelsOf(id);
  return px ? suggestCut(px.data, px.width, px.height) : null;
}

/** 沒有圖案的原因 */
export type EmptyReason = 'text' | 'image' | 'missing' | 'blank' | 'draw';

export interface FaceMask {
  mask: Uint8Array | null;
  empty: EmptyReason | null;
}

async function rasterize(f: FaceSource, n: number): Promise<FaceMask> {
  if (f.kind === 'draw') {
    const mask = drawnToMask(readBits(f.drawing), f.drawing.size, n);
    return { mask, empty: mask ? null : 'draw' };
  }
  let ink: Ink | null = null;
  if (f.kind === 'text') {
    ink = await textInk(f);
    if (!ink) return { mask: null, empty: 'text' };
  } else if (f.kind === 'glyph') ink = glyphInk(f.glyph);
  else {
    if (!f.image) return { mask: null, empty: 'image' };
    const px = await pixelsOf(f.image);
    if (!px) return { mask: null, empty: 'missing' };
    ink = cutImage(px.data, px.width, px.height, f.cut);
  }
  const mask = inkToMask(ink, n, f.fit, f.bold);
  return { mask, empty: mask ? null : 'blank' };
}

/** 和剪影有關的設定（備註、檔名、沒用到的來源不算） */
export function faceKey(f: FaceSource, n: number): string {
  const shape = [n, f.fit, f.bold];
  if (f.kind === 'text') return JSON.stringify(['t', f.text, f.stacked, f.font, ...shape]);
  if (f.kind === 'glyph') return JSON.stringify(['g', f.glyph, ...shape]);
  if (f.kind === 'image') return JSON.stringify(['i', f.image, f.cut, ...shape]);
  return JSON.stringify(['d', f.drawing, n]);
}

const cache = new Map<string, Promise<FaceMask>>();

export function faceMask(f: FaceSource, n: number): Promise<FaceMask> {
  const key = faceKey(f, n);
  let hit = cache.get(key);
  if (!hit) {
    hit = rasterize(f, n);
    cache.set(key, hit);
    hit.then(
      (r) => {
        /* 圖片還沒讀到（開專案檔的途中）：下次再試 */
        if (r.empty === 'missing') cache.delete(key);
      },
      () => cache.delete(key),
    );
    if (cache.size > 60) cache.delete(cache.keys().next().value as string);
  }
  return hit;
}
