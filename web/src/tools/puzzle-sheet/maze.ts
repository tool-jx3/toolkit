/**
 * 迷宮（規格 1.3）：矩形、只有一條路；正解路線經過的格子依序放一句話，岔路放別的字。
 *
 * 參考 printable-puzzle-generator 的迷宮（從一格開始往沒走過的鄰格挖、用最短路徑求正解、檢查路線沒有穿牆）。
 * 本站自己加的：三級難度（挖的方式與路線長短，一次產生好幾個挑最接近的）、四種入口與出口、藏一句話。
 */
import { fillerPool, type Random, randomFor, toCells } from './letters';
import type { Level3 } from './wordsearch';

export const MAZE_MIN = 5;
export const MAZE_MAX = 40;

export type MazeGates = 'corner' | 'vertical' | 'horizontal' | 'center';
export const MAZE_GATES: readonly MazeGates[] = ['corner', 'vertical', 'horizontal', 'center'];

/** 外牆的哪一邊；格子的 open 是打通的邊加起來：北 1、東 2、南 4、西 8 */
export type SideName = 'n' | 'e' | 's' | 'w';

const MOVES: readonly { bit: number; back: number; dr: number; dc: number }[] = [
  { bit: 1, back: 4, dr: -1, dc: 0 },
  { bit: 2, back: 8, dr: 0, dc: 1 },
  { bit: 4, back: 1, dr: 1, dc: 0 },
  { bit: 8, back: 2, dr: 0, dc: -1 },
];

export interface MazeSettings {
  cols: number;
  rows: number;
  level: Level3;
  gates: MazeGates;
  message: string;
  upper: boolean;
}

export interface MazePuzzle {
  kind: 'maze';
  cols: number;
  rows: number;
  /** 每一格打通的邊 */
  open: number[];
  start: number;
  goal: number;
  /** 入口、出口開在外牆的哪一邊（終點在中央時 goalSide 是 null） */
  startSide: SideName;
  goalSide: SideName | null;
  /** 正解路線（格子編號，含入口與出口） */
  path: number[];
  /** 每一格的字（沒有是空字串） */
  letters: string[];
  /** 那句話依序在哪幾格 */
  message: number[];
  missing: number;
  need: { cols: number; rows: number } | null;
}

type Shape = Pick<MazePuzzle, 'cols' | 'rows' | 'open'>;

/** 走得過去的鄰格 */
export function exits(m: Shape, at: number): number[] {
  const out: number[] = [];
  for (const mv of MOVES) if (m.open[at] & mv.bit) out.push(at + mv.dr * m.cols + mv.dc);
  return out;
}

/**
 * 挖迷宮：手上留著還能往外挖的格子，每次挑一格往沒挖過的鄰格打通，直到全部連起來（所以一定只有一條路）。
 * windy＝挑最後加進來那一格的機會：1 是一路挖到底（路長、彎多），越小越常回頭挑別格（短的死路多）。
 */
function tunnel(cols: number, rows: number, windy: number, rnd: Random): number[] {
  const open = new Array<number>(cols * rows).fill(0);
  const visited = new Array<boolean>(cols * rows).fill(false);
  const live = [rnd.int(0, cols * rows - 1)];
  visited[live[0]] = true;
  while (live.length) {
    const k = rnd.next() < windy ? live.length - 1 : rnd.int(0, live.length - 1);
    const at = live[k];
    const r = Math.floor(at / cols);
    const c = at % cols;
    const ways = MOVES.filter(({ dr, dc }) => {
      const nr = r + dr;
      const nc = c + dc;
      return nr >= 0 && nc >= 0 && nr < rows && nc < cols && !visited[nr * cols + nc];
    });
    if (!ways.length) {
      live.splice(k, 1);
      continue;
    }
    const mv = rnd.pick(ways);
    const next = at + mv.dr * cols + mv.dc;
    open[at] |= mv.bit;
    open[next] |= mv.back;
    visited[next] = true;
    live.push(next);
  }
  return open;
}

/** 從 a 到 b 的路線（一格一格往外找；到不了時空陣列） */
export function route(m: Shape, a: number, b: number): number[] {
  const from = new Map<number, number>([[a, -1]]);
  let edge = [a];
  while (edge.length && !from.has(b)) {
    const next: number[] = [];
    for (const at of edge)
      for (const to of exits(m, at))
        if (!from.has(to)) {
          from.set(to, at);
          next.push(to);
        }
    edge = next;
  }
  if (!from.has(b)) return [];
  const out: number[] = [];
  for (let at = b; at >= 0; at = from.get(at) as number) out.unshift(at);
  return out;
}

/** 從入口到出口、不重複走同一格的走法有幾種（數到 limit 為止）；1 才是合格的迷宮 */
export function countRoutes(m: Shape, a: number, b: number, limit = 2): number {
  let n = 0;
  const used = new Set<number>([a]);
  /* 自己管堆疊：40 × 40 的迷宮一路挖到底時很深 */
  const stack: { at: number; todo: number[] }[] = [{ at: a, todo: exits(m, a) }];
  while (stack.length && n < limit) {
    const top = stack[stack.length - 1];
    const to = top.todo.pop();
    if (to === undefined) {
      used.delete(top.at);
      stack.pop();
      continue;
    }
    if (used.has(to)) continue;
    if (to === b) {
      n++;
      continue;
    }
    used.add(to);
    stack.push({ at: to, todo: exits(m, to) });
  }
  return n;
}

