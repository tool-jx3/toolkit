/** 整本書：前面的頁、內文、後面的頁排好順序，算左右頁與頁碼；每一頁的圖形用到時才畫 */
import { mmToPx, PT_PX } from '@/core/paged/units';
import { qrMatrix } from '@/core/qr';
import {
  blockLines,
  breakLines,
  type Cell,
  cellsOf,
  Flow,
  type FlowOptions,
  type FlowPage,
  type Line,
  type LineIssue,
  lineIssues,
  type Measure,
  type PlacedLine,
} from './flow';
import {
  type Block,
  type Parsed,
  type ParseOptions,
  parseBody,
  parseLine,
  plainText,
} from './markup';
import {
  type BookDoc,
  type BookImage,
  bindingOf,
  type ImageFit,
  marginsOf,
  paperOf,
} from './model';
import { pageNumber } from './numbers';
import { type Hit, type Op, Pen, type Place, type RunOptions } from './ops';

export interface Env {
  measure: Measure;
  central: number;
}

export type PageKind = 'cover' | 'title' | 'image' | 'toc' | 'text' | 'blank' | 'colophon' | 'back';
export interface BookPage {
  kind: PageKind;
  /** 左頁還是右頁（封面、封底是 null） */
  side: 'left' | 'right' | null;
  /** 印在頁面上的號碼（沒有印時也算；前面的頁是 null） */
  folio: number | null;
  image?: BookImage;
  flow?: FlowPage;
  /** 目錄第幾頁 */
  toc?: number;
}

export interface Geometry {
  /** px */
  w: number;
  h: number;
  top: number;
  bottom: number;
  gutter: number;
  outer: number;
  /** 一欄的寬高 */
  frameW: number;
  frameH: number;
  columnGap: number;
  length: number;
  rows: number;
  pitch: number;
  size: number;
}

export interface Mark {
  /** 第幾頁（0 起算） */
  page: number;
  kind: LineIssue | 'tag' | 'value' | 'image';
  chapter: number;
  src: number;
  end: number;
  text: string;
  /** 哪一行（畫標記用） */
  column?: number;
  line?: number;
}

export interface Book {
  doc: BookDoc;
  env: Env;
  geo: Geometry;
  /** 版面放不下字時的說明 */
  error: string | null;
  pages: BookPage[];
  binding: 'right' | 'left';
  chars: number[];
  starts: (number | null)[];
  marks: Mark[];
  tocPages: TocPage[];
  truncated: boolean;
}

const parseOptions = (d: BookDoc): ParseOptions => ({
  dir: d.page.dir,
  punct: d.text.punct,
  tcy: d.text.tcy,
  bareRuby: d.text.bareRuby,
});

export function geometryOf(d: BookDoc): Geometry {
  const paper = paperOf(d.page);
  const m = marginsOf(d.page);
  const w = mmToPx(paper.w);
  const h = mmToPx(paper.h);
  const [top, bottom, gutter, outer] = [m.top, m.bottom, m.gutter, m.outer].map(mmToPx);
  const size = d.text.size * PT_PX;
  const pitch = size * d.text.leading;
  const gap = d.page.columns > 1 ? mmToPx(d.page.columnGap) : 0;
  const v = d.page.dir === 'v';
  const boxW = Math.max(0, w - gutter - outer);
  const boxH = Math.max(0, h - top - bottom);
  /* 直書分上下兩欄，橫書分左右兩欄 */
  const frameW = v ? boxW : (boxW - gap * (d.page.columns - 1)) / d.page.columns;
  const frameH = v ? (boxH - gap * (d.page.columns - 1)) / d.page.columns : boxH;
  const along = v ? frameH : frameW;
  const across = v ? frameW : frameH;
  return {
    w,
    h,
    top,
    bottom,
    gutter,
    outer,
    frameW,
    frameH,
    columnGap: gap,
    length: Math.floor(along / size + 0.001) * size,
    rows: Math.max(0, Math.floor((across - size) / pitch + 0.001) + 1),
    pitch,
    size,
  };
}

/* ---------- 每一章的結果記著：只改一章時其他章不重算 ---------- */

interface Cached {
  parsed: Parsed;
  lines: Map<Block, Line[]>;
}
let cache = new Map<string, Cached>();

function chapterLines(body: string, key: string, po: ParseOptions, fo: FlowOptions): Cached {
  const id = `${key}\n${body}`;
  let hit = cache.get(id);
  if (!hit) {
    const parsed = parseBody(body, po);
    hit = { parsed, lines: new Map() };
    for (const b of parsed.blocks) if (b.kind === 'text') hit.lines.set(b, blockLines(b, fo));
    cache.set(id, hit);
  }
  return hit;
}

