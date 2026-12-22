/**
 * 數織（規格 1.4）：把圖變成每一列、每一欄的數字，檢查是不是只有一個解、能不能不用猜；
 * 有好幾個解時找出分不出來的格子、試試看改哪一格就好，或先給幾格。
 *
 * 功能參考 Nonogram-book-generator（GPL-3.0，只看它的 README，沒有看程式）；演算法是本站自己寫的：
 * 一行一行推（每一行所有排得進去的排法裡，每一格是不是一定塗、一定空），推不動時再試假設。
 */

export const PICTURE_MIN = 5;
export const PICTURE_MAX = 40;

export interface Picture {
  cols: number;
  rows: number;
  /** 0／1，一列接一列 */
  cells: Uint8Array;
}

export const pictureFrom = (cols: number, rows: number, bits: string): Picture => ({
  cols,
  rows,
  cells: Uint8Array.from({ length: cols * rows }, (_, i) => (bits[i] === '1' ? 1 : 0)),
});

/** 一行裡連續塗滿的長度（整行都空時是空的） */
export function runsOf(line: ArrayLike<number>): number[] {
  const out: number[] = [];
  let n = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i]) n++;
    else if (n) {
      out.push(n);
      n = 0;
    }
  }
  if (n) out.push(n);
  return out;
}

export interface Clues {
  rows: number[][];
  cols: number[][];
}

const rowOf = (p: Picture, r: number) => p.cells.subarray(r * p.cols, (r + 1) * p.cols);
const colOf = (p: Picture, c: number) =>
  Uint8Array.from({ length: p.rows }, (_, r) => p.cells[r * p.cols + c]);

export const cluesOf = (p: Picture): Clues => ({
  rows: Array.from({ length: p.rows }, (_, r) => runsOf(rowOf(p, r))),
  cols: Array.from({ length: p.cols }, (_, c) => runsOf(colOf(p, c))),
});

/* ---------- 一行的推理 ---------- */

/** 格子的狀態：0 還不知道、1 塗、2 空 */
export type Mark = 0 | 1 | 2;
const UNKNOWN = 0;
const FILL = 1;
const EMPTY = 2;

/**
 * 一行：把所有排得進去的排法疊起來，一定塗、一定空的格子寫回 line。
 * 回傳 false＝沒有任何排法（矛盾）。line 是就地改的。
 *
 * front[k][i]＝前 k 段排在前 i 格裡行不行；back[k][i]＝第 k 段起排在第 i 格以後行不行。
 */
export function pushLine(line: Uint8Array, runs: readonly number[]): boolean {
  const n = line.length;
  const m = runs.length;
  const W = n + 2;
  /* solid[i]＝第 i 格起連續幾格可以塗（沒有遇到空） */
  const solid = new Uint8Array(n + 1);
  for (let i = n - 1; i >= 0; i--) solid[i] = line[i] === EMPTY ? 0 : solid[i + 1] + 1;
  const front = new Uint8Array((m + 1) * W);
  front[0] = 1;
  for (let i = 1; i <= n; i++) front[i] = front[i - 1] && line[i - 1] !== FILL ? 1 : 0;
  for (let k = 1; k <= m; k++) {
    const len = runs[k - 1];
    for (let i = 1; i <= n; i++) {
      let ok = line[i - 1] !== FILL && front[k * W + i - 1] ? 1 : 0;
      const at = i - len;
      if (!ok && at >= 0 && solid[at] >= len) {
        if (at === 0) ok = k === 1 ? 1 : 0;
        else if (line[at - 1] !== FILL) ok = front[(k - 1) * W + at - 1];
      }
      front[k * W + i] = ok;
    }
  }
  if (!front[m * W + n]) return false;
  const back = new Uint8Array((m + 1) * W);
  back[m * W + n] = 1;
  back[m * W + n + 1] = 1;
  for (let i = n - 1; i >= 0; i--)
    back[m * W + i] = back[m * W + i + 1] && line[i] !== FILL ? 1 : 0;
  for (let k = m - 1; k >= 0; k--) {
    const len = runs[k];
    for (let i = n - 1; i >= 0; i--) {
      let ok = line[i] !== FILL && back[k * W + i + 1] ? 1 : 0;
      const end = i + len;
      if (!ok && end <= n && solid[i] >= len) {
        if (end === n) ok = k === m - 1 ? 1 : 0;
        else if (line[end] !== FILL) ok = back[(k + 1) * W + end + 1];
      }
      back[k * W + i] = ok;
    }
  }
  /* 每一格塗得了嗎（差分累加）、空得了嗎 */
  const cover = new Int16Array(n + 1);
  for (let k = 0; k < m; k++) {
    const len = runs[k];
    for (let i = 0; i + len <= n; i++) {
      if (solid[i] < len) continue;
      const before = i === 0 ? k === 0 : line[i - 1] !== FILL && front[k * W + i - 1];
      if (!before) continue;
      const end = i + len;
      const after = end === n ? k === m - 1 : line[end] !== FILL && back[(k + 1) * W + end + 1];
      if (!after) continue;
      cover[i]++;
      cover[end]--;
    }
  }
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += cover[i];
    if (line[i] !== UNKNOWN) continue;
    let empty = false;
    for (let k = 0; k <= m && !empty; k++)
      if (front[k * W + i] && back[k * W + i + 1]) empty = true;
    if (sum > 0 && !empty) line[i] = FILL;
    else if (sum === 0 && empty) line[i] = EMPTY;
    else if (sum === 0) return false;
  }
  return true;
}

