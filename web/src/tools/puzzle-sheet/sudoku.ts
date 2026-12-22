/**
 * 數獨（規格 1.5）：9 × 9、只有一個解；用人會用的解法推一遍來分四級，也留下每一步給 GM 當提示。
 * 指定的數字藏在幾個「答案格」裡：挑好格子之後把整張的數字一起換代號，難度與唯一解都不變。
 *
 * 參考 sudoku-engine 的分級（每一級的提示數範圍、容許的解法）、成對挖空、解法的順序，與 printable-puzzle-generator 的
 * 「挖一格就數一次解」。資料結構與每個解法的寫法是本站的；答案格與文字數獨是本站加的。
 */
import { graphemes, type Random, randomFor, shuffled } from './letters';

export type Level4 = 1 | 2 | 3 | 4;

const SIZE = 81;
const ALL = 0b111111111;
const rowOf = (k: number) => Math.floor(k / 9);
const colOf = (k: number) => k % 9;
const boxOf = (k: number) => Math.floor(rowOf(k) / 3) * 3 + Math.floor(colOf(k) / 3);

const bitCount = (m: number): number => {
  let n = 0;
  for (let v = m; v; v &= v - 1) n++;
  return n;
};
const bitOf = (digit: number) => 1 << (digit - 1);
/** 候選數字的遮罩 → 數字 */
export const digitsIn = (m: number): number[] =>
  [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => m & bitOf(d));

/** 27 個範圍：0～8 是列、9～17 是欄、18～26 是宮 */
export const HOUSES: readonly (readonly number[])[] = [
  rowOf,
  (k: number) => colOf(k),
  boxOf,
].flatMap((part) =>
  Array.from({ length: 9 }, (_, n) =>
    Array.from({ length: SIZE }, (_, k) => k).filter((k) => part(k) === n),
  ),
);
const meets = (a: number, b: number): boolean =>
  a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));
const NEIGHBOURS: readonly (readonly number[])[] = Array.from({ length: SIZE }, (_, k) =>
  Array.from({ length: SIZE }, (_, j) => j).filter((j) => meets(k, j)),
);

/* ---------- 解的個數 ---------- */

/** 有幾個解（數到 limit 為止）；onFound 收到每一個解。rnd 給了就照亂數試（產生完整的盤面用） */
export function countGrids(
  start: readonly number[],
  limit = 2,
  onFound?: (g: number[]) => void,
  rnd?: Random,
): number {
  const g = start.slice();
  const used = { r: new Array(9).fill(0), c: new Array(9).fill(0), b: new Array(9).fill(0) };
  const flip = (k: number, bit: number) => {
    used.r[rowOf(k)] ^= bit;
    used.c[colOf(k)] ^= bit;
    used.b[boxOf(k)] ^= bit;
  };
  const free = (k: number) => ALL & ~(used.r[rowOf(k)] | used.c[colOf(k)] | used.b[boxOf(k)]);
  const open: number[] = [];
  for (let k = 0; k < SIZE; k++) {
    if (!g[k]) open.push(k);
    else if (free(k) & bitOf(g[k])) flip(k, bitOf(g[k]));
    else return 0;
  }
  let n = 0;
  const visit = (): boolean => {
    if (!open.length) {
      n++;
      onFound?.(g.slice());
      return n >= limit;
    }
    /* 先填可以選的數字最少的那一格 */
    let at = 0;
    let least = 10;
    for (let i = 0; i < open.length && least > 1; i++) {
      const c = bitCount(free(open[i]));
      if (c < least) {
        least = c;
        at = i;
      }
    }
    if (!least) return false;
    const k = open[at];
    open[at] = open[open.length - 1];
    open.pop();
    const options = digitsIn(free(k));
    let stop = false;
    for (const d of rnd ? shuffled(options, rnd) : options) {
      g[k] = d;
      flip(k, bitOf(d));
      stop = visit();
      flip(k, bitOf(d));
      g[k] = 0;
      if (stop) break;
    }
    open.push(open[at]);
    open[at] = k;
    return stop;
  };
  visit();
  return n;
}

