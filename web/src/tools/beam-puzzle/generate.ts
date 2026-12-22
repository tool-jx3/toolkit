/**
 * 出題（同樣的設定與種子每次一樣）：
 * 1. 蓋房間：外牆、幾段內牆與柱子。
 * 2. 從牆上的發射器走一條轉 N 次的光，轉彎的地方放鏡子，打到牆的地方是水晶——這就是解答。
 * 3. 堵捷徑：不管鏡子放哪裡，都至少要轉 N 次；有更短的走法就在上面加柱子。
 * 4. 加不相干的鏡子、陷阱、坑、玻璃。
 * 5. 從解答倒著推（拉）鏡子、轉鏡子，弄亂成起始的樣子——所以一定推得回來。
 * 6. 檢查：起始沒亮、沒打到陷阱、動一兩面鏡子不會亮；再重排成最短、安全的順序，照做一遍確認會亮。
 */
import { createRandom, type Random } from '@/core/timeline/random';
import {
  type Angle,
  type Dir,
  DX,
  DY,
  entryCell,
  FLOOR,
  GLASS,
  lit,
  type Mirror,
  type MirrorKind,
  mirrorGrid,
  opposite,
  PILLAR,
  PIT,
  type Puzzle,
  plan,
  posOf,
  reflect,
  replay,
  type Spot,
  trace,
  trapHit,
  WALL,
  walkable,
} from './core';

export const LEVELS = ['easy', 'normal', 'hard'] as const;
export type Level = (typeof LEVELS)[number];
export const MODES = ['turn', 'push', 'mix'] as const;
export type Mode = (typeof MODES)[number];

export interface GenOptions {
  seed: number;
  cols: number;
  rows: number;
  level: Level;
  mode: Mode;
  traps: number;
  pits: number;
  decoys: number;
}

/** 光要轉幾次、至少要動幾面 */
export const RULES: Record<Mode, Record<Level, { bends: number; moved: number }>> = {
  turn: {
    easy: { bends: 3, moved: 2 },
    normal: { bends: 5, moved: 3 },
    hard: { bends: 7, moved: 4 },
  },
  push: {
    easy: { bends: 2, moved: 2 },
    normal: { bends: 3, moved: 3 },
    hard: { bends: 4, moved: 3 },
  },
  mix: {
    easy: { bends: 3, moved: 2 },
    normal: { bends: 4, moved: 3 },
    hard: { bends: 5, moved: 3 },
  },
};

type Room = Pick<Puzzle, 'cols' | 'rows'> & { cells: string[] };

function build(o: GenOptions, rng: Random): Room {
  const { cols, rows } = o;
  const cells: string[] = Array.from({ length: cols * rows }, (_, i) => {
    const x = i % cols;
    const y = Math.floor(i / cols);
    return x === 0 || y === 0 || x === cols - 1 || y === rows - 1 ? WALL : FLOOR;
  });
  const area = (cols - 2) * (rows - 2);
  /* 內牆：從外牆或中間伸出來的短牆 */
  const bars = Math.round(area / 45);
  for (let k = 0; k < bars; k++) {
    const len = 2 + Math.floor(rng.next() * 3);
    const across = rng.next() < 0.5;
    const x = 1 + Math.floor(rng.next() * (cols - 2));
    const y = 1 + Math.floor(rng.next() * (rows - 2));
    for (let i = 0; i < len; i++) {
      const px = across ? x + i : x;
      const py = across ? y : y + i;
      if (px < cols - 1 && py < rows - 1) cells[py * cols + px] = WALL;
    }
  }
  const pillars = Math.round(area / 30);
  for (let k = 0; k < pillars; k++) {
    const i =
      (1 + Math.floor(rng.next() * (rows - 2))) * cols + 1 + Math.floor(rng.next() * (cols - 2));
    if (cells[i] === FLOOR) cells[i] = PILLAR;
  }
  return { cols, rows, cells };
}

interface Route {
  emitter: Spot & { dir: Dir };
  mirrors: { x: number; y: number; o: Angle }[];
  target: Spot;
  cells: Set<number>;
}

