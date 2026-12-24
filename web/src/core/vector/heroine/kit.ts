/** 畫魔法少女小人的小工具：上色的三階、頭髮與緞帶的長條、有皺褶的裙子 */
import type { Shape } from '../index';
import { num } from '../index';
import { lightness, mix, type Pt, path, polygon, smooth } from '../kit';

export const SKIN = '#ffe9dc';
export const SKIN_SHADE = '#f3bdb0';
export const SKIN_INK = '#a35a5c';
export const WHITE = '#fffdfd';
export const GOLD = '#f0c25a';

/** 一個顏色的三階：陰影偏紫、線是同色系的深色 */
export interface Tone {
  base: string;
  shade: string;
  light: string;
  ink: string;
}
export function tone(c: string): Tone {
  const v = lightness(c);
  return {
    base: c,
    shade: v > 0.82 ? mix(c, '#8d82cc', 0.3) : mix(c, '#34185a', 0.27),
    light: mix(c, '#ffffff', v > 0.7 ? 0.7 : 0.42),
    ink: v > 0.82 ? mix(c, '#54407c', 0.74) : mix(c, '#260f38', 0.64),
  };
}

/** 填色加同色系的線 */
export const cell = (d: string, t: Tone, fill = t.base, width = 2.2): Shape =>
  path(d, { fill, stroke: t.ink, width, join: 'round' });
export const stroke = (d: string, color: string, width: number, opacity?: number): Shape =>
  path(d, { stroke: color, width, cap: 'round', join: 'round', opacity });
export const group = (
  items: readonly Shape[],
  at: Omit<Extract<Shape, { type: 'group' }>, 'type' | 'items'> = {},
): Shape => ({ type: 'group', items, ...at });
/** 填色、裡面的陰影（裁在形狀裡）、最後才描線 */
export const cel = (d: string, t: Tone, inside: readonly Shape[], width = 2.2): Shape[] => [
  path(d, { fill: t.base }),
  group(inside, { clip: d }),
  path(d, { stroke: t.ink, width, join: 'round' }),
];
/** 右邊一份、左邊相反的一份 */
export const both = (items: readonly Shape[]): Shape[] => [
  group(items, { mirror: true }),
  group(items),
];

export interface Knot {
  p: Pt;
  /** 往左手邊的法線 */
  n: Pt;
  t: number;
}
const knots = (out: readonly Pt[]): Knot[] =>
  out.map((p, i) => {
    const a = out[Math.max(0, i - 1)]!;
    const b = out[Math.min(out.length - 1, i + 1)]!;
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    return { p, n: [dy / l, -dx / l], t: i / (out.length - 1) };
  });
/** 經過每一點的平滑中線，一段取 per 點 */
export function spine(pts: readonly Pt[], per = 3): Knot[] {
  const at = (i: number): Pt => pts[Math.min(pts.length - 1, Math.max(0, i))]!;
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per;
      const f = (k: 0 | 1): number =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(at(pts.length - 1));
  return knots(out);
}
const edge = (k: readonly Knot[], w: (t: number) => number): Pt[] =>
  k.map(({ p, n, t }) => [p[0] + n[0] * w(t), p[1] + n[1] * w(t)]);
const join = (a: readonly Pt[], b: readonly Pt[], shut = 'L'): string =>
  `${smooth(a)}${shut}${smooth(b).slice(1)}Z`;
