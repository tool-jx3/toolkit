/** 規則書頁的排字：量寬、斷行（避頭尾）、左右對齊、直排。純函式；量字寬由外面給，沒有畫布時用估計值。 */
import { isWide, NO_LINE_END, NO_LINE_START, ROTATE_V } from '@/core/typeset/chars';
import { estimateTextWidth, num, type Shape } from '@/core/vector';

export type FontRole = 'title' | 'head' | 'body';
/** 字寬（字級為 1） */
export type Measure = (text: string, role: FontRole, bold: boolean) => number;
export const guessMeasure: Measure = (t) => estimateTextWidth(t, 1);

/** 一段字：y 是文字框的中線；PDF 會寫成真的文字，所以不放描邊、漸層 */
export interface Run {
  t: string;
  x: number;
  y: number;
  size: number;
  role: FontRole;
  bold: boolean;
  color: string;
  /** 橫向拉寬或壓扁（以 x 為準） */
  sx?: number;
  /** 順時針轉 90°（直排的括號、英數） */
  turn?: boolean;
}

/* ---------- 斷行 ---------- */

interface Token {
  t: string;
  w: number;
  bold: boolean;
  space: boolean;
}
export interface Line {
  tokens: Token[];
  width: number;
  /** 段落的最後一行（不左右對齊） */
  last: boolean;
  /** 前面縮排多少（字級為 1） */
  indent: number;
}
const PIECE = /\*\*|[^\s*\u2e80-\u{10ffff}…—‘’“”·]+|\s|[\s\S]/gu;

/** `**粗體**` 與中英混排切成不能再拆的小段 */
function tokens(text: string, role: FontRole, measure: Measure, limit: number): Token[] {
  const out: Token[] = [];
  let bold = false;
  const add = (t: string) => {
    const w = measure(t, role, bold);
    if (w <= limit || [...t].length < 2) out.push({ t, w, bold, space: /^\s$/.test(t) });
    /* 比一整行還長的英數：一個一個字拆 */ else for (const c of t) add(c);
  };
  for (const p of text.match(PIECE) ?? []) {
    if (p === '**') bold = !bold;
    else add(p);
  }
  return out;
}
/** 去掉粗體記號（純文字輸出用） */
export const plain = (t: string): string => t.replace(/\*\*/g, '');

/** width：一行幾個字寬（行寬 ÷ 字級） */
export function breakLines(
  text: string,
  width: number,
  role: FontRole,
  measure: Measure,
  indent = 0,
): Line[] {
  const out: Line[] = [];
  const limit = Math.max(1, width);
  for (const para of text.replace(/\r/g, '').split('\n')) {
    let line: Token[] = [];
    let w = para.trim() ? indent : 0;
    let first = true;
    const push = (last: boolean) => {
      while (line.at(-1)?.space) line.pop();
      out.push({
        tokens: line,
        width: line.reduce((a, t) => a + t.w, 0),
        last,
        indent: first ? indent : 0,
      });
      first = false;
      line = [];
      w = 0;
    };
    for (const t of tokens(para, role, measure, limit)) {
      if (w + t.w > limit + 0.01 && line.length && !t.space) {
        /* 行首不放標點、行尾不放開括號：連同前一個字一起換行 */
        const carry: Token[] = [];
        const bad = () =>
          NO_LINE_START.has([...(carry[0] ?? t).t][0] ?? '') ||
          NO_LINE_END.has([...(line.at(-1)?.t ?? '')].at(-1) ?? '');
        while (line.length > 1 && carry.length < 4 && bad()) carry.unshift(line.pop() as Token);
        push(false);
        line = carry;
        w = carry.reduce((a, x) => a + x.w, 0);
      }
      if (t.space && !line.length && !first) continue;
      line.push(t);
      w += t.w;
    }
    push(true);
  }
  while (out.length && !out.at(-1)?.tokens.length) out.pop();
  return out;
}

/** 排好的幾行 → 字；justify 時每行撐滿 */
export function setLines(
  lines: readonly Line[],
  at: { x: number; y: number; width: number },
  o: {
    size: number;
    lead: number;
    color: string;
    role: FontRole;
    align?: 'justify' | 'left' | 'center' | 'right';
  },
): Run[] {
  const out: Run[] = [];
  const { size, align = 'justify' } = o;
  lines.forEach((l, i) => {
    const y = at.y + (i + 0.5) * o.lead;
    const free = at.width - (l.width + l.indent) * size;
    const gaps = l.tokens.length - 1;
    /* 差太多（後面接很長的英文字）就不撐，免得字距很怪 */
    const gap =
      align === 'justify' && !l.last && gaps > 0 && free > 0 && free / gaps < size * 0.45
        ? free / gaps
        : 0;
    let x = at.x + l.indent * size + (align === 'center' ? free / 2 : align === 'right' ? free : 0);
    let cur: Run | null = null;
    for (const t of l.tokens) {
      if (cur && gap < 0.01 && cur.bold === t.bold) cur.t += t.t;
      else {
        cur = { t: t.t, x, y, size, role: o.role, bold: t.bold, color: o.color };
        out.push(cur);
      }
      x += t.w * size + gap;
    }
  });
  return out.filter((r) => r.t.trim());
}

