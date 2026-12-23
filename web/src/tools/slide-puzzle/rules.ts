/**
 * 滑塊機關的出題與求解（純計算）。從已經推到出口的盤面開始隨機擺，把走得到的盤面全部找出來，再挑離出口夠遠的一個當題目：
 * 滑過去就滑得回來，所以每一題都解得開，也知道最少幾步。滑一次（不管幾格）算一步。
 */
import { createRandom } from '@/core/vector/kit';

export interface Block {
  x: number;
  y: number;
  len: number;
  /** h：左右滑、v：上下滑 */
  dir: 'h' | 'v';
}
export interface Step {
  block: number;
  /** 正的是往右或往下 */
  by: number;
}
export interface Slide {
  size: number;
  /** 第 0 塊是要推出去的那一塊（橫的，出口在同一排的右邊） */
  blocks: Block[];
  stones: { x: number; y: number }[];
  /** 最短的解法 */
  steps: Step[];
}
export const LEVEL_IDS = ['easy', 'normal', 'hard', 'expert'] as const;
export type LevelId = (typeof LEVEL_IDS)[number];
/** 最少步數的範圍 */
export const LEVELS: Record<LevelId, readonly [number, number]> = {
  easy: [3, 5],
  normal: [6, 8],
  hard: [9, 12],
  expert: [13, 80],
};
type Board = Pick<Slide, 'size' | 'blocks' | 'stones'>;

const cellsOf = (b: Block): [number, number][] =>
  Array.from({ length: b.len }, (_, i) => (b.dir === 'h' ? [b.x + i, b.y] : [b.x, b.y + i]));

/** 每一格是哪一塊（-1 是空的、-2 是柱子） */
export function occupied(b: Board): Int8Array {
  const g = new Int8Array(b.size * b.size).fill(-1);
  for (const s of b.stones) g[s.y * b.size + s.x] = -2;
  for (const [i, k] of b.blocks.entries()) for (const [x, y] of cellsOf(k)) g[y * b.size + x] = i;
  return g;
}
/** 這一塊往回、往前最多能滑幾格 */
export function room(b: Board, i: number, grid = occupied(b)): [number, number] {
  const k = b.blocks[i]!;
  const step = k.dir === 'h' ? 1 : b.size;
  const at = k.dir === 'h' ? k.x : k.y;
  const head = k.y * b.size + k.x;
  let back = 0;
  while (at - back > 0 && grid[head - (back + 1) * step] === -1) back++;
  let fore = 0;
  while (at + k.len + fore < b.size && grid[head + (k.len + fore) * step] === -1) fore++;
  return [back, fore];
}
export const isOut = (b: Board): boolean => b.blocks[0]!.x + b.blocks[0]!.len === b.size;
export const slid = (blocks: readonly Block[], s: Step): Block[] =>
  blocks.map((k, i) =>
    i === s.block ? (k.dir === 'h' ? { ...k, x: k.x + s.by } : { ...k, y: k.y + s.by }) : k,
  );

interface Explored {
  /** 每個盤面：每一塊的位置（滑動的那個方向） */
  states: Uint8Array[];
  /** 離出口幾步（到不了是 -1） */
  far: Int32Array;
  next: number[][];
}
/** 走得到的盤面全部找出來；超過 limit 個時放棄 */
function explore(b: Board, limit: number): Explored | null {
  const { blocks, size } = b;
  const n = blocks.length;
  const base = new Int8Array(size * size).fill(-1);
  for (const s of b.stones) base[s.y * size + s.x] = -2;
  const head = blocks.map((k) => (k.dir === 'h' ? k.y * size : k.x));
  const step = blocks.map((k) => (k.dir === 'h' ? 1 : size));
  const len = blocks.map((k) => k.len);
  /* 位置都比盤面小，當成 size 進位的一個數（6 × 6、12 塊也不會超過 2^53） */
  const weight = blocks.map((_, i) => size ** i);
  const first = Uint8Array.from(blocks, (k) => (k.dir === 'h' ? k.x : k.y));
  const keys = [first.reduce((a, v, i) => a + v * weight[i]!, 0)];
  const seen = new Map<number, number>([[keys[0]!, 0]]);
  const states = [first];
  const next: number[][] = [];
  const grid = new Int8Array(size * size);
  for (let at = 0; at < states.length; at++) {
    if (states.length > limit) return null;
    const s = states[at]!;
    grid.set(base);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < len[i]!; j++) grid[head[i]! + (s[i]! + j) * step[i]!] = i;
    const to: number[] = [];
    const go = (i: number, by: number) => {
      const key = keys[at]! + by * weight[i]!;
      let id = seen.get(key);
      if (id === undefined) {
        id = states.length;
        seen.set(key, id);
        keys.push(key);
        const t = s.slice();
        t[i] = s[i]! + by;
        states.push(t);
      }
      to.push(id);
    };
    for (let i = 0; i < n; i++) {
      const p = s[i]!;
      for (let k = p - 1; k >= 0 && grid[head[i]! + k * step[i]!] === -1; k--) go(i, k - p);
      for (let k = p + len[i]!; k < size && grid[head[i]! + k * step[i]!] === -1; k++)
        go(i, k - p - len[i]! + 1);
    }
    next.push(to);
  }
  /* 滑過去就滑得回來，所以從出口往回找也走同樣的路 */
  const far = new Int32Array(states.length).fill(-1);
  const queue: number[] = [];
  for (const [i, s] of states.entries())
    if (s[0]! + len[0]! === size) {
      far[i] = 0;
      queue.push(i);
    }
  for (let q = 0; q < queue.length; q++)
    for (const t of next[queue[q]!]!)
      if (far[t] === -1) {
        far[t] = far[queue[q]!]! + 1;
        queue.push(t);
      }
  return { states, far, next };
}
function pathFrom(e: Explored, from: number): Step[] {
  const out: Step[] = [];
  for (let at = from; e.far[at]! > 0; ) {
    const to = e.next[at]!.find((t) => e.far[t] === e.far[at]! - 1)!;
    const [a, b] = [e.states[at]!, e.states[to]!];
    const block = a.findIndex((v, i) => v !== b[i]);
    out.push({ block, by: b[block]! - a[block]! });
    at = to;
  }
  return out;
}
/** 最短的解法；解不開（或太大）時 null */
export function solve(b: Board, limit = 200_000): Step[] | null {
  const e = explore(b, limit);
  return e && e.far[0]! >= 0 ? pathFrom(e, 0) : null;
}
/** 放幾塊（佔格數的比例）：太鬆盤面多到找不完，太緊動不了 */
const FILL: Record<number, readonly [number, number]> = {
  5: [0.24, 0.34],
  6: [0.28, 0.36],
};
/** 總共最多看幾個盤面（出一題不超過半秒） */
const BUDGET = 250_000;

