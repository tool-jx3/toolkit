/**
 * 身體：體型的尺寸、手腳的骨架、照尺寸算出來的外形。衣服都用這裡的函式畫，所以每一種體型都合身。
 * 座標和扁平風的頭（`@/core/flat`）相同：臉的中心 (0, 0)、下巴約 y＝200，往下是身體；右邊是畫面的右邊。
 */

import { fill, group } from '@/core/flat/draw';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { mix, type Pt, smooth } from '@/core/vector/kit';

export const BODIES = ['woman', 'man', 'slim', 'tall', 'big', 'round', 'teen', 'child'] as const;
export type BodyId = (typeof BODIES)[number];
export interface Body {
  /** 高度 */
  neck: number;
  shoulder: number;
  bust: number;
  waist: number;
  hip: number;
  crotch: number;
  knee: number;
  ankle: number;
  sole: number;
  /** 一半的寬 */
  wNeck: number;
  wShoulder: number;
  wChest: number;
  wWaist: number;
  wHip: number;
  /** 上臂、手肘、手腕的粗細 */
  arm: readonly [number, number, number];
  /** 大腿、膝蓋、小腿、腳踝的粗細 */
  leg: readonly [number, number, number, number];
  /** 上臂與前臂的長度 */
  upper: number;
  fore: number;
  /** 胸部的起伏 0～1 */
  curve: number;
  hand: number;
}
const make = (o: Partial<Body>): Body => ({
  neck: 262,
  shoulder: 312,
  bust: 500,
  waist: 720,
  hip: 920,
  crotch: 990,
  knee: 1530,
  ankle: 2060,
  sole: 2170,
  wNeck: 46,
  wShoulder: 192,
  wChest: 150,
  wWaist: 112,
  wHip: 170,
  arm: [74, 54, 42],
  leg: [156, 98, 108, 60],
  upper: 345,
  fore: 300,
  curve: 1,
  hand: 1,
  ...o,
});
export const BODY: Record<BodyId, Body> = {
  woman: make({}),
  man: make({
    shoulder: 318,
    bust: 520,
    waist: 770,
    hip: 960,
    crotch: 1030,
    knee: 1610,
    ankle: 2180,
    sole: 2300,
    wNeck: 60,
    wShoulder: 246,
    wChest: 186,
    wWaist: 146,
    wHip: 164,
    arm: [96, 74, 56],
    leg: [162, 110, 122, 72],
    upper: 370,
    fore: 325,
    curve: 0,
    hand: 1.14,
  }),
  slim: make({
    shoulder: 314,
    bust: 510,
    waist: 745,
    hip: 935,
    crotch: 1005,
    knee: 1570,
    ankle: 2120,
    sole: 2234,
    wNeck: 48,
    wShoulder: 204,
    wChest: 148,
    wWaist: 116,
    wHip: 146,
    arm: [74, 56, 44],
    leg: [132, 90, 98, 58],
    upper: 352,
    fore: 308,
    curve: 0.2,
    hand: 1.02,
  }),
  tall: make({
    shoulder: 314,
    bust: 512,
    waist: 750,
    hip: 970,
    crotch: 1040,
    knee: 1690,
    ankle: 2330,
    sole: 2450,
    wNeck: 48,
    wShoulder: 206,
    wChest: 154,
    wWaist: 114,
    wHip: 172,
    arm: [76, 56, 44],
    leg: [156, 98, 108, 62],
    upper: 380,
    fore: 335,
    hand: 1.06,
  }),
  big: make({
    shoulder: 322,
    bust: 540,
    waist: 790,
    hip: 985,
    crotch: 1060,
    knee: 1650,
    ankle: 2230,
    sole: 2360,
    wNeck: 82,
    wShoulder: 304,
    wChest: 246,
    wWaist: 196,
    wHip: 200,
    arm: [138, 104, 76],
    leg: [204, 138, 152, 90],
    upper: 390,
    fore: 335,
    curve: 0,
    hand: 1.34,
  }),
  round: make({
    shoulder: 314,
    bust: 510,
    waist: 750,
    hip: 930,
    crotch: 1010,
    knee: 1530,
    ankle: 2030,
    sole: 2144,
    wNeck: 58,
    wShoulder: 212,
    wChest: 194,
    wWaist: 206,
    wHip: 222,
    arm: [108, 80, 56],
    leg: [206, 134, 138, 78],
    upper: 345,
    fore: 295,
    curve: 0.8,
    hand: 1.06,
  }),
  teen: make({
    shoulder: 308,
    bust: 474,
    waist: 660,
    hip: 820,
    crotch: 880,
    knee: 1330,
    ankle: 1760,
    sole: 1862,
    wNeck: 44,
    wShoulder: 172,
    wChest: 134,
    wWaist: 110,
    wHip: 142,
    arm: [68, 52, 42],
    leg: [130, 90, 96, 56],
    upper: 300,
    fore: 262,
    curve: 0.35,
    hand: 0.94,
  }),
  child: make({
    shoulder: 300,
    bust: 430,
    waist: 570,
    hip: 690,
    crotch: 740,
    knee: 1050,
    ankle: 1340,
    sole: 1430,
    wNeck: 44,
    wShoulder: 148,
    wChest: 126,
    wWaist: 120,
    wHip: 134,
    arm: [66, 54, 44],
    leg: [120, 88, 90, 58],
    upper: 220,
    fore: 200,
    curve: 0,
    hand: 0.86,
  }),
};

