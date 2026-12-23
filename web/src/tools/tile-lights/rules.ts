/**
 * 石板機關的出題與求解（純計算）。每一塊按兩次等於沒按、順序也不影響，所以是「每塊按或不按」的二進位方程式：
 * 用消去法求一組解，再加上所有「按了等於沒按」的組合，取按最少的。
 */
import { createRandom, shuffled } from '@/core/vector/kit';

/** cross：自己與上下左右、diagonal：自己與四個斜角、ring：自己與周圍八塊、beside：只有上下左右（自己不變） */
export const LINKS = ['cross', 'diagonal', 'ring', 'beside'] as const;
export type Link = (typeof LINKS)[number];
export const LEVEL_IDS = ['easy', 'normal', 'hard'] as const;
export type LevelId = (typeof LEVEL_IDS)[number];
/** 最少要按幾塊 */
export const LEVELS: Record<LevelId, readonly [number, number]> = {
  easy: [2, 4],
  normal: [5, 7],
  hard: [8, 14],
};
export interface Lights {
  cols: number;
  rows: number;
  /** 沒有石板的格子 */
  holes: number[];
  /** 按第 i 格會變的格子（缺格是空的） */
  touch: number[][];
  /** 一開始亮著的 */
  start: boolean[];
  /** 最少的按法 */
  press: number[];
}
const NEAR: Record<Link, readonly (readonly [number, number])[]> = {
  cross: [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  diagonal: [
    [0, 0],
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ],
  ring: [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => [x, y] as const)),
  beside: [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
};
export function touchOf(
  cols: number,
  rows: number,
  link: Link,
  holes: readonly number[],
): number[][] {
  const gone = new Set(holes);
  return Array.from({ length: cols * rows }, (_, i) => {
    if (gone.has(i)) return [];
    const x = i % cols;
    const y = Math.floor(i / cols);
    return NEAR[link].flatMap(([dx, dy]) => {
      const [a, b] = [x + dx, y + dy];
      const j = b * cols + a;
      return a >= 0 && b >= 0 && a < cols && b < rows && !gone.has(j) ? [j] : [];
    });
  });
}
const bits = (n: bigint): number => {
  let c = 0;
  for (let v = n; v; v &= v - 1n) c++;
  return c;
};
/** 變動 want（1＝要變）最少按哪幾塊；沒有解回傳 null */
export function solve(touch: readonly number[][], want: readonly boolean[]): number[] | null {
  const n = touch.length;
  /* 每一格一條式子：低 n 位是按哪幾塊會影響它，第 n 位是要不要變 */
  const rows = Array.from({ length: n }, (_, i) => (want[i] ? 1n << BigInt(n) : 0n));
  for (const [i, list] of touch.entries()) for (const j of list) rows[j]! ^= 1n << BigInt(i);
  const pivot: number[] = [];
  let at = 0;
  for (let c = 0; c < n && at < n; c++) {
    const bit = 1n << BigInt(c);
    const p = rows.findIndex((r, i) => i >= at && r & bit);
    if (p < 0) continue;
    [rows[at], rows[p]] = [rows[p]!, rows[at]!];
    for (let i = 0; i < n; i++) if (i !== at && rows[i]! & bit) rows[i]! ^= rows[at]!;
    pivot.push(c);
    at++;
  }
  if (rows.slice(at).some(Boolean)) return null;
  const full = 1n << BigInt(n);
  let best = 0n;
  for (const [i, c] of pivot.entries()) if (rows[i]! & full) best |= 1n << BigInt(c);
  /* 按了等於沒按的組合（缺格不算） */
  const free = Array.from({ length: n }, (_, c) => c).filter(
    (c) => !pivot.includes(c) && touch[c]!.length,
  );
  const nil = free.map((c) => {
    let v = 1n << BigInt(c);
    for (const [i, p] of pivot.entries()) if (rows[i]! & (1n << BigInt(c))) v |= 1n << BigInt(p);
    return v;
  });
  /* 一次換一個（格雷碼）；組合太多時只看前面的 */
  let now = best;
  let least = bits(best);
  const total = 2 ** Math.min(nil.length, 13);
  for (let k = 1; k < total; k++) {
    now ^= nil[31 - Math.clz32(k & -k)]!;
    const c = bits(now);
    if (c < least) {
      least = c;
      best = now;
    }
  }
  return Array.from({ length: n }, (_, i) => i).filter((i) => best & (1n << BigInt(i)));
}
export function makeLights(o: {
  cols: number;
  rows: number;
  link: Link;
  /** 缺幾格 */
  holes: number;
  level: LevelId;
  /** 目標：全部亮（true）或全部暗 */
  lit: boolean;
  seed: number;
}): Lights {
  const n = o.cols * o.rows;
  const r = createRandom(`lights-${o.seed}-${o.cols}-${o.rows}-${o.link}-${o.holes}-${o.level}`);
  const [lo, hi] = LEVELS[o.level];
  let best: Lights | null = null;
  for (let t = 0; t < 30 && (best?.press.length ?? 0) < lo; t++) {
    const holes = shuffled(
      Array.from({ length: n }, (_, i) => i),
      r,
    )
      .slice(0, Math.min(o.holes, n - 4))
      .sort((a, b) => a - b);
    const touch = touchOf(o.cols, o.rows, o.link, holes);
    const can = touch.flatMap((l, i) => (l.length ? [i] : []));
    const flip = Array<boolean>(n).fill(false);
    for (const i of shuffled(can, r).slice(0, r.int(lo, hi)))
      for (const j of touch[i]!) flip[j] = !flip[j];
    const press = solve(touch, flip);
    if (!press?.length || press.length > hi || (best && press.length <= best.press.length))
      continue;
    const start = flip.map((f, i) => !holes.includes(i) && f !== o.lit);
    best = { cols: o.cols, rows: o.rows, holes, touch, start, press };
  }
  if (best) return best;
  const touch = touchOf(o.cols, o.rows, o.link, []);
  const start = Array<boolean>(n).fill(o.lit);
  for (const j of touch[0]!) start[j] = !start[j];
  return { cols: o.cols, rows: o.rows, holes: [], touch, start, press: [0] };
}