/** 沿著中線、寬度會變的長條（手腳、髮束） */
export function band(pts: readonly Pt[], w: (t: number) => number, per = 3): string {
  const k = spine(pts, per);
  return join(edge(k, w), edge(k, (t) => -w(t)).reverse());
}
/** 兩邊的寬度各自給的長條（手腳）：a、b 是離中線的距離，左手邊為正 */
export const strip = (
  k: readonly Knot[],
  a: (t: number) => number,
  b: (t: number) => number,
): string => join(edge(k, a), edge(k, b).reverse());
/** 手腳的外形：彎得很緊時，內側疊進另一段的點拿掉，線才不會打結 */
export function limbShape(
  k: readonly Knot[],
  a: (t: number) => number,
  b: (t: number) => number,
): string {
  const out = (w: (t: number) => number): Pt[] =>
    edge(k, w).filter((q, i) =>
      k.every(({ p, t }) => {
        const mine = k[i]!.t;
        const across = (mine - 0.5) * (t - 0.5) < 0 && Math.abs(mine - t) > 0.1;
        const r = Math.min(Math.abs(a(t)), Math.abs(b(t)));
        return !across || Math.hypot(q[0] - p[0], q[1] - p[1]) > r * 0.98;
      }),
    );
  return join(out(a), out(b).reverse());
}
/** 有關節的中線：兩段直的，轉彎的地方只磨圓一點。t＝0.5 是關節 */
export function jointed([a, b, c]: readonly [Pt, Pt, Pt], per = 16, round = 0.18): Knot[] {
  const mix2 = (p: Pt, q: Pt, t: number): Pt => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
  ];
  const at = (t: number): Pt => (t < 0.5 ? mix2(a, b, t * 2) : mix2(b, c, t * 2 - 1));
  const [from, to] = [at(0.5 - round), at(0.5 + round)];
  const n = per * 2;
  const pts = Array.from({ length: n + 1 }, (_, i): Pt => {
    const u = (i / n - 0.5 + round) / (2 * round);
    return u <= 0 || u >= 1 ? at(i / n) : mix2(mix2(from, b, u), mix2(b, to, u), u);
  });
  return knots(pts);
}

/** 長條靠一邊的一片（陰影、亮面）：from、to 是 -1～1 */
export function bandSide(
  pts: readonly Pt[],
  w: (t: number) => number,
  from: number,
  to: number,
  per = 3,
): string {
  const k = spine(pts, per);
  return join(
    edge(k, (t) => w(t) * from),
    edge(k, (t) => w(t) * to).reverse(),
  );
}
/** 一段一段接起來的寬度 */
export const widths =
  (list: readonly number[]) =>
  (t: number): number => {
    const x = Math.min(0.9999, Math.max(0, t)) * (list.length - 1);
    const i = Math.floor(x);
    const f = x - i;
    const s = f * f * (3 - 2 * f);
    return list[i]! * (1 - s) + list[i + 1]! * s;
  };

/** 飄起來的緞帶尾巴：寬度差不多，尾端剪成燕尾 */
export function streamer(
  pts: readonly Pt[],
  w0: number,
  w1: number,
  t: Tone,
  back = false,
): Shape[] {
  const k = spine(pts, 3);
  const w = (v: number): number => w0 + (w1 - w0) * v;
  const [a, b] = [edge(k, w), edge(k, (v) => -w(v)).reverse()];
  const end = k.at(-1)!;
  const prev = k.at(-3)!;
  const d = `${smooth(a)}L${num(prev.p[0] * 0.45 + end.p[0] * 0.55)} ${num(prev.p[1] * 0.45 + end.p[1] * 0.55)}L${smooth(b).slice(1)}Z`;
  return cel(
    d,
    back ? { ...t, base: t.shade } : t,
    [
      path(bandSide(pts, w, 0.1, 1.1), {
        fill: back ? mix(t.shade, t.ink, 0.25) : t.shade,
        opacity: 0.75,
      }),
    ],
    2,
  );
}

/** 蝴蝶結：中心 (0, 0)、兩邊各寬約 50；有立體的皺褶 */
export function ribbon(t: Tone, knot: Tone = t): Shape[] {
  const wing = 'M2 0C10 -20 34 -34 50 -29C57 -14 57 12 50 26C34 32 12 18 2 0Z';
  const side = [
    ...cel(
      wing,
      t,
      [
        path('M2 0C20 4 38 14 54 12L50 32L20 30Z', { fill: t.shade, opacity: 0.8 }),
        path('M14 -10C24 -20 36 -24 46 -22C38 -14 26 -8 14 -10Z', { fill: t.light, opacity: 0.8 }),
      ],
      2.4,
    ),
    stroke('M7 -2C16 -6 25 -7 32 -6M8 3C15 7 22 10 28 11', t.ink, 1.8, 0.7),
  ];
  return [
    ...both(side),
    ...cel(
      'M-8 -9C-4 -12 4 -12 8 -9C11 -3 11 5 8 10C4 13 -4 13 -8 10C-11 5 -11 -3 -8 -9Z',
      knot,
      [path('M-10 3C-3 7 4 7 11 2L10 16H-10Z', { fill: knot.shade })],
      2.2,
    ),
  ];
}