function layRoute(r: Room, bends: number, rng: Random): Route | null {
  const { cols, rows, cells } = r;
  const side = rng.int(0, 3) as Dir;
  /* 發射器在外牆上，往裡面射 */
  const dir = opposite(side);
  const horizontal = side === 0 || side === 2;
  const along = 2 + Math.floor(rng.next() * ((horizontal ? rows : cols) - 4));
  const emitter = {
    x: horizontal ? (side === 0 ? cols - 1 : 0) : along,
    y: horizontal ? along : side === 1 ? rows - 1 : 0,
    dir,
  };
  const used = new Set<number>();
  const mirrors: Route['mirrors'] = [];
  const at = new Set<number>();
  let { x, y } = emitter;
  let d = dir;
  for (let k = 0; k <= bends; k++) {
    const line: number[] = [];
    let px = x;
    let py = y;
    for (;;) {
      px += DX[d];
      py += DY[d];
      const i = py * cols + px;
      if (cells[i] !== FLOOR || at.has(i)) break;
      line.push(i);
    }
    const hit = py * cols + px;
    if (k === bends) {
      if (line.length < 2 || cells[hit] !== WALL || at.has(hit)) return null;
      for (const i of line) used.add(i);
      return { emitter, mirrors, target: { x: px, y: py }, cells: used };
    }
    /* 轉彎的地方：不貼著上一面，也不在別的光經過的格子上 */
    const spots = line.filter((i, n) => n >= 1 && n < line.length && !used.has(i));
    if (!spots.length) return null;
    /* 偏好走遠一點，光才會繞遍房間 */
    const pick = spots[
      Math.min(spots.length - 1, Math.floor(spots.length * rng.next() ** 0.6))
    ] as number;
    for (const i of line) {
      used.add(i);
      if (i === pick) break;
    }
    x = pick % cols;
    y = Math.floor(pick / cols);
    const o = (rng.next() < 0.5 ? 0 : 1) as Angle;
    mirrors.push({ x, y, o });
    at.add(pick);
    d = reflect(d, o);
  }
  return null;
}

/** 光最少要轉幾次才到得了水晶（鏡子愛放哪就放哪）；順便給那條路。turns：能放鏡子的格子（不給＝每一格地板） */
export function fewestBends(
  p: {
    cols: number;
    rows: number;
    cells: ArrayLike<string>;
    emitter: Spot & { dir: Dir };
    target: Spot;
  },
  turns?: ReadonlySet<number>,
): { bends: number; path: number[] } | null {
  const { cols } = p;
  const n = p.cells.length;
  const dist = new Int32Array(n * 4).fill(-1);
  const from = new Int32Array(n * 4).fill(-1);
  const goal = posOf(p, p.target);
  let ring = [posOf(p, p.emitter) * 4 + p.emitter.dir];
  dist[ring[0] as number] = 0;
  for (let b = 0; ring.length && b < 30; b++) {
    const next: number[] = [];
    for (let h = 0; h < ring.length; h++) {
      let k = ring[h] as number;
      for (;;) {
        const d = (k & 3) as Dir;
        const j = (k >> 2) + DX[d] + DY[d] * cols;
        const c = p.cells[j];
        if (j === goal) {
          const path: number[] = [];
          for (let q = k; q >= 0; q = from[q] as number) path.push(q >> 2);
          return { bends: b, path };
        }
        if (c === undefined || c === WALL || c === PILLAR) break;
        const s = j * 4 + d;
        const forced = turns?.has(j) ?? false;
        if (dist[s] !== -1) break;
        dist[s] = b;
        from[s] = k;
        if (turns ? forced : c === FLOOR)
          for (const o of [0, 1] as const) {
            const t = j * 4 + reflect(d, o);
            if (dist[t] === -1) {
              /* 轉了之後從這一格出發 */
              from[t] = k;
              dist[t] = b + 1;
              next.push(t);
            }
          }
        /* 轉的鏡子固定在那裡：不能直直穿過去 */
        if (forced) break;
        k = s;
      }
    }
    ring = next;
  }
  return null;
}

