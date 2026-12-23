/**
 * 管線機關的產生與檢查（純計算）。先隨機長出一棵把所有格子連起來的樹，再把每一格亂轉；
 * 轉回去就是答案，所以一定解得開。方向：1 上、2 右、4 下、8 左。
 */
import { createRandom, shuffled } from '@/core/vector/kit';

export const DIRS = [
  [1, 0, -1],
  [2, 1, 0],
  [4, 0, 1],
  [8, -1, 0],
] as const;
export const opposite = (d: number): number => (d <= 2 ? d * 4 : d / 4);
/** 順時針轉 n 次 */
export const turnMask = (m: number, n: number): number => {
  let v = m;
  for (let i = ((n % 4) + 4) % 4; i > 0; i--) v = ((v << 1) & 15) | (v >> 3);
  return v;
};
export interface Pipes {
  cols: number;
  rows: number;
  /** 解答的接口 */
  solved: number[];
  /** 一開始的接口 */
  start: number[];
  /** 不能轉的 */
  fixed: boolean[];
  /** 源頭是哪一格 */
  source: number;
  /** 要送到的格子（都是末端） */
  sinks: number[];
}
export interface PipeOptions {
  cols: number;
  rows: number;
  sinks: number;
  /** 不能轉的佔幾 % */
  fixed: number;
  seed: number | string;
}
/** 從源頭流得到哪些格子 */
export function flow(
  masks: readonly number[],
  cols: number,
  rows: number,
  source: number,
): boolean[] {
  const wet = masks.map(() => false);
  const todo = [source];
  wet[source] = true;
  while (todo.length) {
    const i = todo.pop()!;
    const [x, y] = [i % cols, Math.floor(i / cols)];
    for (const [d, dx, dy] of DIRS) {
      const [nx, ny] = [x + dx, y + dy];
      if (!(masks[i]! & d) || nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const j = ny * cols + nx;
      if (wet[j] || !(masks[j]! & opposite(d))) continue;
      wet[j] = true;
      todo.push(j);
    }
  }
  return wet;
}
export function makePipes(o: PipeOptions): Pipes {
  const { cols, rows } = o;
  const n = cols * rows;
  for (let round = 0; ; round++) {
    const r = createRandom(`pipes-${o.seed}-${cols}x${rows}-${round}`);
    const solved = new Array<number>(n).fill(0);
    const source = r.int(0, rows - 1) * cols;
    const seen = new Set([source]);
    const edge = [source];
    while (edge.length) {
      /* 多半從最新的一格長（彎彎曲曲），有時從舊的分岔 */
      const at = r.next() < 0.68 ? edge.length - 1 : r.int(0, edge.length - 1);
      const i = edge[at]!;
      const [x, y] = [i % cols, Math.floor(i / cols)];
      const next = shuffled(DIRS, r).find(([, dx, dy]) => {
        const [nx, ny] = [x + dx, y + dy];
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(ny * cols + nx);
      });
      /* 十字接頭怎麼轉都一樣，不要做出來 */
      const ways = [1, 2, 4, 8].filter((d) => solved[i]! & d).length;
      if (!next || ways >= 3) {
        edge.splice(at, 1);
        continue;
      }
      const [d, dx, dy] = next;
      const j = (y + dy) * cols + x + dx;
      solved[i] = solved[i]! | d;
      solved[j] = opposite(d);
      seen.add(j);
      edge.push(j);
    }
    /* 分岔有上限，偶爾會有長不到的格子：換一次 */
    if (seen.size < n && round < 60) continue;
    const ends = solved.flatMap((m, i) => (i !== source && [1, 2, 4, 8].includes(m) ? [i] : []));
    const sinks = shuffled(ends, r)
      .slice(0, Math.max(1, o.sinks))
      .sort((a, b) => a - b);
    const fixed = solved.map((_, i) => i !== source && r.next() * 100 < o.fixed);
    let start = solved;
    for (let tries = 0; tries < 20; tries++) {
      start = solved.map((m, i) => (fixed[i] ? m : turnMask(m, r.int(0, 3))));
      const wet = flow(start, cols, rows, source);
      if (sinks.some((s) => !wet[s])) break;
    }
    return { cols, rows, solved, start, fixed, source, sinks };
  }
}