/* ---------- 整張的推理 ---------- */

/** 用掉的力氣（推了幾行）；超過 limit 就停，免得很亂的照片算不完 */
export interface Effort {
  lines: number;
  limit: number;
}

const effort = (limit: number): Effort => ({ lines: 0, limit });
const spent = (e: Effort) => e.lines >= e.limit;

export type State = Uint8Array;

/**
 * 從目前的狀態一直推到推不動（就地改）。touched＝只從這幾格所在的行開始（不給時每一行都看）。
 * 回傳 false＝矛盾。
 */
export function deduce(
  clues: Clues,
  state: State,
  e: Effort,
  touched: readonly number[] | null = null,
): boolean {
  const R = clues.rows.length;
  const C = clues.cols.length;
  const dirty = new Uint8Array(R + C);
  if (touched)
    for (const k of touched) {
      dirty[Math.floor(k / C)] = 1;
      dirty[R + (k % C)] = 1;
    }
  else dirty.fill(1);
  const rowLine = new Uint8Array(C);
  const colLine = new Uint8Array(R);
  for (let busy = true; busy; ) {
    busy = false;
    for (let q = 0; q < R + C; q++) {
      if (!dirty[q]) continue;
      dirty[q] = 0;
      busy = true;
      e.lines++;
      const isRow = q < R;
      const line = isRow ? rowLine : colLine;
      const base = isRow ? q * C : q - R;
      const gap = isRow ? 1 : C;
      for (let i = 0; i < line.length; i++) line[i] = state[base + i * gap];
      if (!pushLine(line, isRow ? clues.rows[q] : clues.cols[q - R])) return false;
      for (let i = 0; i < line.length; i++) {
        const k = base + i * gap;
        if (state[k] === line[i]) continue;
        state[k] = line[i];
        dirty[isRow ? R + i : i] = 1;
      }
    }
  }
  return true;
}

export const unknownCells = (state: State): number[] => {
  const out: number[] = [];
  for (let i = 0; i < state.length; i++) if (state[i] === UNKNOWN) out.push(i);
  return out;
};

const markOf = (bit: number): Mark => (bit ? FILL : EMPTY);

/** 從目前的狀態找出任何一個解；找不到回傳 null，力氣用完回傳 'spent' */
function anySolution(clues: Clues, state: State, e: Effort, hint: Picture): State | null | 'spent' {
  const at = unknownCells(state)[0];
  if (at === undefined) return state;
  if (spent(e)) return 'spent';
  const guess = markOf(hint.cells[at]);
  for (const v of [guess, guess === FILL ? EMPTY : FILL]) {
    const next = state.slice();
    next[at] = v;
    if (!deduce(clues, next, e, [at])) continue;
    const got = anySolution(clues, next, e, hint);
    if (got) return got;
  }
  return null;
}

/**
 * - logic：只有一個解，一行一行推就解得開（不用猜）
 * - guess：只有一個解，但是有的地方要先假設再推
 * - many：不只一個解
 * - unknown：太亂了，在限制內算不出來
 */
export type Verdict = 'logic' | 'guess' | 'many' | 'unknown';

export interface Analysis {
  verdict: Verdict;
  /** 推不出來的格子（many 時是兩個解不一樣的格子） */
  unsure: number[];
}

const applyGivens = (p: Picture, state: State, givens: readonly number[]) => {
  for (const k of givens) state[k] = markOf(p.cells[k]);
};

