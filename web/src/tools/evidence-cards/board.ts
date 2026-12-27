/** 盤面：把卡片、自己的圖、文字排在一張大圖上；加上對齊、平均分布、排成格子 */

import { fontFamilyCss } from '@/core/fonts';
import { makeCanvas } from '@/core/image';
import { drawShape, type PictureFinish } from '@/core/vector';
import { coverImage, num, text } from '@/core/vector/kit';
import { backFace, boardGround, frontFace, type Photos } from './face';
import { lookOf, sizeOf } from './look';
import type { Board, Card, CardsDoc, Item } from './model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Layer = HTMLCanvasElement | OffscreenCanvas;

/* ---------- 畫好的卡片先留著，拖曳時只要貼上去 ---------- */

const STEPS = [0.2, 0.35, 0.5, 0.75, 1, 1.5, 2] as const;
interface Kept {
  photos: Photos;
  tick: number;
  made: Map<string, Layer>;
}
const cards = new WeakMap<Card, Kept>();
function layer(w: number, h: number, scale: number, paint: (ctx: Ctx) => void): Layer | null {
  const canvas = makeCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) return null;
  ctx.scale(scale, scale);
  paint(ctx);
  return canvas;
}
/** 卡片的一面，解析度至少是 need 倍（取最接近的一級）；tick 是字型載好的次數 */
export function cardLayer(
  card: Card,
  back: boolean,
  need: number,
  photos: Photos,
  tick: number,
): Layer | null {
  let kept = cards.get(card);
  if (!kept || kept.photos !== photos || kept.tick !== tick) {
    kept = { photos, tick, made: new Map() };
    cards.set(card, kept);
  }
  const step = STEPS.find((s) => s >= need - 0.02) ?? 2;
  const key = `${back}-${step}`;
  const old = kept.made.get(key);
  if (old) return old;
  const face = (back ? backFace(card, photos) : null) ?? frontFace(card, photos);
  const { width, height, items } = face.picture;
  const made = layer(width, height, step, (ctx) => {
    for (const s of items) drawShape(ctx, s);
  });
  if (made) kept.made.set(key, made);
  return made;
}
let ground: {
  key: string;
  board: Pick<Board, 'design' | 'image'>;
  photos: Photos;
  layer: Layer | null;
} | null = null;
function groundLayer(b: Board, scale: number, photos: Photos): Layer | null {
  const key = `${b.w}x${b.h}@${scale}-${b.bare}`;
  if (
    ground?.key === key &&
    ground.board.design === b.design &&
    ground.board.image === b.image &&
    ground.photos === photos
  )
    return ground.layer;
  const made = layer(b.w, b.h, scale, (ctx) => {
    const own = photos(b.image?.id);
    for (const s of own
      ? [coverImage(own, 0, 0, b.w, b.h)]
      : boardGround(b.design, b.bare, b.w, b.h))
      drawShape(ctx, s);
  });
  ground = { key, board: { design: b.design, image: b.image }, photos, layer: made };
  return made;
}

/** 畫一個東西（原點已經移到它的中心、轉好） */
function paintItem(
  ctx: Ctx,
  i: Item,
  d: CardsDoc,
  scale: number,
  photos: Photos,
  tick: number,
): void {
  if (i.kind === 'text') {
    const look = lookOf(d.board.design);
    const lines = i.text.split('\n');
    const size = Math.min(
      i.h / (lines.length * 1.3),
      i.w / Math.max(1, ...lines.map((l) => [...l].length)),
    );
    lines.forEach((l, n) => {
      drawShape(
        ctx,
        text(l, 0, (n - (lines.length - 1) / 2) * size * 1.3, size, {
          anchor: 'middle',
          fill: i.color,
          family: fontFamilyCss(look.title.family),
          weight: look.title.weight,
        }),
      );
    });
    return;
  }
  let source: CanvasImageSource | null = null;
  if (i.kind === 'image') source = photos(i.image?.id)?.source ?? null;
  else {
    const card = d.cards.find((c) => c.id === i.card);
    if (card)
      source = cardLayer(card, i.back, (i.w * scale) / sizeOf(card.design)[0], photos, tick);
  }
  if (!source) return;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, -i.w / 2, -i.h / 2, i.w, i.h);
}
/** 整張盤面（畫在 PictureStage 的 finish 裡，因為有混合模式） */
export const boardFinish =
  (d: CardsDoc, photos: Photos, tick: number, only?: 'items'): PictureFinish =>
  (ctx, scale) => {
    const b = d.board;
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (only !== 'items') {
      const g = groundLayer(b, scale, photos);
      if (g) ctx.drawImage(g, 0, 0, b.w, b.h);
    }
    for (const i of b.items) {
      ctx.save();
      ctx.globalAlpha = i.opacity / 100;
      ctx.globalCompositeOperation = i.blend === 'normal' ? 'source-over' : i.blend;
      if (i.shadow) {
        /* 影子的位移與模糊不受 scale 影響，要自己乘 */
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 14 * scale;
        ctx.shadowOffsetY = 6 * scale;
      }
      ctx.translate(i.x, i.y);
      ctx.rotate((i.rotate * Math.PI) / 180);
      paintItem(ctx, i, d, scale, photos, tick);
      ctx.restore();
    }
    ctx.restore();
  };