/** 動一面（或兩面）鏡子就會亮？ */
function tooEasy(p: Puzzle, most: number): boolean {
  const grid = mirrorGrid(p, p.start);
  const ways = p.start.map((m) => {
    const i = posOf(p, m);
    const spots: number[] = [];
    if (m.kind === 'push' || m.kind === 'free')
      for (let j = 0; j < p.cells.length; j++) if (p.cells[j] === FLOOR) spots.push(j);
    const out: [number, Angle][] = [];
    const both = m.kind === 'turn' || m.kind === 'free';
    for (const j of spots.length ? spots : [i]) {
      if (j !== i) out.push([j, m.o]);
      if (both) out.push([j, (1 - m.o) as Angle]);
    }
    return out;
  });
  const goal = posOf(p, p.target);
  const ok = () => {
    /* 只看終點，比 trace 快 */
    let { x, y, dir } = p.emitter as { x: number; y: number; dir: Dir };
    for (;;) {
      x += DX[dir];
      y += DY[dir];
      const j = y * p.cols + x;
      const c = p.cells[j];
      if (c === undefined || c === WALL || c === PILLAR) return j === goal;
      const o = grid[j] as number;
      if (o >= 0) dir = reflect(dir, o as Angle);
    }
  };
  const tryOne = (m: number, depth: number): boolean => {
    const me = p.start[m] as Mirror;
    const i = posOf(p, me);
    grid[i] = -1;
    for (const [j, o] of ways[m] as [number, Angle][]) {
      if ((grid[j] as number) >= 0) continue;
      grid[j] = o;
      let hit = ok();
      if (!hit && depth > 1)
        for (let k = m + 1; k < p.start.length && !hit; k++) hit = tryOne(k, depth - 1);
      grid[j] = -1;
      if (hit) {
        grid[i] = me.o;
        return true;
      }
    }
    grid[i] = me.o;
    return false;
  };
  for (let m = 0; m < p.start.length; m++) if (tryOne(m, most)) return true;
  return false;
}

/** 只能轉的題目：試過全部的轉法，最少要轉幾面 */
function fewestTurns(p: Puzzle): number {
  const n = p.start.length;
  let best = Number.POSITIVE_INFINITY;
  for (let bits = 0; bits < 1 << n; bits++) {
    let c = 0;
    for (let b = bits; b; b &= b - 1) c++;
    if (c >= best) continue;
    const grid = mirrorGrid(
      p,
      p.start.map((m, i) => ({ ...m, o: ((m.o ^ ((bits >> i) & 1)) & 1) as Angle })),
    );
    if (lit(p, trace(p, grid))) best = c;
  }
  return best;
}