const oneLine = (s: string) => plainText(s).trim().replace(/\s+/g, ' ');
export const chapterName = (d: BookDoc, i: number): string =>
  oneLine(d.chapters[i]?.title ?? '') || `第 ${i + 1} 章`;

/* ---------- 目錄 ---------- */

interface TocRow {
  cells: Cell[];
  /** 在這一欄的第幾行 */
  row: number;
  /** 最後一行才有頁碼 */
  entry: number | null;
}
interface TocPage {
  size: number;
  pitch: number;
  columns: TocRow[][];
  heading: boolean;
  gap: number;
  length: number;
  numberRoom: number;
}

/** 頁碼欄要留幾個字的位置 */
const tocNumberRoom = (d: BookDoc): number =>
  d.page.dir === 'h' ? 2 : { side: 2, tcy: 1.3, upright: 3, kanji: 5, digits: 3 }[d.toc.number];

function layoutToc(d: BookDoc, geo: Geometry, env: Env, size: number): TocPage[] {
  const v = d.page.dir === 'v';
  const boxAlong = v ? geo.h - geo.top - geo.bottom : geo.w - geo.gutter - geo.outer;
  const boxAcross = v ? geo.w - geo.gutter - geo.outer : geo.h - geo.top - geo.bottom;
  const room = tocNumberRoom(d) * size;
  const gap = size * 1.8;
  let columns = d.toc.columns;
  /* 一欄至少放得下 5 個字、點線與頁碼 */
  while (columns > 1 && (boxAlong - gap * (columns - 1)) / columns < room + size * 7) columns--;
  const length = (boxAlong - gap * (columns - 1)) / columns;
  const pitch = size * 1.9;
  const rows = Math.max(1, Math.floor((boxAcross - size) / pitch + 0.001) + 1);
  const pages: TocPage[] = [];
  let column = columns;
  let row = 0;
  const next = () => {
    if (column + 1 < columns) column++;
    else {
      pages.push({
        size,
        pitch,
        columns: Array.from({ length: columns }, () => []),
        heading: pages.length === 0,
        gap,
        length,
        numberRoom: room,
      });
      column = 0;
    }
    row = pages.length === 1 && column === 0 ? 2 : 0;
  };
  d.chapters.forEach((ch, i) => {
    if (!ch.title.trim() && !ch.body.trim()) return;
    const units = parseLine(chapterName(d, i), {}, parseOptions(d));
    const cells = cellsOf(units, size, env.measure, { dir: d.page.dir, split: length / 2 });
    const lines = breakLines(cells, Math.max(size, length - room - size * 1.5), { justify: false });
    lines.forEach((l, k) => {
      if (column >= columns || row >= rows) next();
      pages[pages.length - 1].columns[column].push({
        cells: l.cells,
        row: row++,
        entry: k === lines.length - 1 ? i : null,
      });
    });
  });
  return pages;
}

/** 每一串空行少一行；整章只有空行隔開的段落就變成緊接著 */
function tightBlocks(list: readonly Block[]): Block[] {
  let before = false;
  return list.filter((b) => {
    const empty = b.kind === 'text' && !b.units.length;
    const drop = empty && !before;
    before = empty;
    return !drop;
  });
}

/* ---------- 整本 ---------- */

