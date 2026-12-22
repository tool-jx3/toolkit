/**
 * 找字（規格 1.2）：把詞藏進格子，剩下的格子照順序放要藏的一句話，再填干擾的字；做完自己找一遍。
 *
 * 參考 large-print-word-search-generator（三級難度的方向、長的詞先放、放不下就重來）與 printable-puzzle-generator
 * （放不進去的詞要列出來、做完用八個方向重找一遍）。本站自己加的：
 * - 每個詞先列出所有放得下的位置再挑（原作是亂試座標），已經在別的詞裡面的詞就用那一處；
 * - 每個詞只有一處：放詞、填空格時避開會多讀出一個詞的位置與字，做完把整個盤面八個方向再找一遍，還有多的就重排；
 *   整段落在另一個詞擺的格子裡的（「海上花」倒著讀得出「上海」）避不開，另外列出來；
 * - 沒用到的格子讀得出一句話，自動大小會挑剩下最少的格子；
 * - 一題最多花多少力氣用試過的位置數算（不看時鐘），同一個題號在快慢不同的機器上才會得到同一張。
 */
import {
  type FillerMode,
  fillerPool,
  graphemes,
  type Random,
  randomFor,
  shuffled,
  toCells,
} from './letters';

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

/** 從第 at 格往 way 走 n 格，會不會走出盤面 */
function roomFor(b: Board, at: number, way: number, n: number): boolean {
  const [dr, dc] = WAYS[way];
  const r = Math.floor(at / b.cols) + dr * (n - 1);
  const c = (at % b.cols) + dc * (n - 1);
  return r >= 0 && c >= 0 && r < b.rows && c < b.cols;
}

const strideOf = (b: Board, way: number): number => WAYS[way][0] * b.cols + WAYS[way][1];

/** 從第 at 格往 way 讀，讀不讀得出這個詞 */
function readsAt(b: Board, at: number, way: number, word: readonly string[]): boolean {
  if (b.cells[at] !== word[0] || !roomFor(b, at, way, word.length)) return false;
  const stride = strideOf(b, way);
  for (let i = 1; i < word.length; i++) if (b.cells[at + stride * i] !== word[i]) return false;
  return true;
}

const cellsFrom = (b: Board, at: number, way: number, n: number): number[] => {
  const stride = strideOf(b, way);
  return Array.from({ length: n }, (_, i) => at + stride * i);
};

export interface Found {
  way: number;
  cells: number[];
}

/** 同一組格子不管從哪一頭讀都算同一處：一條直線由兩端決定 */
const placeKey = (cells: readonly number[]): string => {
  const a = cells[0];
  const z = cells[cells.length - 1];
  return a < z ? `${a}-${z}` : `${z}-${a}`;
};

