/**
 * 一頁的閱讀順序：找出欄的分界，把頁面切成一塊一塊（左欄、右欄、橫跨兩欄的標題），每塊的文字排成行。
 * 只看文字的位置，不碰 pdf.js 與畫面。判斷的方法與門檻參考原作（MIT，見 tools/pdf-reader/UPSTREAM_LICENSE）。
 */
import type { Run, Sheet } from './runs';

export type ColumnMode = 'auto' | 'one' | 'two';

export interface ReadOptions {
  mode: ColumnMode;
  /** 指定兩欄時的分界（佔頁寬的比例） */
  split: number;
  /** 指定兩欄時，找得到分界就用找到的（單獨改一頁時） */
  preferFound: boolean;
  /** 上下不讀的範圍（佔頁高的比例） */
  top: number;
  bottom: number;
  /** 去掉每頁重複的頁首、頁尾、頁碼 */
  dropHeads: boolean;
  dropRuby: boolean;
}

/** 行裡的一段：start 是在這一行文字裡的位置 */
export interface LinePiece {
  text: string;
  start: number;
  x0: number;
  x1: number;
}

export interface Line {
  text: string;
  x0: number;
  x1: number;
  baseline: number;
  /** 最大的字 */
  size: number;
  /** 多數的字有多大：放大的首字、行內的大數字不算 */
  mainSize: number;
  pieces: LinePiece[];
}

export interface Block {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** 橫跨整頁（一欄的頁面、兩欄之間的大標題） */
  wide: boolean;
  lines: Line[];
}

export interface PageLayout {
  /** 用來分欄的位置；null＝一欄 */
  split: number | null;
  /** 大半是直書 */
  mostlyVertical: boolean;
  /** 照閱讀順序 */
  blocks: Block[];
  /** 去掉的頁首、頁尾、頁碼（在頁面上標出來） */
  heads: Run[];
}