export function buildBook(d: BookDoc, env: Env, cacheKey = ''): Book {
  const geo = geometryOf(d);
  const book: Book = {
    doc: d,
    env,
    geo,
    error: null,
    pages: [],
    binding: bindingOf(d.page),
    chars: d.chapters.map(() => 0),
    starts: d.chapters.map(() => null),
    marks: [],
    tocPages: [],
    truncated: false,
  };
  if (geo.length < geo.size * 5 || geo.rows < 2) {
    book.error = '版心太小，放不下字。把邊界或字級調小，或換大一點的紙。';
    return book;
  }
  const po = parseOptions(d);
  const fo: FlowOptions = {
    length: geo.length,
    rows: geo.rows,
    pitch: geo.pitch,
    size: geo.size,
    columns: d.page.columns,
    dir: d.page.dir,
    indent: d.text.indent,
    indentTalk: d.text.indentTalk,
    hang: d.text.hang,
    measure: env.measure,
  };
  const at = (place: BookImage['place']) => d.images.filter((i) => i.place === place);
  const inline = new Map(at('inline').map((i) => [i.no, i]));

  /* 前面的頁 */
  const front: Omit<BookPage, 'side'>[] = [];
  if (d.titlePage.on && d.title.trim()) front.push({ kind: 'title', folio: null });
  for (const image of at('before')) front.push({ kind: 'image', folio: null, image });
  if (d.toc.on) {
    const size = Math.max(geo.size, 9 * PT_PX);
    let toc = layoutToc(d, geo, env, size);
    if (toc.length > 1) {
      /* 多出來一點點時字小一號，少一頁 */
      const small = layoutToc(d, geo, env, size * 0.88);
      if (small.length < toc.length) toc = small;
    }
    book.tocPages = toc;
    toc.forEach((_, i) => {
      front.push({ kind: 'toc', folio: null, toc: i });
    });
  }

  /* 內文 */
  const key = JSON.stringify([
    cacheKey,
    fo.length,
    fo.pitch,
    fo.size,
    po,
    fo.indent,
    fo.indentTalk,
    fo.hang,
  ]);
  const flow = new Flow(fo, front.length);
  const keep = new Map<string, Cached>();
  const problems: Mark[] = [];
  d.chapters.forEach((ch, index) => {
    const hit = chapterLines(ch.body, key, po, fo);
    keep.set(`${key}\n${ch.body}`, hit);
    book.chars[index] = hit.parsed.count;
    const title = d.chapter.showTitle ? ch.title.trim() : '';
    const titleLines = title ? layoutTitle(title, d, fo, po) : [];
    const blocks = d.text.tight ? tightBlocks(hit.parsed.blocks) : [...hit.parsed.blocks];
    /* 章尾的空行不排，不然會多出一頁空白 */
    while (blocks.length) {
      const b = blocks[blocks.length - 1];
      if (b.kind === 'text' && !b.units.length) blocks.pop();
      else break;
    }
    if (!blocks.length && !titleLines.length) return;
    const titleRows = titleLines.reduce((a, l) => a + l.rows, 0);
    flow.chapter(index, d.chapter.start, titleRows + (titleRows ? d.chapter.gap : 0) + 1);
    let opened = false;
    const open = () => {
      if (opened) return;
      opened = true;
      flow.mark(index);
      book.starts[index] = d.folio.start + flow.count - 1;
    };
    if (titleLines.length) {
      open();
      for (const l of titleLines) flow.place(l, index, 'title');
      flow.skip(d.chapter.gap);
    }
    for (const b of blocks) {
      if (b.kind === 'break') {
        flow.endPage();
        continue;
      }
      if (b.kind === 'image') {
        if (!inline.has(b.no)) {
          problems.push({
            page: Math.max(0, flow.count - 1),
            kind: 'image',
            chapter: index,
            src: b.src,
            end: b.src,
            text: `[插圖:${b.no}]`,
          });
          continue;
        }
        flow.image(b.no, index, b.src, !opened);
        if (!opened) book.starts[index] = d.folio.start + flow.count - 1;
        opened = true;
        continue;
      }
      open();
      for (const l of hit.lines.get(b) ?? []) flow.place(l, index, 'body');
    }
    for (const p of hit.parsed.problems)
      problems.push({
        page: Math.max(0, (book.starts[index] ?? 1) - d.folio.start),
        kind: p.kind,
        chapter: index,
        src: p.src,
        end: p.src + p.text.length,
        text: p.text,
      });
  });
  cache = keep;

  if (d.ending.on && d.ending.text.trim() && flow.count) {
    const cells = cellsOf(parseLine(d.ending.text.trim(), {}, po), geo.size, env.measure, {
      dir: d.page.dir,
    });
    const [line] = breakLines(cells, geo.length, { justify: false });
    const used = line.cells.reduce((a, c) => a + c.adv, 0);
    if (flow.left > 1) flow.skip(1);
    flow.place(
      { ...line, start: Math.max(0, geo.length - used), rows: 1 },
      d.chapters.length - 1,
      'ending',
    );
  }
  book.truncated = flow.full;

  const pages: Omit<BookPage, 'side'>[] = [
    ...front,
    ...flow.pages.map(
      (p, i): Omit<BookPage, 'side'> => ({
        kind: p.kind,
        folio: d.folio.start + i,
        flow: p,
        image: p.kind === 'image' ? inline.get(p.no) : undefined,
      }),
    ),
  ];
  let no = d.folio.start + flow.count;
  for (const image of at('after')) pages.push({ kind: 'image', folio: no++, image });
  if (d.colophon.on) pages.push({ kind: 'colophon', folio: null });

  /* 右翻的書第一頁在左邊，左翻的在右邊 */
  const [odd, even] =
    book.binding === 'right' ? (['left', 'right'] as const) : (['right', 'left'] as const);
  book.pages = pages.map((p, i) => ({ ...p, side: i % 2 === 0 ? odd : even }));
  const cover = d.output.covers ? at('cover')[0] : undefined;
  const back = d.output.covers ? at('back')[0] : undefined;
  const lead = front.length + (cover ? 1 : 0);
  if (cover) book.pages.unshift({ kind: 'cover', side: null, folio: null, image: cover });
  if (back) book.pages.push({ kind: 'back', side: null, folio: null, image: back });

  /* 檢查：照頁的順序 */
  flow.pages.forEach((p, i) => {
    if (p.kind !== 'text') return;
    p.columns.forEach((list, column) => {
      list.forEach((l, line) => {
        if (l.role !== 'body') return;
        for (const kind of lineIssues(l))
          book.marks.push({
            page: lead + i,
            kind,
            chapter: l.chapter,
            src: l.src,
            end: l.end,
            text: l.cells.map((c) => c.unit.text).join(''),
            column,
            line,
          });
      });
    });
  });
  for (const p of problems) {
    const where = findPage(book, p.chapter, p.src);
    book.marks.push({ ...p, page: where?.page ?? lead + p.page });
  }
  return book;
}

