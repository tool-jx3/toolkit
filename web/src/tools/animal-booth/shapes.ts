/** 衣服與小物常用的形狀：貼在身上、頭上的位置、蝴蝶結、裙子、兜帽…。 */
import {
  ball,
  box,
  egg,
  type Field,
  grown,
  half,
  type P2,
  type P3,
  plate,
  ring,
  type Shape,
  spin,
  stick,
  union,
} from '@/core/sdf';
import { bodySolid, headSolid, put, sleeve, torso, trouser } from './base';
import {
  all,
  any,
  band,
  type Ink,
  type Maker,
  type Mat,
  mirrorField,
  type PieceOptions,
  pair,
} from './kit';

/** 胸口正面（x、y）的表面往外 out */
export function chest(x: number, y: number, out = 0): P3 {
  let z = 7;
  for (let i = 0; i < 40; i++) z -= bodySolid.f(x, y, z) * 0.9;
  return [x, y, z + out];
}
/** 貼在身體正面：形狀的 +z 朝外 */
export function pin(s: Shape, x: number, y: number, out = 0, roll = 0, k = 1): Shape {
  const p = chest(x, y, out);
  const d = 0.1;
  const nx = bodySolid.f(p[0] + d, y, p[2]) - bodySolid.f(p[0] - d, y, p[2]);
  const ny = bodySolid.f(p[0], y + d, p[2]) - bodySolid.f(p[0], y - d, p[2]);
  const nz = bodySolid.f(p[0], y, p[2] + d) - bodySolid.f(p[0], y, p[2] - d);
  const yaw = (Math.atan2(nx, nz) * 180) / Math.PI;
  const pitch = (-Math.atan2(ny, Math.hypot(nx, nz)) * 180) / Math.PI;
  return put(s, p, pitch, yaw, roll, k);
}

/* ---------- 小形狀（正面朝 +z，大小約 1） ---------- */
export const knob = (r = 0.27): Shape => egg([0, 0, 0], [r, r, r * 0.6]);
/** 蝴蝶結：寬約 2；tail＝帶子多長 */
export const bow = (tail = 0): Shape[] => [
  pair(
    union(
      [
        put(egg([0.72, 0, 0], [0.66, 0.5, 0.34]), [0, 0, 0], 0, 0, 10),
        put(egg([0.95, 0, 0], [0.4, 0.62, 0.32]), [0, 0, 0], 0, 0, 6),
      ],
      0.2,
    ),
  ),
  egg([0, 0, 0.1], [0.3, 0.34, 0.34]),
  ...(tail
    ? [
        pair(
          put(
            plate(
              [
                [-0.26, 0],
                [0.26, 0],
                [0.36, -tail],
                [0, -tail + 0.2],
                [-0.36, -tail],
              ],
              0.16,
              { round: 0.12 },
            ),
            [0.32, -0.1, 0],
            0,
            0,
            20,
          ),
        ),
      ]
    : []),
];
export const heartPlate = (r = 1, thick = 0.35, round = 0.3): Shape =>
  plate(heartPts(r), thick, { round });
export function heartPts(r: number): P2[] {
  return Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    return [
      (r * 16 * Math.sin(a) ** 3) / 17,
      (r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 17,
    ] as const;
  });
}
export const starPts = (r: number, n = 5, k = 0.52): P2[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n;
    const d = i % 2 ? r * k : r;
    return [Math.sin(a) * d, Math.cos(a) * d] as const;
  });
export const starPlate = (r = 1, thick = 0.35, round = 0.25, n = 5, k = 0.52): Shape =>
  plate(starPts(r, n, k), thick, { round });
/** 花：n 片花瓣 */
export const flower = (r = 0.7, n = 5): Shape[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + 0.3;
    return egg([Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, 0], [r * 0.46, r * 0.46, r * 0.28]);
  });
export const cross = (r = 1, w = 0.28): Shape[] => [
  box([0, 0, 0], [w, r, w * 0.8], w * 0.5),
  box([0, r * 0.28, 0], [r * 0.68, w, w * 0.8], w * 0.5),
];
/** 躺著的圈：法線朝 +z */
export const hoop = (big: number, r: number, flat = 1): Shape =>
  put(ring([0, 0, 0], big, r, flat), [0, 0, 0], 90);