/** 由小到大排好之後，第 p（0～1）個位置的值 */
export function quantile(values: readonly number[], p: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

/* ---------- 欄的分界 ---------- */

const GRID = 200;

/**
 * 在頁面中段（30%～70%）找一條直的空隙：兩邊各有 15% 以上的文字，壓在上面的不到一成。
 * 壓到的最少的位置連成一段，取最寬那一段的中央。
 */
export function findGutter(runs: readonly Run[], width: number): number | null {
  const total = runs.length;
  if (total < 6) return null;
  const least = total * 0.15;
  const mostCrossing = Math.max(1, total * 0.1);

  let fewest = Number.POSITIVE_INFINITY;
  const candidates: { step: number; crossing: number }[] = [];
  for (let step = GRID * 0.3; step <= GRID * 0.7; step++) {
    const x = (width * step) / GRID;
    const left = runs.filter((r) => r.x1 <= x).length;
    const right = runs.filter((r) => r.x1 > x && r.x0 >= x).length;
    const crossing = total - left - right;
    if (left < least || right < least || crossing > mostCrossing) continue;
    fewest = Math.min(fewest, crossing);
    candidates.push({ step, crossing });
  }

  let best: { from: number; to: number } | null = null;
  let open: { from: number; to: number } | null = null;
  for (const { step, crossing } of candidates) {
    if (crossing !== fewest) continue;
    if (open && step === open.to + 1) open.to = step;
    else open = { from: step, to: step };
    if (!best || open.to - open.from > best.to - best.from) best = open;
  }
  return best && (width * (best.from + best.to)) / 2 / GRID;
}

/* ---------- 行 ---------- */

/** 注音：平假名、片假名、ㄅㄆㄇ與聲調（ㄅㄆㄇ是本站加的，D4） */
const RUBY = /^[\u3040-\u30ffㄅ-ㄯㆠ-ㆿˊˇˋ˙\s]+$/;

export const LATIN_END = /[A-Za-z0-9,.;:!?'")\]]$/;
export const LATIN_START = /^[A-Za-z0-9("'[]/;

/** 多數的字有多大：以字數加權（一段最多算 20 個字），標題與小字不會拉走中位數 */
const mainSize = (runs: readonly Run[]) =>
  quantile(
    runs.flatMap((r) => Array<number>(Math.min(r.text.length, 20)).fill(r.size)),
    0.5,
  );

function withoutRuby(runs: Run[]): Run[] {
  const body = mainSize(runs);
  return runs.filter((r) => r.size >= body * 0.65 || !RUBY.test(r.text));
}

/** 兩段之間要不要補空格：英文單字之間，或空了將近一個字（全形空白、表格的格子） */
function needsSpace(text: string, gap: number, size: number, next: string): boolean {
  if (/\s$/.test(text) || /^\s/.test(next)) return false;
  if (gap > size * 0.8) return true;
  return gap > size * 0.25 && LATIN_END.test(text) && LATIN_START.test(next);
}

function toLine(runs: Run[], baseline: number): Line {
  runs.sort((a, b) => a.x0 - b.x0);
  const pieces: LinePiece[] = [];
  let text = '';
  runs.forEach((r, i) => {
    const prev = runs[i - 1];
    if (prev && needsSpace(text, r.x0 - prev.x1, Math.max(r.size, prev.size), r.text)) text += ' ';
    pieces.push({ text: r.text, start: text.length, x0: r.x0, x1: r.x1 });
    text += r.text;
  });
  return {
    text: text.trimEnd(),
    x0: runs[0].x0,
    x1: Math.max(...runs.map((r) => r.x1)),
    baseline,
    size: Math.max(...runs.map((r) => r.size)),
    mainSize: mainSize(runs),
    pieces,
  };
}

/** 一塊裡的文字排成行（由上到下，每行由左到右）；基線差不到 0.4 個字高的算同一行 */
export function toLines(all: readonly Run[], dropRuby: boolean): Line[] {
  let runs = all.filter((r) => !r.sideways);
  if (dropRuby) runs = withoutRuby(runs);
  runs.sort((a, b) => a.baseline - b.baseline || a.x0 - b.x0);

  const rows: { baseline: number; size: number; runs: Run[] }[] = [];
  for (const r of runs) {
    const row = rows.find(
      (w) => Math.abs(w.baseline - r.baseline) <= 0.4 * Math.max(w.size, r.size),
    );
    if (row) {
      row.runs.push(r);
      row.size = Math.max(row.size, r.size);
    } else {
      rows.push({ baseline: r.baseline, size: r.size, runs: [r] });
    }
  }
  return rows
    .sort((a, b) => a.baseline - b.baseline)
    .map((w) => toLine(w.runs, w.baseline))
    .filter((line) => line.text.trim());
}

/* ---------- 一頁 ---------- */

const middle = (r: Run) => r.baseline - r.size / 2;

/** 壓過分界的文字（大標題、整頁寬的表格）佔的高度；上下相近的併成一段 */
function crossingBands(runs: readonly Run[], split: number, slack: number) {
  const bands: { top: number; bottom: number }[] = [];
  const crossing = runs
    .filter((r) => r.x0 < split - slack && r.x1 > split + slack)
    .map((r) => ({
      top: r.baseline - r.size,
      bottom: r.baseline + r.size * 0.25,
      reach: r.size * 0.6,
    }))
    .sort((a, b) => a.top - b.top);
  for (const c of crossing) {
    const last = bands.at(-1);
    if (last && c.top <= last.bottom + c.reach) last.bottom = Math.max(last.bottom, c.bottom);
    else bands.push({ top: c.top, bottom: c.bottom });
  }
  return bands;
}

type Area = Omit<Block, 'lines'>;

/** 橫跨的部分把頁面切成上下幾段，每一段先左欄、再右欄 */
function cutPage(
  page: Sheet,
  split: number | null,
  runs: readonly Run[],
  y0: number,
  y1: number,
): Area[] {
  const { width, height } = page;
  if (split === null) return [{ x0: 0, x1: width, y0, y1, wide: true }];

  const areas: Area[] = [];
  const columns = (from: number, to: number) => {
    if (to - from < height * 0.01) return;
    areas.push({ x0: 0, x1: split, y0: from, y1: to, wide: false });
    areas.push({ x0: split, x1: width, y0: from, y1: to, wide: false });
  };
  const pad = height * 0.004;
  let reached = y0;
  for (const band of crossingBands(runs, split, width * 0.01)) {
    const top = Math.max(reached, band.top - pad);
    const bottom = Math.min(y1, band.bottom + pad);
    columns(reached, top);
    areas.push({ x0: 0, x1: width, y0: top, y1: bottom, wide: true });
    reached = bottom;
  }
  columns(reached, y1);
  return areas;
}

/** 文字屬於哪一塊；剛好落在縫裡的放進上下最近的那一塊 */
function areaOf(areas: readonly Area[], r: Run): number {
  const y = middle(r);
  const x = (r.x0 + r.x1) / 2;
  const inside = areas.findIndex(
    (a) => y >= a.y0 && y < a.y1 && (a.wide || (x >= a.x0 && x < a.x1)),
  );
  if (inside >= 0) return inside;
  const away = areas.map((a) => Math.abs((a.y0 + a.y1) / 2 - y));
  return away.indexOf(Math.min(...away));
}

export function readPage(page: Sheet, o: ReadOptions): PageLayout {
  const y0 = page.height * o.top;
  const y1 = page.height * (1 - o.bottom);
  const inside = page.runs.filter((r) => r.text.trim() && middle(r) >= y0 && middle(r) <= y1);
  const heads = o.dropHeads ? inside.filter((r) => r.head) : [];
  const kept = o.dropHeads ? inside.filter((r) => !r.head) : inside;
  const level = kept.filter((r) => !r.sideways);

  const found = o.mode === 'one' ? null : findGutter(level, page.width);
  const fixed = page.width * o.split;
  const split = o.mode === 'two' ? ((o.preferFound ? found : null) ?? fixed) : found;

  const areas = cutPage(page, split, level, y0, y1);
  const inArea = areas.map((): Run[] => []);
  for (const r of kept) inArea[areaOf(areas, r)].push(r);

  return {
    split,
    heads,
    mostlyVertical: page.runs.filter((r) => r.sideways).length * 2 > page.runs.length,
    blocks: areas
      .map((a, i) => ({ ...a, lines: toLines(inArea[i], o.dropRuby) }))
      /* 沒有字的細縫不留；有一點高度的空塊留著（可能是圖） */
      .filter((b) => b.lines.length > 0 || b.y1 - b.y0 >= page.height * 0.03),
  };
}