/** 盤面上某個詞的每一處（ways 給了就只看前幾個方向；正反讀都一樣的同一組格子只算一處） */
export function findAll(b: Board, word: readonly string[], ways = WAYS.length): Found[] {
  const out = new Map<string, Found>();
  for (let at = 0; at < b.cells.length; at++) {
    if (b.cells[at] !== word[0]) continue;
    for (let way = 0; way < ways; way++) {
      if (!readsAt(b, at, way, word)) continue;
      const cells = cellsFrom(b, at, way, word.length);
      const key = placeKey(cells);
      if (!out.has(key)) out.set(key, { way, cells });
    }
  }
  return [...out.values()];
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

/** 讀得出來不只一處的詞 */
export interface ExtraWord {
  word: number;
  /** 整個盤面總共讀得出幾處 */
  places: number;
}

/** 避不開的：整段在別的詞擺的格子裡也讀得出來 */
export interface InnerWord {
  word: number;
  /** 在哪些詞裡面 */
  hosts: number[];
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
  /** 那句話後面還剩幾格 */
  spare: number;
  /** 放不進去的詞 */
  unplaced: number[];
  /** 排不掉的重複 */
  extra: ExtraWord[];
  /** 避不開的重複 */
  inner: InnerWord[];
  /** 照選的填充字會多湊出一個詞、改用常用字的格子有幾格 */
  borrowed: number;
  /** 試到上限還沒有完全排好 */
  capped: boolean;
  /** 放不下時，加大到多大就放得下 */
  need: { cols: number; rows: number } | null;
}

/** 整個盤面再找一遍：擺好的那一處以外，還有哪些地方讀得出詞表裡的詞 */
export function auditBoard(
  b: Board,
  entries: readonly WordEntry[],
  placed: readonly PlacedWord[],
): { extra: ExtraWord[]; inner: InnerWord[] } {
  const extra: ExtraWord[] = [];
  const inner: InnerWord[] = [];
  const areas = placed.map((p) => new Set(p.cells));
  for (const p of placed) {
    const mine = placeKey(p.cells);
    const all = findAll(b, entries[p.word].cells);
    const others = all.filter((f) => placeKey(f.cells) !== mine);
    if (!others.length) continue;
    const hosts = new Set<number>();
    let loose = false;
    for (const f of others) {
      const host = placed.findIndex(
        (q, i) => q.word !== p.word && f.cells.every((k) => areas[i].has(k)),
      );
      if (host < 0) loose = true;
      else hosts.add(placed[host].word);
    }
    if (loose) extra.push({ word: p.word, places: all.length });
    else inner.push({ word: p.word, hosts: [...hosts].sort((x, y) => x - y) });
  }
  return { extra, inner };
}

/** 一題的力氣：試過幾個位置、比對過幾次；用完就拿目前最好的一張 */
interface Effort {
  left: number;
}

/** 大約 3～5 秒（看機器快慢）；用次數算，同一個題號在哪一台機器都得到同一張 */
export const EFFORT_LIMIT = 40_000_000;

interface Job {
  entries: readonly WordEntry[];
  message: readonly string[];
  settings: WordSettings;
  pool: readonly string[];
  /** 選的填充字不夠用時借的常用字 */
  spare: readonly string[];
  seed: number;
  /** 字 → 出現在哪些詞的第幾個字 */
  uses: ReadonlyMap<string, readonly (readonly [readonly string[], number])[]>;
  effort: Effort;
}

/** 第 k 格放 ch 之後，經過這一格讀得出幾個詞；inside 裡的格子自己湊成的不算 */
function readsThrough(
  job: Job,
  b: Board,
  k: number,
  ch: string,
  inside?: ReadonlySet<number>,
): number {
  const uses = job.uses.get(ch);
  if (!uses) return 0;
  const r = Math.floor(k / b.cols);
  const c = k % b.cols;
  let n = 0;
  for (const [word, i] of uses)
    for (let way = 0; way < WAYS.length; way++) {
      job.effort.left--;
      const [dr, dc] = WAYS[way];
      const r0 = r - dr * i;
      const c0 = c - dc * i;
      if (r0 < 0 || c0 < 0 || r0 >= b.rows || c0 >= b.cols) continue;
      const at = r0 * b.cols + c0;
      if (!roomFor(b, at, way, word.length)) continue;
      const stride = strideOf(b, way);
      let ok = true;
      let own = !!inside;
      for (let j = 0; ok && j < word.length; j++) {
        const x = at + stride * j;
        if (j !== i && b.cells[x] !== word[j]) ok = false;
        if (own && !inside?.has(x)) own = false;
      }
      if (ok && !own) n++;
    }
  return n;
}

/** 每個方向最多挑幾個位置來看會不會多讀出一個詞 */
const LOOKS = 8;

/** 放一個詞：每個方向照亂數挑位置，會多讀出別的詞的位置盡量不用。放不下時 null */
function placeWord(
  job: Job,
  b: Board,
  word: readonly string[],
  ways: number,
  tight: number,
  rnd: Random,
): Found | null {
  const n = word.length;
  let fallback: { at: number; way: number; hits: number } | null = null;
  const put = (at: number, way: number): Found => {
    const cells = cellsFrom(b, at, way, n);
    cells.forEach((k, i) => {
      b.cells[k] = word[i];
    });
    return { way, cells };
  };
  for (const way of shuffled(
    Array.from({ length: ways }, (_, i) => i),
    rnd,
  )) {
    const stride = strideOf(b, way);
    const starts: number[] = [];
    const scores: number[] = [];
    for (let at = 0; at < b.cells.length; at++) {
      if (!roomFor(b, at, way, n)) continue;
      job.effort.left--;
      let shared = 0;
      let ok = true;
      for (let i = 0; ok && i < n; i++) {
        const have = b.cells[at + stride * i];
        if (have === '') continue;
        if (have === word[i]) shared++;
        else ok = false;
      }
      if (!ok) continue;
      starts.push(at);
      /* 位置照亂數挑，偏好和別的詞共用一個字的（tight 越大越擠） */
      scores.push(rnd.next() + Math.min(shared, 2) * tight);
    }
    for (let look = 0; look < LOOKS && look < starts.length; look++) {
      let top = 0;
      for (let i = 1; i < scores.length; i++) if (scores[i] > scores[top]) top = i;
      const at = starts[top];
      scores[top] = -1;
      const cells = cellsFrom(b, at, way, n);
      const before = cells.map((k) => b.cells[k]);
      const area = new Set(cells);
      job.effort.left -= n * 10;
      cells.forEach((k, i) => {
        b.cells[k] = word[i];
      });
      let hits = 0;
      cells.forEach((k, i) => {
        if (before[i] === '') hits += readsThrough(job, b, k, word[i], area);
      });
      if (!hits) return { way, cells };
      cells.forEach((k, i) => {
        b.cells[k] = before[i];
      });
      if (!fallback || hits < fallback.hits) fallback = { at, way, hits };
    }
  }
  return fallback ? put(fallback.at, fallback.way) : null;
}

/** 一次嘗試：放詞 → 放一句話 → 填空格 → 整個再找一遍 */
function tryBoard(job: Job, cols: number, rows: number, index: number): WordPuzzle {
  const { entries, message, settings: s } = job;
  const rnd = randomFor(job.seed, 'words', cols, rows, index);
  const b = blankBoard(cols, rows);
  const ways = LEVEL_WAYS[s.level];
  const placed: PlacedWord[] = [];
  const unplaced: number[] = [];
  const order = shuffled(
    entries.map((_, i) => i),
    rnd,
  ).sort((x, y) => entries[y].cells.length - entries[x].cells.length);
  /* 要藏一句話時想要剩得少：一次比一次擠 */
  const tight = message.length && s.tail === 'mark' ? 0.35 + (index % 4) * 0.3 : 0.35;
  for (const w of order) {
    const word = entries[w].cells;
    /* 短的詞已經在長的詞裡面（圖書／圖書館）：就用那一處，不再放第二個 */
    const got = findAll(b, word, ways)[0] ?? placeWord(job, b, word, ways, tight, rnd);
    if (got) placed.push({ word: w, ...got });
    else unplaced.push(w);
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
  let borrowed = 0;
  if (message.length && s.tail === 'mark') {
    const mark = graphemes(s.mark.trim())[0] ?? '・';
    for (const k of rest) b.cells[k] = mark;
  } else borrowed = fillRest(job, b, rest, rnd);

  /* 放之前與做完之後，每個詞都在整個盤面找一遍 */
  job.effort.left -= b.cells.length * entries.length * 2;
  const { extra, inner } = auditBoard(b, entries, placed);
  return {
    kind: 'words',
    cols,
    rows,
    grid: b.cells,
    placed: placed.sort((x, y) => x.word - y.word),
    message: hidden,
    missing: Math.max(0, message.length - free.length),
    spare: rest.length,
    unplaced: unplaced.sort((x, y) => x - y),
    extra: extra.sort((x, y) => x.word - y.word),
    inner: inner.sort((x, y) => x.word - y.word),
    borrowed,
    capped: false,
    need: null,
  };
}

/** 填空格：會多湊出一個詞的字不用；選的填充字全都不行時借常用字（回傳借了幾格） */
function fillRest(job: Job, b: Board, rest: readonly number[], rnd: Random): number {
  let borrowed = 0;
  const fits = (k: number, ch: string) => !readsThrough(job, b, k, ch);
  const search = (k: number, pool: readonly string[]): string => {
    for (let n = 0; n < 8; n++) {
      const ch = rnd.pick(pool);
      if (fits(k, ch)) return ch;
    }
    return shuffled([...new Set(pool)], rnd).find((ch) => fits(k, ch)) ?? '';
  };
  for (const k of rest) {
    let ch = search(k, job.pool);
    if (!ch) {
      ch = search(k, job.spare);
      if (ch) borrowed++;
    }
    b.cells[k] = ch || rnd.pick(job.pool);
  }
  return borrowed;
}

/** 大約還缺幾格：放不下的詞的字數（和別的詞共用一些）＋那句話還差的字 */
const shortage = (job: Job, p: WordPuzzle): number =>
  p.missing + p.unplaced.reduce((n, w) => n + job.entries[w].cells.length, 0) * 0.7;

/** 還差多少（0＝完全成功；不算剩下幾格） */
const faults = (p: WordPuzzle): number =>
  p.unplaced.length * 100_000 + p.missing * 1000 + p.extra.reduce((n, x) => n + x.places - 1, 0);

/** 詞和句子都放得下（可能還有排不掉的重複） */
const holds = (p: WordPuzzle): boolean => !p.unplaced.length && !p.missing;

/** 同一個大小試好幾次，挑最好的。enough(p)＝夠好了，不用再試 */
function bestAt(
  job: Job,
  cols: number,
  rows: number,
  tries: number,
  spareMatters: boolean,
): WordPuzzle {
  const rank = (p: WordPuzzle) => faults(p) * 1000 + (spareMatters ? p.spare : 0);
  const goal = spareMatters ? 1 : 0;
  let best: WordPuzzle | null = null;
  /* 都放得下、只差有重複時多試幾倍：換個排法常常就排得掉 */
  for (let i = 0; i < (best && holds(best) && faults(best) ? tries * TRY_HARDER : tries); i++) {
    const p = tryBoard(job, cols, rows, i);
    if (!best || rank(p) < rank(best)) best = p;
    if (rank(best) <= goal || job.effort.left <= 0) break;
    /* 差得很多時再試也沒有用 */
    if (i >= 3 && shortage(job, best) > 12) break;
  }
  return best as WordPuzzle;
}

/** 同一個大小試幾次 */
const TRIES = 24;
/** 指定大小時多試一些（一定包含上面那幾次，所以「照著加大」一定成功） */
const TRIES_FIXED = 40;
/** 只差有重複時試幾倍 */
const TRY_HARDER = 8;
/** 找到放得下的大小之後，再往上試幾種大小看能不能剩得更少、少一點重複 */
const MORE_SIZES = 8;

/** 可以試的大小：寬不小於高、不太長（最長的詞比較長時可以到兩倍），由小到大；一樣大時先試接近正方形的 */
function sizesFrom(area: number, longest: number): { cols: number; rows: number }[] {
  const out: { cols: number; rows: number }[] = [];
  for (let rows = GRID_MIN; rows <= GRID_MAX; rows++)
    for (let cols = Math.max(rows, longest); cols <= GRID_MAX; cols++) {
      const shapely =
        cols - rows <= Math.max(2, rows * 0.35) || (cols === longest && rows * 2 >= cols);
      if (cols * rows >= area && shapely) out.push({ cols, rows });
    }
  return out.sort(
    (a, b) => a.cols * a.rows - b.cols * b.rows || a.cols - a.rows - (b.cols - b.rows),
  );
}

/** 由小到大試，找放得下的；差很多時跳過一定不夠的大小。找不到時回傳試過最好的一張 */
function search(
  job: Job,
  sizes: readonly { cols: number; rows: number }[],
  spareMatters: boolean,
  more: number,
): WordPuzzle | null {
  const rank = (p: WordPuzzle) => faults(p) * 1000 + (spareMatters ? p.spare : 0);
  let best: WordPuzzle | null = null;
  let enough = 0;
  let left = Number.POSITIVE_INFINITY;
  for (const { cols, rows } of sizes) {
    const last = cols === GRID_MAX && rows === GRID_MAX;
    if (cols * rows < enough && !last) continue;
    const p = bestAt(job, cols, rows, TRIES, spareMatters);
    if (!best || rank(p) < rank(best)) best = p;
    if (rank(best) <= (spareMatters ? 1 : 0) || job.effort.left <= 0) break;
    if (holds(best)) {
      left = Number.isFinite(left) ? left - 1 : more;
      if (left <= 0) break;
    } else enough = cols * rows + shortage(job, p) * 0.9;
  }
  return best;
}

/** 自己要佔格子的詞的總字數（在別的詞裡面的不用）與最多大概能共用幾個字 */
function letterCount(entries: readonly WordEntry[], ways: number): { own: number; share: number } {
  const joined = entries.map((e) => e.cells.join('\u0000'));
  const own = entries.filter((e, i) => {
    const forms = [e.cells.join('\u0000')];
    if (ways === WAYS.length) forms.push(e.cells.slice().reverse().join('\u0000'));
    return !joined.some(
      (t, j) =>
        j !== i &&
        entries[j].cells.length > e.cells.length &&
        forms.some((f) => `\u0000${t}\u0000`.includes(`\u0000${f}\u0000`)),
    );
  });
  const seen = new Map<string, number>();
  for (const e of own) for (const ch of new Set(e.cells)) seen.set(ch, (seen.get(ch) ?? 0) + 1);
  const pairs = [...seen.values()].reduce((n, v) => n + v - 1, 0);
  return {
    own: own.reduce((n, e) => n + e.cells.length, 0),
    share: Math.min(pairs, Math.ceil(own.length * 0.9)),
  };
}

export function makeWords(
  entries: readonly WordEntry[],
  s: WordSettings,
  seed: number,
): WordPuzzle | null {
  if (!entries.length) return null;
  const message = toCells(s.message, s.upper);
  const letters = entries.flatMap((e) => e.cells);
  const uses = new Map<string, [readonly string[], number][]>();
  for (const e of entries)
    e.cells.forEach((ch, i) => {
      uses.set(ch, [...(uses.get(ch) ?? []), [e.cells, i]]);
    });
  const job: Job = {
    entries,
    message,
    settings: s,
    pool: fillerPool(letters, s.filler, s.custom),
    spare: fillerPool(letters, 'auto', ''),
    seed,
    uses,
    effort: { left: EFFORT_LIMIT },
  };
  const longest = entries.reduce((n, e) => Math.max(n, e.cells.length), 0);
  const finish = (p: WordPuzzle): WordPuzzle => ({
    ...p,
    capped: job.effort.left <= 0 && faults(p) > 0,
  });
  if (s.auto) {
    const { own, share } = letterCount(entries, LEVEL_WAYS[s.level]);
    /* 有要藏的話：從「剛好沒有剩」的大小開始；填充字要有地方放，多留一些；沒有要藏的話時大約一半是別的字 */
    const snug = message.length > 0 && s.tail === 'mark';
    const area = snug
      ? own + message.length - share
      : message.length
        ? own * 1.45 + message.length
        : own * 1.9;
    const sizes = sizesFrom(Math.min(area, GRID_MAX * GRID_MAX), Math.min(longest, GRID_MAX));
    return finish(search(job, sizes, snug, snug ? MORE_SIZES : 5) as WordPuzzle);
  }
  const p = bestAt(job, s.cols, s.rows, TRIES_FIXED, false);
  if (holds(p)) return finish(p);
  const bigger = search(
    job,
    sizesUp(s.cols, s.rows, s.cols * s.rows + Math.max(1, shortage(job, p) * 0.6), longest),
    false,
    0,
  );
  const out = finish(p);
  if (bigger && holds(bigger)) out.need = { cols: bigger.cols, rows: bigger.rows };
  return out;
}

/** 從指定的大小往上：欄、列輪流加一格（保持差不多的形狀） */
function sizesUp(cols: number, rows: number, area: number, longest: number) {
  const out: { cols: number; rows: number }[] = [];
  let w = cols;
  let h = rows;
  while (w < GRID_MAX || h < GRID_MAX) {
    if ((h < w && h < GRID_MAX) || w >= GRID_MAX) h++;
    else w++;
    if ((w * h >= area && Math.max(w, h) >= longest) || (w === GRID_MAX && h === GRID_MAX))
      out.push({ cols: w, rows: h });
  }
  return out;
}
