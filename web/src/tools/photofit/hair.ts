/** 髮型：每一束是兩條曲線，中間補上一根根頭髮。單位是臉：x 以半個臉寬、y 以眼睛到頭頂（往上是負的） */
import type { Pt, Random } from '@/core/vector/kit';
import type { Face } from './model';

export type Cubic = readonly [Pt, Pt, Pt, Pt];
/** 一束頭髮：從 a 線慢慢變成 b 線，中間補 n 根 */
export interface Lock {
  a: Cubic;
  b: Cubic;
  n: number;
  /** 捲的 */
  curl?: boolean;
}
type Ball = readonly [x: number, y: number, r: number];
export interface Hair {
  back: Lock[];
  front: Lock[];
  /** 短短的髮根，看得到頭皮 */
  short: Lock[];
  /** 圓圓的捲髮 */
  backBalls: Ball[];
  frontBalls: Ball[];
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 八個數字 → 一條曲線 */
const q = (...v: [number, number, number, number, number, number, number, number]): Cubic => [
  [v[0], v[1]],
  [v[2], v[3]],
  [v[4], v[5]],
  [v[6], v[7]],
];
const flip = (c: Cubic): Cubic => c.map(([x, y]) => [-x, y] as Pt) as unknown as Cubic;
const both = (l: Lock): Lock[] => [l, { ...l, a: flip(l.a), b: flip(l.b) }];
/** 右半邊的曲線換到左半邊 */
const onSide = (s: 1 | -1, c: Cubic): Cubic => (s > 0 ? c : flip(c));

/** 頭頂到兩側：vol 頭頂多高、line 髮際線多高、part 分線、side 鬢角到哪裡、wide 兩側多蓬 */
function cap({ vol = 1.1, line = 0.72, part = 0, side = 0.06, wide = 1.05, n = 46 } = {}): Lock[] {
  return ([1, -1] as const).map((s) => {
    const p = part * s;
    return {
      a: onSide(
        s,
        q(p, -vol, lerp(p, wide, 0.62), -vol * 1.02, wide * 1.06, -vol * 0.74, wide, side),
      ),
      b: onSide(
        s,
        q(p, -line - 0.02, lerp(p, 0.8, 0.5), -line - 0.05, 0.86, -line + 0.02, 0.94, side),
      ),
      n,
    };
  });
}
/** 瀏海：從頭頂一點散開往下，蓋到 to */
const fringe = (to: number, vol: number, wide = 0.94): Lock => ({
  a: q(-0.1, -vol, -0.72, -vol * 1.02, -1.02, -0.8, -wide, to + 0.06),
  b: q(0.1, -vol, 0.72, -vol * 1.02, 1.02, -0.8, wide, to + 0.06),
  n: 62,
});
/** 往後梳：從髮際線往頭頂收 */
const slick = (): Lock[] => [
  ...both({
    a: q(0, -0.78, 0, -0.94, 0, -1.06, 0, -1.13),
    b: q(0.7, -0.68, 0.78, -0.86, 0.6, -1.06, 0.3, -1.12),
    n: 24,
  }),
  ...both({
    a: q(0.68, -0.7, 0.8, -0.86, 0.6, -1.06, 0.3, -1.12),
    b: q(0.95, 0.0, 1.1, -0.36, 1.04, -0.98, 0.42, -1.1),
    n: 26,
  }),
];
/** 披在背後的長髮 */
const long = (to: number, wide: number, curl = false): Lock[] =>
  both({
    a: q(0, -1.12, -wide * 1.05, -1.18, -wide * 1.12, -0.1, -wide * (curl ? 1.12 : 1.02), to),
    b: q(0, -0.9, -0.4, -0.6, -0.55, 0.4, -0.38, to),
    n: 60,
    curl,
  });
/** 從分線垂到臉旁邊 */
const sides = (to: number, part: number, wide = 1.12, curl = false): Lock[] =>
  ([1, -1] as const).map((s) => {
    const p = part * s;
    return {
      a: onSide(s, q(p, -1.13, lerp(p, wide, 0.7), -1.17, wide * 1.1, -0.4, wide, to)),
      b: onSide(s, q(p, -0.76, lerp(p, 0.9, 0.55), -0.74, 0.93, -0.2, 0.86, to)),
      n: 40,
      curl,
    };
  });
const ring = (r: Random, n: number, rad: number, size: number, from: number, to: number): Ball[] =>
  Array.from({ length: n }, (_, i) => {
    const a = lerp(from, to, i / (n - 1));
    return [Math.cos(a) * rad, Math.sin(a) * rad * 1.02 - 0.28, size * r.range(0.86, 1.16)];
  });

function shapeOf(kind: Face['hair'], r: Random): Partial<Hair> {
  switch (kind) {
    case 'bald':
      return {};
    case 'buzz':
      return { short: cap({ vol: 1.03, line: 0.74, wide: 1, side: -0.04, n: 330 }) };
    case 'receding':
      return {
        short: [
          {
            a: q(-0.36, -0.98, -0.36, -0.9, -0.32, -0.84, -0.2, -0.74),
            b: q(0.36, -0.98, 0.36, -0.9, 0.32, -0.84, 0.2, -0.74),
            n: 46,
          },
        ],
        front: both({
          a: q(0.5, -0.95, 0.84, -0.96, 1.07, -0.6, 1.04, 0.08),
          b: q(0.6, -0.9, 0.78, -0.78, 0.9, -0.5, 0.94, 0.08),
          n: 34,
        }),
      };
    case 'side':
      return {
        front: [
          ...cap({ vol: 1.13, line: 0.74, part: -0.42, n: 30 }),
          {
            a: q(-0.44, -1.13, 0.2, -1.24, 0.9, -1.12, 1.03, -0.5),
            b: q(-0.44, -0.86, -0.1, -0.7, 0.5, -0.62, 0.92, -0.46),
            n: 34,
          },
        ],
      };
    case 'center':
      return {
        front: [
          ...cap({ vol: 1.12, line: 0.8, n: 30 }),
          ...both({
            a: q(0, -1.12, 0.55, -1.16, 1.02, -0.8, 1.03, -0.32),
            b: q(0, -0.86, 0.16, -0.66, 0.6, -0.55, 0.84, -0.3),
            n: 26,
          }),
        ],
      };
    case 'slick':
      return { front: slick() };
    case 'messy':
      return {
        front: [
          /* 往外翹的髮束，排在後面 */
          ...Array.from({ length: 11 }, (_, i): Lock => {
            const a = -Math.PI * 0.92 + ((i + 0.5) / 11) * Math.PI * 0.84;
            const bend = a + (Math.cos(a) > 0 ? 1 : -1) * r.range(0.02, 0.2);
            const out = r.range(1.14, 1.27);
            const at = (g: number, m: number): Pt => [
              Math.cos(g) * m,
              Math.sin(g) * m * 1.04 + 0.02,
            ];
            const tip = at(bend, out);
            return {
              a: [at(a - 0.2, 0.86), at(a - 0.2, 0.98), at(a - 0.12, 1.1), tip],
              b: [at(a + 0.2, 0.86), at(a + 0.2, 0.98), at(a + 0.14, 1.1), tip],
              n: 11,
            };
          }),
          ...cap({ vol: 1.08, line: 0.7, part: 0.15, wide: 1.04, side: 0.1, n: 12 }),
          ...[-0.74, -0.46, -0.14, 0.18, 0.44, 0.74].map((x, i): Lock => {
            const to = -0.4 - (i % 2) * 0.12 + r.signed() * 0.05;
            const lean = x + r.signed() * 0.16;
            return {
              a: q(x * 0.3 - 0.08, -1.12, x - 0.24, -1.06, x - 0.2, -0.74, lean, to),
              b: q(x * 0.3 + 0.08, -1.12, x + 0.24, -1.06, x + 0.2, -0.74, lean + 0.03, to),
              n: 13,
            };
          }),
        ],
      };
    case 'fringe':
      return {
        front: [
          ...cap({ vol: 1.14, line: 0.6, wide: 1.08, side: 0.14, n: 16 }),
          fringe(-0.34, 1.14),
        ],
      };
    case 'bob':
      return { back: long(0.72, 1.24), front: [fringe(-0.34, 1.14), ...sides(0.74, 0.12, 1.22)] };
    case 'long':
      return { back: long(1.95, 1.2), front: [fringe(-0.36, 1.14), ...sides(1.5, 0.12, 1.14)] };
    case 'longpart':
      return { back: long(1.95, 1.2), front: sides(1.5, 0.06, 1.16) };
    case 'wavy':
      return { back: long(1.7, 1.34, true), front: sides(1.3, -0.3, 1.34, true) };
    case 'afro':
      return {
        backBalls: [...ring(r, 17, 1.38, 0.36, -Math.PI * 1.17, Math.PI * 0.17), [0, -0.5, 1.3]],
        frontBalls: [
          ...ring(r, 13, 1.0, 0.27, -Math.PI * 1.03, Math.PI * 0.03),
          ...ring(r, 7, 0.68, 0.22, -Math.PI * 0.8, -Math.PI * 0.2),
        ],
      };
    case 'pony':
      return {
        back: [
          {
            a: q(0.5, -1.0, 1.5, -1.3, 1.75, -0.2, 1.35, 1.1),
            b: q(0.6, -0.7, 1.0, -0.8, 1.2, -0.1, 1.2, 1.05),
            n: 36,
          },
        ],
        front: slick(),
      };
    case 'twin':
      return {
        back: both({
          a: q(0.8, -0.82, 1.75, -1.1, 2.0, 0.1, 1.65, 1.35),
          b: q(0.9, -0.5, 1.2, -0.6, 1.25, 0.1, 1.35, 1.3),
          n: 34,
        }),
        front: [
          ...cap({ vol: 1.13, line: 0.66, wide: 1.05, side: 0.02, n: 16 }),
          fringe(-0.36, 1.13),
        ],
      };
    case 'bun':
      return {
        back: [
          {
            a: q(-0.3, -1.05, -0.6, -1.5, -0.1, -1.72, 0.3, -1.5),
            b: q(0.3, -1.05, 0.2, -1.2, 0.0, -1.3, 0.16, -1.36),
            n: 26,
          },
          {
            a: q(0.3, -1.05, 0.62, -1.5, 0.1, -1.74, -0.3, -1.52),
            b: q(-0.1, -1.05, 0.0, -1.2, 0.1, -1.3, -0.1, -1.4),
            n: 26,
          },
        ],
        front: slick(),
      };
    default:
      return {
        short: cap({ vol: 1.02, line: 0.76, wide: 1, side: -0.04, n: 150 }),
        front: [
          {
            a: q(-0.22, -0.74, -0.34, -1.1, -0.36, -1.4, -0.14, -1.66),
            b: q(0.22, -0.74, 0.34, -1.1, 0.36, -1.4, 0.24, -1.6),
            n: 42,
          },
        ],
      };
  }
}
export const hairOf = (kind: Face['hair'], r: Random): Hair => ({
  back: [],
  front: [],
  short: [],
  backBalls: [],
  frontBalls: [],
  ...shapeOf(kind, r),
});
