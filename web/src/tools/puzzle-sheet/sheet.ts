/**
 * 題目紙與解答紙（規格 1.6、F70、F71）：預覽、PNG、列印共用同一段排版與繪圖。
 * 先排版（量字的函式由外面給，單元測試可以用假的），再畫到 canvas。寬固定 1240（A4 直式 150 dpi 的寬），高度照內容。
 */
import { type FontValue, fontCss } from '@/core/fonts';
import { paintPaperTexture } from '@/core/paperTexture';
import { drawPaperWear } from '@/core/paperWear';
import { wrapChars } from '@/core/typeset';
import { graphemes } from './letters';
import type { Puzzle } from './make';
import type { MazePuzzle } from './maze';
import type { Doc } from './model';
import type { NonogramPuzzle } from './nonogram';
import { ruleText, S } from './strings';
import type { SudokuPuzzle } from './sudoku';
import { type SheetTheme, THEMES } from './themes';
import { parseWords, type WordEntry, type WordPuzzle } from './wordsearch';

export const SHEET_W = 1240;
/** 寬 1240 時一頁 A4 的高 */
export const A4_H = 1753;
const MARGIN = 84;
const INNER = SHEET_W - MARGIN * 2;
/** 迷宮左、右入口的名稱最寬（4 個中文字） */
const SIDE_LABEL = 94;
/** 盤面最高（加上標題與說明，整張大約是一頁 A4） */
const BOARD_MAX_H = 1120;

export type Ctx = CanvasRenderingContext2D;
export type Role = 'title' | 'body';
export type Measure = (text: string, size: number, role: Role, bold?: boolean) => number;

const fontOf = (d: Doc, role: Role, bold = false): FontValue => {
  const f = role === 'title' ? d.look.titleFont : d.look.bodyFont;
  return bold ? { ...f, weight: Math.max(700, f.weight) } : f;
};

export const canvasMeasure =
  (ctx: Ctx, d: Doc): Measure =>
  (text, size, role, bold) => {
    ctx.font = fontCss(fontOf(d, role, bold), size);
    return ctx.measureText(text).width;
  };

interface TextLine {
  text: string;
  x: number;
  y: number;
  size: number;
  role: Role;
  align: CanvasTextAlign;
  color: 'ink' | 'soft' | 'accent';
  bold?: boolean;
  /** 詞表前面的小方框（給玩家打勾） */
  box?: boolean;
}

export interface BoardBox {
  /** 格子的範圍（不含數織的數字、迷宮的入口出口） */
  x: number;
  y: number;
  cell: number;
  cols: number;
  rows: number;
}

export interface SheetLayout {
  width: number;
  height: number;
  lines: TextLine[];
  board: BoardBox;
  /** 數織數字的格子大小 */
  slot: { w: number; h: number; size: number };
  /** 數獨答案欄的第一格 */
  strip: { x: number; y: number; cell: number } | null;
  /** 迷宮左、右入口出口的名稱（折好行） */
  gates: { start: string[]; goal: string[] };
}

export interface LayoutOptions {
  /** 最少多高（列印時補滿一頁，紙的底色與紙質才會到頁尾） */
  minHeight?: number;
  /** 不放詞表（列印時詞表換到下一張） */
  splitList?: boolean;
}

function wrapText(text: string, max: number, measure: (s: string) => number): string[] {
  return text
    .split('\n')
    .flatMap((line) =>
      wrapChars(graphemes(line), max, (c) => measure(c)).map((l) => l.join('').trimEnd()),
    );
}