function layoutTitle(title: string, d: BookDoc, fo: FlowOptions, po: ParseOptions): Line[] {
  const { scale, bold, align } = d.chapter;
  const size = fo.size * scale;
  const cells = cellsOf(parseLine(title, { bold }, po), size, fo.measure, {
    dir: fo.dir,
    split: fo.length / 2,
  });
  const indent = align === 'indent' ? Math.min(fo.size * 3, fo.length / 4) : 0;
  const lines = breakLines(cells, fo.length - indent, { justify: false });
  /* 題名的幾行合起來佔整數行，內文才會對在同一條線上 */
  return lines.map((l) => {
    const used = l.cells.reduce((a, c) => a + c.adv, 0);
    return {
      ...l,
      start: align === 'center' ? Math.max(0, (fo.length - used) / 2) : indent,
      rows: Math.max(1, Math.ceil((size * 1.2) / fo.pitch - 0.001)),
    };
  });
}

/* ---------- 原稿 ↔ 頁面 ---------- */

/** 原稿的這個位置排在哪一頁、哪一欄、哪一行 */
export function findPage(
  b: Book,
  chapter: number,
  src: number,
): { page: number; column: number; line: number } | null {
  let best: { page: number; column: number; line: number } | null = null;
  for (let page = 0; page < b.pages.length; page++) {
    const f = b.pages[page].flow;
    if (!f) continue;
    if (f.kind === 'image') {
      if (f.chapter === chapter && f.src <= src) best = { page, column: -1, line: -1 };
      continue;
    }
    if (f.kind !== 'text') continue;
    for (let column = 0; column < f.columns.length; column++)
      for (let line = 0; line < f.columns[column].length; line++) {
        const l = f.columns[column][line];
        if (l.role !== 'body') continue;
        if (l.chapter > chapter || (l.chapter === chapter && l.src > src))
          return best ?? { page, column, line };
        if (l.chapter === chapter) best = { page, column, line };
      }
  }
  return best;
}

/** 一行在頁面上的範圍 */
export function lineRect(
  b: Book,
  page: number,
  column: number,
  line: number,
): { x: number; y: number; w: number; h: number } | null {
  const p = b.pages[page];
  const l = p?.flow?.kind === 'text' ? p.flow.columns[column]?.[line] : undefined;
  if (!l) return null;
  const at = linePlace(b, p, column, l);
  const last = l.cells.length - 1;
  const len = Math.max(
    b.geo.size,
    l.cells.reduce((a, c) => a + c.adv, 0) + l.gap * Math.max(0, last),
  );
  const s = Math.max(b.geo.size, ...l.cells.map((c) => c.size));
  return b.doc.page.dir === 'v'
    ? { x: at.x - s / 2, y: at.y + l.start, w: s, h: len }
    : { x: at.x + l.start, y: at.y - s / 2, w: len, h: s };
}

const leftMargin = (b: Book, p: BookPage): number =>
  p.side === 'left' ? b.geo.outer : b.geo.gutter;

function linePlace(b: Book, p: BookPage, column: number, l: PlacedLine): Place {
  const { geo } = b;
  const v = b.doc.page.dir === 'v';
  const x0 = leftMargin(b, p) + (v ? 0 : column * (geo.frameW + geo.columnGap));
  const y0 = geo.top + (v ? column * (geo.frameH + geo.columnGap) : 0);
  const mid = geo.size / 2 + (l.row + (l.rows - 1) / 2) * geo.pitch;
  return v ? { dir: 'v', x: x0 + geo.frameW - mid, y: y0 } : { dir: 'h', x: x0, y: y0 + mid };
}

