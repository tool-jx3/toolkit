/**
 * 存下來的題目（規格 F07）：專案檔與自動儲存除了設定與題號，也存做好的題目、解答與當時的產生方法版本。
 *
 * - 版本相同：照設定與題號重算就好（結果一定和存的相同，單元測試守著），存的那一份不用。
 * - 版本不同（網站之後改了產生的方法）：用存的那一張，GM 印出去的題目才對得上；畫面上說一句。
 * - 存的題目先整理過（restorePuzzle）：對不上設定、內容壞掉、自己解一遍不對的都丟掉，照題號重算。
 *   推得出來的欄位（檢查的結果、數獨的步驟…）一律重算，不用存的。
 */
import { toCells } from './letters';
import { KINDS, type MakeRequest, type Puzzle, type PuzzleKind, requestOf } from './make';
import { exits, gatesOf, MAZE_MAX, MAZE_MIN, type MazePuzzle } from './maze';
import type { Doc } from './model';
import { analyze, cluesOf, type NonogramPuzzle, pictureFrom, type Verdict } from './nonogram';
import { countGrids, gradeGrid, readCode, type SudokuPuzzle, symbolsOf } from './sudoku';
import {
  auditBoard,
  findAll,
  GRID_MAX,
  GRID_MIN,
  type PlacedWord,
  parseWords,
  type WordPuzzle,
} from './wordsearch';

/**
 * 產生方法的版本：改了哪一種的產生順序（同一個題號會得到別的題目）就加 1。
 * 之後替題目加新設定時，requestKey 只能在新設定不是預設值時才把它算進去，不然舊檔案的摘要會對不上、存的題目用不到。
 */
export const MAKER_VERSION: Readonly<Record<PuzzleKind, number>> = {
  words: 1,
  maze: 1,
  nonogram: 1,
  sudoku: 1,
};

export interface SavedPuzzle {
  version: number;
  /** 設定與題號的摘要；和目前的設定對不上時不用 */
  key: string;
  /** 題目內容的摘要：檔案壞了一部分時看得出來 */
  sum: string;
  puzzle: Puzzle;
}
export type SavedPuzzles = Partial<Record<PuzzleKind, SavedPuzzle>>;

/** 內容 → 摘要（兩個 32 位元的雜湊） */
function digest(v: unknown): string {
  const text = JSON.stringify(v) ?? '';
  let a = 2166136261;
  let b = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b ^ c, 2246822519) ^ (b >>> 13);
  }
  return `${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`;
}

export const requestKey = (q: MakeRequest): string => digest(q);

export const packPuzzle = (
  q: MakeRequest,
  puzzle: Puzzle,
  version = MAKER_VERSION[q.kind],
): SavedPuzzle => ({ version, key: requestKey(q), sum: digest(puzzle), puzzle });

/* ---------- 整理 ---------- */

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const isInt = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const isInts = (v: unknown, lo: number, hi: number, size?: number): v is number[] =>
  Array.isArray(v) && (size === undefined || v.length === size) && v.every((x) => isInt(x, lo, hi));
const isTexts = (v: unknown, size: number): v is string[] =>
  Array.isArray(v) && v.length === size && v.every((x) => typeof x === 'string' && x.length <= 24);

const needOf = (v: unknown, lo: number, hi: number): { cols: number; rows: number } | null =>
  isObj(v) && isInt(v.cols, lo, hi) && isInt(v.rows, lo, hi)
    ? { cols: v.cols, rows: v.rows }
    : null;

type Ask<K extends PuzzleKind> = Extract<MakeRequest, { kind: K }>;

