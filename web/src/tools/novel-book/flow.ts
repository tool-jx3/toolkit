/**
 * 換行與分頁：一段段的字 → 一行行 → 一欄欄、一頁頁。純計算，量字寬的函式由外面給。
 * 「沿著行」的方向叫 inline（直書是由上往下），行與行排下去的方向叫 block（直書是由右往左）。
 */
import { isWide } from '@/core/typeset/chars';
import {
  type Block,
  badHead,
  badTail,
  canHang,
  isTalk,
  smallHead,
  splitGlyphs,
  type Unit,
} from './markup';

/** 字的寬度與墨跡（以字級為 1；l、r 從筆位往左右，a、d 從基線往上下） */
export interface GlyphBox {
  w: number;
  l: number;
  r: number;
  a: number;
  d: number;
}
export type Measure = (ch: string, bold: boolean) => GlyphBox;

/** 注音（假名）的字級、注音符號的字級 */
export const RUBY = 0.5;
export const BOPOMOFO = 0.3;

export interface Cell {
  unit: Unit;
  /** 字級（px） */
  size: number;
  /** 沿著行佔的長度（含前後的留白） */
  adv: number;
  before: number;
  body: number;
}

export const wordWidth = (text: string, bold: boolean, measure: Measure): number =>
  splitGlyphs(text).reduce((a, ch) => a + measure(ch, bold).w, 0);

/** 注音沿著行的長度（字級為 1） */
export const rubyLength = (text: string, measure: Measure): number =>
  splitGlyphs(text).reduce((a, ch) => a + (isWide(ch) ? 1 : measure(ch, false).w), 0);

/** 每一格的長度；比 split 長的英數字詞拆成一個一個字 */
export function cellsOf(
  units: readonly Unit[],
  size: number,
  measure: Measure,
  o: { dir: 'v' | 'h'; split?: number },
): Cell[] {
  const out: Cell[] = [];
  const make = (unit: Unit): Cell => {
    const s = size * unit.style.scale;
    const { kind, text, style } = unit;
    const body =
      kind === 'word' || kind === 'space' || (kind === 'rotate' && !isWide(text))
        ? wordWidth(text, style.bold, measure) * s
        : s;
    return { unit, size: s, adv: body, before: 0, body };
  };
  for (const unit of units) {
    const c = make(unit);
    if (unit.kind === 'word' && o.split && c.adv > o.split) {
      let src = unit.src;
      for (const ch of splitGlyphs(unit.text)) {
        out.push(make({ ...unit, text: ch, src }));
        src += ch.length;
      }
    } else out.push(c);
  }
  /* 注音比字長：字的前後留白；橫書的注音符號排在字的右邊，也要留位置 */
  for (let i = 0; i < out.length; i++) {
    const ruby = out[i].unit.ruby;
    if (!ruby) continue;
    const group = out.slice(i, i + ruby.count);
    if (ruby.bopomofo) {
      if (o.dir === 'h') out[i].adv += out[i].size * 0.5;
      continue;
    }
    const base = group.reduce((a, c) => a + c.body, 0);
    const extra = rubyLength(ruby.text, measure) * RUBY * out[i].size - base;
    if (extra <= 0) continue;
    for (const c of group) {
      c.before = extra / group.length / 2;
      c.adv = c.body + extra / group.length;
    }
  }
  return out;
}

export interface Line {
  cells: Cell[];
  /** 第一格的起點 */
  start: number;
  /** 每兩格中間多加的距離（左右對齊） */
  gap: number;
  /** 句讀掛在行尾外面 */
  hang: boolean;
  /** 為了避頭尾移到下一行的格數 */
  pushed: number;
  /** 避不開，行首還是標點 */
  forced: boolean;
  /** 是段落的最後一行 */
  last: boolean;
  /** 佔幾行的位置 */
  rows: number;
  src: number;
  end: number;
}

const EPS = 0.01;