/* ---------- 畫一頁 ---------- */

export interface Drawn {
  ops: Op[];
  hits: (Hit & { chapter: number })[];
}

const runOptions = (b: Book, onHit?: RunOptions['onHit']): RunOptions => ({
  measure: b.env.measure,
  central: b.env.central,
  punct: b.doc.text.punct,
  voiced: b.doc.text.voiced,
  bounds: { x: 4, y: 4, w: b.geo.w - 8, h: b.geo.h - 8 },
  onHit,
});

/** 一行字，回傳長度；align 是 x、y 對準哪裡 */
function lineOf(
  pen: Pen,
  b: Book,
  text: string,
  o: {
    dir: 'v' | 'h';
    x: number;
    y: number;
    size: number;
    align?: 'start' | 'center' | 'end';
    bold?: boolean;
    max?: number;
  },
): number {
  const units = parseLine(text, { bold: o.bold }, { ...parseOptions(b.doc), dir: o.dir });
  let cells = cellsOf(units, o.size, b.env.measure, { dir: o.dir });
  let len = cells.reduce((a, c) => a + c.adv, 0);
  if (o.max && len > o.max) {
    cells = cellsOf(units, (o.size * o.max) / len, b.env.measure, { dir: o.dir });
    len = o.max;
  }
  const shift = o.align === 'center' ? -len / 2 : o.align === 'end' ? -len : 0;
  pen.run(cells, { dir: o.dir, x: o.x, y: o.y }, shift, 0);
  return len;
}

export function imageRect(
  b: Pick<Book, 'geo' | 'doc'>,
  image: BookImage,
  side: BookPage['side'],
): { x: number; y: number; w: number; h: number } {
  const { geo } = b;
  const { width, height } = image.image;
  const bleed = mmToPx(b.doc.output.bleed);
  const frame =
    image.fit === 'bleed'
      ? { x: -bleed, y: -bleed, w: geo.w + bleed * 2, h: geo.h + bleed * 2 }
      : image.fit === 'page'
        ? { x: 0, y: 0, w: geo.w, h: geo.h }
        : {
            x: side === 'left' ? geo.outer : geo.gutter,
            y: geo.top,
            w: geo.w - geo.gutter - geo.outer,
            h: geo.h - geo.top - geo.bottom,
          };
  const fit: Record<ImageFit, (a: number, c: number) => number> = {
    bleed: Math.max,
    page: Math.min,
    frame: Math.min,
  };
  const k = fit[image.fit](frame.w / width, frame.h / height);
  const w = width * k;
  const h = height * k;
  return { x: frame.x + (frame.w - w) / 2, y: frame.y + (frame.h - h) / 2, w, h };
}

const DECO = {
  plain: (s: string) => s,
  dash: (s: string) => `— ${s} —`,
  paren: (s: string) => `（${s}）`,
};
export const folioText = (n: number, f: BookDoc['folio']): string =>
  DECO[f.deco](pageNumber(n, f.number));

export function drawPage(b: Book, index: number, withHits = false): Drawn {
  const p = b.pages[index];
  const d = b.doc;
  const hits: Drawn['hits'] = [];
  let chapter = 0;
  const pen = new Pen(
    runOptions(
      b,
      withHits
        ? (h) => {
            hits.push({ ...h, chapter });
          }
        : undefined,
    ),
  );
  if (!p) return { ops: [], hits };
  if (p.image) {
    pen.ops.push({ k: 'i', id: p.image.image.id, ...imageRect(b, p.image, p.side) });
    if (p.kind === 'image' && p.folio !== null && p.image.folio) drawFolio(pen, b, p, p.folio);
    return { ops: pen.finish(), hits };
  }
  switch (p.kind) {
    case 'title':
      drawTitlePage(pen, b);
      break;
    case 'toc':
      drawToc(pen, b, p);
      break;
    case 'colophon':
      drawColophon(pen, b);
      break;
    case 'text': {
      const f = p.flow as Extract<FlowPage, { kind: 'text' }>;
      f.columns.forEach((list, column) => {
        for (const l of list) {
          if (!l.cells.length) continue;
          chapter = l.role === 'body' ? l.chapter : -1;
          pen.run(l.cells, linePlace(b, p, column, l), l.start, l.gap, {
            wholeMirror: mirrorsWholeLines(list, l),
          });
        }
      });
      break;
    }
    default:
  }
  const ops = pen.finish();
  const extras = new Pen(runOptions(b));
  if (p.kind === 'text' && p.folio !== null) {
    const first = p.folio === d.folio.start;
    if (d.folio.on && !(d.folio.hideFirst && first)) drawFolio(extras, b, p, p.folio);
    if (d.head.on) drawHead(extras, b, p, first);
  }
  return { ops: [...ops, ...extras.finish()], hits };
}