/* ---------- 排整齊 ---------- */

export type AlignTo = 'left' | 'centre' | 'right' | 'top' | 'middle' | 'bottom';
/** 對齊：選好幾個時對齊它們的範圍，只有一個時對齊盤面 */
export function alignItems(list: Item[], to: AlignTo, b: Pick<Board, 'w' | 'h'>): void {
  const move = list.filter((i) => !i.locked);
  if (!move.length) return;
  const all = list.length > 1;
  const x0 = all ? Math.min(...list.map((i) => i.x - i.w / 2)) : 0;
  const x1 = all ? Math.max(...list.map((i) => i.x + i.w / 2)) : b.w;
  const y0 = all ? Math.min(...list.map((i) => i.y - i.h / 2)) : 0;
  const y1 = all ? Math.max(...list.map((i) => i.y + i.h / 2)) : b.h;
  for (const i of move) {
    if (to === 'left') i.x = x0 + i.w / 2;
    if (to === 'centre') i.x = (x0 + x1) / 2;
    if (to === 'right') i.x = x1 - i.w / 2;
    if (to === 'top') i.y = y0 + i.h / 2;
    if (to === 'middle') i.y = (y0 + y1) / 2;
    if (to === 'bottom') i.y = y1 - i.h / 2;
  }
}
/** 平均分布：頭尾不動，中間的間隔一樣 */
export function spreadItems(list: Item[], axis: 'x' | 'y'): void {
  const move = list.filter((i) => !i.locked).sort((a, b) => a[axis] - b[axis]);
  if (move.length < 3) return;
  const side = axis === 'x' ? 'w' : 'h';
  const [first, last] = [move[0]!, move.at(-1)!];
  const from = first[axis] - first[side] / 2;
  const to = last[axis] + last[side] / 2;
  const gap = (to - from - move.reduce((s, i) => s + i[side], 0)) / (move.length - 1);
  let at = from;
  for (const i of move) {
    i[axis] = at + i[side] / 2;
    at += i[side] + gap;
  }
}
/** 排成格子：照現在的大小，挑放得下、最接近盤面形狀的欄數，置中 */
export function tidyItems(list: Item[], b: Pick<Board, 'w' | 'h' | 'grid'>): void {
  const move = list.filter((i) => !i.locked);
  if (!move.length) return;
  const w = Math.max(...move.map((i) => i.w));
  const h = Math.max(...move.map((i) => i.h));
  const gap = Math.max(12, Math.min(b.grid, 60));
  let best = { cols: 1, k: 0 };
  for (let cols = 1; cols <= move.length; cols++) {
    const rows = Math.ceil(move.length / cols);
    const k = Math.min(1, (b.w - gap) / (cols * (w + gap)), (b.h - gap) / (rows * (h + gap)));
    if (k > best.k + 1e-6) best = { cols, k };
  }
  const { cols, k } = best;
  const rows = Math.ceil(move.length / cols);
  const [cw, ch] = [(w + gap) * k, (h + gap) * k];
  move.forEach((i, n) => {
    const row = Math.floor(n / cols);
    const inRow = row === rows - 1 ? move.length - row * cols : cols;
    i.w = Math.round(i.w * k);
    i.h = Math.round(i.h * k);
    i.x = Math.round(b.w / 2 + ((n % cols) - (inRow - 1) / 2) * cw);
    i.y = Math.round(b.h / 2 + (row - (rows - 1) / 2) * ch);
  });
}
/** 吸附：左上角貼到格線上 */
export const snapTo = (v: number, size: number, grid: number): number =>
  Math.round((v - size / 2) / grid) * grid + size / 2;
/** 新放上去的位置：盤面中間附近，避開已經有東西的中心 */
export function freeSpot(b: Board, w: number, h: number): [number, number] {
  for (let n = 0; n < 40; n++) {
    const x = b.w / 2 + (n % 8) * b.grid;
    const y = b.h / 2 + (n % 8) * b.grid - Math.floor(n / 8) * b.grid;
    if (!b.items.some((i) => Math.hypot(i.x - x, i.y - y) < b.grid * 0.6))
      return b.snap ? [snapTo(x, w, b.grid), snapTo(y, h, b.grid)] : [x, y];
  }
  return [b.w / 2, b.h / 2];
}
/** 格線（疊在預覽上，不會存進圖裡） */
export const gridPath = (b: Pick<Board, 'w' | 'h' | 'grid'>): string => {
  let d = '';
  for (let x = b.grid; x < b.w; x += b.grid) d += `M${num(x)} 0V${b.h}`;
  for (let y = b.grid; y < b.h; y += b.grid) d += `M0 ${num(y)}H${b.w}`;
  return d;
};
