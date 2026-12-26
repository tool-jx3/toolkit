/** 一個圖騰 → 一張圖 */

import type { GlyphOutline } from '@/core/fonts/outline';
import { joined, type Loops, loopsPath, offset, shared } from '@/core/path/clip';
import type { Picture, Shape } from '@/core/vector';
import { type Fit, fitOf, stack, toCanvas } from './compose';
import { areaOf, type Inked, ink, type Piece, type Tone } from './ink';
import { SIZES, type Style, type Totem } from './model';
import { disc, hoop, moved } from './shape';

export type Glyphs = ReadonlyMap<string, GlyphOutline>;
export const NO_GLYPHS: Glyphs = new Map();
/** 圓形徽章的半徑與外框 */
const ROUND = 584;
const RIM = 20;

const DRAWN: readonly Tone[] = ['paper', 'a', 'b', 'ink'];

/** 一個字的外框，放進 100 × 100 的框、置中 */
export function letterOf(char: string, glyphs: Glyphs): Loops {
  const g = glyphs.get(char);
  if (!g?.rings.length) return [];
  const all = g.rings.flat();
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  const k = 94 / Math.max(x1 - x0, y1 - y0, 0.01);
  return joined(moved(g.rings, (x, y) => [(x - (x0 + x1) / 2) * k, (y - (y0 + y1) / 2) * k]));
}
/** 圖上的名字 */
function nameOf(t: Totem, s: Style, glyphs: Glyphs, w: number, h: number): Loops {
  if (s.text === 'none' || !t.name.trim()) return [];
  const chars = [...t.name.trim()].map((c) => glyphs.get(c) ?? { rings: [], advance: 0.4 });
  const unit = Math.min(w, h) / 1080;
  const round = s.size === 'badge';
  const gap = s.text === 'bottom' ? 0.28 : 0.1;
  const long = chars.reduce((n, c) => n + c.advance + gap, -gap);
  const room = s.text === 'side' ? h * 0.8 : w * (round ? 0.5 : s.text === 'bottom' ? 0.84 : 0.6);
  const size = Math.min((s.text === 'corner' ? 40 : 60) * unit, room / Math.max(long, 0.1));
  if (s.text === 'side') {
    const step = size * 1.24;
    const top = h / 2 - (step * chars.length) / 2;
    const x = round ? w * 0.13 : 74 * unit;
    return joined(
      ...chars.map((c, i) =>
        moved(c.rings, (a, b) => [
          x + (a - c.advance / 2) * size,
          top + step * (i + 0.5) + (b + 0.37) * size,
        ]),
      ),
    );
  }
  let at = s.text === 'bottom' || round ? w / 2 - (long * size) / 2 : w - 70 * unit - long * size;
  const y = h - (round ? 120 : s.text === 'bottom' ? 110 : 80) * unit;
  return joined(
    ...chars.map((c) => {
      const x = at;
      at += (c.advance + gap) * size;
      return moved(c.rings, (a, b) => [x + a * size, y + b * size]);
    }),
  );
}
/** 圖騰在畫布上的位置；名字在正下方時往上讓一點 */
export function placeOf(t: Totem, s: Style): Fit {
  const { w, h } = SIZES[s.size];
  const under = s.text === 'bottom' || (s.text === 'corner' && s.size === 'badge');
  return fitOf(t, w, h, under && t.name.trim() ? (150 * Math.min(w, h)) / 1080 : 0);
}
interface Ready {
  w: number;
  h: number;
  list: Piece[];
  pen: { line: number; gap: number };
  round: Loops | null;
}
function ready(t: Totem, s: Style, glyphs: Glyphs): Ready {
  const { w, h } = SIZES[s.size];
  const f = placeOf(t, s);
  const letter = t.base.motif === 'char' ? letterOf(t.base.char, glyphs) : [];
  const round = s.size === 'badge' ? disc(w / 2, h / 2, ROUND) : null;
  const list = stack(t, letter).flatMap((p): Piece[] => {
    if (!p.s.length) return [];
    const placed = toCanvas(f, p.s);
    const seen = round ? shared(placed, round) : placed;
    return seen.length ? [{ ...p, s: seen }] : [];
  });
  const name = nameOf(t, s, glyphs, w, h);
  if (round) list.push({ s: hoop(w / 2, h / 2, ROUND, RIM), t: 'ink' });
  if (name.length) list.push({ s: name, t: 'ink' });
  return { w, h, list, pen: { line: s.line * f.k, gap: s.gap * f.k }, round };
}
/** 外圈（不含洞）：洞的方向和外圈相反 */
const outside = (a: Loops): Loops => joined(a.filter((r) => areaOf(r) > 0));
const path = (s: Loops, fill: string): Shape[] =>
  s.length ? [{ type: 'path', d: loopsPath(s), fill }] : [];

/** 最後的圖：每種顏色一塊、互不重疊 */
export function totemPicture(t: Totem, s: Style, glyphs: Glyphs = NO_GLYPHS): Picture {
  const { w, h, list, pen, round } = ready(t, s, glyphs);
  const made: Inked = ink(list, pen);
  const c = t.colors;
  const solid = s.paper === 'solid';
  const under = round
    ? path(round, c.paper)
    : s.paper === 'sticker'
      ? path(outside(offset(made.cover, s.edge, 'round')), c.paper)
      : [];
  return {
    width: w,
    height: h,
    background: solid && !round ? c.paper : undefined,
    items: [
      ...under,
      ...DRAWN.flatMap((tone) =>
        /* 底色已經鋪滿時不用再畫一次 */
        tone === 'paper' && (under.length || solid)
          ? []
          : path(round ? shared(made.tones[tone], round) : made.tones[tone], c[tone]),
      ),
    ],
  };
}
/** 快版：形狀外面要先描的那一圈 */
export function edgeOf(
  p: Piece,
  pen: { line: number; gap: number },
  c: Totem['colors'],
): { stroke: string; width: number } | null {
  if (p.t === 'paper') return p.bare ? null : { stroke: c.ink, width: pen.line * 2 };
  return p.flush ? null : { stroke: c.paper, width: pen.gap * 2 };
}
/**
 * 拖滑桿、縮圖用的快版：不切形狀，照順序先描一圈底色（或線）再填色，樣子和最後的圖一樣。
 * 縫是用底色塗出來的，所以透明的地方要等最後的圖。
 */
export function quickPicture(t: Totem, s: Style, glyphs: Glyphs = NO_GLYPHS): Picture {
  const { w, h, list, pen, round } = ready(t, s, glyphs);
  const c = t.colors;
  return {
    width: w,
    height: h,
    background: s.paper === 'solid' && !round ? c.paper : undefined,
    items: [
      ...(round ? path(round, c.paper) : []),
      ...list.flatMap((p): Shape[] => {
        const d = loopsPath(p.s, 1);
        const edge = edgeOf(p, pen, c);
        return [
          ...(edge ? [{ type: 'path', d, join: 'round', ...edge } as const] : []),
          { type: 'path', d, fill: c[p.t] },
        ];
      }),
    ],
  };
}