/** 這一行的鏡像是不是整段整段的（整段翻過來時行的順序也跟著反） */
function mirrorsWholeLines(list: readonly PlacedLine[], l: PlacedLine): boolean {
  const id = l.cells[0]?.unit.style.mirror;
  if (!id) return false;
  return list.every(
    (x) =>
      !x.cells.some((c) => c.unit.style.mirror === id) ||
      x.cells.every((c) => c.unit.style.mirror === id),
  );
}

/** 左右位置：外側是切口，內側是訂口 */
function sidePlace(
  b: Book,
  p: BookPage,
  position: 'center' | 'outside' | 'inside',
  inset: number,
): { x: number; align: 'start' | 'center' | 'end' } {
  if (position === 'center') return { x: b.geo.w / 2, align: 'center' };
  const left = (p.side === 'left') === (position === 'outside');
  return left ? { x: inset, align: 'start' } : { x: b.geo.w - inset, align: 'end' };
}

function drawFolio(pen: Pen, b: Book, p: BookPage, n: number): void {
  const f = b.doc.folio;
  const size = Math.min(8.5 * PT_PX, Math.max(6.5 * PT_PX, b.geo.size * 0.8));
  lineOf(pen, b, folioText(n, f), {
    dir: 'h',
    size,
    y: b.geo.h - Math.max(mmToPx(4), b.geo.bottom * 0.45),
    ...sidePlace(b, p, f.position, mmToPx(f.inset)),
  });
}

function drawHead(pen: Pen, b: Book, p: BookPage, first: boolean): void {
  const { head, title } = b.doc;
  const f = p.flow as Extract<FlowPage, { kind: 'text' }>;
  if ((head.hide === 'first' && first) || (head.hide === 'chapter' && f.opens)) return;
  const book = oneLine(title);
  const line = f.columns.flat()[0];
  const chapter = oneLine(b.doc.chapters[line?.chapter ?? f.chapter]?.title ?? '');
  const text = { book, chapter, both: [book, chapter].filter(Boolean).join('　') }[head.content];
  if (!text) return;
  lineOf(pen, b, text, {
    dir: 'h',
    size: head.size * PT_PX,
    y: Math.max(mmToPx(4), b.geo.top * 0.5),
    max: b.geo.w - b.geo.gutter - b.geo.outer,
    ...sidePlace(b, p, head.position, b.geo.outer),
  });
}

function drawTitlePage(pen: Pen, b: Book): void {
  const { geo, doc: d } = b;
  const v = d.page.dir === 'v';
  const lines = d.title.split('\n').map((s) => s.trim());
  const size = geo.size * d.titlePage.scale;
  const pitch = size * 1.5;
  const cy = geo.h / 2 + mmToPx(d.titlePage.offset);
  const max = (v ? geo.h : geo.w) * 0.76;
  lines.forEach((t, i) => {
    const k = (i - (lines.length - 1) / 2) * pitch;
    lineOf(pen, b, t, {
      dir: d.page.dir,
      x: v ? geo.w / 2 - k : geo.w / 2,
      y: v ? cy : cy + k,
      size,
      align: 'center',
      bold: true,
      max,
    });
  });
  if (!d.author.trim()) return;
  const half = (lines.length / 2) * pitch;
  const small = geo.size * 1.1;
  if (v)
    lineOf(pen, b, d.author.trim(), {
      dir: 'v',
      x: geo.w / 2 - half - small * 1.6,
      y: geo.h * 0.84,
      size: small,
      align: 'end',
      max: geo.h * 0.6,
    });
  else
    lineOf(pen, b, d.author.trim(), {
      dir: 'h',
      x: geo.w / 2,
      y: cy + half + small * 2,
      size: small,
      align: 'center',
      max,
    });
}