export function makeSlide(o: {
  size: number;
  level: LevelId;
  stones: number;
  seed: number;
}): Slide {
  const { size } = o;
  const [lo, hi] = LEVELS[o.level];
  const r = createRandom(`slide-${o.seed}-${size}-${o.level}-${o.stones}`);
  /** 隨機再放幾塊，放到 want 塊為止 */
  const fill = (b: Board, want: number): Board => {
    const blocks = [...b.blocks];
    const grid = occupied(b);
    for (let t = 0; blocks.length < want && t < 160; t++) {
      const dir = r.next() < 0.56 ? 'v' : 'h';
      const len = r.next() < 0.66 ? 2 : 3;
      const k: Block = {
        x: r.int(0, size - (dir === 'h' ? len : 1)),
        y: r.int(0, size - (dir === 'v' ? len : 1)),
        len,
        dir,
      };
      /* 同一排不放橫的：永遠擋在出口前面 */
      if (dir === 'h' && k.y === blocks[0]!.y) continue;
      const cells = cellsOf(k).map(([x, y]) => y * size + x);
      if (cells.some((c) => grid[c] !== -1)) continue;
      for (const c of cells) grid[c] = blocks.length;
      blocks.push(k);
    }
    return { ...b, blocks };
  };
  const scatter = (): Board => {
    const row = r.int(1, size - 2);
    const stones: Slide['stones'] = [];
    for (let t = 0; stones.length < o.stones && t < 50; t++) {
      const [x, y] = [r.int(0, size - 1), r.int(0, size - 1)];
      if (y !== row && !stones.some((s) => s.x === x && s.y === y)) stones.push({ x, y });
    }
    return fill(
      { size, stones, blocks: [{ x: size - 2, y: row, len: 2, dir: 'h' }] },
      Math.round(size * size * r.range(...FILL[size]!)),
    );
  };
  let best: { slide: Slide; board: Board; far: number } | null = null;
  let left = BUDGET;
  let stuck = 0;
  while (left > 0 && (best?.far ?? 0) < lo) {
    /* 先隨便擺；有不錯的之後換掉一兩塊，更遠就留著，換很多次都沒進步再重擺 */
    let board: Board;
    if (best && stuck < 60) {
      const drop = new Set([
        r.int(1, best.board.blocks.length - 1),
        r.int(1, best.board.blocks.length - 1),
      ]);
      const kept = best.board.blocks.filter((_, i) => !drop.has(i));
      board = fill({ ...best.board, blocks: kept }, best.board.blocks.length + r.int(-1, 1));
    } else board = scatter();
    const most = Math.min(7000, left);
    const e = explore(board, most);
    left -= e ? e.states.length + 40 : most;
    stuck++;
    if (!e) continue;
    let pick = -1;
    for (let i = 0; i < e.far.length; i++)
      if (e.far[i]! > 0 && e.far[i]! <= hi && (pick < 0 || e.far[i]! > e.far[pick]!)) pick = i;
    if (pick < 0) continue;
    const far = e.far[pick]!;
    if (best && far < best.far) continue;
    if (!best || far > best.far) stuck = 0;
    const at = (s: Uint8Array) =>
      board.blocks.map((k, i) => (k.dir === 'h' ? { ...k, x: s[i]! } : { ...k, y: s[i]! }));
    const home = e.far.indexOf(0);
    best = {
      far,
      board: { ...board, blocks: at(e.states[home]!) },
      slide: { size, stones: board.stones, blocks: at(e.states[pick]!), steps: pathFrom(e, pick) },
    };
  }
  return (
    best?.slide ?? {
      size,
      blocks: [
        { x: 0, y: 1, len: 2, dir: 'h' },
        { x: 3, y: 0, len: 2, dir: 'v' },
      ],
      stones: [],
      steps: [
        { block: 1, by: 2 },
        { block: 0, by: size - 2 },
      ],
    }
  );
}
