/** 選單裡的縮圖：現在這個人換上那一個零件的樣子；手上的東西只畫東西 */

import { figureLayers, type Person, type Wear } from '@/core/figure/art';
import { BODY } from '@/core/figure/body';
import { type ItemId, item } from '@/core/figure/items';
import type { Colors } from '@/core/figure/kit';
import type { Look } from '@/core/flat/parts';
import { drawPicture, type Shape } from '@/core/vector';
import { type Character, HAIR_KEYS } from './model';

export const THUMB = 132;
/** 全身的縮圖是直的 */
export const TALL = 208;
/** 哪一種零件要看哪裡：頭的零件用固定的範圍，身體的照體型算 */
export type ThumbView =
  | 'whole'
  | 'eyes'
  | 'mouth'
  | 'head'
  | 'tall'
  | 'long'
  | 'neck'
  | 'wide'
  | 'torso'
  | 'coat'
  | 'waist'
  | 'lower'
  | 'feet'
  | 'hands'
  | 'arms'
  | 'back';
interface Box {
  x: number;
  y: number;
  /** 正方形的邊長 */
  size: number;
}
const square = (cx: number, cy: number, size: number): Box => ({
  x: cx - size / 2,
  y: cy - size / 2,
  size,
});
function boxOf(view: Exclude<ThumbView, 'whole'>, p: Person): Box {
  const b = BODY[p.wear.body];
  switch (view) {
    case 'eyes':
      return square(0, 40, 400);
    case 'mouth':
      return square(0, 130, 260);
    case 'head':
      return square(0, -10, 620);
    case 'tall':
      return square(0, -120, 900);
    case 'long':
      return square(0, 380, 1300);
    case 'neck':
      return square(0, 250, 480);
    case 'wide':
      return square(0, b.waist - 60, 1500);
    case 'torso': {
      const h = b.hip - b.neck + 160;
      return square(0, b.neck + h / 2 - 70, h);
    }
    case 'coat': {
      const h = b.knee - 40;
      return square(0, h / 2 + 170, h + 60);
    }
    case 'waist':
      return square(0, b.waist + 50, 640);
    case 'lower': {
      const h = b.sole - b.waist + 90;
      return square(0, b.waist + h / 2 - 30, h);
    }
    case 'feet': {
      const h = (b.sole - b.crotch) * 0.92;
      return square(0, b.sole - h / 2 + 60, h);
    }
    case 'arms':
      return square(0, 330, 1420);
    case 'hands':
      return square(0, b.waist + 60, 900);
    case 'back':
      return square(0, b.waist + 40, 1700);
  }
}
/**
 * 某一種零件的選單要用的資料，寫成字串：不管那一種零件自己選了什麼，
 * 這樣選了一個零件之後，沒受影響的選單不用整排重畫。
 */
export const thumbKey = (
  a: Character,
  k: keyof Look | keyof Wear,
  group: 'look' | 'wear',
): string =>
  JSON.stringify({
    look: { ...a.look, behind: 'none', ...(group === 'look' ? { [k]: undefined } : {}) },
    wear: { ...a.wear, ...(group === 'wear' ? { [k]: undefined } : {}) },
    colors: a.colors,
    turn: 0,
    eyeSize: a.eyeSize,
  } satisfies Record<keyof Person, unknown>);

/** box.size 是寬；tall 是高多少 px */
function put(ctx: CanvasRenderingContext2D, items: readonly Shape[], box: Box, tall = THUMB): void {
  const k = THUMB / box.size;
  drawPicture(
    ctx,
    {
      width: THUMB,
      height: tall,
      items: [{ type: 'group', items, x: -box.x * k, y: -box.y * k, scale: k }],
    },
    1,
  );
}
/** 換衣服時先放開會擋住的東西 */
const bareWear = (over: Partial<Wear>): Partial<Wear> => {
  const out: Partial<Wear> = { itemL: 'none', itemR: 'none', pack: 'none' };
  if ('armL' in over || 'armR' in over || 'palmL' in over || 'palmR' in over || 'legs' in over)
    return out;
  if ('top' in over || 'belt' in over || 'bottom' in over || 'socks' in over || 'gloves' in over)
    out.outer = 'none';
  if ('bottom' in over || 'belt' in over || 'top' in over || 'socks' in over || 'shoes' in over)
    Object.assign(out, { armL: 'relax', armR: 'relax' });
  if ('socks' in over || 'shoes' in over) out.bottom = 'shorts';
  if ('outer' in over || 'pack' in over || 'hairLength' in over || 'gloves' in over)
    Object.assign(out, { armL: 'relax', armR: 'relax' });
  return out;
};
export function drawPart(
  ctx: CanvasRenderingContext2D,
  p: Person,
  view: ThumbView,
  over: { look?: Partial<Look>; wear?: Partial<Wear> },
): void {
  /* 選頭髮時先把帽子拿掉，不然看不到 */
  const hair = over.look && HAIR_KEYS.some((k) => k in over.look!);
  const person: Person = {
    ...p,
    look: {
      ...p.look,
      ...(hair || over.wear?.hairLength
        ? { hat: 'none', gear: 'none', wear: 'none', horn: 'none' }
        : {}),
      ...over.look,
    },
    wear: { ...p.wear, ...(over.wear ? bareWear(over.wear) : {}), ...over.wear },
  };
  if (view === 'whole') {
    drawWhole(ctx, person);
    return;
  }
  put(
    ctx,
    figureLayers(person).flatMap((l) => l.items),
    boxOf(view, person),
  );
}
/** 全身的縮圖：照高度縮到剛好 */
export function drawWhole(ctx: CanvasRenderingContext2D, p: Person): void {
  const b = BODY[p.wear.body];
  const h = b.sole + 640;
  const size = (h * THUMB) / TALL;
  put(
    ctx,
    figureLayers(p).flatMap((l) => l.items),
    { x: -size / 2, y: b.sole + 50 - h, size },
    TALL,
  );
}

/* 手上的東西大小差很多：先畫一次小的量出範圍，縮圖才會剛好 */
const boxes = new Map<ItemId, Box>();
function itemBox(id: ItemId, shapes: readonly Shape[]): Box {
  const had = boxes.get(id);
  if (had) return had;
  const [n, span] = [100, 2000];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return square(0, 0, 900);
  const k = n / span;
  drawPicture(
    ctx,
    {
      width: n,
      height: n,
      items: [{ type: 'group', items: shapes, x: n / 2, y: n / 2, scale: k }],
    },
    1,
  );
  const { data } = ctx.getImageData(0, 0, n, n);
  let [x0, y0, x1, y1] = [n, n, 0, 0];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (data[(y * n + x) * 4 + 3]! > 20) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
  const size = (Math.max(x1 - x0, y1 - y0) / k) * 1.12;
  const box = square((x0 + x1) / 2 / k - span / 2, (y0 + y1) / 2 / k - span / 2, size);
  boxes.set(id, box);
  return box;
}
export function drawItem(ctx: CanvasRenderingContext2D, id: ItemId, colors: Colors): void {
  const art = item(id, colors);
  if (!art) return;
  /* 順著前臂的東西（槍）是朝下畫的，縮圖轉成橫的 */
  const shapes: Shape[] =
    art.hang === 'aim' ? [{ type: 'group', items: art.shapes, rotate: -90 }] : art.shapes;
  put(ctx, shapes, itemBox(id, shapes));
}