/* ---------- 人的解法 ---------- */

export type TechniqueId =
  | 'only'
  | 'place'
  | 'locked'
  | 'pair'
  | 'triple'
  | 'quad'
  | 'xwing'
  | 'swordfish'
  | 'xywing'
  | 'xyzwing';

/** 解法 → 第幾級（1 只要看得出來；2 區塊排除；3 數對、三數組；4 X-Wing 之後的） */
export const TECHNIQUE_LEVEL: Readonly<Record<TechniqueId, Level4>> = {
  only: 1,
  place: 1,
  locked: 2,
  pair: 3,
  triple: 3,
  quad: 4,
  xwing: 4,
  swordfish: 4,
  xywing: 4,
  xyzwing: 4,
};

export interface SolveStep {
  id: TechniqueId;
  /** 填進去的格子與數字 */
  put?: { cell: number; digit: number };
  /** 排除的候選 [格子, 數字的遮罩] */
  drop?: [number, number][];
  /** 根據哪幾格 */
  cells: number[];
  /** 在哪個範圍裡看（HOUSES 的編號） */
  house?: number;
  /** 有關的數字（遮罩） */
  mask: number;
}

interface Work {
  grid: number[];
  /** 每一格的候選（填好的是 0） */
  maybe: number[];
}

const workOf = (grid: readonly number[]): Work => ({
  grid: grid.slice(),
  maybe: grid.map((v, k) =>
    v ? 0 : NEIGHBOURS[k].reduce((m, j) => (grid[j] ? m & ~bitOf(grid[j]) : m), ALL),
  ),
});

/** 每 n 個一組的全部組合，test 回傳東西就停 */
function eachGroup<T, R>(items: readonly T[], n: number, test: (group: T[]) => R | null): R | null {
  const pick = (from: number, got: T[]): R | null => {
    if (got.length === n) return test(got);
    for (let i = from; i <= items.length - (n - got.length); i++) {
      const r = pick(i + 1, [...got, items[i]]);
      if (r) return r;
    }
    return null;
  };
  return pick(0, []);
}

/** 這些格子裡、不在 keep 的，拿掉 mask 的候選 */
function dropFrom(w: Work, cells: readonly number[], mask: number, keep: readonly number[]) {
  const out: [number, number][] = [];
  for (const k of cells) {
    const hit = w.maybe[k] & mask;
    if (hit && !keep.includes(k)) out.push([k, hit]);
  }
  return out;
}

type Finder = (w: Work) => SolveStep | null;

/** 一格只剩一個數字 */
const findOnly: Finder = (w) => {
  const cell = w.maybe.findIndex((m) => m !== 0 && bitCount(m) === 1);
  if (cell < 0) return null;
  const mask = w.maybe[cell];
  return { id: 'only', put: { cell, digit: digitsIn(mask)[0] }, cells: [cell], mask };
};

/** 一個範圍裡，某個數字只有一格放得下（先看宮，人最容易看出來） */
const HOUSE_ORDER = [...Array.from({ length: 9 }, (_, i) => 18 + i), ...Array(18).keys()];
const findPlace: Finder = (w) => {
  for (const house of HOUSE_ORDER)
    for (let digit = 1; digit <= 9; digit++) {
      const spots = HOUSES[house].filter((k) => w.maybe[k] & bitOf(digit));
      if (spots.length === 1)
        return {
          id: 'place',
          put: { cell: spots[0], digit },
          cells: spots,
          house,
          mask: bitOf(digit),
        };
    }
  return null;
};