export function layoutSheet(
  d: Doc,
  p: Puzzle,
  answer: boolean,
  measure: Measure,
  { minHeight = 0, splitList = false }: LayoutOptions = {},
): SheetLayout {
  const lines: TextLine[] = [];
  const gates: SheetLayout['gates'] = { start: [], goal: [] };
  let y = MARGIN;
  /* 一段置中的文字 */
  const para = (text: string, size: number, lead: number, o: Partial<TextLine>) => {
    const body = text.trim();
    if (!body) return;
    const role = o.role ?? 'body';
    for (const t of wrapText(body, INNER - 40, (c) => measure(c, size, role, o.bold))) {
      lines.push({
        text: t,
        x: SHEET_W / 2,
        y: y + (size * lead) / 2,
        size,
        role,
        align: 'center',
        color: 'ink',
        ...o,
      });
      y += size * lead;
    }
  };
  para(d.title, 54, 1.32, { role: 'title', bold: true });
  if (d.title.trim() && d.note.trim()) y += 12;
  para(d.note, 25, 1.65, { color: 'ink' });
  if (d.rule) {
    y += 6;
    para(ruleText(d, p), 21, 1.6, { color: 'soft' });
  }
  y += lines.length ? 34 : 0;

  const slot = { w: 0, h: 0, size: 0 };
  let board: BoardBox;
  let strip: SheetLayout['strip'] = null;
  switch (p.kind) {
    case 'words': {
      const cell = Math.floor(Math.min(68, INNER / p.cols, BOARD_MAX_H / p.rows));
      board = { x: (SHEET_W - cell * p.cols) / 2, y, cell, cols: p.cols, rows: p.rows };
      y += cell * p.rows + 40;
      if (splitList) para(S.sheet.nextPage, 21, 1.6, { color: 'soft' });
      else
        for (const row of wordRows(d, p, answer, measure)) {
          for (const t of row.lines) lines.push({ ...t, y: t.y + y });
          y += row.height;
        }
      break;
    }
    case 'maze': {
      const side = p.startSide === 'w' ? SIDE_LABEL + 44 : 0;
      if (side) {
        const fold = (label: string) =>
          label.trim()
            ? wrapText(label.trim(), SIDE_LABEL, (c) => measure(c, 23, 'body', true))
            : [];
        gates.start = fold(d.maze.startLabel);
        gates.goal = fold(d.maze.goalLabel);
      }
      const top = side ? 0 : 56;
      const cell = Math.floor(
        Math.min(54, (INNER - side * 2) / p.cols, (BOARD_MAX_H - top * 2) / p.rows),
      );
      board = { x: (SHEET_W - cell * p.cols) / 2, y: y + top, cell, cols: p.cols, rows: p.rows };
      y += cell * p.rows + top * 2 + 18;
      break;
    }
    case 'nonogram': {
      const deepR = Math.max(1, ...p.clues.rows.map((r) => r.length));
      const deepC = Math.max(1, ...p.clues.cols.map((c) => c.length));
      const wide = p.clues.rows.some((r) => r.some((v) => v > 9)) ? 0.76 : 0.62;
      const tall = 0.7;
      const cell = Math.floor(
        Math.min(
          54,
          INNER / (p.cols + deepR * wide + 0.3),
          BOARD_MAX_H / (p.rows + deepC * tall + 0.3),
        ),
      );
      Object.assign(slot, { w: cell * wide, h: cell * tall, size: cell * 0.54 });
      const left = deepR * slot.w + cell * 0.3;
      const top = deepC * slot.h + cell * 0.3;
      board = {
        x: Math.round((SHEET_W - cell * p.cols - left) / 2 + left),
        y: Math.round(y + top),
        cell,
        cols: p.cols,
        rows: p.rows,
      };
      y = board.y + cell * p.rows + 24;
      break;
    }
    default: {
      const cell = 92;
      board = { x: (SHEET_W - cell * 9) / 2, y, cell, cols: 9, rows: 9 };
      y += cell * 9 + 34;
      if (p.answer.length) {
        const n = p.answer.length;
        const box = Math.min(78, (INNER - (n - 1) * 14) / n);
        strip = { x: (SHEET_W - (n * box + (n - 1) * 14)) / 2, y: y + 30, cell: box };
        y += box + 52;
      }
    }
  }
  if (answer) {
    const said = hiddenText(d, p);
    if (said) {
      y += 6;
      para(S.sheet.hidden(said), 26, 1.6, { color: 'accent', bold: true });
    }
  }
  const height = Math.max(minHeight, Math.ceil(y + MARGIN - 24));
  return { width: SHEET_W, height, lines, board, slot, strip, gates };
}

/** 解答紙最下面寫的線索（找字、迷宮藏的話；放不完時只寫真的放進去的字） */
export function hiddenText(d: Doc, p: Puzzle): string {
  if (p.kind === 'sudoku') return p.answer.map((k) => p.symbols[p.solution[k] - 1]).join('');
  if (p.kind === 'nonogram' || !p.message.length) return '';
  if (!p.missing) return (p.kind === 'words' ? d.words : d.maze).message.trim();
  const from = p.kind === 'words' ? p.grid : p.letters;
  return `${p.message.map((k) => from[k]).join('')}${S.sheet.cut(p.missing)}`;
}

