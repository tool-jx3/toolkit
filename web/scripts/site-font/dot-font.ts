/**
 * 點陣體（TK Dots）：字形的格子（dot-glyphs.ts）＋一種點 → 字型檔。同樣的輸入每次產生同樣的位元組。
 *
 * 點不會碰在一起的款式直接用曲線畫每個點；會碰在一起的先把整個字合成一片，描邊時才不會畫出裡面的線。
 */
import polygonClipping, { type MultiPolygon } from 'polygon-clipping';
import {
  DOT_ALIAS,
  DOT_GLYPHS,
  DOT_NOTDEF,
  type DotGlyph,
  PITCH,
  ROWS,
  X_ROWS,
} from './dot-glyphs.ts';
import { buildTtf, type Commands, type GlyphOutline } from './ttf.ts';

type Pt = readonly [number, number];
type Shape = 'pill' | 'diamond' | 'star' | 'heart';

export interface DotStyle {
  /** `core/fonts/site.ts` 的 id */
  id: string;
  family: string;
  shape: Shape;
  /** 一個點的寬、高（格子是 100） */
  w: number;
  h: number;
}

export const DOT_STYLES = [
  { id: 'dots-round-thin', family: 'TK Dots Round Thin', shape: 'pill', w: 46, h: 46 },
  { id: 'dots-round', family: 'TK Dots Round', shape: 'pill', w: 84, h: 84 },
  { id: 'dots-round-bold', family: 'TK Dots Round Bold', shape: 'pill', w: 150, h: 150 },
  { id: 'dots-tall', family: 'TK Dots Tall', shape: 'pill', w: 30, h: 86 },
  { id: 'dots-tall-bold', family: 'TK Dots Tall Bold', shape: 'pill', w: 66, h: 156 },
  { id: 'dots-wide', family: 'TK Dots Wide', shape: 'pill', w: 86, h: 30 },
  { id: 'dots-wide-bold', family: 'TK Dots Wide Bold', shape: 'pill', w: 156, h: 66 },
  { id: 'dots-diamond', family: 'TK Dots Diamond', shape: 'diamond', w: 96, h: 96 },
  { id: 'dots-star', family: 'TK Dots Star', shape: 'star', w: 98, h: 98 },
  { id: 'dots-heart', family: 'TK Dots Heart', shape: 'heart', w: 92, h: 86 },
] as const satisfies readonly DotStyle[];

const VERSION = 1;
const SIDE = PITCH / 2;
const ASCENT = 880;
const DESCENT = -240;

/** 一段曲線：控制點、終點；沒有控制點就是直線 */
type Seg = { c?: Pt; to: Pt };

/** 一個點的外框（順時針，中心在原點） */
function dot({ shape, w, h }: DotStyle): Seg[] {
  const x = w / 2;
  const y = h / 2;
  if (shape === 'diamond')
    return [{ to: [0, y] }, { to: [x, 0] }, { to: [0, -y] }, { to: [-x, 0] }];
  if (shape === 'star') {
    /* 四個尖角，中間往內彎 */
    const k = 0.16;
    return [
      { c: [-x * k, y * k], to: [0, y] },
      { c: [x * k, y * k], to: [x, 0] },
      { c: [x * k, -y * k], to: [0, -y] },
      { c: [-x * k, -y * k], to: [-x, 0] },
    ];
  }
  if (shape === 'heart')
    return [
      { to: [0, y * 0.5] },
      { c: [x * 0.12, y], to: [x * 0.52, y] },
      { c: [x, y], to: [x, y * 0.4] },
      { c: [x, -y * 0.2], to: [0, -y] },
      { c: [-x, -y * 0.2], to: [-x, y * 0.4] },
      { c: [-x, y], to: [-x * 0.52, y] },
      { c: [-x * 0.12, y], to: [0, y * 0.5] },
    ];
  /* 圓或兩端是半圓的長條：四個四分之一圓，各用兩段曲線 */
  const r = Math.min(x, y);
  const [dx, dy] = [x - r, y - r];
  const out: Seg[] = [];
  for (let i = 0; i <= 8; i++) {
    const at = (t: number, k: number): Pt => {
      const a = Math.PI / 2 - (t * Math.PI) / 4;
      return [Math.cos(a) * k, Math.sin(a) * k];
    };
    const off = (q: number): Pt => [q === 0 || q === 1 ? dx : -dx, q === 0 || q === 3 ? dy : -dy];
    if (i === 8) break;
    const [ox, oy] = off(Math.floor(i / 2));
    if (i % 2 === 0) {
      const [sx, sy] = at(i, r);
      out.push({ to: [sx + ox, sy + oy] });
    }
    const [cx, cy] = at(i + 0.5, r / Math.cos(Math.PI / 8));
    const [ex, ey] = at(i + 1, r);
    out.push({ c: [cx + ox, cy + oy], to: [ex + ox, ey + oy] });
  }
  return out;
}