/** 區塊排除：某個數字在一個範圍裡只落在另一個範圍的交集，那個範圍的其他格就不能放 */
const findLocked: Finder = (w) => {
  for (const house of HOUSE_ORDER)
    for (let digit = 1; digit <= 9; digit++) {
      const spots = HOUSES[house].filter((k) => w.maybe[k] & bitOf(digit));
      if (spots.length < 2 || spots.length > 3) continue;
      const others = house >= 18 ? [rowOf(spots[0]), 9 + colOf(spots[0])] : [18 + boxOf(spots[0])];
      for (const o of others) {
        if (!spots.every((k) => HOUSES[o].includes(k))) continue;
        const drop = dropFrom(w, HOUSES[o], bitOf(digit), spots);
        if (drop.length) return { id: 'locked', drop, cells: spots, house, mask: bitOf(digit) };
      }
    }
  return null;
};

const GROUP_ID: Readonly<Record<number, TechniqueId>> = { 2: 'pair', 3: 'triple', 4: 'quad' };

/** 數組：n 格剛好只有 n 個數字（其他格不能放），或 n 個數字剛好只在 n 格（那幾格不能放別的） */
const findGroup =
  (n: number): Finder =>
  (w) => {
    for (let house = 0; house < HOUSES.length; house++) {
      const cells = HOUSES[house].filter((k) => w.maybe[k]);
      if (cells.length <= n) continue;
      const byCells = eachGroup(
        cells.filter((k) => bitCount(w.maybe[k]) <= n),
        n,
        (g): SolveStep | null => {
          const mask = g.reduce((m, k) => m | w.maybe[k], 0);
          if (bitCount(mask) !== n) return null;
          const drop = dropFrom(w, cells, mask, g);
          return drop.length ? { id: GROUP_ID[n], drop, cells: g, house, mask } : null;
        },
      );
      if (byCells) return byCells;
      const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => {
        const count = cells.filter((k) => w.maybe[k] & bitOf(d)).length;
        return count >= 2 && count <= n;
      });
      const byDigits = eachGroup(digits, n, (g): SolveStep | null => {
        const mask = g.reduce((m, d) => m | bitOf(d), 0);
        const at = cells.filter((k) => w.maybe[k] & mask);
        if (at.length !== n) return null;
        const drop = dropFrom(w, at, ALL & ~mask, []);
        return drop.length ? { id: GROUP_ID[n], drop, cells: at, house, mask } : null;
      });
      if (byDigits) return byDigits;
    }
    return null;
  };

/** X-Wing（n＝2）、劍魚（n＝3）：n 列裡某個數字只落在同樣的 n 欄，那幾欄的其他列就不能放（列欄對調也算） */
const findFish =
  (n: number): Finder =>
  (w) => {
    for (let digit = 1; digit <= 9; digit++)
      for (const base of [0, 9]) {
        const cross = base ? rowOf : colOf;
        const lines = Array.from({ length: 9 }, (_, i) =>
          HOUSES[base + i].filter((k) => w.maybe[k] & bitOf(digit)),
        ).filter((spots) => spots.length >= 2 && spots.length <= n);
        const hit = eachGroup(lines, n, (g): SolveStep | null => {
          const cells = g.flat();
          const over = [...new Set(cells.map(cross))];
          if (over.length !== n) return null;
          const drop = over.flatMap((x) =>
            dropFrom(w, HOUSES[(base ? 0 : 9) + x], bitOf(digit), cells),
          );
          return drop.length
            ? { id: n === 2 ? 'xwing' : 'swordfish', drop, cells, mask: bitOf(digit) }
            : null;
        });
        if (hit) return hit;
      }
    return null;
  };

