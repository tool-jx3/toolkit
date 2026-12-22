/**
 * 找字（規格 1.2）：把詞藏進格子，剩下的格子照順序放要藏的一句話，再填干擾的字；做完自己找一遍。
 *
 * 參考 large-print-word-search-generator（三級難度的方向、長的詞先放、放不下就重來）與 printable-puzzle-generator
 * （放不進去的詞要列出來、做完用八個方向重找一遍）。本站自己加的：
 * - 每個詞先列出所有放得下的位置再挑（原作是亂試座標），已經在別的詞裡面的詞就用那一處；
 * - 填空格時擋掉會多湊出一個詞的字，保證每個詞只有一處；
 * - 沒用到的格子讀得出一句話，自動大小會挑剛好放得下的格子。
 */
import { type FillerMode, fillerPool, type Random, randomFor, shuffled, toCells } from './letters';

export type Level3 = 1 | 2 | 3;

export const GRID_MIN = 4;
export const GRID_MAX = 30;
/** 詞的上限 */
export const WORDS_MAX = 60;

export interface WordEntry {
  /** 原本寫的樣子（詞表顯示用） */
  text: string;
  hint: string;
  cells: string[];
}

export interface WordListIssues {
  /** 不到兩個字，不用 */
  short: string[];
  /** 重複，只用第一個 */
  repeated: string[];
  /** 超過上限，沒有用 */
  over: number;
}

/** 詞表的文字 → 詞。一行一個（可以寫「詞：提示」），沒有提示的行也可以用頓號、逗號分開 */
export function parseWords(
  text: string,
  upper: boolean,
): { entries: WordEntry[]; issues: WordListIssues } {
  const entries: WordEntry[] = [];
  const issues: WordListIssues = { short: [], repeated: [], over: 0 };
  const seen = new Set<string>();
  const add = (raw: string, hint: string) => {
    const word = raw.trim();
    if (!word) return;
    const cells = toCells(word, upper);
    if (cells.length < 2) {
      issues.short.push(word);
      return;
    }
    const key = cells.join('\u0000');
    if (seen.has(key)) {
      issues.repeated.push(word);
      return;
    }
    if (entries.length >= WORDS_MAX) {
      issues.over++;
      return;
    }
    seen.add(key);
    entries.push({ text: word, hint, cells });
  };
  for (const line of text.split(/\r\n?|\n/)) {
    const at = line.search(/[：:]/);
    if (at >= 0) add(line.slice(0, at), line.slice(at + 1).trim());
    else for (const part of line.split(/[、,，;；\t]/)) add(part, '');
  }
  return { entries, issues };
}

/* ---------- 方向 ---------- */

/** [列, 欄] 的一步；順序＝讀法的名稱（strings.ts 的 S.words.ways） */
export const WAYS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [-1, -1],
];

/** 每一級用到哪些方向：簡單＝橫、直；普通加兩種往下的斜；困難八個方向（含倒著寫） */
export const LEVEL_WAYS: Readonly<Record<Level3, number>> = { 1: 2, 2: 4, 3: 8 };

/* ---------- 盤面 ---------- */

interface Board {
  cols: number;
  rows: number;
  cells: string[];
}

const blankBoard = (cols: number, rows: number): Board => ({
  cols,
  rows,
  cells: new Array<string>(cols * rows).fill(''),
});

/** 從 (r, c) 往 way 走 n 格的格子編號；超出盤面時 null */
function run(b: Board, r: number, c: number, way: number, n: number): number[] | null {
  const [dr, dc] = WAYS[way];
  const endR = r + dr * (n - 1);
  const endC = c + dc * (n - 1);
  if (r < 0 || c < 0 || r >= b.rows || c >= b.cols) return null;
  if (endR < 0 || endC < 0 || endR >= b.rows || endC >= b.cols) return null;
  return Array.from({ length: n }, (_, i) => (r + dr * i) * b.cols + c + dc * i);
}

export interface Found {
  way: number;
  cells: number[];
}

/** 盤面上某個詞的每一處（八個方向都找；正反讀都一樣的同一組格子只算一處） */
export function findAll(b: Board, word: readonly string[], ways = WAYS.length): Found[] {
  const out: Found[] = [];
  const seen = new Set<string>();
  for (let at = 0; at < b.cells.length; at++) {
    if (b.cells[at] !== word[0]) continue;
    const r = Math.floor(at / b.cols);
    const c = at % b.cols;
    for (let way = 0; way < ways; way++) {
      const cells = run(b, r, c, way, word.length);
      if (!cells?.every((k, i) => b.cells[k] === word[i])) continue;
      const id = cells
        .slice()
        .sort((x, y) => x - y)
        .join(',');
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ way, cells });
    }
  }
  return out;
}

/* ---------- 產生 ---------- */