/* ---------- 衣服 ---------- */
export interface TopOptions extends PieceOptions {
  ink?: Ink;
  /** 比身體厚多少 */
  t?: number;
  low?: number;
  high?: number;
  flare?: number;
  sleeve?: 'none' | 'cap' | 'short' | 'half' | 'long' | 'puff' | 'puffLong' | 'bell' | 'wide';
  /** 袖口、下襬換成這個顏色 */
  hem?: Ink;
  hemWide?: number;
  arm?: PieceOptions & { ink?: Ink };
}
const SLEEVE: Record<
  Exclude<NonNullable<TopOptions['sleeve']>, 'none'>,
  readonly [number, number, number]
> = {
  cap: [0.7, 0.2, 0.15],
  short: [1.25, 0.24, 0.12],
  half: [2.1, 0.24, 0.1],
  long: [2.95, 0.22, 0],
  puff: [1.3, 0.75, -0.35],
  puffLong: [2.9, 0.22, 0],
  bell: [2.75, 0.2, 0.75],
  wide: [2.8, 0.35, 1.25],
};
export function top(m: Maker, o: TopOptions = {}): void {
  const {
    ink = 'a',
    t = 0.25,
    low = 0.3,
    high = 5.6,
    flare = 0.12,
    sleeve: arm = 'short',
    hem,
    hemWide = 0.34,
  } = o;
  const edgeMark: Field | null = hem ? band(low - 1, low + hemWide) : null;
  const m1 =
    o.m1 && edgeMark && (o.ink1 ?? 'b') === hem
      ? any(o.m1, edgeMark)
      : (o.m1 ?? edgeMark ?? undefined);
  const rest: PieceOptions = {
    mat: o.mat,
    m1,
    ink1: o.m1 ? o.ink1 : (hem ?? o.ink1),
    m2: o.m2,
    ink2: o.ink2,
    cut: o.cut,
    cutK: o.cutK,
  };
  m.put('body', ink, torso(t, low, high, flare), rest);
  if (arm === 'none') return;
  const [to, thick, bell] = SLEEVE[arm];
  const shapes =
    arm === 'puffLong'
      ? [sleeve(to, thick, bell), egg([0, -0.6, 0], [1.75, 1.25, 1.75])]
      : [
          arm === 'puff'
            ? egg([0, -0.45, 0], [1.75, 1.3, 1.75])
            : sleeve(to, thick + t - 0.25, bell),
        ];
  const { ink: armInk = ink, ...armOptions } = o.arm ?? {};
  m.put('arm', armInk, shapes, {
    mat: o.mat,
    k: 0.3,
    m1: hem ? (_x, y) => y + to - hemWide - (arm === 'puff' ? 0.05 : 0) : undefined,
    ink1: hem,
    ...armOptions,
  });
  if (arm === 'puff')
    m.put('arm', hem ?? 'b', put(ring([0, 0, 0], 1.12, 0.22), [0, -1.45, 0]), {
      mat: o.mat,
      print: false,
    });
}
/** 左右兩片打開的外套：中間空 gap（半寬），下面開得更大 */
export const opening = (gap: number, wider = 0.12, turn = 0): Shape => ({
  f: (x, y, z) =>
    Math.max(
      Math.abs(x - turn) - gap - Math.max(0, 3.4 - y) * wider - Math.max(0, y - 3.4) * 0.35,
      0.2 - z,
    ),
  at: [0, 2, 3],
  r: 9,
});
/** 裙子（骨頭 skirt，y＝0 是腰）：len 長、wide 下襬半寬、n 幾摺、deep 摺多深 */
export function skirt(
  len: number,
  wide: number,
  n = 0,
  deep = 0.2,
  waist = 3.62,
  curve = 1,
): Shape {
  const slope = (wide - waist) / len;
  const safe = 1 / Math.sqrt(1 + (slope * 1.4 + (n * deep) / wide) ** 2);
  return {
    f: (x, y, z) => {
      const t = Math.max(0, Math.min(1, -y / len));
      const a = Math.atan2(x, z);
      const r =
        waist +
        (wide - waist) * t ** curve +
        deep * Math.min(1, t * 1.6) * (n ? Math.cos(a * n) : 0);
      const d = (Math.hypot(x, z * 1.09) - r) * safe;
      const e = Math.max(-len - y, y) + 0.14;
      return d + 0.14 > 0 && e > 0 ? Math.hypot(d + 0.14, e) - 0.14 : Math.max(d, e - 0.14);
    },
    at: [0, -len / 2, 0],
    r: Math.hypot(len / 2, wide + deep) + 0.3,
  };
}
/** 裙襬的一圈（記號） */
export const hem = (len: number, wide = 0.4, up = 0): Field => band(-len - 1 + 0, -len + wide + up);
export const waistband = (
  m: Maker,
  ink: Ink = 'b',
  mat: Mat = 'cloth',
  y = 2.3,
  h = 0.34,
  t = 0.42,
): void => m.put('body', ink, torso(t, y - h, y + h, 0), { mat, print: false });
export interface PantsOptions extends PieceOptions {
  ink?: Ink;
  /** 褲腳離地多少 */
  low?: number;
  wide?: number;
  t?: number;
  hem?: Ink;
}
export function pants(m: Maker, o: PantsOptions = {}): void {
  const { ink = 'a', low = 0.75, wide = 0, t = 0.2, hem: h, ...rest } = o;
  m.put('body', ink, torso(t, -1.3, 2.35, 0), { ...rest, m1: undefined });
  m.put('leg', ink, trouser(low, t + 0.16, wide), {
    ...rest,
    m1: h ? (_x, y) => y + 2.55 - low - 0.38 : rest.m1,
    ink1: h ?? rest.ink1,
  });
}