/** XY-Wing（樞紐 2 個候選）、XYZ-Wing（樞紐 3 個）：兩翼不管哪一個成立，同時看得到它們的格子都不能放共同的數字 */
const findWing =
  (size: 2 | 3): Finder =>
  (w) => {
    for (let hub = 0; hub < SIZE; hub++) {
      const pool = w.maybe[hub];
      if (bitCount(pool) !== size) continue;
      const wings = NEIGHBOURS[hub].filter((k) => {
        const shared = w.maybe[k] & pool;
        return bitCount(w.maybe[k]) === 2 && bitCount(shared) === size - 1;
      });
      const hit = eachGroup(wings, 2, ([a, b]): SolveStep | null => {
        const both = w.maybe[a] & w.maybe[b];
        if (bitCount(both) !== 1) return null;
        /* 兩翼要各帶走樞紐的一個數字 */
        if (
          size === 2
            ? both & pool || (w.maybe[a] | w.maybe[b]) !== (pool | both)
            : (w.maybe[a] | w.maybe[b]) !== pool
        )
          return null;
        const from = size === 3 ? [hub, a, b] : [a, b];
        const seen = NEIGHBOURS[from[0]].filter((k) => from.every((f) => meets(k, f)));
        const drop = dropFrom(w, seen, both, [hub, a, b]);
        return drop.length
          ? { id: size === 2 ? 'xywing' : 'xyzwing', drop, cells: [hub, a, b], mask: both }
          : null;
      });
      if (hit) return hit;
    }
    return null;
  };

/** 由易到難；每一步都從頭找，所以記下來的是「這時候最簡單的一步」 */
const FINDERS: readonly Finder[] = [
  findOnly,
  findPlace,
  findLocked,
  findGroup(2),
  findFish(2),
  findWing(2),
  findGroup(3),
  findFish(3),
  findWing(3),
  findGroup(4),
];

function applyStep(w: Work, s: SolveStep): void {
  if (s.put) {
    const { cell, digit } = s.put;
    w.grid[cell] = digit;
    w.maybe[cell] = 0;
    for (const j of NEIGHBOURS[cell]) w.maybe[j] &= ~bitOf(digit);
  }
  for (const [k, m] of s.drop ?? []) w.maybe[k] &= ~m;
}

/** 有空格一個候選都沒有＝矛盾 */
const broken = (w: Work): boolean => w.maybe.some((m, k) => !m && !w.grid[k]);

export interface Grading {
  /** 用到的最難的一級；推不完是 null */
  level: Level4 | null;
  steps: SolveStep[];
}

/** 用人的解法一步一步推完；maxLevel 給了就不用更難的解法 */
export function gradeGrid(grid: readonly number[], maxLevel: Level4 = 4): Grading {
  const w = workOf(grid);
  const steps: SolveStep[] = [];
  let level: Level4 = 1;
  while (w.grid.includes(0)) {
    if (broken(w)) return { level: null, steps };
    let step: SolveStep | null = null;
    for (const find of FINDERS) {
      step = find(w);
      if (step) break;
    }
    if (!step) return { level: null, steps };
    const lv = TECHNIQUE_LEVEL[step.id];
    if (lv > maxLevel) return { level: null, steps };
    if (lv > level) level = lv;
    steps.push(step);
    applyStep(w, step);
  }
  return { level, steps };
}

/** 一開始馬上填得出來的格子有幾個（簡單的題目要很多） */
export function openings(grid: readonly number[]): number {
  const w = workOf(grid);
  const cells = new Set<number>();
  w.maybe.forEach((m, k) => {
    if (bitCount(m) === 1) cells.add(k);
  });
  for (const house of HOUSES)
    for (let d = 1; d <= 9; d++) {
      const spots = house.filter((k) => w.maybe[k] & bitOf(d));
      if (spots.length === 1) cells.add(spots[0]);
    }
  return cells.size;
}

/* ---------- 產生 ---------- */

/** 每一級：提示數的範圍、要用到的最難的解法在哪個範圍、一開始至少幾格填得出來 */
const LEVEL: Readonly<
  Record<Level4, { clues: [number, number]; use: [Level4, Level4]; open: number }>
> = {
  1: { clues: [38, 42], use: [1, 1], open: 8 },
  2: { clues: [30, 34], use: [1, 1], open: 0 },
  3: { clues: [24, 31], use: [2, 3], open: 0 },
  4: { clues: [22, 28], use: [4, 4], open: 0 },
};