function drawToc(pen: Pen, b: Book, p: BookPage): void {
  const t = b.tocPages[p.toc ?? 0];
  if (!t) return;
  const { geo, doc: d } = b;
  const v = d.page.dir === 'v';
  const left = leftMargin(b, p);
  const right = geo.w - (p.side === 'left' ? geo.gutter : geo.outer);
  const place = (column: number, row: number): Place => {
    const shift = column * (t.length + t.gap);
    const k = t.size / 2 + row * t.pitch;
    return v
      ? { dir: 'v', x: right - k, y: geo.top + shift }
      : { dir: 'h', x: left + shift, y: geo.top + k };
  };
  if (t.heading) {
    const at = place(0, 0);
    lineOf(pen, b, '目　錄', { ...at, size: t.size * 1.25, bold: true });
  }
  t.columns.forEach((rows, column) => {
    for (const r of rows) {
      const at = place(column, r.row);
      pen.run(r.cells, at, 0, 0);
      if (r.entry === null) continue;
      const used = r.cells.reduce((a, c) => a + c.adv, 0);
      const n = b.starts[r.entry];
      /* 點線 */
      const from = used + t.size * 0.6;
      const to = t.length - t.numberRoom - t.size * 0.3;
      const step = t.size * 0.42;
      for (let q = to; q >= from; q -= step)
        pen.ops.push({
          k: 'c',
          x: v ? at.x : at.x + q,
          y: v ? at.y + q : at.y,
          r: t.size * 0.04,
          tone: 'ink',
        });
      if (n === null) continue;
      tocNumber(pen, b, n, at, t);
    }
  });
}

function tocNumber(pen: Pen, b: Book, n: number, at: Place, t: TocPage): void {
  const style = b.doc.toc.number;
  const end = t.length;
  if (at.dir === 'h') {
    lineOf(pen, b, String(n), { dir: 'h', x: at.x + end, y: at.y, size: t.size, align: 'end' });
    return;
  }
  const size = t.size;
  if (style === 'tcy') {
    lineOf(pen, b, String(n), {
      dir: 'h',
      x: at.x,
      y: at.y + end - size / 2,
      size,
      align: 'center',
      max: size * 1.35,
    });
    return;
  }
  const max = t.numberRoom;
  if (style === 'side') {
    /* 橫躺：整串當成一個英數字詞 */
    const cells = cellsOf(
      parseLine(String(n), {}, { ...parseOptions(b.doc), dir: 'v', tcy: 0 }),
      size,
      b.env.measure,
      { dir: 'v' },
    );
    const len = cells.reduce((a, c) => a + c.adv, 0);
    pen.run(cells, at, end - len, 0);
    return;
  }
  const text = pageNumber(n, style === 'upright' ? 'arabic' : style);
  /* 數字一個一個直著排：全形數字才會各佔一格 */
  const wide = text.replace(/\d/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0));
  lineOf(pen, b, wide, { dir: 'v', x: at.x, y: at.y + end, size, align: 'end', max });
}

/* ---------- 版權頁 ---------- */

export const colophonRows = (d: BookDoc): [string, string][] =>
  (
    [
      ['作者', d.author],
      ['社團', d.colophon.circle],
      ['發行日', d.colophon.date],
      ['印刷', d.colophon.printer],
      ['聯絡', d.colophon.contact],
    ] as [string, string][]
  ).filter(([, v]) => v.trim());

export type QrState = 'ok' | 'empty' | 'long';
export const qrState = (text: string): QrState =>
  !text.trim() ? 'empty' : qrMatrix(text.trim()) ? 'ok' : 'long';