function attempt(o: GenOptions, rng: Random, relax: number): Puzzle | null {
  const rule = RULES[o.mode][o.level];
  const bends = Math.max(2, rule.bends - relax);
  const moved = Math.max(1, Math.min(rule.moved, bends) - (relax > 1 ? 1 : 0));
  const room = build(o, rng);
  const route = layRoute(room, bends, rng);
  if (!route) return null;
  const { cols, rows, cells } = room;
  const { emitter, target } = route;
  const boxes = new Set(route.mirrors.map((m) => m.y * cols + m.x));
  /* 光至少要繞過半個房間 */
  const xs = [...route.cells].map((i) => i % cols);
  const ys = [...route.cells].map((i) => Math.floor(i / cols));
  if (
    Math.max(...xs) - Math.min(...xs) < cols * 0.45 ||
    Math.max(...ys) - Math.min(...ys) < rows * 0.45
  )
    return null;

  /* 不相干的鏡子：先放，只能轉的題目算捷徑時要用到 */
  const mirrors: Mirror[] = route.mirrors.map((m, i) => ({ ...m, kind: kindOf(o.mode, i, rng) }));
  const free = () => {
    for (let k = 0; k < 40; k++) {
      const i =
        (1 + Math.floor(rng.next() * (rows - 2))) * cols + 1 + Math.floor(rng.next() * (cols - 2));
      if (cells[i] !== FLOOR || route.cells.has(i) || boxes.has(i)) continue;
      return i;
    }
    return -1;
  };
  for (let k = 0; k < o.decoys; k++) {
    const i = free();
    if (i < 0) break;
    boxes.add(i);
    mirrors.push({
      x: i % cols,
      y: Math.floor(i / cols),
      o: (rng.next() < 0.5 ? 0 : 1) as Angle,
      kind: kindOf(o.mode, k, rng),
    });
  }

  /* 堵捷徑 */
  if (o.mode !== 'turn') {
    for (let k = 0; ; k++) {
      const s = fewestBends({ cols, rows, cells, emitter, target });
      if (!s) return null;
      if (s.bends >= bends) break;
      const spots = s.path.filter(
        (i) => cells[i] === FLOOR && !route.cells.has(i) && !boxes.has(i),
      );
      if (!spots.length || k > 24) return null;
      cells[rng.pick(spots) as number] = PILLAR;
    }
  }

  /* 門：進來的在離水晶遠的外牆，出去的在另一邊 */
  const doors: Spot[] = [];
  const outer: Spot[] = [];
  for (let x = 1; x < cols - 1; x++) outer.push({ x, y: 0 }, { x, y: rows - 1 });
  for (let y = 1; y < rows - 1; y++) outer.push({ x: 0, y }, { x: cols - 1, y });
  const usable = outer.filter((s) => {
    const inner = entryCell({ cols, rows, cells: cells.join(''), entry: s });
    const near = (q: Spot) => Math.abs(q.x - s.x) + Math.abs(q.y - s.y) < 2;
    return (
      inner >= 0 && !route.cells.has(inner) && !boxes.has(inner) && !near(emitter) && !near(target)
    );
  });
  if (usable.length < 4) return null;
  doors.push(rng.pick(usable) as Spot);
  const entry = doors[0] as Spot;
  const far = usable
    .slice()
    .sort(
      (a, b) => Math.hypot(b.x - entry.x, b.y - entry.y) - Math.hypot(a.x - entry.x, a.y - entry.y),
    );
  const exit = far[Math.floor(rng.next() * Math.min(5, far.length))] as Spot;

  const p: Puzzle = {
    cols,
    rows,
    cells: cells.join(''),
    emitter,
    target,
    traps: [],
    entry,
    exit,
    start: mirrors,
    solved: mirrors.map((m) => ({ ...m })),
    moves: [],
    unsafe: false,
    least: moved,
  };
  if (!lit(p, trace(p, mirrorGrid(p, mirrors)))) return null;

  /* 弄亂：倒著推 */
  let at = -1;
  const reach0 = walkable(p, mirrorGrid(p, mirrors), entryCell(p));
  /* 解完之後，人要走得到打開的門 */
  if (!reach0[entryCell({ ...p, entry: exit })]) return null;
  at = entryCell(p);
  let state = mirrors.map((m) => ({ ...m }));
  const order = state.map((_, i) => i).filter((i) => i < route.mirrors.length || rng.next() < 0.6);
  shuffle(order, rng);
  let changed = 0;
  for (const i of order) {
    const me = state[i] as Mirror;
    const needed = i < route.mirrors.length;
    if (
      (me.kind === 'turn' || me.kind === 'free') &&
      rng.next() < (me.kind === 'turn' ? 0.72 : 0.5)
    ) {
      me.o = (1 - me.o) as Angle;
      if (needed && me.kind === 'turn') changed++;
    }
    if (me.kind === 'push' || me.kind === 'free') {
      const goal = posOf(p, me);
      const steps = 3 + Math.floor(rng.next() * 7);
      let last: Dir | -1 = -1;
      for (let k = 0; k < steps; k++) {
        const grid = mirrorGrid(p, state);
        const w = walkable(p, grid, at);
        const box = posOf(p, me);
        const ways = ([0, 1, 2, 3] as Dir[]).filter((d) => {
          const one = box + DX[d] + DY[d] * cols;
          const two = one + DX[d] + DY[d] * cols;
          return w[one] && p.cells[two] === FLOOR && (grid[two] as number) < 0;
        });
        if (!ways.length) break;
        /* 多半照同一個方向拉，少一點來回 */
        const d: Dir =
          last >= 0 && ways.includes(last as Dir) && rng.next() < 0.6
            ? (last as Dir)
            : (rng.pick(ways) as Dir);
        last = d;
        me.x += DX[d];
        me.y += DY[d];
        at = posOf(p, me) + DX[d] + DY[d] * cols;
      }
      if (needed && posOf(p, me) !== goal) changed++;
    }
  }
  /* 人回到門口：不然起始的時候進不來 */
  const w = walkable(p, mirrorGrid(p, state), entryCell(p));
  if (!w[at]) return null;
  if (changed < moved) return null;
  state = state.map((m) => ({ ...m }));
  p.start = state;
  /* 沒用到的鏡子不必推回去 */
  p.solved = p.solved.map((m, i) => (i < route.mirrors.length ? m : { ...(state[i] as Mirror) }));
  if (!lit(p, trace(p, mirrorGrid(p, p.solved)))) return null;
  if (new Set(p.solved.map((m) => posOf(p, m))).size < p.solved.length) return null;
  if (lit(p, trace(p, mirrorGrid(p, p.start)))) return null;

  if (o.mode === 'turn') {
    const least = fewestTurns(p);
    if (least < moved) return null;
    p.least = least;
  } else {
    if (moved > 1 && tooEasy(p, Math.min(2, moved - 1))) return null;
    p.least = Math.min(3, moved);
  }

  decorate(p, o, rng);
  const way = plan(p);
  if (!way) return null;
  p.moves = way.moves;
  p.unsafe = way.unsafe;
  const done = replay(p);
  if (!done.length || !lit(p, (done[done.length - 1] as (typeof done)[number]).beam)) return null;
  return p;
}