/** 一段切成好幾行（避頭尾、字詞不拆、左右對齊） */
export function breakLines(
  cells: readonly Cell[],
  length: number,
  o: { indent?: number; hang?: boolean; justify?: boolean } = {},
): Omit<Line, 'rows'>[] {
  const lines: Omit<Line, 'rows'>[] = [];
  const n = cells.length;
  const ok = (i: number) =>
    i >= n || (!cells[i].unit.glue && !badHead(cells[i].unit) && !badTail(cells[i - 1].unit));
  let from = 0;
  let indent = o.indent ?? 0;
  while (from < n) {
    const avail = length - indent;
    let k = from;
    let sum = 0;
    while (k < n && sum + cells[k].adv <= avail + EPS) sum += cells[k++].adv;
    let hang = false;
    let pushed = 0;
    let forced = false;
    if (k < n) {
      if (k === from) k++;
      while (k < n && cells[k].unit.kind === 'space') k++;
      if (
        o.hang &&
        k < n &&
        canHang(cells[k].unit) &&
        k > from &&
        !cells[k].unit.glue &&
        ok(k + 1)
      ) {
        k++;
        hang = true;
      } else if (!ok(k)) {
        let j = k;
        while (j > from && !ok(j)) j--;
        /* 退太多就不退了 */
        const removed = cells.slice(j, k).reduce((a, c) => a + c.adv, 0);
        if (j > from && removed <= avail * 0.4) {
          pushed = k - j;
          k = j;
        } else {
          /* 至少不把一組拆開 */
          j = k;
          while (j > from + 1 && cells[j]?.unit.glue) j--;
          if (!cells[j]?.unit.glue) k = j;
          forced = k < n && badHead(cells[k].unit);
        }
      }
    }
    const list = cells.slice(from, k);
    while (list.length > 1 && list[list.length - 1].unit.kind === 'space') list.pop();
    const used = list.reduce((a, c) => a + c.adv, 0);
    const last = k >= n;
    const rest = avail - used;
    /* 差太多時不拉開（例如後面接著很長的字詞） */
    const gap =
      (o.justify ?? true) && !last && !hang && rest > EPS && rest < avail * 0.3 && list.length > 1
        ? rest / (list.length - 1)
        : 0;
    const tail = list[list.length - 1];
    lines.push({
      cells: list,
      start: indent,
      gap,
      hang,
      pushed,
      forced,
      last,
      src: list[0].unit.src,
      end: tail.unit.src + tail.unit.text.length,
    });
    from = k;
    indent = 0;
  }
  return lines;
}

export interface FlowOptions {
  /** 一欄：沿著行的長度、排幾行 */
  length: number;
  rows: number;
  /** 一行的行高（px） */
  pitch: number;
  size: number;
  columns: number;
  dir: 'v' | 'h';
  indent: number;
  indentTalk: boolean;
  hang: boolean;
  measure: Measure;
}

export interface PlacedLine extends Line {
  /** 從這一欄的第幾行開始（0 起算） */
  row: number;
  chapter: number;
  role: 'body' | 'title' | 'ending';
}
export type FlowPage =
  | { kind: 'text'; columns: PlacedLine[][]; chapter: number; opens: boolean }
  | { kind: 'image'; no: number; chapter: number; src: number; opens: boolean }
  | { kind: 'blank'; chapter: number; opens: boolean };

export const PAGES_MAX = 3000;

const rowsFor = (size: number, pitch: number): number =>
  Math.max(1, Math.ceil((size * 1.15) / pitch - 0.001));

/** 段落 → 還沒放到頁面上的行（空行是 cells 空的一行） */
export function blockLines(block: Extract<Block, { kind: 'text' }>, o: FlowOptions): Line[] {
  const { units, align } = block;
  if (!units.length)
    return [
      {
        cells: [],
        start: 0,
        gap: 0,
        hang: false,
        pushed: 0,
        forced: false,
        last: true,
        rows: 1,
        src: block.src,
        end: block.end,
      },
    ];
  const cells = cellsOf(units, o.size, o.measure, { dir: o.dir, split: o.length / 2 });
  const own = units[0].text === '　' || units[0].kind === 'space';
  const indent =
    align === 'start' && !own && (o.indentTalk || !isTalk(units[0]))
      ? Math.min(o.indent * o.size, o.length / 2)
      : 0;
  return breakLines(cells, o.length, {
    indent,
    hang: o.hang,
    justify: align === 'start',
  }).map((l) => {
    const used = l.cells.reduce((a, c) => a + c.adv, 0);
    const room = Math.max(0, o.length - used);
    return {
      ...l,
      start: align === 'center' ? room / 2 : align === 'end' ? room : l.start,
      rows: rowsFor(Math.max(o.size, ...l.cells.map((c) => c.size)), o.pitch),
    };
  });
}