/* ---------- 身體的寬 ---------- */
/** 經過每一點、不會衝過頭的平滑曲線 */
function through(pts: readonly Pt[], y: number): number {
  if (y <= pts[0]![0]) return pts[0]![1];
  const last = pts[pts.length - 1]!;
  if (y >= last[0]) return last[1];
  let i = 0;
  while (y > pts[i + 1]![0]) i++;
  const [a, b] = [pts[i]!, pts[i + 1]!];
  const t = (y - a[0]) / (b[0] - a[0]);
  const e = t * t * (3 - 2 * t);
  return a[1] + (b[1] - a[1]) * e;
}
/** y 這個高度，身體一半多寬 */
export const widthAt = (b: Body, y: number): number =>
  through(
    [
      [b.shoulder, b.wShoulder],
      [b.shoulder + (b.bust - b.shoulder) * 0.55, b.wChest * 1.04],
      [b.bust, b.wChest],
      [b.waist, b.wWaist],
      [b.hip, b.wHip],
      [b.crotch, b.wHip * 0.97],
    ],
    y,
  );
/** 衣服比身體寬多少：固定的數字，或照高度算 */
export type Ease = number | ((y: number) => number);
const easeAt = (e: Ease, y: number): number => (typeof e === 'number' ? e : e(y));
/** 從 y0 到 y1，每隔一段的 [半寬, 高度]（右邊那一側，由上往下） */
export function side(b: Body, y0: number, y1: number, ease: Ease = 0): Pt[] {
  const n = Math.max(3, Math.round((y1 - y0) / 46));
  return Array.from({ length: n + 1 }, (_, i) => {
    const y = y0 + ((y1 - y0) * i) / n;
    return [widthAt(b, y) + easeAt(ease, y), y] as const;
  });
}
const curve = (pts: readonly Pt[], move = 'M'): string => smooth(pts).replace(/^M/, move);
const flip = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [-x, y] as const).reverse();

/** 下襬：從右下的點畫到左下的點 */
export type Hem = (w: number, y: number) => string;
/** 微微往下彎的下襬 */
export const curved =
  (sag = 16): Hem =>
  (w, y) =>
    `Q0 ${num(y + sag * 2)} ${num(-w)} ${num(y)}`;
/** 一摺一摺的下襬（n 摺，up＝摺子之間往上多少） */
export const waved =
  (n: number, up = 18, sag = 16): Hem =>
  (w, y) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const at = (t: number): Pt => {
        const x = w - 2 * w * t;
        return [x, y + sag * (1 - (x / w) ** 2)];
      };
      const [mx, my] = at((i + 0.5) / n);
      const [ex, ey] = at((i + 1) / n);
      d += `Q${num(mx)} ${num(my + up * 1.6)} ${num(ex)} ${num(ey)}`;
    }
    return d;
  };