/* ---------- 頭上 ---------- */
/** 照頭的形狀往外 t 的帽子：只留 cut 是負的地方 */
export const cap = (t: number, keep: Field, lift = 0): Shape => ({
  f: (x, y, z) => Math.max(headSolid.f(x, y - lift, z) - t, keep(x, y, z)),
  at: [0, 5, 0],
  r: 7.6 + t + lift,
});
/** 帽子的下緣：y 在這個斜面上面（前面高 front、後面高 back） */
export const above = (front: number, back = front): Field => {
  const slope = (front - back) / 10;
  const mid = (front + back) / 2;
  const n = Math.hypot(1, slope);
  return (_x, y, z) => (mid + slope * z - y) / n;
};
/** 兜帽：包住整個頭，露出臉 */
export function hood(
  m: Maker,
  ink: Ink,
  o: PieceOptions & { t?: number; hole?: P3; at?: number } = {},
): void {
  const { t = 0.42, hole = [5.05, 4.35, 5.6], at = 3.75, ...rest } = o;
  m.put(
    'head',
    ink,
    { f: (x, y, z) => headSolid.f(x, y, z) - t, at: [0, 4.6, 0], r: 7.9 },
    {
      mat: 'fur',
      print: true,
      ...rest,
      cut: [egg([0, at, 6.6], hole)],
      cutK: 0.35,
    },
  );
}
export const onEars = (s: Shape, at: P3 = [3.5, 8.6, 0], tilt = -20): Shape =>
  pair(put(s, at, 0, 8, tilt));
/** 頭上一圈：跟著頭的形狀、斜 tilt 度 */
export function headband(r: number, front: number, back: number, wide: number): Shape {
  const f = above(front, back);
  return {
    f: (x, y, z) => {
      const d = headSolid.f(x, y, z) - r * 0.4;
      const e = f(x, y, z);
      return (Math.sqrt((d / r) ** 2 + (e / wide) ** 2) - 1) * Math.min(r, wide) * 0.9;
    },
    at: [0, 6, 0],
    r: 8,
  };
}
/** 頭頂左右一條（髮箍）：z＝at 的平面 */
export const alice = (r: number, at = 0.6, low = 3.4): Shape => ({
  f: (x, y, z) => {
    const d = headSolid.f(x, y, z) - r * 0.5;
    return Math.max((Math.hypot(d, (z - at) * 0.8) - r) * 0.92, low - y);
  },
  at: [0, 6.5, at],
  r: 8,
});
export { all, ball, grown, half, mirrorField, spin, stick };