/** 真的排進去的詞（題目紙、玩家的 HTML、GM 說明都用這一份） */
export function wordsIn(d: Doc, p: WordPuzzle): WordEntry[] {
  const { entries } = parseWords(d.words.list, d.words.upper);
  return p.placed.flatMap((w) => entries[w.word] ?? []);
}

interface ListRow {
  height: number;
  /** y 從這一列的上緣算 */
  lines: TextLine[];
}

const LIST_SIZE = 25;

/** 詞表：一列一列（幾欄由最長的一項決定） */
function wordRows(d: Doc, p: WordPuzzle, answer: boolean, measure: Measure): ListRow[] {
  const { show } = d.words;
  const entries = wordsIn(d, p);
  if (show === 'none' || !entries.length) return [];
  const size = LIST_SIZE;
  const base = { size, role: 'body' as const, color: 'ink' as const };
  if (show === 'lengths') {
    const count = new Map<number, number>();
    for (const e of entries) count.set(e.cells.length, (count.get(e.cells.length) ?? 0) + 1);
    const text = [...count]
      .sort((a, b) => a[0] - b[0])
      .map(([len, n]) => S.sheet.lengths(len, n))
      .join('、');
    return wrapText(text, INNER - 40, (c) => measure(c, size, 'body')).map((t) => ({
      height: size * 1.6,
      lines: [{ ...base, text: t, x: SHEET_W / 2, y: size * 0.8, align: 'center' }],
    }));
  }
  const items = entries.map((e) => {
    if (show === 'words') return e.text;
    const hint = e.hint || S.sheet.noHint;
    return answer ? `${hint} → ${e.text}` : S.sheet.hint(hint, e.cells.length);
  });
  const indent = 36;
  const widest = Math.max(...items.map((t) => measure(t, size, 'body'))) + indent + 34;
  const cols = Math.min(show === 'words' ? 5 : 2, Math.max(1, Math.floor(INNER / widest)));
  /* 提示太長時還是排兩欄，一項折成兩三行 */
  const used = show === 'hints' && cols === 1 && items.length > 6 ? 2 : cols;
  const colW = Math.min(INNER / used, Math.max(widest, show === 'words' ? 190 : 0));
  const x0 = (SHEET_W - colW * used) / 2 + 12;
  const wrapped = items.map((t) =>
    wrapText(t, colW - indent - 16, (c) => measure(c, size, 'body')),
  );
  return Array.from({ length: Math.ceil(items.length / used) }, (_, r) => {
    const cells = wrapped.slice(r * used, (r + 1) * used);
    return {
      height: Math.max(...cells.map((list) => list.length)) * size * 1.5 + 8,
      lines: cells.flatMap((list, c) =>
        list.map((text, i) => ({
          ...base,
          text,
          x: x0 + c * colW + indent,
          y: size * 0.8 + i * size * 1.5,
          align: 'left' as const,
          box: i === 0,
        })),
      ),
    };
  });
}

/* ---------- 列印 ---------- */

export interface PrintedPage {
  layout: SheetLayout;
  /** 這一頁有沒有盤面（換頁的詞表沒有） */
  board: boolean;
}

/** 整張縮到一頁裡，縮得比這個小時詞表換到下一張 */
const SHRINK_MIN = 0.8;

/** 一份題目（或解答）印成幾頁：放得下就一頁，詞表太長時換到後面的頁，字才不會縮得太小 */
export function printPagesOf(d: Doc, p: Puzzle, answer: boolean, measure: Measure): PrintedPage[] {
  const whole = layoutSheet(d, p, answer, measure, { minHeight: A4_H });
  if (p.kind !== 'words' || A4_H / whole.height >= SHRINK_MIN)
    return [{ layout: whole, board: true }];
  const rows = wordRows(d, p, answer, measure);
  if (rows.length < 2) return [{ layout: whole, board: true }];
  const first = layoutSheet(d, p, answer, measure, { minHeight: A4_H, splitList: true });
  const top = MARGIN + 70;
  const room = A4_H - top - MARGIN;
  const pages: TextLine[][] = [[]];
  let y = 0;
  for (const row of rows) {
    if (y + row.height > room && y > 0) {
      pages.push([]);
      y = 0;
    }
    for (const t of row.lines) pages[pages.length - 1].push({ ...t, y: t.y + top + y });
    y += row.height;
  }
  return [
    { layout: first, board: true },
    ...pages.map((lines, i) => ({
      board: false,
      layout: {
        ...first,
        height: A4_H,
        lines: [
          {
            text: S.sheet.listPage(d.title.trim(), i + 1, pages.length),
            x: SHEET_W / 2,
            y: MARGIN + 16,
            size: 28,
            role: 'body' as const,
            align: 'center' as const,
            color: 'ink' as const,
            bold: true,
          },
          ...lines,
        ],
      },
    })),
  ];
}