/** 最多重來幾次（同一個種子的結果要固定，所以不看時間） */
const MAX_TRIES = 600;

const clueCount = (g: readonly number[]) => g.reduce((n, v) => n + (v ? 1 : 0), 0);

/** 對稱地一對一對挖空：挖了還是只有一個解（與 ok）才算數，剩 stop 個數字就停 */
function hollow(
  full: readonly number[],
  rnd: Random,
  stop: number,
  ok: (g: number[]) => boolean,
): number[] {
  const g = full.slice();
  let left = SIZE;
  for (const k of shuffled(
    Array.from({ length: 41 }, (_, i) => i),
    rnd,
  )) {
    const twin = SIZE - 1 - k;
    const n = twin === k ? 1 : 2;
    if (left - n < stop) continue;
    g[k] = 0;
    g[twin] = 0;
    if (countGrids(g) === 1 && ok(g)) left -= n;
    else {
      g[k] = full[k];
      g[twin] = full[twin];
    }
  }
  return g;
}

export interface SudokuSettings {
  level: Level4;
  /** 藏的數字（空白＝沒有答案格） */
  code: string;
  /** 9 個不同的代號（1～9 或自己的字） */
  symbols: string;
}

export type CodeProblem = 'symbols' | 'zero' | 'unknown' | 'long' | 'repeat';

export interface SudokuPuzzle {
  kind: 'sudoku';
  /** 0＝空格、1～9＝第幾個代號 */
  given: number[];
  solution: number[];
  level: Level4;
  /** 用到的最難的解法是第幾級（困難是 2 或 3，專家是 4） */
  hardest: Level4;
  /** 這個題號試了 MAX_TRIES 次還是找不到完全符合這一級的題目（用最接近的） */
  near: boolean;
  clues: number;
  steps: SolveStep[];
  /** 答案格（照順序讀） */
  answer: number[];
  /** 9 個代號 */
  symbols: string[];
  problem: CodeProblem | null;
}

export const DIGITS = '123456789';
export const CODE_MAX = 12;

/** 比對代號用：全形與半形、相容字算同一個（檢查「9 個不同的字」與讀答案用同一套） */
const sameForm = (s: string): string => s.normalize('NFKC');

/** 整理代號：9 個不同的字才能用（表情符號、異體字一個算一個字），否則用 1～9 */
export function symbolsOf(text: string): { list: string[]; ok: boolean } {
  const list = graphemes(text.replace(/\s/g, ''));
  const ok = list.length === 9 && new Set(list.map(sameForm)).size === 9;
  return ok ? { list, ok } : { list: Array.from(DIGITS), ok: !list.length };
}

/** 要藏的內容 → 代號的編號（1～9）；有不能用的字時說原因 */
export function readCode(
  code: string,
  symbols: readonly string[],
): { digits: number[]; problem: CodeProblem | null } {
  const chars = graphemes(code.replace(/[\s,，、\-–—－]/g, '')).map(sameForm);
  const plain = symbols.map(sameForm);
  const digits = chars.map((c) => plain.indexOf(c) + 1);
  if (digits.length > CODE_MAX) return { digits: [], problem: 'long' };
  const bad = chars.find((_, i) => !digits[i]);
  if (bad !== undefined) return { digits: [], problem: bad === '0' ? 'zero' : 'unknown' };
  return { digits, problem: null };
}

/**
 * 挑答案格：要藏的數字裡相同的，要對到盤面上數字也相同的空格。回傳格子與「原本的數字 → 新的代號」的對照；
 * 同一個數字太多個、空格不夠時 null。late＝每一格第幾步才填得出來（越晚越好，玩家才不會一開始就讀到答案）。
 */