function restoreWords(q: Ask<'words'>, v: Raw): WordPuzzle | null {
  const { settings: s } = q;
  const { cols, rows, grid, message, placed } = v;
  if (!isInt(cols, GRID_MIN, GRID_MAX) || !isInt(rows, GRID_MIN, GRID_MAX)) return null;
  if (!s.auto && (cols !== s.cols || rows !== s.rows)) return null;
  const size = cols * rows;
  if (!isTexts(grid, size) || grid.some((c) => !c)) return null;
  if (!isInts(message, 0, size - 1) || !Array.isArray(placed)) return null;
  const { entries } = parseWords(q.list, s.upper);
  const board = { cols, rows, cells: grid };
  const words: PlacedWord[] = [];
  const used = new Set<number>();
  for (const p of placed) {
    if (!isObj(p) || !isInt(p.word, 0, entries.length - 1) || !isInt(p.way, 0, 7)) return null;
    if (!isInts(p.cells, 0, size - 1) || words.some((w) => w.word === p.word)) return null;
    const { word, way, cells } = p as unknown as PlacedWord;
    const spot = cells.join();
    if (!findAll(board, entries[word].cells).some((f) => f.cells.join() === spot)) {
      /* 正反讀都一樣的詞，存的可能是另一頭 */
      const back = cells.slice().reverse().join();
      if (!findAll(board, entries[word].cells).some((f) => f.cells.join() === back)) return null;
    }
    words.push({ word, way, cells });
    for (const k of cells) used.add(k);
  }
  const want = toCells(s.message, s.upper);
  if (message.length > want.length) return null;
  const inOrder = message.every(
    (k, i) => !used.has(k) && grid[k] === want[i] && (!i || k > message[i - 1]),
  );
  if (!inOrder) return null;
  const { extra, inner } = auditBoard(board, entries, words);
  return {
    kind: 'words',
    cols,
    rows,
    grid,
    placed: words.sort((a, b) => a.word - b.word),
    message,
    missing: want.length - message.length,
    spare: size - used.size - message.length,
    unplaced: entries.flatMap((_, i) => (words.some((w) => w.word === i) ? [] : [i])),
    extra: extra.sort((a, b) => a.word - b.word),
    inner: inner.sort((a, b) => a.word - b.word),
    borrowed: isInt(v.borrowed, 0, size) ? v.borrowed : 0,
    capped: v.capped === true,
    need: needOf(v.need, GRID_MIN, GRID_MAX),
  };
}

function restoreMaze(q: Ask<'maze'>, v: Raw): MazePuzzle | null {
  const { cols, rows } = q.settings;
  const size = cols * rows;
  const { open, path, letters, message } = v;
  if (v.cols !== cols || v.rows !== rows) return null;
  if (!isInts(open, 0, 15, size) || !isInts(path, 0, size - 1)) return null;
  if (!isTexts(letters, size) || !isInts(message, 0, size - 1)) return null;
  const gates = gatesOf(cols, rows, q.settings.gates);
  const shape = { cols, rows, open };
  /* 打通的邊兩邊要一致、不能通到外面 */
  const sane = open.every((bits, k) => {
    const c = k % cols;
    if ((k < cols && bits & 1) || (k >= size - cols && bits & 4)) return false;
    if ((c === 0 && bits & 8) || (c === cols - 1 && bits & 2)) return false;
    return exits(shape, k).every((to) => exits(shape, to).includes(k));
  });
  if (!sane || path[0] !== gates.start || path[path.length - 1] !== gates.goal) return null;
  if (path.some((k, i) => i > 0 && !exits(shape, path[i - 1]).includes(k))) return null;
  /* 每一格都走得到、打通的牆剛好是格數減一（產生時一定是這樣）：到哪裡都只有一條路 */
  const reached = new Set([gates.start]);
  for (const at of reached) for (const to of exits(shape, at)) reached.add(to);
  const links = open.reduce((n, _, k) => n + exits(shape, k).length, 0) / 2;
  if (reached.size !== size || links !== size - 1) return null;
  const want = toCells(q.settings.message, q.settings.upper);
  const along = path.filter((k) => letters[k]);
  if (along.join() !== message.join() || message.length > want.length) return null;
  if (message.some((k, i) => letters[k] !== want[i])) return null;
  return {
    kind: 'maze',
    ...shape,
    ...gates,
    path,
    letters,
    message,
    missing: want.length - message.length,
    need: needOf(v.need, MAZE_MIN, MAZE_MAX),
  };
}

