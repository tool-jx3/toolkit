/** 把底、後面的裝飾、立繪、前面的裝飾疊成一張圖 */
import { peekArt } from '@/core/artlib/sources';
import { imageSize } from '@/core/image';
import { drawPicture, type Shape } from '@/core/vector';
import { FIGURE_H, FIGURE_W, type FigureId, figurePicture } from './figure';
import { type Item, itemShapes } from './items';
import { type SpotDoc, sizeOf, toneOf } from './model';
import { type Inks, rgbOf } from './palettes';
import { boxBlur } from './tone';
import {
  type Canvas,
  canvasOf,
  ctxOf,
  peekTone,
  type Source,
  type ToneJob,
  toneImage,
} from './toner';

const samples = new Map<string, Canvas>();
/** 目前用哪一張圖；還沒準備好是 null */
export function sourceOf(d: SpotDoc, own: ImageBitmap | undefined): Source | null {
  if (d.image)
    return own ? { key: d.image.id, image: own, width: own.width, height: own.height } : null;
  if (d.sample.startsWith('art:')) {
    const img = peekArt(d.sample.slice(4));
    return img ? { key: d.sample, image: img as CanvasImageSource, ...imageSize(img) } : null;
  }
  let c = samples.get(d.sample);
  if (!c) {
    const k = 2;
    c = canvasOf(FIGURE_W * k, FIGURE_H * k);
    drawPicture(ctxOf(c), figurePicture(d.sample as FigureId), k);
    samples.set(d.sample, c);
  }
  return { key: d.sample, image: c, width: c.width, height: c.height };
}
export function figureJob(d: SpotDoc, source: Source, scale: number): ToneJob {
  const [width, height] = sizeOf(d);
  return {
    source,
    cut: !!d.image && d.cut,
    width,
    height,
    scale,
    ...d.place,
    inks: d.inks,
    params: toneOf(d),
    pattern: d.pattern,
    patternSize: d.patternSize,
  };
}
/** 館藏圖也轉成同樣的畫風（不消融、不留金色） */
export function artJob(d: SpotDoc, i: Item, scale: number): ToneJob | null {
  const img = i.art ? peekArt(i.art) : undefined;
  if (!img) return null;
  const s = imageSize(img);
  const k = Math.min(i.w / s.width, i.h / s.height);
  const [w, h] = [Math.max(4, s.width * k), Math.max(4, s.height * k)];
  return {
    source: { key: `art:${i.art}`, image: img as CanvasImageSource, ...s },
    cut: false,
    width: Math.ceil(w) + 2,
    height: Math.ceil(h) + 2,
    scale: Math.min(scale, 4),
    x: w / 2 + 1,
    y: h / 2 + 1,
    w,
    turn: 0,
    flip: false,
    inks: i.ink === 'auto' || i.ink === 'main' ? d.inks : { ...d.inks, main: d.inks[i.ink] },
    params: {
      ...toneOf(d),
      fade: 'none',
      warm: 0,
      hot: 0,
      pattern: 0,
      grain: Math.min(20, d.grain),
      seed: i.seed,
    },
    pattern: 'none',
    patternSize: 100,
  };
}

const PARTS = ['back', 'figure', 'front'] as const;
export type Part = (typeof PARTS)[number];
export type Layers = Record<Part, Canvas>;
export interface Parts {
  figure: Canvas | null;
  arts: ReadonlyMap<string, Canvas>;
}

/**
 * 已經有顏色的地方（和留白差很多）才透出來的遮罩，用在「自動」的顏色。
 * 看的是附近一小塊的平均：頭髮裡細細的亮絲不會讓線一段一段地換色；大塊的邊還是切得很俐落。
 */
