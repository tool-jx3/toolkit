/**
 * 光束機關的規則（純計算）：光束怎麼走、推得到哪裡、一面鏡子怎麼推過去、整組怎麼排順序。
 * 規則是本站定的（雙面的斜鏡、只有 / 與 \ 兩種角度）；原作 ttrpg-mirror-puzzle-generator 未授權，只參考功能，沒有用它的程式與文字。
 */

/** 0 東、1 南、2 西、3 北 */
export type Dir = 0 | 1 | 2 | 3;
export const DX = [1, 0, -1, 0] as const;
export const DY = [0, 1, 0, -1] as const;
/** 0＝/、1＝\ */
export type Angle = 0 | 1;
export const reflect = (d: Dir, o: Angle): Dir => (o === 0 ? 3 - d : d ^ 1) as Dir;
export const opposite = (d: Dir): Dir => ((d + 2) % 4) as Dir;

/** 牆、地板、柱子（擋光也擋人）、坑（光過得去，人與鏡子不行）、玻璃（同坑） */
export const WALL = '#';
export const FLOOR = '.';
export const PILLAR = 'O';
export const PIT = '~';
export const GLASS = '=';

export type MirrorKind = 'turn' | 'push' | 'free' | 'fixed';
export interface Mirror {
  x: number;
  y: number;
  o: Angle;
  kind: MirrorKind;
}
export interface Spot {
  x: number;
  y: number;
}
export interface Move {
  /** 第幾面鏡子 */
  m: number;
  type: 'push' | 'turn';
  dir?: Dir;
  /** 推幾格 */
  n?: number;
}
export interface Puzzle {
  cols: number;
  rows: number;
  /** 一列接一列，每格一個字 */
  cells: string;
  emitter: Spot & { dir: Dir };
  /** 牆上的水晶；光從房間裡打到就亮 */
  target: Spot;
  traps: Spot[];
  /** 進來的門、打開的門（都在牆上） */
  entry: Spot;
  exit: Spot;
  start: Mirror[];
  solved: Mirror[];
  moves: Move[];
  /** 照 moves 做的時候會碰到陷阱（找不到安全的順序） */
  unsafe: boolean;
  /** 最少要動幾面鏡子（證明過的下限） */
  least: number;
}

export interface Beam {
  /** 折點（含起點與終點） */
  points: Spot[];
  /** 經過的格子（不含起點與終點的牆） */
  cells: number[];
  end: Spot;
  /** 終點前的方向 */
  dir: Dir;
}

/** 把鏡子放進格子：−1 沒有、0 /、1 \ */
export function mirrorGrid(
  p: Pick<Puzzle, 'cols' | 'rows'>,
  mirrors: readonly Mirror[],
): Int8Array {
  const g = new Int8Array(p.cols * p.rows).fill(-1);
  for (const m of mirrors) g[m.y * p.cols + m.x] = m.o;
  return g;
}

const blocksBeam = (c: string | undefined) => c === undefined || c === WALL || c === PILLAR;

export function trace(p: Puzzle, grid: Int8Array): Beam {
  let { x, y, dir } = p.emitter as { x: number; y: number; dir: Dir };
  const points: Spot[] = [{ x, y }];
  const cells: number[] = [];
  for (let guard = 0; guard < p.cols * p.rows * 4; guard++) {
    x += DX[dir];
    y += DY[dir];
    const i = y * p.cols + x;
    if (x < 0 || y < 0 || x >= p.cols || y >= p.rows || blocksBeam(p.cells[i])) break;
    cells.push(i);
    const o = grid[i] as number;
    if (o >= 0) {
      points.push({ x, y });
      dir = reflect(dir, o as Angle);
    }
  }
  points.push({ x, y });
  return { points, cells, end: { x, y }, dir };
}

const same = (a: Spot, b: Spot) => a.x === b.x && a.y === b.y;
export const lit = (p: Puzzle, b: Beam): boolean => same(b.end, p.target);
export const trapHit = (p: Puzzle, b: Beam): number => p.traps.findIndex((t) => same(t, b.end));

/** 人從 from 走得到的格子（鏡子擋路）；avoid：不走進的格子 */
export function walkable(
  p: Pick<Puzzle, 'cols' | 'rows' | 'cells'>,
  grid: Int8Array,
  from: number,
  avoid?: ReadonlySet<number>,
): Uint8Array {
  const seen = new Uint8Array(p.cols * p.rows);
  if (p.cells[from] !== FLOOR || (grid[from] as number) >= 0) return seen;
  const todo = [from];
  seen[from] = 1;
  while (todo.length) {
    const i = todo.pop() as number;
    const x = i % p.cols;
    for (let d = 0; d < 4; d++) {
      const nx = x + (DX[d] as number);
      const j = i + (DX[d] as number) + (DY[d] as number) * p.cols;
      if (nx < 0 || nx >= p.cols || seen[j] || p.cells[j] !== FLOOR || (grid[j] as number) >= 0)
        continue;
      if (avoid?.has(j)) continue;
      seen[j] = 1;
      todo.push(j);
    }
  }
  return seen;
}