const VERDICTS: readonly Verdict[] = ['logic', 'guess', 'many', 'unknown'];

function restoreNonogram(q: Ask<'nonogram'>, v: Raw): NonogramPuzzle | null {
  const { cols, rows, bits, help } = q.settings;
  const size = cols * rows;
  if (v.cols !== cols || v.rows !== rows || v.bits !== bits || !isObj(v.plain)) return null;
  const { givens, edits } = v;
  const { verdict: plain, unsure } = v.plain;
  if (!VERDICTS.includes(plain as Verdict) || !isInts(unsure, 0, size - 1)) return null;
  if (!isInts(givens, 0, size - 1) || !isInts(edits, 0, size - 1)) return null;
  if (givens.length && !help) return null;
  const picture = pictureFrom(cols, rows, bits);
  const verdict = givens.length ? 'logic' : (plain as Verdict);
  /* 說推得出來的，真的推一遍 */
  if (verdict === 'logic' && analyze(picture, givens, 1).verdict !== 'logic') return null;
  return {
    kind: 'nonogram',
    cols,
    rows,
    bits,
    clues: cluesOf(picture),
    plain: { verdict: plain as Verdict, unsure },
    givens,
    verdict,
    edits,
  };
}

function restoreSudoku(q: Ask<'sudoku'>, v: Raw): SudokuPuzzle | null {
  const { given, solution, answer } = v;
  if (v.level !== q.settings.level) return null;
  if (!isInts(given, 0, 9, 81) || !isInts(solution, 1, 9, 81) || !isInts(answer, 0, 80))
    return null;
  if (given.some((g, k) => g !== 0 && g !== solution[k])) return null;
  if (countGrids(solution) !== 1 || countGrids(given) !== 1) return null;
  const symbols = symbolsOf(q.settings.symbols);
  const code = readCode(q.settings.code, symbols.list);
  const wanted = code.problem ? [] : code.digits;
  if (answer.length && answer.map((k) => solution[k]).join() !== wanted.join()) return null;
  if (new Set(answer).size !== answer.length || answer.some((k) => given[k])) return null;
  const { level: hardest, steps } = gradeGrid(given);
  return {
    kind: 'sudoku',
    given,
    solution,
    level: q.settings.level,
    hardest: hardest ?? 1,
    near: v.near === true,
    clues: given.filter(Boolean).length,
    steps,
    answer,
    symbols: symbols.list,
    problem:
      (symbols.ok ? code.problem : 'symbols') ??
      (wanted.length && !answer.length ? 'repeat' : null),
  };
}

/** 存的題目 → 能用的題目；對不上設定或壞掉時 null */
export function restorePuzzle(q: MakeRequest, raw: unknown): Puzzle | null {
  if (!isObj(raw) || raw.kind !== q.kind) return null;
  switch (q.kind) {
    case 'words':
      return restoreWords(q, raw);
    case 'maze':
      return restoreMaze(q, raw);
    case 'nonogram':
      return restoreNonogram(q, raw);
    default:
      return restoreSudoku(q, raw);
  }
}

export interface OldPuzzle {
  request: MakeRequest;
  version: number;
  puzzle: Puzzle;
}

/** 存檔裡用別的版本產生、對得上目前設定的題目（四種各看一次） */
export function oldPuzzles(raw: unknown, d: Doc): OldPuzzle[] {
  if (!isObj(raw)) return [];
  return KINDS.flatMap((kind) => {
    const saved = raw[kind];
    if (!isObj(saved) || !isInt(saved.version, 0, 1e6)) return [];
    if (saved.version === MAKER_VERSION[kind]) return [];
    const request = requestOf({ ...d, kind });
    if (saved.key !== requestKey(request) || saved.sum !== digest(saved.puzzle)) return [];
    const puzzle = restorePuzzle(request, saved.puzzle);
    return puzzle ? [{ request, version: saved.version, puzzle }] : [];
  });
}