/** 把行一欄一欄放下去 */
export class Flow {
  readonly pages: FlowPage[] = [];
  /** 頁數太多，停下來了 */
  full = false;
  private column = 0;
  private row = 0;
  private open = false;

  constructor(
    private readonly o: FlowOptions,
    /** 內文前面有幾頁（單數頁起要知道） */
    private readonly offset: number,
  ) {}

  private get page(): Extract<FlowPage, { kind: 'text' }> {
    return this.pages[this.pages.length - 1] as Extract<FlowPage, { kind: 'text' }>;
  }
  /** 這一頁（或這一欄）已經有東西了嗎 */
  private get used(): boolean {
    return this.open && (this.column > 0 || this.row > 0);
  }
  private add(p: FlowPage): void {
    if (this.pages.length >= PAGES_MAX) this.full = true;
    else this.pages.push(p);
  }
  private start(chapter: number): void {
    if (this.open || this.full) return;
    this.add({
      kind: 'text',
      columns: Array.from({ length: this.o.columns }, () => []),
      chapter,
      opens: false,
    });
    this.open = !this.full;
    this.column = 0;
    this.row = 0;
  }
  endPage(): void {
    this.open = false;
  }
  private endColumn(): void {
    if (this.column + 1 < this.o.columns) {
      this.column++;
      this.row = 0;
    } else this.endPage();
  }

  image(no: number, chapter: number, src: number, opens: boolean): void {
    this.endPage();
    this.add({ kind: 'image', no, chapter, src, opens });
  }

  /** 新的一章：換頁、單數頁起、接著排 */
  chapter(index: number, start: 'page' | 'odd' | 'flow', need: number): void {
    if (start === 'flow') {
      if (!this.used) return;
      if (this.o.columns > 1 && this.row > 0) this.endColumn();
      else if (this.row > 0) {
        if (this.row + 2 + need > this.o.rows) this.endColumn();
        else this.row += 2;
      }
      return;
    }
    this.endPage();
    if (start === 'odd' && (this.offset + this.pages.length) % 2 === 1)
      this.add({ kind: 'blank', chapter: Math.max(0, index - 1), opens: false });
  }

  place(line: Line, chapter: number, role: PlacedLine['role']): void {
    if (this.full) return;
    this.start(chapter);
    if (this.row > 0 && this.row + line.rows > this.o.rows) {
      this.endColumn();
      this.start(chapter);
      if (this.full) return;
    }
    if (role === 'title') this.page.opens = true;
    this.page.columns[this.column].push({ ...line, row: this.row, chapter, role });
    this.row += line.rows;
    if (this.row >= this.o.rows) this.endColumn();
  }
  /** 記下這一頁有章節開頭（題名不印時也要知道） */
  mark(chapter: number): void {
    this.start(chapter);
    if (!this.full) this.page.opens = true;
  }
  skip(rows: number): void {
    if (!this.open) return;
    this.row += rows;
    if (this.row >= this.o.rows) this.endColumn();
  }
  /** 這一欄還剩幾行（沒有開著的頁是 0） */
  get left(): number {
    return this.open ? this.o.rows - this.row : 0;
  }
  get count(): number {
    return this.pages.length;
  }
}

/* ---------- 檢查 ---------- */

export type LineIssue = 'head' | 'small' | 'tail' | 'loose';
/** 一行有哪些要看一下的地方 */
export function lineIssues(l: Line): LineIssue[] {
  const out: LineIssue[] = [];
  const first = l.cells[0]?.unit;
  if (first && badHead(first)) out.push(smallHead(first) ? 'small' : 'head');
  const tail = l.cells[l.cells.length - 1]?.unit;
  if (tail && !l.last && /[。．]$/.test(tail.text)) out.push('tail');
  if (first && l.gap > l.cells[0].size * 0.12) out.push('loose');
  return out;
}
