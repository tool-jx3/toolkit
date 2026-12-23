/** 第一人稱迷宮：產生迷宮、放東西、算最短的路（純計算） */
import { createRandom, shuffled } from '@/core/vector/kit';

export const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
export interface Maze {
  /** 格子數（牆也佔一格），寬高都是單數 */
  w: number;
  h: number;
  /** 1 是牆、0 是路 */
  wall: number[];
  start: number;
  /** 一開始朝哪邊（0 北、1 東、2 南、3 西） */
  face: number;
  /** 出口的門（牆的格子） */
  exit: number;
  /** 站在哪一格、往門走就出去了 */
  gate: number;
  /** 紙條放在哪裡（照紙條的順序） */
  notes: number[];
  keys: number[];
}
export const MAX_NOTES = 8;
/** 從 from 走到每一格的步數；走不到是 -1 */
export function distances(m: Pick<Maze, 'w' | 'wall'>, from: number): number[] {
  const d = m.wall.map(() => -1);
  d[from] = 0;
  const queue = [from];
  for (const at of queue)
    for (const [x, y] of DIRS) {
      const to = at + x + y * m.w;
      if (m.wall[to] === 0 && d[to] === -1) {
        d[to] = d[at]! + 1;
        queue.push(to);
      }
    }
  return d;
}
/** 最短的路，頭尾都算 */
export function route(m: Pick<Maze, 'w' | 'wall'>, from: number, to: number): number[] {
  const d = distances(m, to);
  if (d[from]! < 0) return [];
  const out = [from];
  let at = from;
  while (at !== to) {
    const next = DIRS.map(([x, y]) => at + x + y * m.w).find((n) => d[n] === d[at]! - 1);
    if (next === undefined) return [];
    at = next;
    out.push(at);
  }
  return out;
}
/** 起點 → 每一把鑰匙（近的先）→ 出口 */
export function fullRoute(m: Maze): number[] {
  let at = m.start;
  const left = [...m.keys];
  const out = [at];
  while (left.length) {
    const d = distances(m, at);
    left.sort((a, b) => d[a]! - d[b]!);
    const k = left.shift()!;
    out.push(...route(m, at, k).slice(1));
    at = k;
  }
  out.push(...route(m, at, m.gate).slice(1));
  return out;
}
export function makeMaze(o: {
  cols: number;
  rows: number;
  /** 0～100：打通多少死路，路越多越好走 */
  loops: number;
  notes: number;
  keys: number;
  seed: number;
}): Maze {
  const r = createRandom(`maze-${o.cols}-${o.rows}-${o.loops}-${o.seed}`);
  const w = o.cols * 2 + 1;
  const h = o.rows * 2 + 1;
  const wall = Array<number>(w * h).fill(1);
  const cell = (x: number, y: number) => (y * 2 + 1) * w + x * 2 + 1;
  /* 走到底再退回來，偶爾從中間岔出去 */
  const stack = [[r.int(0, o.cols - 1), r.int(0, o.rows - 1)] as [number, number]];
  wall[cell(...stack[0]!)] = 0;
  while (stack.length) {
    const i = r.next() < 0.82 ? stack.length - 1 : r.int(0, stack.length - 1);
    const [x, y] = stack[i]!;
    const list = DIRS.filter(([dx, dy]) => {
      const [a, b] = [x + dx, y + dy];
      return a >= 0 && b >= 0 && a < o.cols && b < o.rows && wall[cell(a, b)] === 1;
    });
    if (!list.length) {
      stack.splice(i, 1);
      continue;
    }
    const [dx, dy] = r.pick(list);
    wall[cell(x, y) + dx + dy * w] = 0;
    wall[cell(x + dx, y + dy)] = 0;
    stack.push([x + dx, y + dy]);
  }
  const open = (at: number) => DIRS.filter(([x, y]) => wall[at + x + y * w] === 0);
  const cells = Array.from({ length: o.cols * o.rows }, (_, i) =>
    cell(i % o.cols, Math.floor(i / o.cols)),
  );
  for (const c of shuffled(cells, r)) {
    if (open(c).length !== 1 || r.next() * 100 >= o.loops) continue;
    const [cx, cy] = [c % w, Math.floor(c / w)];
    const list = DIRS.filter(
      ([x, y]) =>
        cx + x * 2 > 0 &&
        cy + y * 2 > 0 &&
        cx + x * 2 < w &&
        cy + y * 2 < h &&
        wall[c + x + y * w] === 1,
    );
    if (list.length) {
      const [x, y] = r.pick(list);
      wall[c + x + y * w] = 0;
    }
  }
  const m = { w, h, wall };
  /* 起點與出口：離得最遠的兩端；出口的門開在最外圈的牆上 */
  const far = (from: number, list: readonly number[]) => {
    const d = distances(m, from);
    return list.reduce((a, b) => (d[b]! > d[a]! ? b : a));
  };
  const border = cells.filter((c) => {
    const [x, y] = [c % w, Math.floor(c / w)];
    return x === 1 || y === 1 || x === w - 2 || y === h - 2;
  });
  const start = far(border[0]!, cells);
  const gate = far(
    start,
    border.filter((c) => c !== start),
  );
  const [gx, gy] = [gate % w, Math.floor(gate / w)];
  const exit = gy === 1 ? gate - w : gy === h - 2 ? gate + w : gx === 1 ? gate - 1 : gate + 1;
  const face = DIRS.findIndex(([x, y]) => wall[start + x + y * w] === 0);
  /* 東西放在死路，不夠再放一般的格子；離起點近的先放紙條 */
  const free = shuffled(
    cells.filter((c) => c !== start && c !== gate),
    r,
  ).sort((a, b) => Number(open(a).length !== 1) - Number(open(b).length !== 1));
  const take = free.slice(0, Math.min(free.length, o.notes + o.keys));
  const keys = take.slice(0, Math.min(o.keys, take.length));
  const d = distances(m, start);
  const notes = take.slice(keys.length).sort((a, b) => d[a]! - d[b]!);
  return { ...m, start, face, exit, gate, notes, keys };
}