export function gatesOf(cols: number, rows: number, gates: MazeGates) {
  const midC = Math.floor(cols / 2);
  const midR = Math.floor(rows / 2);
  const last = cols * rows - 1;
  switch (gates) {
    case 'vertical':
      return {
        start: midC,
        goal: (rows - 1) * cols + midC,
        startSide: 'n' as const,
        goalSide: 's' as const,
      };
    case 'horizontal':
      return {
        start: midR * cols,
        goal: midR * cols + cols - 1,
        startSide: 'w' as const,
        goalSide: 'e' as const,
      };
    case 'center':
      return {
        start: (rows - 1) * cols + midC,
        goal: midR * cols + midC,
        startSide: 's' as const,
        goalSide: null,
      };
    default:
      return { start: 0, goal: last, startSide: 'n' as const, goalSide: 's' as const };
  }
}

/** 每一級：挖的方式、正解路線大約要佔全部格子的多少 */
const LEVEL: Readonly<Record<Level3, { windy: number; share: number }>> = {
  1: { windy: 0.45, share: 0.12 },
  2: { windy: 0.86, share: 0.3 },
  3: { windy: 0.97, share: 0.5 },
};

interface Candidate {
  open: number[];
  path: number[];
}

/** 產生好幾個，挑路線長短最接近這一級、又放得下那句話的 */
function choose(s: MazeSettings, cols: number, rows: number, letters: number, seed: number) {
  const g = gatesOf(cols, rows, s.gates);
  const want = LEVEL[s.level];
  const goal = want.share * cols * rows;
  let best: Candidate | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  const TRIES = 14;
  /* 放不下那句話時改成越挖越彎，多試幾個 */
  const EXTRA = letters ? 26 : 0;
  for (let i = 0; i < TRIES + EXTRA; i++) {
    if (i >= TRIES && best && best.path.length - 2 >= letters) break;
    const rnd = randomFor(seed, 'maze', cols, rows, s.level, s.gates, i);
    const open = tunnel(cols, rows, i < TRIES ? want.windy : 1, rnd);
    const path = route({ cols, rows, open }, g.start, g.goal);
    const short = Math.max(0, letters - (path.length - 2));
    const score = short * 10_000 + Math.abs(path.length - goal);
    if (score < bestScore) {
      bestScore = score;
      best = { open, path };
    }
  }
  return { ...(best as Candidate), ...g };
}

/** 在路線上平均放那句話（最後一個字在出口前一格，走到底才讀得完），岔路照同樣的疏密放別的字 */
function letterMaze(
  m: Shape,
  path: readonly number[],
  message: readonly string[],
  rnd: Random,
): { letters: string[]; cells: number[] } {
  const letters = new Array<string>(m.cols * m.rows).fill('');
  if (!message.length) return { letters, cells: [] };
  const inner = path.slice(1, -1);
  const n = Math.min(message.length, inner.length);
  const cells = Array.from(
    { length: n },
    (_, i) => inner[Math.floor(((i + 1) * inner.length) / n) - 1],
  );
  cells.forEach((k, i) => {
    letters[k] = message[i];
  });
  const density = n / inner.length;
  const pool = fillerPool(message, 'auto', '');
  const decoy = (not: string): string => {
    for (let i = 0; i < 12; i++) {
      const ch = rnd.pick(pool);
      if (ch !== not) return ch;
    }
    return pool.find((ch) => ch !== not) ?? '？';
  };
  const onPath = new Set(path);
  let read = 0;
  for (const at of path) {
    if (letters[at]) read++;
    /* 從路線的這一格岔出去：走錯時讀到的第一個字，不可以剛好是下一個字 */
    const next = message[read] ?? '';
    const queue = exits(m, at)
      .filter((to) => !onPath.has(to))
      .map((to) => ({ at: to, from: at, far: rnd.next() * 0.6, first: true }));
    while (queue.length) {
      const q = queue.pop() as (typeof queue)[number];
      let { far, first } = q;
      const before = Math.floor(far);
      far += density;
      if (Math.floor(far) > before || density >= 1) {
        letters[q.at] = decoy(first ? next : '');
        first = false;
      }
      for (const to of exits(m, q.at))
        if (to !== q.from) queue.push({ at: to, from: q.at, far, first });
    }
  }
  return { letters, cells };
}

export function makeMaze(s: MazeSettings, seed: number): MazePuzzle {
  const message = toCells(s.message, s.upper);
  const build = (cols: number, rows: number): MazePuzzle => {
    const { open, path, start, goal, startSide, goalSide } = choose(
      s,
      cols,
      rows,
      message.length,
      seed,
    );
    const shape = { cols, rows, open };
    const { letters, cells } = letterMaze(
      shape,
      path,
      message,
      randomFor(seed, 'maze-letters', cols, rows),
    );
    return {
      kind: 'maze',
      ...shape,
      start,
      goal,
      startSide,
      goalSide,
      path,
      letters,
      message: cells,
      missing: message.length - cells.length,
      need: null,
    };
  };
  const m = build(s.cols, s.rows);
  if (m.missing) {
    let { cols, rows } = s;
    while (cols < MAZE_MAX || rows < MAZE_MAX) {
      cols = Math.min(MAZE_MAX, cols + 1);
      rows = Math.min(MAZE_MAX, rows + 1);
      const { path } = choose(s, cols, rows, message.length, seed);
      if (path.length - 2 >= message.length) {
        m.need = { cols, rows };
        break;
      }
    }
  }
  return m;
}