/** 上半身（含肩膀）到 y1；ease 是寬鬆多少、neck 是領口一半多寬 */
export function trunk(
  b: Body,
  y1: number,
  ease: Ease = 0,
  hem: Hem = curved(),
  neck = b.wNeck,
): string {
  const e = easeAt(ease, b.shoulder);
  const top = b.shoulder + 26;
  const pts = side(b, top, y1, ease);
  const [sx] = pts[0]!;
  const last = pts[pts.length - 1]!;
  const shoulder = `C${num(neck + (sx - neck) * 0.42)} ${num(b.neck + 22 - e * 0.3)} ${num(sx - 24)} ${num(b.shoulder - 22 - e * 0.3)} ${num(sx)} ${num(top)}`;
  const back = flip(pts);
  return `M${num(neck)} ${num(b.neck - e * 0.2)}${shoulder}${curve(pts, 'L')}${hem(last[0], last[1])}${curve(back, 'L')}C${num(-sx + 24)} ${num(b.shoulder - 22 - e * 0.3)} ${num(-neck - (sx - neck) * 0.42)} ${num(b.neck + 22 - e * 0.3)} ${num(-neck)} ${num(b.neck - e * 0.2)}Z`;
}
/** 沒有肩膀的一圈（束腰、裙子、腰帶） */
export function tube(
  b: Body,
  y0: number,
  y1: number,
  ease: Ease = 0,
  hem: Hem = curved(),
  top = 8,
): string {
  const pts = side(b, y0, y1, ease);
  const last = pts[pts.length - 1]!;
  const [x0] = pts[0]!;
  return `M${num(-x0)} ${num(y0)}Q0 ${num(y0 + top * 2)} ${num(x0)} ${num(y0)}${curve(pts, 'L')}${hem(last[0], last[1])}${curve(flip(pts), 'L')}Z`;
}
/** 前襟打開的外套，只有右半邊（左邊用鏡像）：gap 是上面、下面離中間多遠 */
export function half(
  b: Body,
  y1: number,
  ease: Ease,
  gap: readonly [top: number, bottom: number],
  round = 0,
): string {
  const e = easeAt(ease, b.shoulder);
  const top = b.shoulder + 26;
  const pts = side(b, top, y1, ease);
  const [sx] = pts[0]!;
  const [lx, ly] = pts[pts.length - 1]!;
  const neck = b.wNeck + 4;
  return `M${num(neck)} ${num(b.neck - e * 0.2)}C${num(neck + (sx - neck) * 0.42)} ${num(b.neck + 22 - e * 0.3)} ${num(sx - 24)} ${num(b.shoulder - 22 - e * 0.3)} ${num(sx)} ${num(top)}${curve(pts, 'L')}Q${num((lx + gap[1]) / 2)} ${num(ly + 26)} ${num(gap[1] + round)} ${num(ly + 22)}${round ? `Q${num(gap[1])} ${num(ly + 20)} ${num(gap[1])} ${num(ly - round)}` : ''}L${num(gap[0])} ${num(b.bust + 10)}Q${num(gap[0])} ${num(b.shoulder + 20)} ${num(neck)} ${num(b.neck - e * 0.2)}Z`;
}