/* ---------- 單行 ---------- */

export interface OneLine {
  size: number;
  role: FontRole;
  color: string;
  bold?: boolean;
  /** 最寬多少：超過時壓扁到 0.72，再不夠就縮小 */
  max?: number;
  align?: 'left' | 'center' | 'right';
}
export function oneLine(t: string, x: number, y: number, o: OneLine, measure: Measure): Run[] {
  if (!t.trim()) return [];
  const bold = o.bold ?? false;
  let size = o.size;
  const full = measure(t, o.role, bold) * size;
  let k = 1;
  if (o.max && full > o.max) {
    k = Math.max(0.72, o.max / full);
    size *= Math.min(1, o.max / (full * k));
  }
  const w = measure(t, o.role, bold) * size * k;
  const left = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  return [{ t, x: left, y, size, role: o.role, bold, color: o.color, ...(k < 1 ? { sx: k } : {}) }];
}
/** 一字一字平均撐開（技能名稱）；字多時改成一般的單行 */
export function spread(
  t: string,
  x: number,
  y: number,
  width: number,
  o: Omit<OneLine, 'max' | 'align'> & { wide?: number },
  measure: Measure,
): Run[] {
  const chars = [...t.trim()];
  const bold = o.bold ?? true;
  const wide = o.wide ?? 1;
  const ws = chars.map((c) => measure(c, o.role, bold) * o.size * wide);
  const total = ws.reduce((a, b) => a + b, 0);
  if (chars.length < 2 || total > width * 0.98)
    return oneLine(t, x + width / 2, y, { ...o, max: width, align: 'center' }, measure);
  const gap = Math.min((width - total) / chars.length, o.size * 1.3);
  let at = x + (width - total - gap * (chars.length - 1)) / 2;
  return chars.map((c, i) => {
    const r: Run = { t: c, x: at, y, size: o.size, role: o.role, bold, color: o.color };
    if (wide !== 1) r.sx = wide;
    at += ws[i] + gap;
    return r;
  });
}

/** 直排的一格：字、要不要轉 */
export interface Upright {
  t: string;
  turn: boolean;
  /** 佔幾個字高 */
  h: number;
}
/** 直排時一格一格切開：中文一字一格，英數整串轉 90° */
export function upright(text: string, role: FontRole, bold: boolean, measure: Measure): Upright[] {
  return (text.replace(/\s+/g, ' ').match(/[!-~]+|\s|[\s\S]/gu) ?? []).map((t) => {
    if (t === ' ') return { t, turn: false, h: 0.4 };
    if (/^[!-~]+$/.test(t)) {
      if (t.length === 1) return { t, turn: false, h: 1 };
      return { t, turn: true, h: measure(t, role, bold) + 0.1 };
    }
    return { t, turn: ROTATE_V.has(t) || !isWide([...t][0] ?? ''), h: 1 };
  });
}
/** 直排一行；x 是中線、y 是最上面。回傳用掉的高 */
export function column(
  text: string,
  x: number,
  y: number,
  o: { size: number; role: FontRole; color: string; bold?: boolean; gap?: number; max?: number },
  measure: Measure,
): { runs: Run[]; height: number } {
  const bold = o.bold ?? false;
  const cells = upright(text, o.role, bold, measure);
  const pitch = 1 + (o.gap ?? 0.06);
  const units = cells.reduce((a, c) => a + c.h * pitch, 0);
  const size = o.max && units * o.size > o.max ? o.max / Math.max(1, units) : o.size;
  let top = y;
  const runs: Run[] = [];
  for (const c of cells) {
    const h = c.h * size * pitch;
    const mid = top + h / 2;
    if (c.t !== ' ') {
      const w = measure(c.t, o.role, bold) * size;
      runs.push(
        c.turn
          ? { t: c.t, x, y: mid - w / 2, size, role: o.role, bold, color: o.color, turn: true }
          : { t: c.t, x: x - w / 2, y: mid, size, role: o.role, bold, color: o.color },
      );
    }
    top += h;
  }
  return { runs, height: units * size };
}

/* ---------- 畫出來 ---------- */

export interface FontCss {
  family: string;
  weight: number;
  /** 粗體的字重 */
  bold: number;
}
export type Fonts = Record<FontRole, FontCss>;

export function runShape(r: Run, fonts: Fonts): Shape {
  const f = fonts[r.role];
  const text = {
    type: 'text',
    text: r.t,
    size: r.size,
    weight: r.bold ? f.bold : f.weight,
    family: f.family,
    fill: r.color,
  } as const;
  if (r.turn) return { ...text, x: r.x, y: r.y, rotate: 90 };
  if (r.sx === undefined || r.sx === 1) return { ...text, x: r.x, y: r.y };
  return {
    type: 'group',
    x: r.x,
    y: r.y,
    scale: r.sx,
    stretch: Number(num(1 / r.sx)),
    items: [{ ...text, x: 0, y: 0 }],
  };
}
