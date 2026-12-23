/**
 * 刷痕體（TK Drybrush）：骨架 → 外框 → 字寬與字距 → 字型檔。
 *
 * 字寬與字距是照外框算的：先把斜的字扶正，一格一格高度量左右的空白，讓每一對字看起來一樣緊。
 */
import { type Pt, paint, toPath } from './brush.ts';
import {
  BRUSH_ALIAS,
  BRUSH_GLYPHS,
  BRUSH_NOTDEF,
  type BrushGlyph,
  CAP,
  DIGITS,
  SIDE,
  SLANT,
  SMALL,
  UPM,
} from './brush-glyphs.ts';
import { buildTtf, type GlyphOutline } from './ttf.ts';

export const BRUSH_FAMILY = 'TK Drybrush';
const VERSION = 1;

/* 量空白的高度範圍 */
const BAND = 50;
const FLOOR = -50;
const BANDS = Math.ceil((CAP + 20 - FLOOR) / BAND);
/** 空白超過這麼多就當成一樣空 */
const OPEN = 150;

/** 扶正之後每一段高度最左、最右的墨 */
interface Profile {
  left: (number | null)[];
  right: (number | null)[];
}

const upright = ([x, y]: Pt) => x - (y - CAP / 2) * SLANT;

function profile(rings: readonly Pt[][]): Profile {
  const left: (number | null)[] = Array(BANDS).fill(null);
  const right: (number | null)[] = Array(BANDS).fill(null);
  for (const p of rings.flat()) {
    const b = Math.floor((p[1] - FLOOR) / BAND);
    if (b < 0 || b >= BANDS) continue;
    const x = upright(p);
    left[b] = Math.min(left[b] ?? x, x);
    right[b] = Math.max(right[b] ?? x, x);
  }
  return { left, right };
}

/** 一排空白「看起來」多寬：最窄的地方和平均各算一半 */
function look(gaps: readonly number[]): number {
  const min = Math.min(...gaps);
  const avg = gaps.reduce((a, g) => a + Math.min(g, min + OPEN), 0) / gaps.length;
  return (min + avg) / 2;
}

interface Placed extends GlyphOutline {
  /** 從字的左緣、右緣到墨的空白（每段高度） */
  before: number[];
  after: number[];
}

function place(g: BrushGlyph, fixed?: number): Placed {
  const rings = paint(g.strokes, g.seed);
  const none = Array<number>(BANDS).fill(OPEN);
  if (!rings.length) return { advance: g.w ?? 0, path: [], before: none, after: none };
  const { left, right } = profile(rings);
  const all = rings.flat().map(upright);
  const min = Math.min(...all);
  const max = Math.max(...all);
  const side = g.side ?? SIDE;
  const gapL = left.map((x) => (x === null ? OPEN : x - min));
  const gapR = right.map((x) => (x === null ? OPEN : max - x));
  /* 開口大的一邊（L 的右上、T 的左下）往內收一點 */
  let from = min + look(gapL) * 0.5 - side;
  let to = max - look(gapR) * 0.5 + side;
  /* 點、橫線、引號這種矮的字：照墨的左右緣留白，往斜的那邊讓一半 */
  const ink = rings.flat();
  const ys = ink.map((p) => p[1]);
  if (Math.max(...ys) - Math.min(...ys) < CAP * 0.8) {
    const xs = ink.map((p) => p[0]);
    const half = ((Math.max(...ys) + Math.min(...ys)) / 2 - CAP / 2) * SLANT * 0.5;
    from = Math.min(...xs) - half - side;
    to = Math.max(...xs) - half + side;
  }
  if (fixed !== undefined) {
    const mid = (from + to) / 2;
    from = mid - fixed / 2;
    to = mid + fixed / 2;
  }
  from = Math.round(from);
  const advance = Math.round(to - from);
  return {
    advance,
    path: toPath(rings.map((r) => r.map(([x, y]): Pt => [x - from, y]))),
    before: gapL.map((v) => v + min - from),
    after: gapR.map((v) => v + from + advance - max),
  };
}

const LETTER = /[A-Za-z]/;
const DIGIT = /[0-9]/;
const POINT = /[.,'"!?…-]/;

/** 每一對字母、標點的字距：調到和 HH 一樣緊，差一點點的不記；數字之間不調（同寬才對得齊） */
function kerning(glyphs: Readonly<Record<string, Placed>>): [string, string, number][] {
  const out: [string, string, number][] = [];
  const gaps = (a: string, b: string) => glyphs[a].after.map((v, i) => v + glyphs[b].before[i]);
  const goal = look(gaps('H', 'H'));
  const chars = Object.keys(glyphs).filter((c) => LETTER.test(c) || DIGIT.test(c) || POINT.test(c));
  for (const a of chars)
    for (const b of chars) {
      if (DIGIT.test(a) && DIGIT.test(b)) continue;
      const g = gaps(a, b);
      const v = Math.max(goal - look(g), 4 - Math.min(...g), -170);
      const step = Math.round(Math.min(v, 60) / 6) * 6;
      if (Math.abs(step) >= 12) out.push([a, b, step]);
    }
  return out;
}

export function buildBrushFont(): Uint8Array {
  const glyphs: Record<string, Placed> = {};
  for (const [ch, g] of Object.entries(BRUSH_GLYPHS)) glyphs[ch] = place(g);
  /* 數字同寬：取最寬的，再收緊一點 */
  const wide = Math.max(...DIGITS.map((d) => glyphs[d].advance)) - 24;
  for (const d of DIGITS) glyphs[d] = place(BRUSH_GLYPHS[d], wide);
  return buildTtf({
    family: BRUSH_FAMILY,
    postscript: 'TKDrybrush-Regular',
    version: VERSION,
    unitsPerEm: UPM,
    ascent: 900,
    descent: -220,
    capHeight: CAP,
    xHeight: Math.round(CAP * SMALL),
    width: 5,
    glyphs,
    notdef: place(BRUSH_NOTDEF),
    alias: BRUSH_ALIAS,
    kern: kerning(glyphs),
  });
}