function kindOf(mode: Mode, i: number, rng: Random): MirrorKind {
  if (mode === 'turn') return 'turn';
  if (mode === 'push') return 'push';
  return i % 3 === 0 ? 'turn' : i % 3 === 1 ? 'push' : rng.next() < 0.5 ? 'free' : 'push';
}

function shuffle<T>(a: T[], rng: Random): void {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
}

/** 陷阱放在做錯時光會打到的牆；坑與玻璃放在光旁邊、不擋路的地板 */
function decorate(p: Puzzle, o: GenOptions, rng: Random): void {
  const taken = new Set([p.target, p.entry, p.exit, p.emitter].map((s) => posOf(p, s)));
  const startEnd = posOf(p, trace(p, mirrorGrid(p, p.start)).end);
  const count = new Map<number, number>();
  for (let k = 0; k < 160; k++) {
    /* 有的在起始、有的已經到位：做到一半的樣子 */
    const mix = p.start.map((m, i) => {
      const v = { ...(rng.next() < 0.5 ? m : (p.solved[i] as Mirror)) };
      if ((v.kind === 'turn' || v.kind === 'free') && rng.next() < 0.3) v.o = (1 - v.o) as Angle;
      return v;
    });
    const e = trace(p, mirrorGrid(p, mix)).end;
    const i = posOf(p, e);
    if (p.cells[i] !== WALL || taken.has(i) || i === startEnd) continue;
    count.set(i, (count.get(i) ?? 0) + 1);
  }
  const spots = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  p.traps = spots.slice(0, o.traps).map(([i]) => ({ x: i % p.cols, y: Math.floor(i / p.cols) }));

  const keep = new Set<number>([entryCell(p), entryCell({ ...p, entry: p.exit })]);
  for (const m of [...p.start, ...p.solved]) keep.add(posOf(p, m));
  const cells = [...p.cells];
  for (let k = 0, tries = 0; k < o.pits && tries < 80; tries++) {
    const i =
      (1 + Math.floor(rng.next() * (p.rows - 2))) * p.cols +
      1 +
      Math.floor(rng.next() * (p.cols - 2));
    if (cells[i] !== FLOOR || keep.has(i)) continue;
    const was = p.cells;
    cells[i] = rng.next() < 0.7 ? PIT : GLASS;
    p.cells = cells.join('');
    /* 加了之後還解得開、還走得到出口才留 */
    const w = walkable(p, mirrorGrid(p, p.solved), entryCell(p));
    if (w[entryCell({ ...p, entry: p.exit })] && plan(p)) k++;
    else {
      cells[i] = FLOOR;
      p.cells = was;
    }
  }
}

export const MAX_TRIES = 4000;

/** 一定有結果：試很多次都不行時，降低一點要求；真的不行才丟錯 */
export function generate(o: GenOptions): Puzzle {
  for (let k = 0; k < MAX_TRIES; k++) {
    const rng = createRandom(`beam:${o.seed}:${o.mode}:${o.level}:${o.cols}x${o.rows}:${k}`);
    const p = attempt(o, rng, k > MAX_TRIES * 0.75 ? 2 : k > MAX_TRIES * 0.5 ? 1 : 0);
    if (p && trapHit(p, trace(p, mirrorGrid(p, p.start))) < 0) return p;
  }
  throw new Error('這個大小排不出題目，請把房間放大或降低難度。');
}