export interface WordSettings {
  level: Level3;
  /** 自動挑大小（cols、rows 不用） */
  auto: boolean;
  cols: number;
  rows: number;
  filler: FillerMode;
  custom: string;
  /** 要藏的一句話 */
  message: string;
  /** 這句話放完之後剩下的格子：符號或填充字 */
  tail: 'mark' | 'random';
  mark: string;
  upper: boolean;
}

export interface PlacedWord extends Found {
  /** 詞表裡的第幾個 */
  word: number;
}

export interface WordPuzzle {
  kind: 'words';
  cols: number;
  rows: number;
  grid: string[];
  placed: PlacedWord[];
  /** 藏的那句話依序在哪幾格 */
  message: number[];
  /** 這句話有幾個字放不下 */
  missing: number;
  /** 放不進去的詞 */
  unplaced: number[];
  /** 找得到不只一處的詞（避不開時） */
  extra: number[];
  /** 放不下時，加大到多大就放得下 */
  need: { cols: number; rows: number } | null;
}

/** 一次嘗試：放詞 → 放一句話 → 填空格 */
function tryBoard(
  entries: readonly WordEntry[],
  message: readonly string[],
  s: WordSettings,
  pool: readonly string[],
  cols: number,
  rows: number,
  rnd: Random,
): WordPuzzle {
  const b = blankBoard(cols, rows);
  const ways = LEVEL_WAYS[s.level];
  const placed: PlacedWord[] = [];
  const unplaced: number[] = [];
  const order = shuffled(
    entries.map((_, i) => i),
    rnd,
  ).sort((x, y) => entries[y].cells.length - entries[x].cells.length);

  for (const w of order) {
    const word = entries[w].cells;
    /* 短的詞已經在長的詞裡面（圖書／圖書館）：就用那一處，不再放第二個 */
    const inside = findAll(b, word, ways)[0];
    if (inside) {
      placed.push({ word: w, ...inside });
      continue;
    }
    let done = false;
    for (const way of shuffled(
      Array.from({ length: ways }, (_, i) => i),
      rnd,
    )) {
      let best: number[] | null = null;
      let bestScore = -1;
      for (let at = 0; at < b.cells.length; at++) {
        const cells = run(b, Math.floor(at / cols), at % cols, way, word.length);
        if (!cells) continue;
        let shared = 0;
        const ok = cells.every((k, i) => {
          if (b.cells[k] === '') return true;
          shared++;
          return b.cells[k] === word[i];
        });
        if (!ok) continue;
        /* 位置照亂數挑，稍微偏好和別的詞共用一個字的 */
        const score = rnd.next() + Math.min(shared, 2) * 0.35;
        if (score > bestScore) {
          bestScore = score;
          best = cells;
        }
      }
      if (!best) continue;
      best.forEach((k, i) => {
        b.cells[k] = word[i];
      });
      placed.push({ word: w, way, cells: best });
      done = true;
      break;
    }
    if (!done) unplaced.push(w);
  }

  const free: number[] = [];
  b.cells.forEach((c, i) => {
    if (c === '') free.push(i);
  });
  const hidden = free.slice(0, message.length);
  hidden.forEach((k, i) => {
    b.cells[k] = message[i];
  });
  const rest = free.slice(message.length);
  if (message.length && s.tail === 'mark')
    for (const k of rest) b.cells[k] = Array.from(s.mark.trim())[0] ?? '・';
  else fillRest(b, rest, entries, pool, rnd);

  /* 做完自己找一遍：每個放進去的詞在八個方向都只能有一處；反過來寫也是詞表裡的詞時，照這一級用到的方向算 */
  const extra: number[] = [];
  for (const p of placed) {
    const word = entries[p.word].cells;
    if (findAll(b, word).length > 1 && findAll(b, word, ways).length > 1) extra.push(p.word);
    else if (findAll(b, word).length > 1 && !mirrored(entries, word)) extra.push(p.word);
  }
  return {
    kind: 'words',
    cols,
    rows,
    grid: b.cells,
    placed: placed.sort((x, y) => x.word - y.word),
    message: hidden,
    missing: Math.max(0, message.length - free.length),
    unplaced: unplaced.sort((x, y) => x - y),
    extra: extra.sort((x, y) => x - y),
    need: null,
  };
}

/** 這個詞倒過來也在詞表裡（或是別的詞的一部分）：倒著的那一處避不開 */
function mirrored(entries: readonly WordEntry[], word: readonly string[]): boolean {
  const back = word.slice().reverse().join('\u0000');
  return entries.some((e) => e.cells !== word && e.cells.join('\u0000').includes(back));
}