function darkMask(
  src: Canvas,
  box: readonly [number, number, number, number],
  paper: string,
  k: number,
): Canvas {
  const [x, y, w, h] = box;
  const step = Math.max(1, Math.round(4 * k));
  const [sw, sh] = [Math.ceil(w / step), Math.ceil(h / step)];
  const small = canvasOf(sw, sh);
  const s = ctxOf(small);
  s.imageSmoothingQuality = 'medium';
  s.drawImage(src, x, y, sw * step, sh * step, 0, 0, sw, sh);
  const { data } = s.getImageData(0, 0, sw, sh);
  const [r, g, b] = rgbOf(paper);
  const raw = new Float32Array(sw * sh);
  for (let i = 0; i < raw.length; i++) {
    const j = i * 4;
    const far =
      (Math.abs(data[j]! - r) * 0.3 +
        Math.abs(data[j + 1]! - g) * 0.45 +
        Math.abs(data[j + 2]! - b) * 0.25) /
      255;
    raw[i] = (Math.max(0, Math.min(1, (far - 0.16) / 0.16)) * data[j + 3]!) / 255;
  }
  const near = boxBlur(raw, sw, sh, 3);
  const out = canvasOf(w, h);
  const o = ctxOf(out);
  const img = o.createImageData(w, h);
  for (let v = 0, i = 3; v < h; v++) {
    const fy = Math.max(0, Math.min(sh - 1, (v + 0.5) / step - 0.5));
    const y0 = Math.floor(fy) * sw;
    const y1 = Math.min(sh - 1, Math.floor(fy) + 1) * sw;
    const ty = fy - Math.floor(fy);
    for (let u = 0; u < w; u++, i += 4) {
      const fx = Math.max(0, Math.min(sw - 1, (u + 0.5) / step - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(sw - 1, x0 + 1);
      const tx = fx - x0;
      const m =
        (near[y0 + x0]! * (1 - tx) + near[y0 + x1]! * tx) * (1 - ty) +
        (near[y1 + x0]! * (1 - tx) + near[y1 + x1]! * tx) * ty;
      img.data[i] = ((m - 0.46) * 14 * k + 0.5) * 255;
    }
  }
  o.putImageData(img, 0, 0);
  return out;
}
/** 轉好的框四角的外接範圍，夾在畫布裡 */
function bounds(i: Item, k: number, W: number, H: number): [number, number, number, number] | null {
  const a = (i.turn * Math.PI) / 180;
  const pad = 40;
  const w = (Math.abs(Math.cos(a)) * i.w + Math.abs(Math.sin(a)) * i.h) / 2 + pad;
  const h = (Math.abs(Math.sin(a)) * i.w + Math.abs(Math.cos(a)) * i.h) / 2 + pad;
  const x0 = Math.max(0, Math.floor((i.x - w) * k));
  const y0 = Math.max(0, Math.floor((i.y - h) * k));
  const x1 = Math.min(W, Math.ceil((i.x + w) * k));
  const y1 = Math.min(H, Math.ceil((i.y + h) * k));
  return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
}
/** 橫排的字照量到的寬度縮到放得進框裡 */
function fitText(i: Item, items: Shape[]): Shape[] {
  if (i.kind !== 'text' || i.style === 'vertical' || i.style === 'serifV') return items;
  const t = items.find((s) => s.type === 'text');
  if (t?.type !== 'text') return items;
  const ctx = ctxOf(canvasOf(1, 1));
  ctx.font = `${t.weight ?? 400} ${t.size}px ${t.family}`;
  const wide = ctx.measureText(t.text).width;
  const room = i.w * (i.style === 'band' ? 0.9 : 0.98);
  return wide <= room
    ? items
    : items.map((s) => (s === t ? { type: 'group', scale: room / wide, items: [s] } : s));
}
function shapesOf(i: Item, color: string, inks: Inks): Shape {
  return {
    type: 'group',
    x: i.x,
    y: i.y,
    rotate: i.turn,
    opacity: i.opacity / 100,
    items: [{ type: 'group', mirror: i.flip, items: fitText(i, itemShapes(i, color, inks)) }],
  };
}

export interface Paint {
  scale: number;
  parts: Parts;
  /** 分層另外畫一份 */
  layers?: Layers;
}
export const emptyLayers = (w: number, h: number): Layers => ({
  back: canvasOf(w, h),
  figure: canvasOf(w, h),
  front: canvasOf(w, h),
});

export function paint(d: SpotDoc, { scale: k, parts, layers }: Paint, target?: Canvas): Canvas {
  const [w, h] = sizeOf(d);
  const [W, H] = [Math.round(w * k), Math.round(h * k)];
  const canvas = target ?? canvasOf(W, H);
  if (canvas.width !== W || canvas.height !== H) Object.assign(canvas, { width: W, height: H });
  const ctx = ctxOf(canvas);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (!d.clear) {
    ctx.fillStyle = d.inks.paper;
    ctx.fillRect(0, 0, W, H);
  }
  const put = (part: Part, img: Canvas, x = 0, y = 0, dw = img.width, dh = img.height) => {
    ctx.drawImage(img, x, y, dw, dh);
    if (layers) ctxOf(layers[part]).drawImage(img, x, y, dw, dh);
  };
  const temp = (box: readonly [number, number, number, number], s: Shape): Canvas => {
    const c = canvasOf(box[2], box[3]);
    drawPicture(
      ctxOf(c),
      {
        width: w,
        height: h,
        items: [{ type: 'group', x: -box[0] / k, y: -box[1] / k, items: [s] }],
      },
      k,
    );
    return c;
  };
  const one = (i: Item) => {
    const box = bounds(i, k, W, H);
    if (!box) return;
    if (i.kind === 'art') {
      const c = parts.arts.get(i.id);
      if (!c) return;
      const layer = canvasOf(W, H);
      const x = ctxOf(layer);
      x.globalAlpha = i.opacity / 100;
      x.imageSmoothingQuality = 'high';
      x.setTransform(k, 0, 0, k, 0, 0);
      x.translate(i.x, i.y);
      x.rotate((i.turn * Math.PI) / 180);
      if (i.flip) x.scale(-1, 1);
      const s = Math.min(i.w / c.width, i.h / c.height);
      x.drawImage(c, (-c.width * s) / 2, (-c.height * s) / 2, c.width * s, c.height * s);
      put(i.layer, layer);
      return;
    }
    if (i.ink !== 'auto') {
      put(i.layer, temp(box, shapesOf(i, d.inks[i.ink], d.inks)), box[0], box[1]);
      return;
    }
    const mask = darkMask(canvas, box, d.inks.paper, k);
    /* 反過來畫：原本填留白的（花瓣、圈和圈之間）換成主色，不然會糊成一塊 */
    const on = temp(box, shapesOf(i, d.inks.paper, { ...d.inks, paper: d.inks.main }));
    const off = temp(box, shapesOf(i, d.inks.main, d.inks));
    const a = ctxOf(on);
    a.setTransform(1, 0, 0, 1, 0, 0);
    a.globalCompositeOperation = 'destination-in';
    a.drawImage(mask, 0, 0);
    const b = ctxOf(off);
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'destination-out';
    b.drawImage(mask, 0, 0);
    put(i.layer, off, box[0], box[1]);
    put(i.layer, on, box[0], box[1]);
  };
  const shown = d.items.filter((i) => !i.hide);
  for (const i of shown) if (i.layer === 'back') one(i);
  if (parts.figure && !d.solo) put('figure', parts.figure, 0, 0, W, H);
  for (const i of shown) if (i.layer === 'front') one(i);
  return canvas;
}

/**
 * 立繪與館藏圖的分色結果。full 的倍率算好的先拿來用，沒有的用 quick 的倍率算（拖曳時快很多）。
 * once：不記起來（範本的小縮圖用，免得把正在用的擠掉）。
 */
export async function allParts(
  d: SpotDoc,
  source: Source | null,
  full: number,
  { quick = full, once = false }: { quick?: number; once?: boolean } = {},
): Promise<Parts> {
  const get = async (job: (scale: number) => ToneJob | null): Promise<Canvas | null> => {
    const best = job(full);
    if (!best) return null;
    return peekTone(best) ?? toneImage(quick === full ? best : (job(quick) as ToneJob), once);
  };
  const arts = new Map<string, Canvas>();
  for (const i of d.items) {
    if (i.kind !== 'art' || i.hide) continue;
    const c = await get((k) => artJob(d, i, k));
    if (c) arts.set(i.id, c);
  }
  return { figure: source && !d.solo ? await get((k) => figureJob(d, source, k)) : null, arts };
}