/** 檢查：givens＝先給的格子 */
export function analyze(p: Picture, givens: readonly number[] = [], limit = 120_000): Analysis {
  const clues = cluesOf(p);
  const e = effort(limit);
  const state = new Uint8Array(p.cells.length);
  applyGivens(p, state, givens);
  deduce(clues, state, e);
  const stuck = unknownCells(state);
  if (!stuck.length) return { verdict: 'logic', unsure: [] };
  /* 每一格都試試看反過來：湊得出別的解＝不只一個解；矛盾＝這一格確定，繼續推 */
  for (const k of stuck) {
    if (state[k] !== UNKNOWN) continue;
    const flip = state.slice();
    flip[k] = p.cells[k] ? EMPTY : FILL;
    if (deduce(clues, flip, e, [k])) {
      const other = anySolution(clues, flip, e, p);
      if (other === 'spent') return { verdict: 'unknown', unsure: stuck };
      if (other) {
        const differ = stuck.filter((i) => (other[i] === FILL ? 1 : 0) !== p.cells[i]);
        return { verdict: 'many', unsure: differ };
      }
    }
    if (spent(e)) return { verdict: 'unknown', unsure: stuck };
    state[k] = markOf(p.cells[k]);
    deduce(clues, state, e, [k]);
  }
  return { verdict: 'guess', unsure: stuck };
}

/** 先給幾格，給到一行一行推就解得開（每次挑給了之後推出最多格的） */
export function chooseGivens(p: Picture): number[] {
  const clues = cluesOf(p);
  const e = effort(400_000);
  let state = new Uint8Array(p.cells.length);
  deduce(clues, state, e);
  const out: number[] = [];
  for (let open = unknownCells(state); open.length; open = unknownCells(state)) {
    const tries = Math.min(open.length, spent(e) ? 1 : 14);
    let best: { at: number; state: State; left: number } | null = null;
    for (let i = 0; i < tries; i++) {
      const at = open[Math.floor(((i + 0.5) * open.length) / tries)];
      const next = state.slice();
      next[at] = markOf(p.cells[at]);
      deduce(clues, next, e, [at]);
      /* 一樣多時先給要塗的格子（印出來比較看得懂） */
      const left = unknownCells(next).length - (p.cells[at] ? 0.5 : 0);
      if (!best || left < best.left) best = { at, state: next, left };
    }
    if (!best) break;
    out.push(best.at);
    state = best.state as Uint8Array<ArrayBuffer>;
  }
  return out.sort((a, b) => a - b);
}

/** 改哪一格（塗變空、空變塗）就不用猜；最多列 limit 個，推不出來的格子太多時只試一部分 */
export function suggestEdits(p: Picture, unsure: readonly number[], limit = 3): number[] {
  const out: number[] = [];
  const near = new Set<number>();
  for (const k of unsure) {
    const c = k % p.cols;
    near.add(k);
    if (c > 0) near.add(k - 1);
    if (c < p.cols - 1) near.add(k + 1);
    if (k >= p.cols) near.add(k - p.cols);
    if (k + p.cols < p.cells.length) near.add(k + p.cols);
  }
  const list = [...near];
  const step = Math.max(1, list.length / 160);
  for (let i = 0; i < list.length && out.length < limit; i += step) {
    const at = list[Math.floor(i)];
    const cells = p.cells.slice();
    cells[at] = cells[at] ? 0 : 1;
    const next = { ...p, cells };
    const state = new Uint8Array(cells.length);
    deduce(cluesOf(next), state, effort(10_000));
    if (!state.includes(UNKNOWN)) out.push(at);
  }
  return out;
}

/* ---------- 給工具用的一整包 ---------- */

export interface NonogramSettings {
  cols: number;
  rows: number;
  bits: string;
  /** 要猜或有好幾個解時，先給幾格 */
  help: boolean;
}

export interface NonogramPuzzle {
  kind: 'nonogram';
  cols: number;
  rows: number;
  bits: string;
  clues: Clues;
  /** 原本的圖（還沒先給格子）檢查的結果 */
  plain: Analysis;
  /** 先給的格子 */
  givens: number[];
  /** 加上先給的格子之後 */
  verdict: Verdict;
  /** 改了就不用猜的格子 */
  edits: number[];
}

export function makeNonogram(s: NonogramSettings): NonogramPuzzle | null {
  if (!s.bits.includes('1')) return null;
  const p = pictureFrom(s.cols, s.rows, s.bits);
  const plain = analyze(p);
  const easy = plain.verdict === 'logic';
  const givens = !easy && s.help ? chooseGivens(p) : [];
  return {
    kind: 'nonogram',
    cols: s.cols,
    rows: s.rows,
    bits: s.bits,
    clues: cluesOf(p),
    plain,
    givens,
    verdict: givens.length ? 'logic' : plain.verdict,
    edits: easy ? [] : suggestEdits(p, plain.unsure),
  };
}