/** 填空格：會多湊出一個詞的字不用 */
function fillRest(
  b: Board,
  rest: readonly number[],
  entries: readonly WordEntry[],
  pool: readonly string[],
  rnd: Random,
): void {
  /* 字 → 出現在哪些詞的第幾個字 */
  const uses = new Map<string, [string[], number][]>();
  for (const e of entries)
    e.cells.forEach((ch, i) => {
      uses.set(ch, [...(uses.get(ch) ?? []), [e.cells, i]]);
    });
  const completes = (k: number, ch: string): boolean => {
    const list = uses.get(ch);
    if (!list) return false;
    const r = Math.floor(k / b.cols);
    const c = k % b.cols;
    return list.some(([word, i]) =>
      WAYS.some(([dr, dc], way) => {
        const cells = run(b, r - dr * i, c - dc * i, way, word.length);
        return !!cells?.every((x, j) => j === i || b.cells[x] === word[j]);
      }),
    );
  };
  for (const k of rest) {
    let pick = '';
    for (let n = 0; n < 8 && !pick; n++) {
      const ch = rnd.pick(pool);
      if (!completes(k, ch)) pick = ch;
    }
    if (!pick) pick = shuffled([...new Set(pool)], rnd).find((ch) => !completes(k, ch)) ?? '';
    b.cells[k] = pick || rnd.pick(pool);
  }
}

/** 大約還缺幾格：放不下的詞的字數（和別的詞共用一些）＋那句話還差的字 */
const shortage = (entries: readonly WordEntry[], p: WordPuzzle): number =>
  p.missing + p.unplaced.reduce((n, w) => n + entries[w].cells.length, 0) * 0.7;

/** 還差多少（0＝完全成功） */
const faults = (p: WordPuzzle): number =>
  p.unplaced.length * 10_000 + p.missing * 100 + p.extra.length;

function bestAt(
  entries: readonly WordEntry[],
  message: readonly string[],
  s: WordSettings,
  pool: readonly string[],
  cols: number,
  rows: number,
  seed: number,
  tries: number,
): WordPuzzle {
  let best: WordPuzzle | null = null;
  for (let i = 0; i < tries; i++) {
    const p = tryBoard(
      entries,
      message,
      s,
      pool,
      cols,
      rows,
      randomFor(seed, 'words', cols, rows, i),
    );
    if (!best || faults(p) < faults(best)) best = p;
    if (faults(best) === 0) break;
    /* 差得很多時再試也沒有用 */
    if (i >= 3 && shortage(entries, best) > 12) break;
  }
  return best as WordPuzzle;
}

/** 自動大小從哪裡開始試：裝得下最長的詞；沒有要藏的話時大約一半的格子是干擾的字 */
function startSide(entries: readonly WordEntry[], message: readonly string[]): number {
  const letters = entries.reduce((n, e) => n + e.cells.length, 0);
  const longest = entries.reduce((n, e) => Math.max(n, e.cells.length), 0);
  const area = message.length ? letters * 1.1 + message.length : letters * 2;
  return Math.max(GRID_MIN, longest, Math.ceil(Math.sqrt(area) - 0.35));
}

export function makeWords(
  entries: readonly WordEntry[],
  s: WordSettings,
  seed: number,
): WordPuzzle | null {
  if (!entries.length) return null;
  const message = toCells(s.message, s.upper);
  const pool = fillerPool(
    entries.flatMap((e) => e.cells),
    s.filler,
    s.custom,
  );
  /* 一格一格加大，直到什麼都放得下；差很多時一次加到大概夠的大小再試 */
  const grow = (cols: number, rows: number): WordPuzzle => {
    let w = cols;
    let h = rows;
    for (;;) {
      const p = bestAt(entries, message, s, pool, w, h, seed, 10);
      if (faults(p) === 0 || (w >= GRID_MAX && h >= GRID_MAX)) return p;
      const enough = w * h + shortage(entries, p) * 0.9;
      do {
        if (h < w && h < GRID_MAX) h++;
        else if (w < GRID_MAX) w++;
        else h++;
      } while (w * h < enough && (w < GRID_MAX || h < GRID_MAX));
    }
  };
  if (s.auto) {
    const side = Math.min(GRID_MAX, startSide(entries, message));
    const p = grow(side, side);
    /* 只差在避不開的重複時，用剛開始就放得下的大小（加大也沒有用） */
    if (p.extra.length && !p.unplaced.length && !p.missing)
      for (let k = side; k <= GRID_MAX; k++) {
        const q = bestAt(entries, message, s, pool, k, k, seed, 10);
        if (!q.unplaced.length && !q.missing && q.extra.length <= p.extra.length) return q;
      }
    return p;
  }
  const p = bestAt(entries, message, s, pool, s.cols, s.rows, seed, 40);
  if (p.unplaced.length || p.missing) {
    const bigger = grow(s.cols, s.rows);
    if (!bigger.unplaced.length && !bigger.missing)
      p.need = { cols: bigger.cols, rows: bigger.rows };
  }
  return p;
}