/** 進門後站的那一格 */
export function entryCell(p: Pick<Puzzle, 'cols' | 'rows' | 'cells' | 'entry'>): number {
  for (let d = 0; d < 4; d++) {
    const x = p.entry.x + (DX[d] as number);
    const y = p.entry.y + (DY[d] as number);
    if (x >= 0 && y >= 0 && x < p.cols && y < p.rows && p.cells[y * p.cols + x] === FLOOR)
      return y * p.cols + x;
  }
  return -1;
}

export interface Position {
  mirrors: Mirror[];
  /** 人在哪一格 */
  at: number;
}

interface Way {
  steps: Move[];
  cost: number;
  next: Position;
  /** 途中打到陷阱 */
  hurt: boolean;
}

/** 一面鏡子從現在的位置推到 goal（其他鏡子不動）；safe：途中光束不可以打到陷阱 */
function pushTo(p: Puzzle, s: Position, m: number, goal: number, safe: boolean): Way | null {
  const me = s.mirrors[m] as Mirror;
  const from = me.y * p.cols + me.x;
  const grid = mirrorGrid(p, s.mirrors);
  const key = (box: number, side: number) => box * 4 + side;
  const prev = new Map<number, number>();
  const seen = new Set<number>();
  /* 狀態：鏡子在哪、人站在它的哪一邊 */
  const open: number[] = [];
  const reachSides = (box: number, at: number, add: (k: number) => void) => {
    grid[from] = -1;
    grid[box] = me.o;
    const w = walkable(p, grid, at);
    for (let d = 0; d < 4; d++) {
      const j = box + (DX[d] as number) + (DY[d] as number) * p.cols;
      if (w[j]) add(key(box, d));
    }
    grid[box] = -1;
  };
  reachSides(from, s.at, (k) => {
    seen.add(k);
    open.push(k);
    prev.set(k, -1);
  });
  let end = -1;
  for (let head = 0; head < open.length && end < 0; head++) {
    const k = open[head] as number;
    const box = k >> 2;
    const side = k & 3;
    const d = opposite(side as Dir);
    const to = box + DX[d] + DY[d] * p.cols;
    if (p.cells[to] !== FLOOR || (to !== from && (grid[to] as number) >= 0)) continue;
    if (safe) {
      grid[from] = -1;
      grid[to] = me.o;
      const bad = trapHit(p, trace(p, grid)) >= 0;
      grid[to] = -1;
      if (bad) continue;
    }
    const after: number[] = [];
    reachSides(to, box, (n) => after.push(n));
    /* 剛推完，人就站在原來鏡子的位置 */
    const here = key(to, side);
    if (!seen.has(here)) {
      seen.add(here);
      open.push(here);
      prev.set(here, k);
    }
    for (const n of after)
      if (!seen.has(n)) {
        seen.add(n);
        open.push(n);
        prev.set(n, k);
      }
    if (to === goal) end = here;
  }
  if (from === goal) return { steps: [], cost: 0, next: s, hurt: false };
  if (end < 0) return null;
  const boxes: number[] = [];
  let k = end;
  while (k >= 0) {
    if (!boxes.length || boxes[0] !== k >> 2) boxes.unshift(k >> 2);
    k = prev.get(k) ?? -1;
  }
  const steps: Move[] = [];
  for (let i = 1; i < boxes.length; i++) {
    const diff = (boxes[i] as number) - (boxes[i - 1] as number);
    const dir = [1, p.cols, -1, -p.cols].indexOf(diff) as number as Dir;
    const tail = steps[steps.length - 1];
    if (tail && tail.dir === dir) tail.n = (tail.n ?? 0) + 1;
    else steps.push({ m, type: 'push', dir, n: 1 });
  }
  const mirrors = s.mirrors.map((v, i) =>
    i === m ? { ...v, x: goal % p.cols, y: Math.floor(goal / p.cols) } : v,
  );
  const lastDir = steps[steps.length - 1]?.dir as Dir;
  return {
    steps,
    cost: boxes.length - 1,
    next: { mirrors, at: goal - DX[lastDir] - DY[lastDir] * p.cols },
    hurt: false,
  };
}

function turnWay(p: Puzzle, s: Position, m: number, safe: boolean): Way | null {
  const me = s.mirrors[m] as Mirror;
  const grid = mirrorGrid(p, s.mirrors);
  const w = walkable(p, grid, s.at);
  const i = me.y * p.cols + me.x;
  let at = -1;
  for (let d = 0; d < 4; d++) {
    const j = i + (DX[d] as number) + (DY[d] as number) * p.cols;
    if (w[j]) at = j;
  }
  if (at < 0) return null;
  const mirrors = s.mirrors.map((v, k) => (k === m ? { ...v, o: (1 - v.o) as Angle } : v));
  const hurt = trapHit(p, trace(p, mirrorGrid(p, mirrors))) >= 0;
  if (safe && hurt) return null;
  return { steps: [{ m, type: 'turn' }], cost: 1, next: { mirrors, at }, hurt };
}