/* ---------- 手腳 ---------- */
export interface Limb {
  /** t：0＝肩膀（髖）、1＝手肘（膝蓋）、2＝手腕（腳踝）→ 位置與方向（度，0＝往下） */
  at: (t: number) => { x: number; y: number; turn: number };
  /** 一段的外形；width 是 t 的粗細。從肩膀（髖）開始的那一端是圓的 */
  path: (from: number, to: number, width: (t: number) => number) => string;
  /** 右側的陰影，形狀和 path 對得上 */
  shade: (from: number, to: number, width: (t: number) => number) => string;
}
/** sway：中線往右偏多少（腿的大腿、小腿肚往外鼓，衣服、襪子跟著同一條線） */
export function limb(a: Pt, m: Pt, z: Pt, sway: (t: number) => number = () => 0): Limb {
  /* 中間那一點磨圓：兩段直線在關節附近用曲線接 */
  const cut = 0.24;
  const lerp = (p: Pt, q: Pt, t: number): Pt => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
  ];
  const p1 = lerp(a, m, 1 - cut);
  const p2 = lerp(m, z, cut);
  const bone = (t: number): Pt => {
    if (t <= 1 - cut) return lerp(a, m, t);
    if (t >= 1 + cut) return lerp(m, z, t - 1);
    const u = (t - (1 - cut)) / (2 * cut);
    return lerp(lerp(p1, m, u), lerp(m, p2, u), u);
  };
  const pos = (t: number): Pt => {
    const [x, y] = bone(t);
    return [x + sway(t), y];
  };
  const dir = (t: number): Pt => {
    const [p, q] = [pos(Math.max(-0.2, t - 0.02)), pos(Math.min(2.2, t + 0.02))];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
  };
  const edge = (from: number, to: number, off: (t: number) => number): Pt[] => {
    const n = Math.max(4, Math.round((to - from) * 11));
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = from + ((to - from) * i) / n;
      const [x, y] = pos(t);
      const [dx, dy] = dir(t);
      const o = off(t);
      return [x - dy * o, y + dx * o] as const;
    });
  };
  /** 上端（肩膀、髖）圓的，下端平的 */
  const close = (right: readonly Pt[], left: readonly Pt[], round: number): string => {
    const end = left[0]!;
    const first = right[0]!;
    return `${curve(right)}L${num(end[0])} ${num(end[1])}${curve(left, 'L')}${round ? `A${num(round)} ${num(round)} 0 0 0 ${num(first[0])} ${num(first[1])}` : ''}Z`;
  };
  return {
    at: (t) => {
      const [x, y] = pos(t);
      const [dx, dy] = dir(t);
      return { x, y, turn: (Math.atan2(dy, dx) * 180) / Math.PI - 90 };
    },
    path: (from, to, width) => {
      /* 法線往左：正的那一側是畫面左邊（手臂往下時） */
      const l = edge(from, to, (t) => width(t) / 2);
      const r = edge(from, to, (t) => -width(t) / 2).reverse();
      return close(l, r, from < 0.05 ? width(from) / 2 : 0);
    },
    shade: (from, to, width) => {
      const l = edge(from, to, (t) => -width(t) * 0.16);
      const r = edge(from, to, (t) => -width(t) * 0.62).reverse();
      return close(l, r, 0);
    },
  };
}
/** 經過 [t, 粗細] 的每一點 */
export const thick =
  (...pts: readonly Pt[]) =>
  (t: number): number =>
    through(pts, t);
export const armWidth = (b: Body, more = 0): ((t: number) => number) =>
  thick([0, b.arm[0] + more], [1, b.arm[1] + more], [2, b.arm[2] + more]);
export const legWidth = (b: Body, more = 0): ((t: number) => number) =>
  thick(
    [0, b.leg[0] + more],
    [0.5, b.leg[0] * 0.55 + b.leg[1] * 0.45 + more],
    [0.94, b.leg[1] + more],
    [1.06, b.leg[1] + more],
    [1.36, b.leg[2] + more],
    [1.72, b.leg[2] * 0.4 + b.leg[3] * 0.6 + more],
    [2, b.leg[3] + more],
  );
/** 腿的弧度：大腿、小腿肚往外，膝蓋往內收一點；side 1＝畫面右邊的腿 */
export const legSway = (b: Body, side: 1 | -1): ((t: number) => number) => {
  const w = b.leg[1] * side;
  const at = thick([0, 0], [0.45, w * 0.06], [1, w * -0.03], [1.38, w * 0.05], [1.85, 0], [2, 0]);
  return at;
};

/* ---------- 上色 ---------- */
/** 平塗一塊，陰影照外形裁切 */
export const cel = (d: string, color: string, inside: readonly Shape[] = []): Shape[] => [
  fill(d, color, 3),
  ...(inside.length ? [group(inside, { clip: d })] : []),
];
/** 皮膚的陰影：偏紅，不會灰灰的 */
export const skinShade = (c: string, t = 0.2): string => mix(c, '#b0506a', t);
/** 身體右側的陰影帶（配 trunk、tube 用） */
export function shadeSide(
  b: Body,
  y0: number,
  y1: number,
  ease: Ease,
  color: string,
  from = 0.5,
): Shape {
  const pts = side(b, y0, y1, ease);
  const inner = pts.map(([x, y], i) => [x * (from + 0.035 * Math.sin(i * 0.7)), y] as const);
  const outer = pts.map(([x, y]) => [x + 60, y] as const).reverse();
  return fill(`${curve(inner)}${curve(outer, 'L')}Z`, color);
}
