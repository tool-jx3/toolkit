/**
 * 手繪素材組的成品：圖案、花束直接用手繪引擎畫；版面是向量圖（外框、文字）裡放手繪的圖。
 * 手繪的部分是點陣，所以一律在 `finish` 裡照輸出的倍率重畫（放大匯出不會糊）。
 */
import {
  type Bloom,
  bloomMarks,
  boundsOf,
  type Mark,
  type PaintOptions,
  paintFit,
  paintMarks,
  pieceMarks,
  spreadOf,
} from '@/core/handdrawn';
import { drawPicture, type Picture, type PictureFinish, type Shape } from '@/core/vector';
import { type Bitmap, mix } from '@/core/vector/kit';
import { type DrawnDoc, flowersOf, LAYOUTS } from './model';

type Ctx = Parameters<PictureFinish>[0];

export const bloomOf = (d: DrawnDoc): Bloom => ({
  shape: d.shape,
  flowers: flowersOf(d),
  filler: d.filler,
  amount: d.amount,
  size: d.bloomSize,
  bow: d.bow,
  seed: d.seed,
});
export const marksOf = (d: DrawnDoc): readonly Mark[] =>
  d.mode === 'bloom' ? bloomMarks(bloomOf(d)) : pieceMarks(d.piece);

/** 筆觸的設定；wiggle：抖動動畫的第幾張（只換手抖，圖案的排法不變） */
export function paintOf(d: DrawnDoc, wiggle = 0): Omit<PaintOptions, 'scale'> {
  return {
    style: d.style,
    palette: {
      hues: [d.hue1, d.hue2, d.hue3],
      accent: d.accent,
      leaf: d.leaf,
      ink: d.ink,
      paper: d.paper,
    },
    seed: d.seed + wiggle * 7919,
    rough: d.rough / 100,
    grain: d.grain / 100,
    density: d.density / 100,
    filled: d.under,
    /* 剪影不墊底，除非要白邊 */
    backing: d.under && (d.style !== 'mono' || d.border > 0) ? d.border : null,
  };
}

const MARGIN = 4;
/** 圖案的成品大小：長邊是 side */
export function singleSize(d: DrawnDoc): { width: number; height: number } {
  const b = boundsOf(marksOf(d));
  const pad = (spreadOf(paintOf(d)) + MARGIN) * 2;
  const k = d.side / Math.max(b.w + pad, b.h + pad);
  return {
    width: Math.max(1, Math.round((b.w + pad) * k)),
    height: Math.max(1, Math.round((b.h + pad) * k)),
  };
}
/** 圖案、花束：畫滿整張透明的畫布 */
function drawSingle(ctx: Ctx, d: DrawnDoc, wiggle: number): void {
  const marks = marksOf(d);
  const o = paintOf(d, wiggle);
  const b = boundsOf(marks);
  const pad = spreadOf(o) + MARGIN;
  const scale =
    Math.max(ctx.canvas.width, ctx.canvas.height) / Math.max(b.w + pad * 2, b.h + pad * 2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  paintMarks(
    ctx as CanvasRenderingContext2D,
    marks,
    { ...o, scale },
    { x: b.x - pad, y: b.y - pad },
  );
}

/* ---------- 版面裡的手繪圖 ---------- */

/** 畫版面時的環境：成品的倍率、第幾張抖動、上傳的圖 */
export interface Env {
  d: DrawnDoc;
  k: number;
  wiggle: number;
  image?: Bitmap;
}
interface Put {
  x: number;
  y: number;
  /** 放進這個方框（置中） */
  w: number;
  h: number;
  turn?: number;
  flip?: boolean;
  /** 種子再加多少（同一張圖裡放好幾個時） */
  seed?: number;
  /** 蓋掉的筆觸設定 */
  o?: Partial<Omit<PaintOptions, 'scale'>>;
  opacity?: number;
}
const cache = new Map<string, ReturnType<typeof paintFit>>();
/** 手繪的圖放進方框裡；key 是圖案的名字（快取用） */
export function drawn(env: Env, key: string, marks: () => readonly Mark[], p: Put): Shape {
  const o = { ...paintOf(env.d, env.wiggle), ...p.o };
  o.seed += p.seed ?? 0;
  const px = Math.max(16, Math.round(Math.max(p.w, p.h) * env.k));
  const id = JSON.stringify([key, o, px, Math.round((p.w / p.h) * 100)]);
  let hit = cache.get(id);
  if (!hit) {
    const list = marks();
    const b = boundsOf(list);
    const pad = (spreadOf(o) + 1) * 2;
    const fit = Math.min(p.w / (b.w + pad), p.h / (b.h + pad)) * env.k;
    hit = paintFit(list, o, Math.max(4, fit * Math.max(b.w + pad, b.h + pad)), 1);
    if (cache.size > 60) cache.delete(cache.keys().next().value!);
  } else cache.delete(id);
  cache.set(id, hit);
  const w = hit.canvas.width / env.k;
  const h = hit.canvas.height / env.k;
  return {
    type: 'group',
    x: p.x + p.w / 2,
    y: p.y + p.h / 2,
    rotate: p.turn,
    mirror: p.flip,
    opacity: p.opacity,
    items: [{ type: 'image', source: hit.canvas as CanvasImageSource, x: -w / 2, y: -h / 2, w, h }],
  };
}
export const piece = (env: Env, id: string, p: Put): Shape =>
  drawn(env, id, () => pieceMarks(id), p);
export const bloom = (env: Env, more: Partial<Bloom>, p: Put): Shape => {
  const b = { ...bloomOf(env.d), ...more };
  return drawn(env, JSON.stringify(b), () => bloomMarks(b), p);
};

/** 深色紙、淺色紙上的顏色 */
export const inks = (d: DrawnDoc) => {
  const sheet = d.dark ? mix(d.ink, '#000000', 0.12) : d.paper;
  const pen = d.dark ? d.paper : d.ink;
  return { sheet, pen, soft: mix(sheet, pen, 0.16), mid: mix(sheet, pen, 0.5) };
};

/* ---------- 對外 ---------- */

export type LayoutDraw = (env: Env) => readonly Shape[];
export type LayoutTable = Record<DrawnDoc['layout'], LayoutDraw>;

export function sizeOf(d: DrawnDoc): { width: number; height: number } {
  if (d.mode !== 'layout') return singleSize(d);
  const [, width, height] = LAYOUTS[d.layout];
  return { width, height };
}
/** 畫到 ctx（畫布的大小就是成品的大小） */
export function paintDoc(
  ctx: Ctx,
  d: DrawnDoc,
  table: LayoutTable,
  image?: Bitmap,
  wiggle = 0,
): void {
  if (d.mode !== 'layout') {
    drawSingle(ctx, d, wiggle);
    return;
  }
  const { width, height } = sizeOf(d);
  const k = ctx.canvas.width / width;
  drawPicture(ctx, { width, height, items: table[d.layout]({ d, k, wiggle, image }) }, k);
}
/** 預覽與匯出用的一張：內容都在 finish 裡畫 */
export function docPicture(
  d: DrawnDoc,
  table: LayoutTable,
  image?: Bitmap,
): { picture: Picture; finish: PictureFinish } {
  return {
    picture: { ...sizeOf(d), items: [] },
    finish: (ctx) => paintDoc(ctx, d, table, image),
  };
}