/** 有亮的格子的中心 */
function centres(g: DotGlyph): Pt[] {
  return g.flatMap((row, r) =>
    [...row].flatMap((c, i): Pt[] =>
      c === '#' ? [[SIDE + PITCH * (i + 0.5), PITCH * (ROWS - r - 0.5)]] : [],
    ),
  );
}

const advance = (g: DotGlyph) => g[0].length * PITCH + SIDE * 2;

const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

/** 曲線的外框；重複的起點（圓的四分之一接四分之一）只留一個 */
function curves(segs: readonly Seg[], [x, y]: Pt): Commands {
  const p = ([a, b]: Pt): Pt => [Math.round(a + x), Math.round(b + y)];
  const start = p(segs[segs.length - 1].to);
  const out: { command: string; args: number[] }[] = [{ command: 'moveTo', args: [...start] }];
  let at = start;
  for (const { c, to } of segs) {
    const end = p(to);
    if (c) out.push({ command: 'quadraticCurveTo', args: [...p(c), ...end] });
    else if (!same(at, end)) out.push({ command: 'lineTo', args: [...end] });
    at = end;
  }
  out.push({ command: 'closePath', args: [] });
  return out;
}

/** 曲線切成折線（合成一片用） */
function flat(segs: readonly Seg[], [x, y]: Pt): [number, number][] {
  const STEPS = 5;
  const out: [number, number][] = [];
  let at = segs[segs.length - 1].to;
  for (const { c, to } of segs) {
    for (let i = 1; i <= (c ? STEPS : 1); i++) {
      const t = c ? i / STEPS : 1;
      const u = 1 - t;
      const mid = c ?? to;
      const p: [number, number] = [0, 1].map((k) =>
        Math.round((c ? u * u * at[k] + 2 * u * t * mid[k] + t * t * to[k] : to[k]) + (k ? y : x)),
      ) as [number, number];
      const last = out[out.length - 1];
      if (!last || !same(last, p)) out.push(p);
    }
    at = to;
  }
  return out;
}

/** polygon-clipping 的外圈是逆時針，TrueType 要順時針 */
const ringPath = (ring: readonly Pt[]): Commands => {
  const pts = ring.slice(0, -1).reverse();
  return [
    ...pts.map((p, i) => ({ command: i ? 'lineTo' : 'moveTo', args: p.map(Math.round) })),
    { command: 'closePath', args: [] },
  ];
};

export function dotOutline(g: DotGlyph, style: DotStyle): GlyphOutline {
  const segs = dot(style);
  const list = centres(g);
  const joined = style.w >= PITCH || style.h >= PITCH;
  if (!joined || !list.length)
    return { advance: advance(g), path: list.flatMap((c) => curves(segs, c)) };
  const [first, ...rest] = list.map((c): MultiPolygon => [[flat(segs, c)]]);
  const area = polygonClipping.union(first, ...rest);
  return { advance: advance(g), path: area.flatMap((poly) => poly.flatMap(ringPath)) };
}

/** 整個字型檔 */
export const buildDotFont = (style: DotStyle): Uint8Array =>
  buildTtf({
    family: style.family,
    postscript: `${style.family.replace(/ /g, '')}-Regular`,
    version: VERSION,
    unitsPerEm: 1000,
    ascent: ASCENT,
    descent: DESCENT,
    capHeight: ROWS * PITCH,
    xHeight: X_ROWS * PITCH,
    width: 5,
    weight: 400,
    glyphs: Object.fromEntries(
      Object.entries(DOT_GLYPHS).map(([ch, g]) => [ch, dotOutline(g, style)]),
    ),
    notdef: dotOutline(DOT_NOTDEF, style),
    alias: DOT_ALIAS,
    kern: [],
  });