function drawColophon(pen: Pen, b: Book): void {
  const { geo, doc: d } = b;
  const c = d.colophon;
  const v = c.dir === 'v';
  const size = c.size * PT_PX;
  const pitch = size * 1.75;
  const po = { ...parseOptions(d), dir: c.dir };
  const safe = Math.max(mmToPx(8), geo.w * 0.055);
  const maxLen = v ? geo.h * 0.62 : geo.w - safe * 2;
  const label = size * 4.2;

  /* 先排成一行行（座標從區塊的左上／右上算），再照位置放 */
  type Item = { cells: Cell[]; start: number; block: number; rule?: boolean };
  const items: Item[] = [];
  let block = 0;
  let along = 0;
  const wrap = (text: string, start: number, s: number, bold = false) => {
    const room = Math.max(s * 4, maxLen - start);
    for (const raw of text.split('\n')) {
      const cells = cellsOf(parseLine(raw.trim(), { bold }, po), s, b.env.measure, {
        dir: c.dir,
        split: room / 2,
      });
      const lines = breakLines(cells, room, { justify: false });
      for (const l of lines) {
        items.push({ cells: l.cells, start, block: block + pitch / 2 });
        along = Math.max(along, start + l.cells.reduce((a, x) => a + x.adv, 0));
        block += pitch;
      }
      if (!lines.length) block += pitch * 0.5;
    }
  };
  if (d.title.trim()) {
    const s = size * 1.35;
    wrap(oneLine(d.title), 0, s, true);
    items.push({ cells: [], start: 0, block: block + size * 0.3, rule: true });
    block += size * 0.9;
  }
  for (const [name, value] of colophonRows(d)) {
    const cells = cellsOf(parseLine(name, {}, po), size, b.env.measure, { dir: c.dir });
    items.push({ cells, start: 0, block: block + pitch / 2 });
    wrap(value.trim(), label, size);
  }
  if (c.note.trim()) {
    block += size * 0.6;
    wrap(c.note.trim(), 0, size * 0.92);
  }
  along = Math.max(along, v ? size * 12 : Math.min(maxLen, geo.w * 0.55));

  /* QR code 排在下面（直書排在左下） */
  const codes = c.qr.flatMap((q) => {
    const m = q.text.trim() ? qrMatrix(q.text.trim()) : null;
    return m ? [{ m, size: mmToPx(q.size), label: q.label.trim() }] : [];
  });
  const qrGap = mmToPx(6);
  const cap = size * 0.85;
  const qrW = codes.reduce((a, q) => a + q.size, 0) + qrGap * Math.max(0, codes.length - 1);
  const qrH = codes.length
    ? Math.max(...codes.map((q) => q.size + (q.label ? cap * 1.8 : 0))) + mmToPx(4)
    : 0;
  const textW = v ? block : along;
  const textH = v ? along : block;
  const w = Math.max(textW, qrW);
  const h = textH + qrH;
  const x0 = safe + Math.max(0, geo.w - safe * 2 - w) * (c.x / 100);
  const y0 = safe + Math.max(0, geo.h - safe * 2 - h) * (c.y / 100);
  for (const it of items) {
    if (it.rule) {
      const t = 0.8;
      pen.ops.push(
        v
          ? { k: 'r', x: x0 + w - it.block, y: y0, w: t, h: along, tone: 'ink' }
          : { k: 'r', x: x0, y: y0 + it.block, w: along, h: t, tone: 'ink' },
      );
      continue;
    }
    pen.run(
      it.cells,
      v ? { dir: 'v', x: x0 + w - it.block, y: y0 } : { dir: 'h', x: x0, y: y0 + it.block },
      it.start,
      0,
    );
  }
  let x = x0 + mmToPx(c.qrX) + (v ? w - qrW : 0);
  const y = y0 + textH + mmToPx(4) + mmToPx(c.qrY);
  for (const q of codes) {
    const n = q.m.size;
    const cell = q.size / n;
    for (let r = 0; r < n; r++)
      for (let k = 0; k < n; k++) {
        if (!q.m.dark(r, k)) continue;
        /* 同一列連著的格子畫成一條，中間才不會有縫 */
        let e = k;
        while (e + 1 < n && q.m.dark(r, e + 1)) e++;
        pen.ops.push({
          k: 'r',
          x: x + k * cell,
          y: y + r * cell,
          w: (e - k + 1) * cell,
          h: cell * 1.02,
          tone: 'ink',
        });
        k = e;
      }
    if (q.label)
      lineOf(pen, b, q.label, {
        dir: 'h',
        x: x + q.size / 2,
        y: y + q.size + cap,
        size: cap,
        align: 'center',
        max: q.size * 1.4,
      });
    x += q.size + qrGap;
  }
}

/** 攤開來看：左頁、右頁（沒有的是 null）；封面、封底自己一張 */
export type Spread = { left: number | null; right: number | null } | { single: number };
export function spreads(b: Pick<Book, 'pages' | 'binding'>): Spread[] {
  const out: Spread[] = [];
  /* 右翻的書先看右頁，左翻的先看左頁 */
  const first = b.binding === 'right' ? 'right' : 'left';
  b.pages.forEach((p, i) => {
    if (!p.side) {
      out.push({ single: i });
      return;
    }
    const last = out[out.length - 1];
    if (p.side !== first && last && !('single' in last) && last[p.side] === null) last[p.side] = i;
    else out.push(p.side === 'left' ? { left: i, right: null } : { left: null, right: i });
  });
  return out;
}

/** 檔名、一覽用的「第幾張」 */
export const pageLabel = (index: number): string => String(index + 1);

/* ---------- 用到的字 ---------- */

/** 用到的字（載入字型用） */
export function textOf(d: BookDoc): string {
  const c = d.colophon;
  return [
    ...new Set(
      [
        d.title,
        d.author,
        ...d.chapters.flatMap((ch) => [ch.title, ch.body]),
        d.ending.text,
        c.circle,
        c.date,
        c.printer,
        c.contact,
        c.note,
        ...c.qr.map((q) => q.label),
        '目錄作者社團發行日印刷聯絡第章永零〇一二三四五六七八九十百千萬（）０１２３４５６７８９0123456789 ゛゜',
      ].join(''),
    ),
  ]
    .sort()
    .join('');
}
