/** 格子與放在上面的東西 */
import { THING, type ThingId } from './things';

export const MIN_SIDE = 6;
export const MAX_SIDE = 26;
export const MAX_Z = 12;
export const GROUNDS = [
  'grass',
  'dirt',
  'path',
  'cobble',
  'sand',
  'snow',
  'ice',
  'stone',
  'planks',
  'tiles',
  'marble',
  'tatami',
  'road',
  'lava',
  'water',
  'none',
] as const;
export type Ground = (typeof GROUNDS)[number];
export interface Cell {
  g: Ground;
  /** 高幾階（一階半格）；水是水面 */
  z: number;
}
export interface Item {
  k: ThingId;
  x: number;
  y: number;
  /** 轉幾次 90° */
  r: number;
  /** 第幾種顏色 */
  c: number;
}
/** 轉過之後佔幾格 */
export const sizeOf = (i: Pick<Item, 'k' | 'r'>): [number, number] => {
  const t = THING[i.k];
  return i.r % 2 ? [t.h, t.w] : [t.w, t.h];
};
export const covers = (i: Item, x: number, y: number): boolean => {
  const [w, h] = sizeOf(i);
  return x >= i.x && y >= i.y && x < i.x + w && y < i.y + h;
};
/** 地毯鋪在別的東西下面，不佔位置 */
export const isFlat = (k: ThingId): boolean =>
  k === 'rug' || k === 'bridge' || k === 'pier' || k === 'lily';
export const clash = (a: Item, b: Item): boolean => {
  if (isFlat(a.k) !== isFlat(b.k)) return false;
  const [aw, ah] = sizeOf(a);
  const [bw, bh] = sizeOf(b);
  return a.x < b.x + bw && b.x < a.x + aw && a.y < b.y + bh && b.y < a.y + ah;
};
/** 放一個東西：同一個位置原本的拿掉；放不下回傳 false */
export function place(d: { w: number; h: number; items: Item[] }, item: Item): boolean {
  const [w, h] = sizeOf(item);
  if (item.x < 0 || item.y < 0 || item.x + w > d.w || item.y + h > d.h) return false;
  d.items = d.items.filter((o) => !clash(o, item));
  d.items.push(item);
  return true;
}