export interface Skirt {
  /** 腰的中心與半寬 */
  waist: readonly [x: number, y: number, half: number];
  /** 裙擺的中心、半寬、中間比兩邊低多少 */
  hem: readonly [x: number, y: number, half: number, drop: number];
  /** 幾個褶 */
  folds: number;
  /** 褶的深度 */
  wave: number;
  /** 裙子鼓起來的程度 0～1 */
  puff?: number;
}
/** 裙擺上 u（-1～1）的點；k 是往上收回腰的比例 */
function onSkirt(s: Skirt, u: number, k = 0, dip = 0): Pt {
  const [wx, wy, wh] = s.waist;
  const [hx, hy, hh, drop] = s.hem;
  const y1 = hy + drop * Math.sqrt(Math.max(0, 1 - u * u)) + dip;
  const x1 = hx + hh * u;
  const e = k ** 1 * (1 + (s.puff ?? 0.35) * (1 - k));
  const kk = Math.min(1, 1 - (1 - k) * (1 + (s.puff ?? 0.35) * k * 0.9));
  return [x1 + (wx + wh * u - x1) * kk, y1 + (wy - y1) * Math.min(1, e)];
}
/** 裙子的外形、一褶一褶的陰影 */
export function skirt(s: Skirt): { d: string; shade: string; lines: string; hem: Pt[] } {
  const n = s.folds;
  const hem: Pt[] = [];
  /* 褶在兩邊比較密 */
  const u = (i: number): number =>
    Math.sin(((i / n) * 2 - 1) * (Math.PI / 2) * 0.98) / Math.sin((Math.PI / 2) * 0.98);
  let d = '';
  let shade = '';
  let lines = '';
  const side = (v: number): Pt[] => [0, 0.25, 0.5, 0.75, 1].map((k) => onSkirt(s, v, k));
  const L = side(-1).reverse();
  d = smooth(L);
  hem.push(onSkirt(s, -1));
  for (let i = 0; i < n; i++) {
    const [a, b] = [u(i), u(i + 1)];
    const p0 = onSkirt(s, a);
    const p1 = onSkirt(s, b);
    const w = p1[0] - p0[0];
    const c1: Pt = [p0[0] + w * 0.08, p0[1] + s.wave * 1.25];
    const c2: Pt = [p0[0] + w * 0.72, Math.max(p0[1], p1[1]) + s.wave * 1.35];
    d += `C${num(c1[0])} ${num(c1[1])} ${num(c2[0])} ${num(c2[1])} ${num(p1[0])} ${num(p1[1])}`;
    hem.push(p1);
    const top = onSkirt(s, b, 0.86);
    const mid = onSkirt(s, a + (b - a) * 0.62, 0, s.wave * 0.95);
    const m2 = onSkirt(s, b, 0.4);
    shade += `M${num(top[0])} ${num(top[1])}Q${num(m2[0] - w * 0.16)} ${num(m2[1])} ${num(mid[0])} ${num(mid[1])}L${num(p1[0])} ${num(p1[1] + 1)}Q${num(m2[0])} ${num(m2[1])} ${num(top[0])} ${num(top[1])}Z`;
    if (i < n - 1) {
      const t2 = onSkirt(s, b, 0.62 + (i % 2) * 0.2);
      lines += `M${num(p1[0])} ${num(p1[1])}Q${num(m2[0])} ${num(m2[1])} ${num(t2[0])} ${num(t2[1])}`;
    }
  }
  d += `${smooth(side(1)).replace('M', 'L')}Z`;
  return { d, shade, lines, hem };
}
/** 沿著裙擺往上 k 的一條線（滾邊） */
export const skirtLine = (s: Skirt, k: number, dip = 0): string =>
  smooth(
    Array.from({ length: 13 }, (_, i) => onSkirt(s, -1 + i / 6, k, dip + s.wave * 0.7 * (1 - k))),
  );
/** 裙擺下面的一圈蕾絲：小半圓 */
export function lace(pts: readonly Pt[], n: number, depth: number): string {
  const k = spine(pts, 6);
  const at = (t: number): Knot => k[Math.round(t * (k.length - 1))]!;
  const top = Array.from({ length: n + 1 }, (_, i) => at(i / n).p);
  let d = `M${num(top[0]![0])} ${num(top[0]![1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b] = [top[i]!, top[i + 1]!];
    d += `C${num(a[0])} ${num(a[1] + depth * 1.3)} ${num(b[0])} ${num(b[1] + depth * 1.3)} ${num(b[0])} ${num(b[1])}`;
  }
  return `${d}${polygon([...top].reverse(), false).replace('M', 'L')}Z`;
}