export const posOf = (p: Pick<Puzzle, 'cols'>, m: Spot): number => m.y * p.cols + m.x;

/** 從起始推到解答：試過每一種順序，先找不碰陷阱的，再找步數最少的 */
export function plan(p: Puzzle): { moves: Move[]; unsafe: boolean } | null {
  const todo: { m: number; act: 'push' | 'turn' }[] = [];
  p.start.forEach((s, m) => {
    const g = p.solved[m] as Mirror;
    if (posOf(p, s) !== posOf(p, g)) todo.push({ m, act: 'push' });
    if (s.o !== g.o) todo.push({ m, act: 'turn' });
  });
  for (const safe of [true, false]) {
    let best: { moves: Move[]; cost: number } | null = null;
    let budget = 1500;
    const go = (s: Position, left: typeof todo, moves: Move[], cost: number) => {
      if (best && cost >= best.cost) return;
      if (!left.length) {
        best = { moves, cost };
        return;
      }
      if (budget-- <= 0) return;
      const ways = left
        .map((t) => ({
          t,
          w:
            t.act === 'push'
              ? pushTo(p, s, t.m, posOf(p, p.solved[t.m] as Mirror), safe)
              : turnWay(p, s, t.m, safe),
        }))
        .filter((v): v is { t: (typeof todo)[number]; w: Way } => !!v.w)
        .sort((a, b) => a.w.cost - b.w.cost);
      for (const { t, w } of ways)
        go(
          w.next,
          left.filter((v) => v !== t),
          [...moves, ...w.steps],
          cost + w.cost,
        );
    };
    go({ mirrors: p.start, at: entryCell(p) }, todo, [], 0);
    const found = best as { moves: Move[]; cost: number } | null;
    if (found) return { moves: found.moves, unsafe: !safe };
  }
  return null;
}

/** 照著 moves 做一遍；每一步（推幾格算一步）之後的樣子。做不到就丟錯 */
export function replay(
  p: Puzzle,
  moves: readonly Move[] = p.moves,
): { mirrors: Mirror[]; beam: Beam; trap: number; crosses: boolean }[] {
  let at = entryCell(p);
  let mirrors = p.start.map((m) => ({ ...m }));
  const out: ReturnType<typeof replay> = [];
  for (const mv of moves) {
    const me = mirrors[mv.m] as Mirror;
    let trap = -1;
    let crosses = false;
    const before = mirrorGrid(p, mirrors);
    const beam = new Set(trace(p, before).cells);
    if (mv.type === 'turn') {
      if (me.kind !== 'turn' && me.kind !== 'free') throw new Error('這面鏡子不能轉');
      const all = walkable(p, before, at);
      const calm = walkable(p, before, at, beam);
      const sides = [0, 1, 2, 3]
        .map((d) => posOf(p, me) + (DX[d] as number) + (DY[d] as number) * p.cols)
        .filter((j) => all[j]);
      if (!sides.length) throw new Error('走不到鏡子旁邊');
      const good = sides.find((j) => calm[j]);
      crosses = good === undefined;
      at = good ?? (sides[0] as number);
      mirrors = mirrors.map((v, i) => (i === mv.m ? { ...v, o: (1 - v.o) as Angle } : v));
      trap = trapHit(p, trace(p, mirrorGrid(p, mirrors)));
    } else {
      if (me.kind !== 'push' && me.kind !== 'free') throw new Error('這面鏡子推不動');
      const d = mv.dir as Dir;
      const stand = posOf(p, me) - DX[d] - DY[d] * p.cols;
      if (!walkable(p, before, at)[stand]) throw new Error('走不到推的位置');
      crosses = !walkable(p, before, at, beam)[stand];
      for (let k = 0; k < (mv.n ?? 1); k++) {
        const cur = mirrors[mv.m] as Mirror;
        const x = cur.x + DX[d];
        const y = cur.y + DY[d];
        const j = y * p.cols + x;
        if (p.cells[j] !== FLOOR || mirrors.some((v) => v.x === x && v.y === y))
          throw new Error('推不過去');
        at = posOf(p, cur);
        mirrors = mirrors.map((v, i) => (i === mv.m ? { ...v, x, y } : v));
        const b = trace(p, mirrorGrid(p, mirrors));
        if (trap < 0) trap = trapHit(p, b);
        if (b.cells.includes(at)) crosses = true;
      }
    }
    out.push({ mirrors, beam: trace(p, mirrorGrid(p, mirrors)), trap, crosses });
  }
  return out;
}
