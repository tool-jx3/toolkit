/**
 * 照範例長滿：框起來的一塊（選中的圖層疊在一起看）當範例，用 `@/core/wfc` 學「什麼旁邊可以有什麼」，
 * 再長到整張地圖。範例自己留在原地；大圖塊的每一小格各算一種，長完再把湊得齊的組回去、湊不齊的拿掉。
 */
import type { LearnProblem } from '@/core/wfc';
import { newInstanceId, placed, placeParts, turnedSpan } from './large';
import type { Cell, Placed, TileMap } from './types';

export interface SampleBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 選取的格子的外框 */
export function boxOf(selection: readonly number[], width: number): SampleBox | null {
  if (!selection.length) return null;
  let [x0, y0, x1, y1] = [Infinity, Infinity, 0, 0];
  for (const i of selection) {
    x0 = Math.min(x0, i % width);
    x1 = Math.max(x1, i % width);
    y0 = Math.min(y0, Math.floor(i / width));
    y1 = Math.max(y1, Math.floor(i / width));
  }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
const keyOf = (c: Cell): string =>
  c ? `${c.t}|${c.r}|${c.f ? 1 : 0}|${c.p ? c.p.join() : ''}` : '';

export interface GrowPlan {
  /** 範例（值是 `kinds` 的第幾個） */
  sample: { width: number; height: number; cells: number[] };
  /** 每一種格子在各圖層放什麼 */
  kinds: Cell[][];
  /** 先固定的格子（-1＝要長的） */
  fixed: number[];
  /** 長出來也不換掉的格子（範例裡沒有的東西） */
  keep: boolean[];
}
/** empty＝只長在空的格子，其他的照原樣、還要接得起來 */
export function planGrow(
  map: TileMap,
  layers: readonly number[],
  box: SampleBox,
  empty: boolean,
): GrowPlan {
  const kinds: Cell[][] = [];
  const at = new Map<string, number>();
  const cellsAt = (i: number) => layers.map((l) => map.layers[l]!.cells[i] ?? null);
  const cells: number[] = [];
  const inside = new Set<number>();
  for (let y = 0; y < box.h; y++)
    for (let x = 0; x < box.w; x++) {
      const i = (box.y + y) * map.width + box.x + x;
      inside.add(i);
      const v = cellsAt(i);
      const key = v.map(keyOf).join('/');
      let k = at.get(key);
      if (k === undefined) {
        k = kinds.push(v) - 1;
        at.set(key, k);
      }
      cells.push(k);
    }
  const n = map.width * map.height;
  const fixed = new Array<number>(n).fill(-1);
  const keep = new Array<boolean>(n).fill(false);
  for (let i = 0; i < n; i++) {
    if (!inside.has(i) && !empty) continue;
    const v = cellsAt(i);
    if (!inside.has(i) && v.every((c) => !c)) continue;
    const k = at.get(v.map(keyOf).join('/'));
    if (k === undefined) keep[i] = true;
    else fixed[i] = k;
  }
  return { sample: { width: box.w, height: box.h, cells }, kinds, fixed, keep };
}
/** 長好的格子放回地圖；回傳新地圖與沒長出來的格數 */
export function applyGrow(
  map: TileMap,
  layers: readonly number[],
  plan: GrowPlan,
  grown: ArrayLike<number>,
): { map: TileMap; holes: number } {
  let holes = 0;
  const next = map.layers.map((l, li) => {
    const slot = layers.indexOf(li);
    if (slot < 0) return l;
    const cells = l.cells.map((old, i): Cell => {
      /* 本來就在的（範例、不換掉的）原封不動 */
      if (plan.keep[i] || plan.fixed[i]! >= 0) return old;
      const k = grown[i]!;
      if (k < 0) {
        if (slot === 0) holes++;
        return null;
      }
      const c = plan.kinds[k]![slot]!;
      return c ? (c.p ? { ...c, i: '' } : placed(c.t, c.r, c.f)) : null;
    });
    joinLarge(cells, map.width, map.height);
    return { ...l, cells };
  });
  return { map: { ...map, layers: next }, holes };
}
/** 新長出來的大圖塊（i 是空字串）：從左上角那一塊起湊得齊就給編號，湊不齊的拿掉 */
function joinLarge(cells: Cell[], width: number, height: number): void {
  const spans = new Map<string, [number, number]>();
  for (const c of cells)
    if (c?.p) {
      const s = spans.get(c.t) ?? [1, 1];
      spans.set(c.t, [Math.max(s[0], c.p[0] + 1), Math.max(s[1], c.p[1] + 1)]);
    }
  const loose = (c: Cell): c is Placed => !!c?.p && c.i === '';
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]!;
    if (!loose(c)) continue;
    const span = spans.get(c.t)!;
    const parts = placeParts(span, c.r, c.f);
    const me = parts.find((p) => p[0] === c.p![0] && p[1] === c.p![1])!;
    const [w, h] = turnedSpan(span, c.r);
    const x0 = (i % width) - me[2];
    const y0 = Math.floor(i / width) - me[3];
    const fits = x0 >= 0 && y0 >= 0 && x0 + w <= width && y0 + h <= height;
    const spots = fits ? parts.map((p) => (y0 + p[3]) * width + x0 + p[2]) : [];
    const whole =
      fits &&
      parts.every((p, j) => {
        const o = cells[spots[j]!] ?? null;
        return (
          loose(o) &&
          o.t === c.t &&
          o.r === c.r &&
          o.f === c.f &&
          o.p![0] === p[0] &&
          o.p![1] === p[1]
        );
      });
    if (!whole) {
      cells[i] = null;
      continue;
    }
    const id = newInstanceId();
    for (const s of spots) cells[s] = { ...(cells[s] as Placed), i: id };
  }
}
export type GrowProblem = LearnProblem | 'failed' | 'layer';