function pinCode(
  code: readonly number[],
  given: readonly number[],
  solution: readonly number[],
  late: ReadonlyMap<number, number>,
  rnd: Random,
): { cells: number[]; to: number[] } | null {
  const blanks = new Map<number, number[]>();
  for (const k of shuffled(
    Array.from({ length: SIZE }, (_, i) => i),
    rnd,
  ))
    if (!given[k]) blanks.set(solution[k], [...(blanks.get(solution[k]) ?? []), k]);
  const need = new Map<number, number>();
  for (const d of code) need.set(d, (need.get(d) ?? 0) + 1);
  const to = new Array<number>(10).fill(0);
  const cellsFor = new Map<number, number[]>();
  const free = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  /* 重複最多的先挑，挑空格剛好夠的數字 */
  for (const [want, n] of [...need].sort((a, b) => b[1] - a[1])) {
    const from = shuffled([...free], rnd)
      .filter((d) => (blanks.get(d)?.length ?? 0) >= n)
      .sort((a, b) => (blanks.get(a)?.length ?? 0) - (blanks.get(b)?.length ?? 0));
    const pick = n > 1 ? from[0] : from[from.length - 1];
    if (!pick) return null;
    free.delete(pick);
    to[pick] = want;
    const spots = (blanks.get(pick) as number[])
      .slice()
      .sort((a, b) => (late.get(b) ?? 0) - (late.get(a) ?? 0));
    cellsFor.set(want, shuffled(spots.slice(0, n), rnd));
  }
  const spare = shuffled(
    [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !to.includes(d)),
    rnd,
  );
  for (const d of free) to[d] = spare.pop() as number;
  const cells = code.map((d) => (cellsFor.get(d) as number[]).pop() as number);
  return { cells, to };
}

export function makeSudoku(s: SudokuSettings, seed: number): SudokuPuzzle {
  const want = LEVEL[s.level];
  const symbols = symbolsOf(s.symbols);
  const code = readCode(s.code, symbols.list);
  let given: number[] = [];
  let solution: number[] = [];
  let graded: Grading = { level: null, steps: [] };
  let bestGap = Number.POSITIVE_INFINITY;
  for (let i = 0; i < MAX_TRIES && bestGap > 0; i++) {
    const rnd = randomFor(seed, 'sudoku', s.level, i);
    let full: number[] = [];
    countGrids(
      new Array(SIZE).fill(0),
      1,
      (g) => {
        full = g;
      },
      rnd,
    );
    const simple = s.level <= 2;
    const g = hollow(
      full,
      rnd,
      simple ? rnd.int(want.clues[0], want.clues[1]) : 0,
      simple ? (x) => gradeGrid(x, 1).level === 1 : () => true,
    );
    const r = gradeGrid(g);
    if (!r.level) continue;
    const n = clueCount(g);
    /* 離這一級的條件多遠；0＝都符合。試完都沒有時用最接近的 */
    const gap =
      (r.level < want.use[0] ? want.use[0] - r.level : Math.max(0, r.level - want.use[1])) * 100 +
      Math.max(0, want.clues[0] - n, n - want.clues[1]) +
      Math.max(0, want.open - openings(g));
    if (gap >= bestGap) continue;
    bestGap = gap;
    given = g;
    solution = full;
    graded = r;
  }
  let problem: CodeProblem | null = symbols.ok ? code.problem : 'symbols';
  let answer: number[] = [];
  if (code.digits.length && !code.problem) {
    const late = new Map<number, number>();
    graded.steps.forEach((step, i) => {
      if (step.put) late.set(step.put.cell, i);
    });
    const pin = pinCode(code.digits, given, solution, late, randomFor(seed, 'sudoku-code'));
    if (pin) {
      answer = pin.cells;
      given = given.map((d) => pin.to[d]);
      solution = solution.map((d) => pin.to[d]);
      graded = gradeGrid(given);
    } else problem ??= 'repeat';
  }
  return {
    kind: 'sudoku',
    given,
    solution,
    level: s.level,
    hardest: graded.level ?? 1,
    near: bestGap > 0,
    clues: clueCount(given),
    steps: graded.steps,
    answer,
    symbols: symbols.list,
    problem,
  };
}