/** 一頁寬 1240 印成 210 mm（A4）時，1 px 是幾 pt */
const PT_PER_PX = (210 / 25.4) * (72 / SHEET_W);

/** 印出來最小的字大約幾 pt（A4；A3 是 1.41 倍） */
export function smallestPrint(d: Doc, p: Puzzle, measure: Measure): number {
  const pages = printPagesOf(d, p, false, measure);
  const sizes = pages.map(({ layout: L, board }) => {
    const text = L.lines.map((t) => t.size);
    if (board && p.kind === 'nonogram') text.push(L.slot.size);
    if (board && p.kind === 'words') text.push(L.board.cell * 0.6);
    if (board && p.kind === 'maze' && p.message.length) text.push(L.board.cell * 0.5);
    return Math.min(...text, 40) * Math.min(1, A4_H / L.height);
  });
  return Math.min(...sizes) * PT_PER_PX;
}

/* ---------- 畫 ---------- */

export interface PaintOptions {
  answer: boolean;
  /** 透明底：不畫紙、格子底、紙質與污漬 */
  transparent: boolean;
  scale: number;
}

/** p 是 null 時只畫紙與字（列印時換頁的詞表） */
export function paintSheet(
  ctx: Ctx,
  d: Doc,
  p: Puzzle | null,
  L: SheetLayout,
  o: PaintOptions,
): void {
  const c = THEMES[d.look.theme];
  ctx.setTransform(o.scale, 0, 0, o.scale, 0, 0);
  ctx.clearRect(0, 0, L.width, L.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (!o.transparent) {
    ctx.fillStyle = c.paper;
    ctx.fillRect(0, 0, L.width, L.height);
    ctx.save();
    ctx.scale(2, 2);
    paintPaperTexture(ctx, d.look.texture, L.width / 2, L.height / 2, c.ink);
    ctx.restore();
  }
  const pen: Pen = { ctx, c, d, L, o, line: d.look.line };
  switch (p?.kind) {
    case 'words':
      paintWords(pen, p);
      break;
    case 'maze':
      paintMaze(pen, p);
      break;
    case 'nonogram':
      paintNonogram(pen, p);
      break;
    case 'sudoku':
      paintSudoku(pen, p);
      break;
    default:
  }
  for (const t of L.lines) {
    write(pen, t.text, t.x, t.y, t.size, {
      color: c[t.color],
      role: t.role,
      bold: t.bold,
      align: t.align,
    });
    if (t.box) {
      ctx.strokeStyle = c.soft;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(t.x - 30, t.y - 9, 18, 18);
    }
  }
  if (o.answer) {
    write(pen, S.sheet.answerTag, L.width - 36, 40, 24, {
      color: c.accent,
      bold: true,
      align: 'right',
    });
  }
  if (!o.transparent && d.look.wear > 0)
    drawPaperWear(
      ctx,
      { x: 0, y: 0, w: L.width, h: L.height },
      d.look.wearSeed,
      d.look.wear / 100,
      c.dark,
    );
}

interface Pen {
  ctx: Ctx;
  c: SheetTheme;
  d: Doc;
  L: SheetLayout;
  o: PaintOptions;
  line: number;
}

/** 寫字；fit＝最寬多少，放不下就縮小 */
function write(
  { ctx, d }: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  o: { color: string; role?: Role; bold?: boolean; align?: CanvasTextAlign; fit?: number },
): void {
  let px = size;
  ctx.font = fontCss(fontOf(d, o.role ?? 'body', o.bold), px);
  if (o.fit) {
    const w = ctx.measureText(text).width;
    if (w > o.fit) {
      px = (size * o.fit) / w;
      ctx.font = fontCss(fontOf(d, o.role ?? 'body', o.bold), px);
    }
  }
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? 'center';
  /* 用字身的框置中，比 middle 準（標點、注音不會偏） */
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText('國');
  const up = m.actualBoundingBoxAscent || px * 0.86;
  const down = m.actualBoundingBoxDescent || px * 0.08;
  ctx.fillText(text, x, y + (up - down) / 2);
}

function seg(ctx: Ctx, x1: number, y1: number, x2: number, y2: number): void {
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
}

/** 格子底＋細格線＋每幾格一條粗線＋外框 */
function gridLines(pen: Pen, every: number, thin: number, thick: number, showThin = true): void {
  const { ctx, c, L } = pen;
  const { x, y, cell, cols, rows } = L.board;
  const w = cell * cols;
  const h = cell * rows;
  const draw = (color: string, width: number, pick: (i: number, n: number) => boolean) => {
    ctx.beginPath();
    for (let i = 0; i <= cols; i++)
      if (pick(i, cols)) seg(ctx, x + i * cell, y, x + i * cell, y + h);
    for (let i = 0; i <= rows; i++)
      if (pick(i, rows)) seg(ctx, x, y + i * cell, x + w, y + i * cell);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  if (showThin) draw(c.line, thin, () => true);
  draw(c.ink, thick, (i, n) => i === 0 || i === n || (every > 0 && i % every === 0));
}

function cellFill({ ctx, c, L, o }: Pen): void {
  if (o.transparent) return;
  const { x, y, cell, cols, rows } = L.board;
  ctx.fillStyle = c.cell;
  ctx.fillRect(x, y, cell * cols, cell * rows);
}

const mid = (b: BoardBox, k: number): [number, number] => [
  b.x + ((k % b.cols) + 0.5) * b.cell,
  b.y + (Math.floor(k / b.cols) + 0.5) * b.cell,
];

function dot({ ctx }: Pen, x: number, y: number, r: number, fill: string): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/* 找字 */

function paintWords(pen: Pen, p: WordPuzzle): void {
  const { ctx, c, L, o, d, line } = pen;
  const b = L.board;
  cellFill(pen);
  const hidden = new Set(o.answer ? p.message : []);
  if (o.answer)
    for (const w of p.placed) {
      const [x1, y1] = mid(b, w.cells[0]);
      const [x2, y2] = mid(b, w.cells[w.cells.length - 1]);
      ctx.beginPath();
      seg(ctx, x1, y1, x2, y2);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = b.cell * 0.78;
      ctx.stroke();
      ctx.strokeStyle = c.tint;
      ctx.lineWidth = b.cell * 0.78 - 5;
      ctx.stroke();
    }
  gridLines(pen, 0, 1.2 * line, 3 * line, d.look.grid);
  p.grid.forEach((ch, k) => {
    const [x, y] = mid(b, k);
    const on = hidden.has(k);
    if (on) dot(pen, x, y, b.cell * 0.4, c.accent);
    write(pen, ch, x, y, b.cell * 0.6, {
      color: on ? c.cell : c.ink,
      bold: on,
      fit: b.cell * 0.84,
    });
  });
}

/* 迷宮 */

function paintMaze(pen: Pen, p: MazePuzzle): void {
  const { ctx, c, L, o, d, line } = pen;
  const b = L.board;
  cellFill(pen);
  if (o.answer) {
    ctx.beginPath();
    p.path.forEach((k, i) => {
      const [x, y] = mid(b, k);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.strokeStyle = c.tint;
    ctx.lineWidth = b.cell * 0.56;
    ctx.stroke();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = Math.max(2, b.cell * 0.07);
    ctx.stroke();
  }
  const hidden = new Set(o.answer ? p.message : []);
  p.letters.forEach((ch, k) => {
    if (!ch) return;
    const [x, y] = mid(b, k);
    if (hidden.has(k)) dot(pen, x, y, b.cell * 0.36, c.accent);
    write(pen, ch, x, y, b.cell * 0.5, {
      color: hidden.has(k) ? c.cell : c.ink,
      bold: hidden.has(k),
      fit: b.cell * 0.72,
    });
  });
  /* 牆：外牆在入口、出口開口 */
  ctx.beginPath();
  for (let k = 0; k < p.open.length; k++) {
    const x = b.x + (k % p.cols) * b.cell;
    const y = b.y + Math.floor(k / p.cols) * b.cell;
    const e = b.cell;
    const gap = (side: string) =>
      (k === p.start && p.startSide === side) || (k === p.goal && p.goalSide === side);
    if (!(p.open[k] & 1) && !gap('n')) seg(ctx, x, y, x + e, y);
    if (!(p.open[k] & 8) && !gap('w')) seg(ctx, x, y, x, y + e);
    if (k % p.cols === p.cols - 1 && !gap('e')) seg(ctx, x + e, y, x + e, y + e);
    if (k >= p.cols * (p.rows - 1) && !gap('s')) seg(ctx, x, y + e, x + e, y + e);
  }
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = Math.max(1.5, Math.min(5, b.cell * 0.1)) * line;
  ctx.stroke();
  gate(pen, p.start, p.startSide, d.maze.startLabel, true);
  if (p.goalSide) gate(pen, p.goal, p.goalSide, d.maze.goalLabel, false);
  else {
    /* 終點在中央：畫一個圓點，名稱寫在迷宮下面的右邊 */
    const [x, y] = mid(b, p.goal);
    dot(pen, x, y, b.cell * 0.3, c.accent);
    const name = d.maze.goalLabel.trim();
    const right = b.x + b.cell * p.cols;
    if (name) {
      const at = b.y + b.cell * p.rows + 32;
      write(pen, name, right, at, 23, { color: c.ink, bold: true, align: 'right', fit: 280 });
      dot(pen, right - Math.min(280, ctx.measureText(name).width) - 18, at, 8, c.accent);
    }
  }
}

/** 入口、出口：箭頭與名稱（inward＝箭頭指進迷宮） */
function gate(pen: Pen, k: number, side: string, label: string, inward: boolean): void {
  const { ctx, c, L } = pen;
  const b = L.board;
  const [cx, cy] = mid(b, k);
  const [dx, dy] = ({ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] } as const)[
    side as 'n' | 's' | 'w' | 'e'
  ];
  const edgeX = cx + (dx * b.cell) / 2;
  const edgeY = cy + (dy * b.cell) / 2;
  const near = 8;
  const far = 34;
  const [from, to] = inward ? [far, near] : [near, far];
  const ax = edgeX + dx * to;
  const ay = edgeY + dy * to;
  const back = inward ? 1 : -1;
  ctx.beginPath();
  seg(ctx, edgeX + dx * from, edgeY + dy * from, ax, ay);
  for (const s of [-1, 1])
    seg(ctx, ax, ay, ax + (dx * back + dy * s) * 9, ay + (dy * back + dx * s) * 9);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  const text = label.trim();
  if (!text) return;
  if (dx) {
    /* 左右兩邊：名稱折成幾行寫在箭頭外面 */
    const rows = inward ? L.gates.start : L.gates.goal;
    rows.forEach((row, i) => {
      write(
        pen,
        row,
        edgeX + dx * (42 + SIDE_LABEL / 2),
        edgeY + (i - (rows.length - 1) / 2) * 28,
        23,
        { color: c.ink, bold: true, fit: SIDE_LABEL + 4 },
      );
    });
  } else {
    /* 名稱寫在箭頭旁邊；靠右邊界時寫在左邊 */
    const left = cx > b.x + (b.cell * b.cols) / 2 + 1;
    write(pen, text, cx + (left ? -20 : 20), edgeY + dy * 24, 23, {
      color: c.ink,
      bold: true,
      align: left ? 'right' : 'left',
      fit: 320,
    });
  }
}

/* 數織 */

function paintNonogram(pen: Pen, p: NonogramPuzzle): void {
  const { ctx, c, L, o, line } = pen;
  const b = L.board;
  const { w, h, size } = L.slot;
  cellFill(pen);
  const given = new Set(p.givens);
  for (let k = 0; k < p.bits.length; k++) {
    const x = b.x + (k % p.cols) * b.cell;
    const y = b.y + Math.floor(k / p.cols) * b.cell;
    const on = p.bits[k] === '1';
    if (on && (o.answer || given.has(k))) {
      ctx.fillStyle = c.ink;
      ctx.fillRect(x, y, b.cell, b.cell);
    } else if (!on && !o.answer && given.has(k)) {
      const g = b.cell * 0.3;
      ctx.beginPath();
      seg(ctx, x + g, y + g, x + b.cell - g, y + b.cell - g);
      seg(ctx, x + b.cell - g, y + g, x + g, y + b.cell - g);
      ctx.strokeStyle = c.soft;
      ctx.lineWidth = Math.max(1.5, b.cell * 0.07);
      ctx.stroke();
    }
  }
  gridLines(pen, 5, 1.1 * line, 2.6 * line);
  /* 數字：靠盤面那一邊排齊 */
  const nums = (runs: readonly number[], spot: (fromBoard: number) => [number, number]) => {
    const list = runs.length ? runs : [0];
    list.forEach((v, i) => {
      const [x, y] = spot(list.length - i - 0.5);
      write(pen, String(v), x, y, size, { color: c.ink, bold: true, fit: w * 0.96 });
    });
  };
  p.clues.rows.forEach((runs, r) => {
    nums(runs, (n) => [b.x - b.cell * 0.15 - n * w, b.y + (r + 0.5) * b.cell]);
  });
  p.clues.cols.forEach((runs, k) => {
    nums(runs, (n) => [b.x + (k + 0.5) * b.cell, b.y - b.cell * 0.12 - n * h]);
  });
  /* 每五行的粗線延伸到數字那邊，找行比較不會看錯 */
  ctx.beginPath();
  const leftEnd = b.x - Math.max(...p.clues.rows.map((r) => r.length || 1)) * w - b.cell * 0.2;
  const topEnd = b.y - Math.max(...p.clues.cols.map((r) => r.length || 1)) * h - b.cell * 0.2;
  for (let i = 0; i <= p.rows; i += 5) seg(ctx, leftEnd, b.y + i * b.cell, b.x, b.y + i * b.cell);
  for (let i = 0; i <= p.cols; i += 5) seg(ctx, b.x + i * b.cell, topEnd, b.x + i * b.cell, b.y);
  if (p.rows % 5) seg(ctx, leftEnd, b.y + p.rows * b.cell, b.x, b.y + p.rows * b.cell);
  if (p.cols % 5) seg(ctx, b.x + p.cols * b.cell, topEnd, b.x + p.cols * b.cell, b.y);
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 1.4 * line;
  ctx.stroke();
}

/* 數獨 */

/** 第 i 個答案格的記號：A、B、C… */
export const answerMark = (i: number): string => String.fromCharCode(65 + i);

function paintSudoku(pen: Pen, p: SudokuPuzzle): void {
  const { ctx, c, L, o, line } = pen;
  const b = L.board;
  cellFill(pen);
  p.answer.forEach((k, i) => {
    const [x, y] = mid(b, k);
    if (!o.transparent) dot(pen, x, y, b.cell * 0.4, c.tint);
    ctx.beginPath();
    ctx.arc(x, y, b.cell * 0.4, 0, Math.PI * 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    write(pen, answerMark(i), x - b.cell * 0.38, y - b.cell * 0.36, 19, {
      color: c.accent,
      bold: true,
    });
  });
  gridLines(pen, 3, 1.4 * line, 4 * line);
  for (let k = 0; k < 81; k++) {
    const v = p.given[k] || (o.answer ? p.solution[k] : 0);
    if (!v) continue;
    const [x, y] = mid(b, k);
    write(pen, p.symbols[v - 1], x, y, b.cell * 0.56, {
      color: p.given[k] ? c.ink : c.accent,
      bold: !!p.given[k],
      fit: b.cell * 0.72,
    });
  }
  const strip = L.strip;
  if (!strip) return;
  p.answer.forEach((k, i) => {
    const x = strip.x + i * (strip.cell + 14);
    if (!o.transparent) {
      ctx.fillStyle = c.cell;
      ctx.fillRect(x, strip.y, strip.cell, strip.cell);
    }
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, strip.y, strip.cell, strip.cell);
    write(pen, answerMark(i), x + strip.cell / 2, strip.y - 16, 20, {
      color: c.accent,
      bold: true,
    });
    if (o.answer)
      write(
        pen,
        p.symbols[p.solution[k] - 1],
        x + strip.cell / 2,
        strip.y + strip.cell / 2,
        strip.cell * 0.58,
        {
          color: c.accent,
          bold: true,
        },
      );
  });
}
