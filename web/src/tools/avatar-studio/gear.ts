/** 頭上、臉上、背後的配件：帽子、髮飾、眼鏡、獸耳、角、光環、翅膀、尾巴。頭上的東西用頭的座標（公分）。 */

import type { EyePlace } from './face';
import type { V3 as HV3 } from './hair';
import { along } from './hair';
import type { HeadModel } from './head';
import { type Geo, hem, mirrorGeo, outside, split, turned, warp, withNormals } from './mesh';
import { Builder, bowGeo, disc, ease, lerp, mergeGeos, pipe, put, sheet, type V3 } from './shapes';

export const HATS = [
  'none',
  'cap',
  'beret',
  'newsboy',
  'witch',
  'straw',
  'beanie',
  'tophat',
  'officer',
  'sailor',
  'nurse',
  'crown',
  'tiara',
  'helmet',
  'santa',
  'maid',
  'headband',
  'flowercrown',
  'headphones',
  'veil',
  'party',
  'chef',
] as const;
export const PINS = [
  'none',
  'bigbow',
  'bow',
  'twinbow',
  'flower',
  'twinflower',
  'pin',
  'star',
  'feather',
  'bell',
  'rose',
  'butterfly',
  'kanzashi',
  'scrunchie',
] as const;
export const GLASSES = [
  'none',
  'round',
  'square',
  'half',
  'oval',
  'shades',
  'monocle',
  'goggles',
  'patch',
  'blind',
  'visor',
] as const;
export const FACEWEAR = [
  'none',
  'mask',
  'black',
  'fox',
  'half',
  'lollipop',
  'rose',
  'bandage',
] as const;
export const BEAST_EARS = [
  'none',
  'cat',
  'fox',
  'wolf',
  'dog',
  'rabbit',
  'lop',
  'bear',
  'mouse',
  'sheep',
  'horse',
] as const;
export const HORNS = [
  'none',
  'bud',
  'demon',
  'oni',
  'ram',
  'dragon',
  'unicorn',
  'deer',
  'broken',
] as const;
export const HALOS = [
  'none',
  'ring',
  'double',
  'star',
  'cross',
  'gear',
  'broken',
  'thorn',
  'petal',
] as const;
export const WINGS = [
  'none',
  'angel',
  'small',
  'devil',
  'dragon',
  'butterfly',
  'fairy',
  'mecha',
  'crow',
] as const;
export const TAILS_GEAR = [
  'none',
  'cat',
  'fox',
  'nine',
  'wolf',
  'rabbit',
  'devil',
  'dragon',
  'horse',
  'mouse',
] as const;
export const EARRINGS = ['none', 'stud', 'hoop', 'drop', 'tassel', 'cross', 'star'] as const;
export type GearTone = 'a' | 'b' | 'metal' | 'glass' | 'dark' | 'light' | 'shadow';
export interface GearPart {
  id: string;
  tone: GearTone;
  geo: Geo;
  double?: boolean;
  line?: number;
  glow?: number;
  alpha?: number;
  /** 0（根）～1（尾） */
  sway?: Float32Array;
  /** 不受光（鏡片） */
  flat?: boolean;
  /** 正面已經朝外了，不用再猜 */
  aimed?: boolean;
  stuff?: 'hair' | 'metal' | 'cloth' | 'leather';
  bind?: 'head' | 'chest' | 'hips';
}
type Out = GearPart[];
const TAU = Math.PI * 2;

/** 頭上放東西的工具 */
export interface Pate {
  head: HeadModel;
  /** 方位 a（0＝正前方、π/2＝左耳）、從頭頂往下 th 的方向，離頭皮 lift 的地方 */
  on(a: number, th: number, lift: number): V3;
  /** 那個方向 */
  dir(a: number, th: number): V3;
  /** 頭髮有多厚 */
  hair: number;
}
export function pateOf(head: HeadModel, hair: number): Pate {
  const dir = (a: number, th: number): V3 => [
    Math.sin(th) * Math.sin(a),
    Math.cos(th),
    Math.sin(th) * Math.cos(a),
  ];
  return {
    head,
    hair,
    dir,
    on(a, th, lift) {
      const d = dir(a, th);
      const r = head.reach(...d) + lift;
      return [head.center[0] + d[0] * r, head.center[1] + d[1] * r, head.center[2] + d[2] * r];
    },
  };
}
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** 放在頭的表面、朝外 */
const stick = (p: Pate, g: Geo, a: number, th: number, lift: number, roll = 0): Geo => {
  const r = roll
    ? warp(g, (x, y, z) => [
        x * Math.cos(roll) - y * Math.sin(roll),
        x * Math.sin(roll) + y * Math.cos(roll),
        z,
      ])
    : g;
  return put(roll ? withNormals(r) : g, p.on(a, th, lift), a, -(Math.PI / 2 - th));
};
/** 罩在頭上的殼：th(a) 是邊緣在哪裡 */
function shell(
  p: Pate,
  rows: number,
  cols: number,
  edge: (a: number) => number,
  lift: (v: number, a: number) => number,
  more?: (q: V3, v: number, a: number) => V3,
): Geo {
  return sheet(
    rows,
    cols,
    (v, u) => {
      const a = u * TAU;
      const q = p.on(a, Math.max(0.001, v * edge(a)), lift(v, a));
      return more ? more(q, v, a) : q;
    },
    { closed: true, flip: false },
  );
}
const both = (g: Geo): Geo => mergeGeos([g, mirrorGeo(g)]);
const ball = (c: V3, r: number, sy = 1, n = 10): Geo =>
  sheet(
    n,
    n * 2,
    (v, u) => {
      const [a, b] = [v * Math.PI, u * TAU];
      return [
        c[0] + Math.sin(a) * Math.cos(b) * r,
        c[1] + Math.cos(a) * r * sy,
        c[2] + Math.sin(a) * Math.sin(b) * r,
      ];
    },
    { closed: true, flip: true },
  );
/** 一片花瓣繞出來的花，朝 +z */
function bloom(r: number, petals: number, layers = 1, cup = 0.3): Geo {
  const b = new Builder();
  for (let k = 0; k < layers; k++)
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * TAU + k * 0.5;
      const s = 1 - k * 0.32;
      b.add(
        sheet(4, 5, (v, u) => {
          const w =
            Math.sin(Math.min(1, v * 0.86 + 0.16) * Math.PI) ** 0.6 * (Math.PI / petals) * 1.12;
          const d = v * r * s * (1 - 0.1 * (1 - Math.abs(u - 0.5) * 2) * (v > 0.9 ? 1 : 0));
          const t = a + (u - 0.5) * 2 * w;
          return [
            Math.cos(t) * d,
            Math.sin(t) * d,
            0.12 * r + v * cup * r * (k + 1) * 0.8 + k * 0.16 * r + Math.abs(u - 0.5) * 0.12 * r,
          ];
        }),
      );
    }
  return withNormals(b.done());
}
/** 星形、愛心等平的薄片，往 +z 擠出 */
function plate(outline: readonly (readonly [number, number])[], deep: number): Geo {
  const b = new Builder();
  const n = outline.length;
  const c = outline.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n] as [number, number], [
    0, 0,
  ] as [number, number]);
  for (const [z, f] of [
    [deep, 1],
    [0, -1],
  ] as const) {
    const m = b.vertex(c[0], c[1], z * (f > 0 ? 1.5 : 1), 0, 0, f, 0.5, 0.5);
    const at = outline.map(([x, y]) => b.vertex(x, y, z, 0, 0, f, 0, 0));
    for (let i = 0; i < n; i++) {
      const [p, q] = [at[i], at[(i + 1) % n]] as [number, number];
      if (f > 0) b.ix.push(m, p, q);
      else b.ix.push(m, q, p);
    }
  }
  const ring = sheet(
    1,
    n,
    (v, u) => {
      const p = outline[Math.round(u * n) % n] as readonly [number, number];
      return [p[0], p[1], v * deep];
    },
    { closed: true },
  );
  b.add(ring);
  return b.done();
}
const starLine = (r: number, k = 0.45, n = 5): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i / (n * 2)) * TAU;
    const d = i % 2 ? r * k : r;
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
const torus = (
  c: V3,
  R: number,
  r: number,
  { n = 48, m = 10, from = 0, to = 1, sy = 1 } = {},
): Geo =>
  sheet(
    n,
    m,
    (v, u) => {
      const a = lerp(from, to, v) * TAU;
      const b = u * TAU;
      const d = R + Math.cos(b) * r;
      return [c[0] + Math.sin(a) * d, c[1] + Math.sin(b) * r * sy, c[2] + Math.cos(a) * d];
    },
    { closed: true, flip: true },
  );

/* ---------- 帽子 ---------- */
/** 這頂帽子蓋住頭髮到哪裡（從頭頂往下的角度）；沒有就不用壓頭髮 */
export const hatEdge = (kind: string): number =>
  ({
    cap: 1.32,
    beret: 1.15,
    newsboy: 1.3,
    witch: 1.28,
    straw: 1.26,
    beanie: 1.42,
    officer: 1.3,
    helmet: 1.75,
    santa: 1.34,
    chef: 1.16,
    sailor: 1.2,
  })[kind] ?? 0;

export function hatParts(kind: (typeof HATS)[number], p: Pate, big: number): Out {
  const out: Out = [];
  const L = 1.5 + p.hair * 0.35 + (big - 1) * 3;
  const push = (id: string, tone: GearTone, geo: Geo, more: Partial<GearPart> = {}) =>
    out.push({ id, tone, geo, double: true, ...more });
  const thick = (g: Geo, t = 0.3) => hem(g, t);
  /* 前高後低的一圈 */
  const slope = (front: number, back: number) => (a: number) =>
    lerp(back, front, (1 + Math.cos(a)) / 2);
  const brim = (
    edge: (a: number) => number,
    lift: number,
    wide: (a: number) => number,
    drop: (a: number, v: number) => number,
    rows = 6,
    cols = 72,
  ) =>
    sheet(
      rows,
      cols,
      (v, u) => {
        const a = u * TAU;
        const q = p.on(a, edge(a), lift - 0.1);
        const w = wide(a) * v;
        return [q[0] + Math.sin(a) * w, q[1] + drop(a, v), q[2] + Math.cos(a) * w];
      },
      { closed: true },
    );
  const band = (
    edge: (a: number) => number,
    lift: number,
    high: number,
    id = 'band',
    tone: GearTone = 'b',
  ) =>
    push(
      id,
      tone,
      thick(
        sheet(
          2,
          72,
          (v, u) => {
            const a = u * TAU;
            return p.on(a, edge(a) - v * high, lift + 0.18);
          },
          { closed: true, flip: true },
        ),
        0.15,
      ),
    );
  switch (kind) {
    case 'cap': {
      const e = slope(1.12, 1.42);
      push('hat', 'a', thick(shell(p, 14, 60, e, (v) => L + 0.9 * Math.sin(v * Math.PI) + 0.3)));
      const g = sheet(
        8,
        28,
        (v, u) => {
          const a = lerp(-0.92, 0.92, u);
          const q = p.on(a, 1.12 + 0.3 * (1 - Math.cos(a)) * 0.5, L + 0.1);
          const w = 7.4 * v * Math.cos(a * 0.92) ** 0.6;
          return [q[0] * (1 + v * 0.03), q[1] - w * 0.16 - a * a * 1.6 * v, q[2] + w];
        },
        { flip: false },
      );
      push('brim', 'b', thick(upward(g), 0.45));
      push('button', 'b', disc(p.on(0, 0.01, L + 0.2), [0, 1, 0], 0.8, 0.5));
      break;
    }
    case 'beret': {
      const e = slope(1.02, 1.2);
      push(
        'hat',
        'a',
        thick(
          shell(
            p,
            18,
            64,
            e,
            (v, a) =>
              L + 0.2 + 3.1 * Math.sin(v * Math.PI) ** 0.8 * (0.8 + 0.35 * Math.sin(a - 0.4)),
            (q, v, a) => [
              q[0] + 1.6 * Math.sin(v * Math.PI),
              q[1] - 1.2 * Math.sin(v * Math.PI) * (0.5 + 0.5 * Math.sin(a)),
              q[2],
            ],
          ),
        ),
      );
      band(e, L, 0.09);
      push(
        'stem',
        'a',
        pipe(
          [p.on(0.8, 0.12, L + 0.2), add(p.on(0.8, 0.12, L + 0.2), [0.5, 1.5, 0])],
          () => [0.28, 0.28],
          { n: 4, around: 8 },
        ),
      );
      break;
    }
    case 'newsboy': {
      const e = slope(1.12, 1.36);
      push(
        'hat',
        'a',
        thick(
          shell(
            p,
            18,
            96,
            e,
            (v, a) =>
              L +
              0.4 +
              2.5 * Math.sin(v ** 0.8 * Math.PI) ** 0.8 +
              0.18 * Math.abs(Math.sin(a * 4)),
          ),
        ),
      );
      const g = sheet(6, 24, (v, u) => {
        const a = lerp(-0.8, 0.8, u);
        const q = p.on(a, 1.12 + a * a * 0.09, L + 0.4);
        const w = 4.4 * v * Math.cos(a * 1.1) ** 0.6;
        return [q[0], q[1] - w * 0.35 - a * a * v, q[2] + w];
      });
      push('brim', 'a', thick(upward(g), 0.4));
      push('button', 'b', disc(p.on(0, 0.01, L + 0.6), [0, 1, 0], 0.9, 0.5));
      break;
    }
    case 'witch': {
      const e = slope(1.1, 1.3);
      const cone = sheet(
        22,
        48,
        (v, u) => {
          const a = u * TAU;
          const q = p.on(a, e(a), L);
          const t = 1 - v;
          const c: V3 = [Math.sin(v * 2.4) * 4 * v * v, 0, -v * v * 11];
          const wr = 1 + 0.06 * Math.sin(v * 16);
          return [
            q[0] * t ** 0.8 * wr + c[0],
            q[1] + v * 29 - v ** 3 * 4,
            (q[2] + 1) * t ** 0.8 * wr - 1 + c[2],
          ];
        },
        { closed: true, flip: true },
      );
      push('hat', 'a', cone);
      push(
        'brim',
        'a',
        thick(
          upward(
            brim(
              e,
              L,
              () => 9.6,
              (a, v) => -0.6 * v + Math.sin(a * 3 + 0.6) * 1.1 * v * v + 1.2 * v * v,
            ),
          ),
          0.35,
        ),
      );
      push(
        'band',
        'b',
        thick(
          sheet(
            2,
            60,
            (v, u) => {
              const a = u * TAU;
              const q = p.on(a, e(a), L);
              const t = (1 - v * 0.11 - 0.006) ** 0.8;
              return [q[0] * t * 1.03, q[1] + v * 2.9 + 0.3, (q[2] + 1) * t * 1.03 - 1];
            },
            { closed: true, flip: true },
          ),
          0.2,
        ),
      );
      const f = p.on(0, e(0), L + 0.6);
      push('buckle', 'metal', disc([0, f[1] + 1.8, f[2] - 0.6], [0, 0.3, 1], 1.3, 0.5, 4));
      break;
    }
    case 'straw': {
      const e = slope(1.06, 1.28);
      push(
        'hat',
        'a',
        shell(p, 16, 60, e, (v) => L + 0.4 + 1.2 * Math.sin(v * Math.PI)),
      );
      push(
        'brim',
        'a',
        thick(
          upward(
            brim(
              e,
              L,
              () => 8.2,
              (a, v) => -1.4 * v + Math.cos(a) * 1.0 * v * v,
            ),
          ),
          0.4,
        ),
      );
      band(e, L + 0.6, 0.26);
      const { loops, knot } = bowGeo(3.6, 1.6);
      push('bow', 'b', stick(p, mergeGeos([loops, knot]), 1.9, 1.05, L + 1.4));
      break;
    }
    case 'beanie': {
      const e = slope(1.06, 1.5);
      push(
        'hat',
        'a',
        shell(p, 18, 96, e, (v, a) => L + 0.2 + 1.8 * (1 - v) ** 1.4 + 0.12 * Math.sin(a * 24)),
      );
      push(
        'band',
        'b',
        thick(
          sheet(
            4,
            144,
            (v, u) => {
              const a = u * TAU;
              return p.on(
                a,
                e(a) + 0.03 - v * 0.27,
                L + 0.5 + 0.35 * Math.sin(v * Math.PI) + 0.12 * Math.sin(a * 36),
              );
            },
            { closed: true, flip: true },
          ),
          0.4,
        ),
      );
      push('pom', 'b', ball(p.on(0, 0.01, L + 3.6), 2.2), { double: false });
      break;
    }
    case 'tophat':
    case 'party': {
      /* 斜戴的小帽子 */
      const tall = kind === 'party' ? 9 : 6;
      const r = 4.2 * big;
      const side = sheet(
        8,
        32,
        (v, u) => {
          const a = u * TAU;
          const rr =
            kind === 'party' ? r * (1 - v) + 0.05 : v > 0.99 ? 0.01 : r * (1 + 0.1 * v * v);
          return [Math.cos(a) * rr, Math.sin(a) * rr, Math.min(1, v * 1.14) * tall];
        },
        { closed: true },
      );
      const flat = sheet(
        3,
        40,
        (v, u) => {
          const a = u * TAU;
          const rr = r * lerp(0.9, 1.75, v);
          return [Math.cos(a) * rr, Math.sin(a) * rr, 0.2 + Math.abs(Math.cos(a)) * v * 0.9];
        },
        { closed: true },
      );
      push('hat', 'a', stick(p, side, 0.95, 0.52, p.hair + 0.9));
      if (kind === 'tophat') {
        push('brim', 'a', stick(p, thick(flat, 0.3), 0.95, 0.52, p.hair + 0.9));
        push(
          'band',
          'b',
          stick(
            p,
            sheet(
              1,
              32,
              (v, u) => [Math.cos(u * TAU) * r * 1.04, Math.sin(u * TAU) * r * 1.04, 0.5 + v * 1.7],
              { closed: true },
            ),
            0.95,
            0.52,
            p.hair + 0.9,
          ),
        );
      } else {
        push('pom', 'b', stick(p, ball([0, 0, tall], 1.2), 0.95, 0.52, p.hair + 0.9), {
          double: false,
        });
        push(
          'band',
          'b',
          stick(
            p,
            sheet(
              1,
              32,
              (v, u) => [
                Math.cos(u * TAU) * r * (1.05 - v * 0.12),
                Math.sin(u * TAU) * r * (1.05 - v * 0.12),
                0.1 + v * 1.1,
              ],
              { closed: true },
            ),
            0.95,
            0.52,
            p.hair + 0.9,
          ),
        );
      }
      break;
    }
    case 'officer': {
      const e = slope(1.1, 1.36);
      push(
        'hat',
        'a',
        sheet(
          18,
          64,
          (v, u) => {
            const a = u * TAU;
            /* 下面是帽圍、上面往外張開的帽頂 */
            const q = p.on(a, e(a), L);
            const up = v < 0.42 ? v / 0.42 : 1;
            const w =
              v < 0.42
                ? 1 + 0.02 * up
                : v < 0.68
                  ? 1.02 + ((v - 0.42) / 0.26) ** 0.7 * 0.3
                  : 1.32 * (1 - ((v - 0.68) / 0.32) ** 1.4);
            const y =
              v < 0.42
                ? up * 2.8
                : v < 0.68
                  ? 2.8 + ((v - 0.42) / 0.26) * 2.6
                  : 5.4 + ((v - 0.68) / 0.32) ** 0.6 * 1.1;
            return [
              q[0] * w,
              q[1] + y + Math.cos(a) * (v > 0.42 ? 1.5 : 0) * Math.min(1, w),
              (q[2] + 1) * w - 1,
            ];
          },
          { closed: true, flip: true },
        ),
      );
      push(
        'band',
        'b',
        thick(
          sheet(
            2,
            64,
            (v, u) => {
              const a = u * TAU;
              const q = p.on(a, e(a), L + 0.2);
              return [q[0] * 1.02, q[1] + v * 2.5, (q[2] + 1) * 1.02 - 1];
            },
            { closed: true, flip: true },
          ),
          0.15,
        ),
      );
      const g = sheet(6, 26, (v, u) => {
        const a = lerp(-0.95, 0.95, u);
        const q = p.on(a, e(a), L + 0.2);
        const w = 4.8 * v * Math.cos(a) ** 0.6;
        return [q[0], q[1] + 0.2 - w * 0.55 - a * a * v * 0.6, q[2] + w * 0.9];
      });
      push('visor', 'dark', thick(upward(g), 0.3), { stuff: 'leather' });
      const f = p.on(0, e(0), L + 0.4);
      push('badge', 'metal', put(plate(starLine(1.7), 0.4), [0, f[1] + 3.6, f[2] + 0.9], 0, -0.2));
      break;
    }
    case 'sailor': {
      const e = slope(0.92, 1.14);
      push(
        'hat',
        'a',
        shell(p, 14, 64, e, (v) => L + 0.3 + 1.7 * Math.sin(v * Math.PI) ** 0.7),
      );
      push(
        'brim',
        'a',
        thick(
          sheet(
            4,
            64,
            (v, u) => {
              const a = u * TAU;
              const q = p.on(a, e(a) + 0.03, L + 0.5);
              return [q[0] * (1 + v * 0.1), q[1] + v * 3.0, (q[2] + 1) * (1 + v * 0.1) - 1];
            },
            { closed: true, flip: true },
          ),
          0.35,
        ),
      );
      push(
        'line',
        'b',
        sheet(
          1,
          64,
          (v, u) => {
            const a = u * TAU;
            const q = p.on(a, e(a) + 0.03, L + 0.72);
            const t = 0.5 + v * 0.16;
            return [q[0] * (1.015 + t * 0.1), q[1] + t * 3.0, (q[2] + 1) * (1.015 + t * 0.1) - 1];
          },
          { closed: true, flip: true },
        ),
        { line: 0 },
      );
      break;
    }
    case 'nurse': {
      const g = sheet(8, 24, (v, u) => {
        const a = lerp(-0.95, 0.95, u);
        const q = p.on(a, 0.86 - v * 0.24, p.hair + 1.2 + v * 0.8);
        return [
          q[0] * (1 - v * 0.08),
          q[1] + v * 2.7 * (0.55 + 0.45 * Math.cos(a)),
          q[2] - v * 0.5,
        ];
      });
      push('hat', 'a', thick(forward(g), 0.6));
      const f = p.on(0, 0.74, p.hair + 2.2);
      push(
        'cross',
        'b',
        put(
          mergeGeos([
            plate(
              [
                [-0.45, -1.3],
                [0.45, -1.3],
                [0.45, 1.3],
                [-0.45, 1.3],
              ],
              0.2,
            ),
            plate(
              [
                [-1.3, -0.45],
                [1.3, -0.45],
                [1.3, 0.45],
                [-1.3, 0.45],
              ],
              0.2,
            ),
          ]),
          [0, f[1] + 1.6, f[2] + 0.75],
          0,
          -0.3,
        ),
        { line: 0 },
      );
      break;
    }
    case 'crown':
    case 'tiara': {
      const full = kind === 'crown';
      const r = full ? 6.6 * big : 7.4;
      const c = p.on(0, 0.02, p.hair);
      if (full) {
        const g = sheet(
          4,
          60,
          (v, u) => {
            const a = u * TAU;
            const peak = 1.2 + 3.6 * Math.abs(((u * 5) % 1) - 0.5) * 2;
            const h = v * (1.6 + peak);
            return [
              Math.sin(a) * r * (1 + v * 0.1),
              c[1] - 1.9 + h,
              Math.cos(a) * r * (1 + v * 0.1) + c[2] - 0.4,
            ];
          },
          { closed: true, flip: true },
        );
        push('crown', 'metal', hem(g, 0.5), { stuff: 'metal' });
        push(
          'gem',
          'b',
          mergeGeos(
            Array.from({ length: 5 }, (_, i) => {
              const a = ((i + 0.5) / 5) * TAU;
              return disc(
                [Math.sin(a) * r * 1.05, c[1] - 0.4, Math.cos(a) * r * 1.05 + c[2] - 0.4],
                [Math.sin(a), 0.1, Math.cos(a)],
                0.8,
                0.6,
                8,
              );
            }),
          ),
        );
        push(
          'ball',
          'metal',
          mergeGeos(
            Array.from({ length: 5 }, (_, i) => {
              const a = (i / 5) * TAU;
              return ball(
                [Math.sin(a) * r * 1.1, c[1] + 4.7, Math.cos(a) * r * 1.1 + c[2] - 0.4],
                0.62,
                1,
                6,
              );
            }),
          ),
          { stuff: 'metal', double: false },
        );
      } else {
        const g = sheet(3, 60, (v, u) => {
          const a = lerp(-1.25, 1.25, u);
          const k = Math.cos(a * 1.25) ** 2;
          const peak = 0.7 + k * 3 * (0.6 + 0.4 * Math.abs(Math.cos(u * Math.PI * 5)));
          const q = p.on(a, 0.78, p.hair + 1.1);
          return add(q, [Math.sin(a) * 0.16, 1, 0.1], v * peak);
        });
        push('tiara', 'metal', hem(forward(g), 0.35), { stuff: 'metal' });
        const f = p.on(0, 0.78, p.hair + 1.5);
        push('gem', 'b', disc([f[0], f[1] + 1.4, f[2] + 0.1], [0, 0.15, 1], 0.85, 0.7, 6));
      }
      break;
    }
    case 'helmet': {
      const e = (a: number) => lerp(1.95, 1.12, ease(-0.1, 0.75, Math.cos(a)));
      push(
        'helm',
        'metal',
        thick(
          shell(p, 24, 72, e, (v) => L + 0.6 + 0.5 * Math.sin(v * Math.PI)),
          0.5,
        ),
        { stuff: 'metal' },
      );
      push(
        'crest',
        'metal',
        sheet(18, 6, (v, u) => {
          const th = lerp(-1.1, 1.5, v);
          const q = p.on(th < 0 ? 0 : Math.PI, Math.abs(th), L + 1.0);
          const w = (u - 0.5) * 1.2;
          return [w, q[1] + (Math.abs(u - 0.5) < 0.2 ? 0.7 : 0), q[2]];
        }),
        { stuff: 'metal' },
      );
      for (const s of [1, -1]) {
        const wing = mergeGeos(
          [0, 1, 2].map((i) =>
            sheet(6, 4, (v, u) => {
              const l = (9 - i * 2) * v;
              return [
                0.2,
                (u - 0.5) * 2.2 * Math.sin(Math.min(1, v * 0.8 + 0.2) * Math.PI) +
                  l * 0.8 +
                  i * 0.1,
                -l * 0.62 - i * 1.6,
              ];
            }),
          ),
        );
        const q = p.on(s * 1.7, 1.15, L + 1.4);
        push(
          `wing${s}`,
          'b',
          hem(
            warp(wing, (x, y, z) => [q[0] + s * x, q[1] + y, q[2] + z]),
            0.4,
          ),
        );
      }
      break;
    }
    case 'santa': {
      const e = slope(1.08, 1.36);
      push(
        'hat',
        'a',
        sheet(
          24,
          48,
          (v, u) => {
            const a = u * TAU;
            const q = p.on(a, e(a), L);
            const t = (1 - v) ** 0.85;
            const c = along(
              [
                [0, 0, 0],
                [0.5, 8, -1],
                [5, 13, -3],
                [11, 11, -4],
                [13.4, 5, -4],
              ] as HV3[],
              v,
            );
            return [
              q[0] * t + c[0],
              lerp(q[1], p.on(0, 0, L)[1] - 6, Math.min(1, v * 1.4)) + c[1],
              (q[2] + 1) * t - 1 + c[2],
            ];
          },
          { closed: true, flip: true },
        ),
      );
      push('band', 'b', torusOn(p, e, L + 0.6, 1.5));
      push('pom', 'b', ball([13.6, p.on(0, 0, L)[1] - 1.4, -5], 2.1), { double: false });
      break;
    }
    case 'maid': {
      const g = sheet(4, 90, (v, u) => {
        const a = lerp(-1.62, 1.62, u);
        const q = p.on(a, 0.72, p.hair + 1.7);
        const w = Math.sin(u * Math.PI * 24) * 0.36 * v;
        const h = v * 3.3 * Math.cos(a * 0.72);
        return [q[0] * (1 + h * 0.012), q[1] + h * 0.92, q[2] + w + h * 0.2];
      });
      push('frill', 'a', forward(g));
      push(
        'band',
        'b',
        hem(
          sheet(2, 60, (v, u) => p.on(lerp(-1.66, 1.66, u), 0.7 + v * 0.1, p.hair + 1.9), {}),
          0.3,
        ),
      );
      break;
    }
    case 'headband':
      push(
        'band',
        'a',
        hem(
          sheet(3, 70, (v, u) =>
            p.on(
              lerp(-1.75, 1.75, u),
              0.62 + v * 0.17,
              p.hair + 1.7 + 0.35 * Math.sin(v * Math.PI),
            ),
          ),
          0.4,
        ),
      );
      break;
    case 'flowercrown': {
      const e = 0.98;
      const list: Record<'a' | 'b' | 'light', Geo[]> = { a: [], b: [], light: [] };
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * TAU;
        const th = lerp(1.16, 0.92, (1 + Math.cos(a)) / 2);
        const r = i % 3 === 0 ? 2.1 : i % 3 === 1 ? 1.5 : 1.7;
        list[i % 3 === 1 ? 'light' : i % 3 === 2 ? 'b' : 'a'].push(
          stick(p, bloom(r, i % 3 === 0 ? 6 : 5, i % 3 === 0 ? 2 : 1), a, th, p.hair + 1.1),
        );
      }
      void e;
      for (const k of ['a', 'b', 'light'] as const)
        push(`flower-${k}`, k, mergeGeos(list[k]), { line: 0.7 });
      push(
        'leaf',
        'shadow',
        mergeGeos(
          Array.from({ length: 30 }, (_, i) => {
            const a = ((i + 0.5) / 30) * TAU;
            const th = lerp(1.18, 0.94, (1 + Math.cos(a)) / 2);
            return stick(
              p,
              sheet(3, 2, (v, u) => [
                (u - 0.5) * 1.2 * Math.sin(v * Math.PI),
                v * 2.4,
                0.1 + v * 0.3,
              ]),
              a,
              th,
              p.hair + 0.9,
              i % 2 ? 0.7 : -2.3,
            );
          }),
        ),
        { line: 0.6 },
      );
      break;
    }
    case 'headphones': {
      push(
        'arc',
        'a',
        hem(
          sheet(
            40,
            3,
            (v, u) => {
              const th = lerp(-1.45, 1.45, v);
              const q = p.on(
                th < 0 ? -Math.PI / 2 : Math.PI / 2,
                Math.abs(th),
                p.hair + 1.3 + 0.7 * Math.cos(th),
              );
              return [q[0], q[1], q[2] + (u - 0.5) * 2.4];
            },
            { flip: true },
          ),
          0.7,
        ),
      );
      for (const s of [1, -1]) {
        const c = p.on((s * Math.PI) / 2, 1.62, p.hair * 0.5 + 0.4);
        push(`cup${s}`, 'a', disc([c[0], c[1], c[2]], [s, 0, 0], 3.7, 2.4, 28));
        push(
          `pad${s}`,
          'dark',
          warp(torus([0, 0, 0], 2.9, 0.95), (x, y, z) => [
            c[0] + y * s + 0.2 * s,
            c[1] + x,
            c[2] + z,
          ]),
        );
        push(`light${s}`, 'b', disc([c[0] + s * 2.4, c[1], c[2]], [s, 0, 0], 1.8, 0.4, 20), {
          glow: 0.6,
        });
      }
      break;
    }
    case 'veil': {
      const sway = (_: number, v: number) => v;
      const g = sheet(20, 70, (v, u) => {
        const a = lerp(0.95, TAU - 0.95, u);
        const th = Math.min(1.5, v * 3.2);
        const q = p.on(a, th, p.hair + 2.1);
        const d = Math.max(0, v - 0.47) * 62;
        const w = 1 + Math.sin(a * 9) * 0.045 * Math.min(1, d / 14) + d * 0.012;
        return [q[0] * w, q[1] - d, q[2] * w - d * 0.12];
      });
      push('veil', 'a', g, {
        alpha: 0.72,
        line: 0.6,
        sway: Float32Array.from({ length: g.position.length / 3 }, (_, i) =>
          sway(i, Math.max(0, 0.6 * (Math.floor(i / 71) / 20 - 0.45))),
        ),
      });
      push(
        'band',
        'metal',
        hem(
          sheet(2, 60, (v, u) => p.on(lerp(-1.6, 1.6, u), 0.66 + v * 0.07, p.hair + 1.2)),
          0.3,
        ),
        { stuff: 'metal' },
      );
      break;
    }
    case 'chef': {
      const e = slope(1.0, 1.18);
      push(
        'hat',
        'a',
        sheet(
          22,
          90,
          (v, u) => {
            const a = u * TAU;
            const q = p.on(a, e(a), L);
            const w =
              v < 0.35
                ? 1
                : 1 +
                  0.34 * Math.sin(((v - 0.35) / 0.65) * Math.PI) ** 0.7 -
                  (v > 0.7 ? ((v - 0.7) / 0.3) ** 2.2 : 0);
            const pl = v > 0.35 ? 1 + 0.035 * Math.sin(a * 14) : 1;
            return [
              q[0] * w * pl,
              q[1] +
                (v < 0.35
                  ? (v / 0.35) * 4.4
                  : 4.4 + Math.sin(((v - 0.35) / 0.65) * (Math.PI / 2)) * 8),
              (q[2] + 1) * w * pl - 1,
            ];
          },
          { closed: true, flip: true },
        ),
      );
      break;
    }
    default:
      break;
  }
  return out;
}
const torusOn = (p: Pate, e: (a: number) => number, lift: number, r: number): Geo =>
  sheet(
    64,
    10,
    (v, u) => {
      const a = v * TAU;
      const b = u * TAU;
      const q = p.on(a, e(a) - 0.06 + (Math.sin(b) * r) / 11, lift + Math.cos(b) * r * 0.7);
      return q;
    },
    { closed: true, flip: false },
  );
const upward = (g: Geo): Geo => aim(g, 1);
const forward = (g: Geo): Geo => aim(g, 2);
function aim(g: Geo, axis: 1 | 2): Geo {
  let s = 0;
  for (let i = axis; i < g.normal.length; i += 3) s += g.normal[i] as number;
  return s >= 0 ? g : turned(g);
}

/* ---------- 髮飾 ---------- */
/** 可以別在頭髮任何地方的髮飾 */
export const TRINKETS = [
  'flower',
  'sakura',
  'rose',
  'daisy',
  'bow',
  'ribbon',
  'clip',
  'pearl',
  'star',
  'butterfly',
  'feather',
  'bell',
  'kanzashi',
  'stick',
  'comb',
] as const;
export type TrinketKind = (typeof TRINKETS)[number];
/** 一個髮飾：朝 +z、上面是 +y，別的地方是原點；hang＝往下垂的那一塊從哪裡垂下來（不跟著轉） */
export type TrinketPart = GearPart & { hang?: V3 };
export function trinketParts(kind: TrinketKind, big = 1): TrinketPart[] {
  const out: TrinketPart[] = [];
  const push = (id: string, tone: GearTone, geo: Geo, more: Partial<TrinketPart> = {}) =>
    out.push({ id, tone, geo, double: true, ...more });
  const bead = (c: V3, r: number, sy?: number, n?: number): Geo => outside(ball(c, r, sy, n));
  const heart = (r: number, z = 0.4) =>
    push('heart', 'b', disc([0, 0, z], [0, 0, 1], r * big, 0.6));
  const spin = (g: Geo, r: number): Geo =>
    warp(g, (x, y, z) => [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r), z]);
  /** 越下面晃越多 */
  const swing = (g: Geo, hang: V3): Partial<TrinketPart> => ({
    hang,
    sway: Float32Array.from({ length: g.position.length / 3 }, (_, i) =>
      Math.max(0, -(g.position[i * 3 + 1] as number) / 16),
    ),
  });
  /** 垂下來的一串 */
  const chain = (hang: V3, list: V3[], r: number, tone: GearTone) => {
    const g = mergeGeos(list.map((p) => bead(p, r, 1, 6)));
    push('drop', tone, g, { ...swing(g, hang), double: false, line: 0.7 });
  };
  switch (kind) {
    case 'flower':
      push('flower', 'a', forward(bloom(3 * big, 5, 1)));
      heart(0.9);
      break;
    case 'sakura': {
      /* 花瓣尖端有一個小缺口 */
      const petal = (r: number): [number, number][] =>
        (
          [
            [0, 0],
            [0.52, 0.42],
            [0.62, 0.95],
            [0.26, 1.32],
            [0, 1.1],
            [-0.26, 1.32],
            [-0.62, 0.95],
            [-0.52, 0.42],
          ] as const
        ).map(([x, y]) => [
          (x * Math.cos(r) - y * Math.sin(r)) * 2 * big,
          (x * Math.sin(r) + y * Math.cos(r)) * 2 * big,
        ]);
      push('flower', 'a', mergeGeos([0, 1, 2, 3, 4].map((i) => plate(petal((i / 5) * TAU), 0.3))), {
        line: 0.8,
      });
      heart(0.5, 0.35);
      break;
    }
    case 'rose':
      push('rose', 'a', forward(bloom(2.9 * big, 5, 3, 0.55)), { line: 0.8 });
      push(
        'leaf',
        'b',
        forward(
          mergeGeos(
            [0.5, 2.6].map((r) =>
              spin(
                sheet(3, 2, (v, u) => [
                  (u - 0.5) * 1.6 * Math.sin(v * Math.PI) * big,
                  v * 4.2 * big,
                  0.1,
                ]),
                r,
              ),
            ),
          ),
        ),
      );
      break;
    case 'daisy':
      push('flower', 'a', forward(bloom(2.3 * big, 11, 1, 0.12)), { line: 0.8 });
      heart(0.8, 0.5);
      break;
    case 'bow':
    case 'ribbon': {
      const { loops, knot } = bowGeo(
        (kind === 'bow' ? 4.4 : 3.8) * big,
        kind === 'bow' ? 0.9 : 0.4,
      );
      push('bow', 'a', outside(hem(loops, 0.2)));
      push('knot', 'b', knot);
      if (kind === 'ribbon')
        for (const s of [1, -1]) {
          const g = sheet(14, 2, (v, u) => {
            const l = v * 15 * big;
            return [
              s * (0.5 + v * 1.6 + Math.sin(v * 7 + s) * 0.5) + (u - 0.5) * 1.5 * big,
              -l + (v > 0.95 ? Math.abs(u - 0.5) * -1.6 : 0),
              Math.sin(v * 5) * 0.4,
            ];
          });
          const thick = hem(forward(g), 0.12);
          push(`end${s}`, 'a', thick, swing(thick, [0, 0, 0.4]));
        }
      break;
    }
    case 'clip':
      for (const [i, r] of [0.35, -0.35].entries())
        push(
          `clip${i}`,
          i ? 'b' : 'a',
          spin(
            plate(
              [
                [-2.1 * big, -0.34],
                [2.1 * big, -0.34],
                [2.1 * big, 0.34],
                [-2.1 * big, 0.34],
              ],
              0.35 + i * 0.08,
            ),
            r,
          ),
        );
      break;
    case 'pearl':
      push(
        'pearl',
        'a',
        mergeGeos(
          [-2, -1, 0, 1, 2].map((i) =>
            bead([i * 1.25 * big, -i * i * 0.12, 0.5], (0.78 - Math.abs(i) * 0.09) * big, 1, 8),
          ),
        ),
        { double: false, line: 0.7 },
      );
      break;
    case 'star':
      push('star', 'a', plate(starLine(2.2 * big), 0.6));
      break;
    case 'butterfly': {
      const w = sheet(8, 10, (v, u) => {
        const a = lerp(-0.1, 1.25, u);
        const r = v * 3.4 * big * (0.72 + 0.28 * Math.sin(u * Math.PI));
        return [Math.cos(a) * r, Math.sin(a) * r, 0.2 + v * 1.4];
      });
      const lo = sheet(6, 8, (v, u) => {
        const a = lerp(-1.25, -0.15, u);
        const r = v * 2.4 * big;
        return [Math.cos(a) * r, Math.sin(a) * r, 0.2 + v * 1.0];
      });
      push('wing', 'a', forward(both(w)));
      push('wing2', 'b', forward(both(lo)));
      break;
    }
    case 'feather':
      for (const [i, r] of [-0.5, -0.9, -1.3].entries())
        push(
          `feather${i}`,
          i === 1 ? 'b' : 'a',
          forward(
            sheet(10, 4, (v, u) => {
              const l = v * (9 - i) * big;
              const x = (u - 0.5) * 2 * 1.2 * Math.sin(Math.min(1, v * 0.9 + 0.1) * Math.PI) ** 0.7;
              return [
                x * Math.cos(r) - l * Math.sin(r),
                x * Math.sin(r) + l * Math.cos(r),
                0.3 + v * 0.8 + i * 0.12,
              ];
            }),
          ),
        );
      break;
    case 'bell': {
      const { loops, knot } = bowGeo(3.4 * big, 1);
      push('bow', 'a', outside(hem(loops, 0.2)));
      push('knot', 'b', knot);
      push('bell', 'metal', bead([0, -1.6 * big, 0.9], 1.15 * big), {
        stuff: 'metal',
        double: false,
      });
      break;
    }
    case 'kanzashi':
      push('flower', 'a', forward(bloom(2.6 * big, 8, 2, 0.35)));
      push('heart', 'metal', disc([0, 0, 0.8], [0, 0, 1], 0.7 * big, 0.5));
      chain(
        [0, -1.6 * big, 0.7],
        [-1.3, 0, 1.3].flatMap((x, i) =>
          Array.from({ length: 5 - (i % 2) }, (_, n): V3 => [x * big, (-0.6 - n * 1.2) * big, 0]),
        ),
        0.55 * big,
        'b',
      );
      break;
    case 'stick':
      /* 一支長長的簪，斜斜地插進去；頭上一顆玉 */
      push(
        'stem',
        'metal',
        spin(
          plate(
            [
              [-0.17, -8.5 * big],
              [0.17, -8.5 * big],
              [0.26, 5 * big],
              [-0.26, 5 * big],
            ],
            0.32,
          ),
          -0.9,
        ),
        { stuff: 'metal' },
      );
      push(
        'bead',
        'a',
        bead([Math.sin(0.9) * 5.6 * big, Math.cos(0.9) * 5.6 * big, 0.15], 1.25 * big, 1, 12),
        {
          double: false,
        },
      );
      chain(
        [Math.sin(0.9) * 5.6 * big, Math.cos(0.9) * 5.6 * big, 0.15],
        [0, 1, 2].map((n): V3 => [0, -1.9 * big - n * 1.1 * big, 0]),
        0.42 * big,
        'b',
      );
      break;
    case 'comb': {
      /* 半圓的梳子：露出來的那一截 */
      const arc = Array.from({ length: 15 }, (_, i): [number, number] => {
        const a = (i / 14) * Math.PI;
        return [Math.cos(a) * 4.2 * big, Math.sin(a) * 2.5 * big - 0.5];
      });
      push('comb', 'a', plate(arc, 0.45));
      push(
        'dot',
        'b',
        mergeGeos(
          [0.25, 0.5, 0.75].map((t) => {
            const a = t * Math.PI;
            return disc(
              [Math.cos(a) * 2.6 * big, Math.sin(a) * 1.45 * big - 0.2, 0.55],
              [0, 0, 1],
              0.5 * big,
              0.25,
            );
          }),
        ),
      );
      break;
    }
  }
  return out;
}
export function pinParts(kind: (typeof PINS)[number], p: Pate, big: number): Out {
  const out: Out = [];
  const H = p.hair + 1.3;
  const push = (id: string, tone: GearTone, geo: Geo, more: Partial<GearPart> = {}) =>
    out.push({ id, tone, geo, double: true, ...more });
  const bow = (size: number, a: number, th: number, tail: number, id = 'bow') => {
    const { loops, knot } = bowGeo(size * big, tail);
    push(id, 'a', stick(p, hem(loops, 0.2), a, th, H));
    push(`${id}k`, 'b', stick(p, knot, a, th, H));
  };
  const SIDE = 1.12;
  /** 固定位置的一個（和自己別的是同一種） */
  const one = (what: TrinketKind, a: number, th = 0.95, roll = 0) => {
    for (const { id, tone, geo, hang: _, ...more } of trinketParts(what, big))
      push(`${id}${a > 0 ? 'l' : 'r'}`, tone, stick(p, geo, a, th, H, roll), {
        ...more,
        aimed: true,
      });
  };
  switch (kind) {
    case 'bigbow':
      bow(8.6, Math.PI, 0.72, 1.3);
      break;
    case 'bow':
      bow(4.6, SIDE, 0.86, 0.9);
      break;
    case 'twinbow':
      bow(4.2, 1.35, 0.8, 1.2, 'bowL');
      bow(4.2, -1.35, 0.8, 1.2, 'bowR');
      break;
    case 'flower':
      one('flower', SIDE);
      break;
    case 'twinflower':
      one('flower', SIDE);
      one('flower', -SIDE);
      break;
    case 'rose':
      one('rose', SIDE);
      break;
    case 'pin':
      for (const [i, r] of [0.35, -0.35].entries())
        push(
          `pin${i}`,
          i ? 'b' : 'a',
          stick(
            p,
            plate(
              [
                [-2.1, -0.34],
                [2.1, -0.34],
                [2.1, 0.34],
                [-2.1, 0.34],
              ],
              0.35,
            ),
            0.86,
            0.98 + i * 0.02,
            H,
            r + 0.3,
          ),
        );
      break;
    case 'star':
      one('star', 0.95, 0.92, 0.2);
      break;
    case 'feather':
      one('feather', SIDE + 0.2, 1);
      break;
    case 'bell':
      push('bell', 'metal', stick(p, ball([0, -1.4, 0.8], 1.6 * big), SIDE, 0.9, H), {
        stuff: 'metal',
        double: false,
      });
      bow(3.4, SIDE, 0.86, 1.0);
      break;
    case 'butterfly':
      one('butterfly', SIDE, 0.92);
      break;
    case 'kanzashi': {
      push('flower', 'a', stick(p, bloom(2.6 * big, 8, 2, 0.35), SIDE + 0.2, 0.95, H));
      push('core', 'metal', stick(p, disc([0, 0, 0.8], [0, 0, 1], 0.7, 0.5), SIDE + 0.2, 0.95, H));
      const q = p.on(SIDE + 0.2, 1.0, H + 0.6);
      const g = mergeGeos(
        [-0.9, 0, 0.9].map((x, i) =>
          mergeGeos(
            Array.from({ length: 5 - (i % 2) }, (_, k) =>
              ball([q[0] + 0.2, q[1] - 2.2 - k * 1.25, q[2] + x], 0.55, 1, 5),
            ),
          ),
        ),
      );
      push('drop', 'b', g, {
        sway: Float32Array.from({ length: g.position.length / 3 }, (_, i) =>
          Math.max(0, (q[1] - (g.position[i * 3 + 1] as number)) / 16),
        ),
        double: false,
        line: 0.7,
      });
      break;
    }
    case 'scrunchie':
      push(
        'band',
        'a',
        stick(
          p,
          warp(torus([0, 0, 0], 2.1 * big, 0.95), (x, y, z) => [
            x * (1 + 0.1 * Math.sin(Math.atan2(x, z) * 9)),
            z * (1 + 0.1 * Math.sin(Math.atan2(x, z) * 9)),
            y,
          ]),
          Math.PI,
          0.9,
          H + 1.2,
        ),
      );
      break;
    default:
      break;
  }
  return out;
}

/* ---------- 眼鏡、臉上 ---------- */
export function glassesParts(kind: (typeof GLASSES)[number], h: HeadModel, eye: EyePlace): Out {
  const out: Out = [];
  if (kind === 'none') return out;
  const f = h.face;
  const push = (id: string, tone: GearTone, geo: Geo, more: Partial<GearPart> = {}) =>
    out.push({ id, tone, geo, double: true, ...more });
  const { x: ex, y: ey, a: w, b: eh } = eye;
  const lens = {
    round: [Math.max(w, eh) * 1.32, Math.max(w, eh) * 1.32, 2],
    square: [w * 1.4, eh * 1.22, 5],
    oval: [w * 1.42, eh * 1.12, 2],
    half: [w * 1.36, eh * 1.2, 3],
    shades: [w * 1.52, eh * 1.3, 3.4],
    monocle: [w * 1.36, w * 1.36, 2],
    goggles: [w * 1.7, eh * 1.5, 3],
    patch: [w * 1.5, eh * 1.35, 2.4],
  }[kind as 'round'] as [number, number, number] | undefined;
  const gap = kind === 'goggles' ? 1.5 : 0.95;
  const front = (x: number, y: number) => f.z(x, y) + gap;
  /* 鏡片是平的：取眼睛四周最前面的一點 */
  const [rx, ry, n] = lens ?? [w, eh, 2];
  const at = (s: number) => {
    const c = Math.max(
      ...[-0.8, 0, 0.8].flatMap((a) =>
        [-0.7, 0, 0.7].map(
          (b) => front(s * (ex + a * w * 0.6), ey + b * eh * 0.6) - Math.abs(a) * 0.4,
        ),
      ),
    );
    const back = (x: number, y: number) =>
      Math.max(0, Math.abs(x) - ex) ** 1.5 * 0.34 + Math.abs(y - ey) * 0.03;
    /* 載入的人體鼻樑與臉頰比較立體：整圈框都要在臉前面 */
    const lift = h.spots
      ? Math.max(
          0,
          ...Array.from({ length: 16 }, (_, i) => {
            const [x, y] = oval(s, 1, (i / 16) * TAU);
            return f.z(x, y) + 0.3 + back(x, y) - c;
          }),
        )
      : 0;
    return (x: number, y: number): V3 => [x, y, c + lift - back(x, y)];
  };
  const oval = (s: number, k: number, a: number): [number, number] => {
    const [c, d] = [Math.cos(a), Math.sin(a)];
    return [
      s * ex + Math.sign(c) * Math.abs(c) ** (2 / n) * rx * k,
      ey + Math.sign(d) * Math.abs(d) ** (2 / n) * ry * k,
    ];
  };
  const frame = (s: number, r: number, from = 0, to = 1): Geo => {
    const z = at(s);
    const pts = Array.from({ length: 41 }, (_, i) =>
      z(...oval(s, 1, lerp(from, to, i / 40) * TAU)),
    );
    return pipe(pts, () => [r, r], { n: 60, around: 7, up: [0, 0, 1] });
  };
  const patch = (s: number): Geo =>
    forward(
      sheet(
        8,
        36,
        (v, u) => {
          const [x, y] = oval(s, v, u * TAU);
          return [x, y, f.z(x, y) + 0.4 + 0.5 * (1 - v * v)];
        },
        { closed: true },
      ),
    );
  const pane = (s: number, k = 0.97): Geo => {
    const z = at(s);
    return forward(sheet(5, 36, (v, u) => z(...oval(s, v * k, u * TAU)), { closed: true }));
  };
  const arms = (r: number, tone: GearTone = 'a', wide = 1) => {
    for (const s of [1, -1]) {
      const a = at(s)(s * (ex + rx), ey + ry * 0.35);
      const side = h.reach(s, 0.05, 0.1) + 0.6;
      push(
        `arm${s}`,
        tone,
        pipe(
          [a, [s * (side - 0.3), ey + 0.7, 2.6], [s * side, ey + 0.7, -1.6]],
          () => [r, r * wide],
          { n: 14, around: 7 },
        ),
      );
    }
  };
  switch (kind) {
    case 'round':
    case 'square':
    case 'oval':
    case 'half':
      for (const s of [1, -1]) {
        push(
          `frame${s}`,
          'a',
          kind === 'half' ? frame(s, 0.17, 0.48, 1.02) : frame(s, kind === 'square' ? 0.24 : 0.17),
          { line: 0.4 },
        );
        push(`lens${s}`, 'glass', pane(s), { alpha: 0.16, line: 0, flat: true });
      }
      {
        const [a, b] = [at(1)(ex - rx, ey + ry * 0.2), at(-1)(-(ex - rx), ey + ry * 0.2)];
        push(
          'bridge',
          'a',
          pipe(
            [a, [0, a[1] + 0.35, Math.max(a[2], b[2], f.z(0, a[1]) + 0.35) + 0.15], b],
            () => [0.17, 0.17],
            { n: 10, around: 7 },
          ),
          { line: 0.4 },
        );
      }
      arms(0.2);
      break;
    case 'shades':
      for (const s of [1, -1])
        push(`lens${s}`, 'a', hem(pane(s, 1), 0.3), { alpha: 0.9, line: 0.6 });
      {
        const a = at(1)(ex - rx, ey + ry * 0.4);
        push(
          'bridge',
          'b',
          pipe([a, [0, a[1] + 0.2, a[2] + 0.2], [-a[0], a[1], a[2]]], () => [0.3, 0.22], {
            n: 8,
            around: 7,
          }),
        );
      }
      arms(0.3, 'b');
      break;
    case 'monocle': {
      push('frame', 'metal', frame(1, 0.22), { stuff: 'metal', line: 0.4 });
      push('lens', 'glass', pane(1), { alpha: 0.2, line: 0, flat: true });
      const a = at(1)(...oval(1, 1, -0.6));
      const g = pipe(
        [a, [a[0] + 1.2, a[1] - 3.4, a[2] - 2.4], [a[0] + 0.8, a[1] - 7, a[2] - 5.4]],
        (v) => [0.13 + 0.05 * Math.sin(v * 90), 0.13],
        { n: 40, around: 5 },
      );
      push('chain', 'metal', g, { stuff: 'metal', line: 0.3 });
      break;
    }
    case 'goggles': {
      /* 戴在額頭上 */
      const up = 6.8;
      const top = f.z(0, ey + up) + 3.2;
      const tilt = (q: Geo): Geo =>
        withNormals(
          warp(q, (x, y, z) => {
            const k = y - ey;
            const flatZ = at(1)(Math.abs(x), y)[2];
            return [x, ey + up + k * 0.86, top - k * 0.5 - Math.abs(x) ** 2 * 0.06 + (z - flatZ)];
          }),
        );
      for (const s of [1, -1]) {
        push(`frame${s}`, 'metal', tilt(frame(s, 0.62)), { stuff: 'metal' });
        push(`lens${s}`, 'b', tilt(pane(s)), { alpha: 0.85, line: 0 });
      }
      push(
        'strap',
        'a',
        hem(
          sheet(
            2,
            60,
            (v, u) => {
              const a = lerp(0.72, TAU - 0.72, u);
              const y = ey + up - 1 + v * 2 - (1 - Math.cos(a)) * 1.2;
              const d = [Math.sin(a), (y - h.center[1]) / 9.5, Math.cos(a)] as const;
              const l = Math.hypot(...d);
              const r = h.reach(...d) + 2.3;
              return [(d[0] / l) * r, h.center[1] + (d[1] / l) * r, h.center[2] + (d[2] / l) * r];
            },
            { flip: true },
          ),
          0.25,
        ),
      );
      break;
    }
    case 'patch': {
      push('patch', 'a', patch(1));
      push(
        'string',
        'a',
        mergeGeos(
          [
            [1, 1],
            [-1, -1],
          ].map(([s]) => {
            const a = at(1)(ex + (s as number) * rx * 0.8, ey + ry * 0.6);
            const b: V3[] =
              s === 1
                ? [a, [h.reach(1, 0.35, 0) * 0.94, ey + 4.6, -1]]
                : [
                    a,
                    [-1.4, ey + 4.4, front(-1.4, ey + 4.4) - 0.6],
                    [-5.4, ey + 6.8, front(-5.2, ey + 6.6) - 0.4],
                    [-h.reach(-1, 0.6, 0) * 0.86, ey + 8, -1],
                  ];
            return pipe(b, () => [0.26, 0.16], { n: 24, around: 6, up: [0, 0, 1] });
          }),
        ),
      );
      break;
    }
    case 'blind':
    case 'visor': {
      const g = sheet(
        4,
        90,
        (v, u) => {
          const a = u * TAU;
          const y = ey + lerp(eh * 1.25, -eh * 1.2, v) - (1 - Math.cos(a)) * 0.4;
          const d = [Math.sin(a), (y - h.center[1]) / 9, Math.cos(a)] as const;
          const l = Math.hypot(...d);
          const r =
            h.reach(...d) +
            (kind === 'visor' ? 1.5 : 0.75) +
            (Math.cos(a) < 0.5 ? 0.7 * (0.5 - Math.cos(a)) : 0);
          return [(d[0] / l) * r, y, h.center[2] + (d[2] / l) * r];
        },
        { closed: true, flip: true },
      );
      if (kind === 'visor') {
        const cut = withNormals(split(g, (_x, _y, z) => 1.5 - z)[0]);
        push('visor', 'a', cut, { alpha: 0.78, glow: 0.35 });
      } else push('blind', 'a', hem(g, 0.25));
      break;
    }
    default:
      break;
  }
  return out;
}
export function faceParts(kind: (typeof FACEWEAR)[number], h: HeadModel, mouthY: number): Out {
  const out: Out = [];
  const f = h.face;
  const push = (id: string, tone: GearTone, geo: Geo, more: Partial<GearPart> = {}) =>
    out.push({ id, tone, geo, double: true, ...more });
  switch (kind) {
    case 'mask':
    case 'black': {
      const g = forward(
        sheet(14, 30, (v, u) => {
          const x = (u - 0.5) * 2 * lerp(5.7, 4.3, v) * (1 - 0.05 * Math.sin(v * 9));
          const y = lerp(
            mouthY + 3.1 - Math.abs(u - 0.5) * 1.5,
            mouthY - 2.8 + Math.abs(u - 0.5) * 2.4,
            v,
          );
          return [
            x,
            y,
            f.z(x, Math.max(y, 0.6)) +
              0.5 +
              0.55 * Math.sin(v * Math.PI) * Math.cos((u - 0.5) * Math.PI),
          ];
        }),
      );
      push('mask', 'a', hem(g, 0.2));
      for (const s of [1, -1]) {
        const side = h.reach(s, -0.05, 0) + 0.35;
        push(
          `loop${s}`,
          'a',
          mergeGeos(
            [mouthY + 1.9, mouthY - 0.8].map((y) =>
              pipe(
                [
                  [s * lerp(5.6, 4.8, y < mouthY ? 1 : 0), y, f.z(5, y) + 0.6],
                  [s * side, y + 1.4, 0.8],
                  [s * side, mouthY + 3.6, -1.4],
                ],
                () => [0.13, 0.13],
                { n: 12, around: 6 },
              ),
            ),
          ),
          { line: 0.4 },
        );
      }
      break;
    }
    case 'fox': {
      /* 斜戴在頭側的狐狸面具 */
      const g = sheet(18, 20, (v, u) => {
        const x = (u - 0.5) * 2;
        const w = 5.6 * Math.sin(Math.min(1, v * 0.94 + 0.12) * Math.PI * 0.86 + 0.2) ** 0.7;
        const snout = Math.exp(-(x * x) * 7 - ((v - 0.72) / 0.2) ** 2) * 3.4;
        return [x * w, 6 - v * 12.6, 2.6 * (1 - x * x) + snout];
      });
      const ear = mergeGeos(
        [1, -1].map((s) =>
          sheet(6, 4, (v, u) => [
            s * (3.4 + (u - 0.5) * 3.4 * (1 - v)) + s * v * 1.0,
            4.6 + v * 5.2,
            1.4 + Math.sin(u * Math.PI) * 0.8 * (1 - v),
          ]),
        ),
      );
      const paint = mergeGeos(
        [1, -1].flatMap((s) => [
          sheet(3, 8, (v, u) => {
            const x = 0.9 + u * 2.9;
            return [
              s * x,
              0.9 + u * 1.2 + (v - 0.5) * 0.9 * Math.sin(u * Math.PI),
              2.95 - (x / 5.6) ** 2 * 2.6,
            ];
          }),
        ]),
      );
      const nose = disc([0, -3.6, 6.1], [0, 0.2, 1], 0.6, 0.4, 10);
      const move = (q: Geo) => {
        const d = h.reach(0.8, 0.5, 0.5) + 2.0;
        const u = [0.74, 0.46, 0.49];
        return put(
          q,
          [
            h.center[0] + (u[0] as number) * d,
            h.center[1] + (u[1] as number) * d,
            h.center[2] + (u[2] as number) * d,
          ],
          0.98,
          -0.42,
        );
      };
      push('mask', 'a', hem(move(forward(g)), 0.4));
      push('ear', 'a', hem(move(forward(ear)), 0.3));
      push('paint', 'b', move(mergeGeos([forward(paint), nose])), { line: 0 });
      break;
    }
    case 'half': {
      const g = forward(
        sheet(14, 22, (v, u) => {
          const x = lerp(-0.4, 6.4, u);
          const y = lerp(12, 3.4 + 3 * (1 - u), v);
          return [x, y, f.z(x, y) + 0.42];
        }),
      );
      const { x, y } = { x: 3.4, y: 7.9 };
      const [left] = split(g, (a, b) => 1 - ((a - x) / 1.9) ** 2 - ((b - y) / 1.35) ** 2);
      push('mask', 'a', hem(left, 0.3));
      break;
    }
    case 'lollipop': {
      const z = f.z(0.8, mouthY) + 0.1;
      push(
        'stick',
        'light',
        pipe(
          [
            [0.8, mouthY, z - 0.5],
            [2.2, mouthY - 0.6, z + 3.8],
          ],
          () => [0.2, 0.2],
          { n: 4, around: 8 },
        ),
        { line: 0.5 },
      );
      push('candy', 'a', ball([2.2, mouthY - 0.6, z + 4.2], 1.25), { double: false });
      break;
    }
    case 'rose': {
      const z = f.z(0.6, mouthY) + 0.2;
      push(
        'stem',
        'shadow',
        pipe(
          [
            [-1.6, mouthY + 0.1, z],
            [1.4, mouthY - 0.1, z + 0.3],
            [5, mouthY - 0.6, z - 0.2],
          ],
          () => [0.17, 0.17],
          { n: 12, around: 6 },
        ),
        { line: 0.4 },
      );
      push('rose', 'a', put(bloom(1.9, 5, 3, 0.6), [5.2, mouthY - 0.6, z], 0.9, 0), { line: 0.7 });
      break;
    }
    case 'bandage': {
      const g = forward(
        sheet(3, 40, (v, u) => {
          const x = (u - 0.5) * 2 * 6.2;
          const y = 5.6 + (v - 0.5) * 1.5 - (x / 6.2) ** 2 * 0.4;
          return [x, y, f.z(x, y) + 0.24];
        }),
      );
      push('band', 'a', g, { line: 0.6 });
      break;
    }
    default:
      break;
  }
  return out;
}

/* ---------- 獸耳、角、光環、耳環 ---------- */
export function beastEars(kind: (typeof BEAST_EARS)[number], p: Pate, big: number): Out {
  const out: Out = [];
  if (kind === 'none') return out;
  if (kind === 'dog' || kind === 'lop') {
    /* 垂下來的耳朵：從頭頂旁邊往外、往下 */
    const lop = kind === 'lop';
    const q = p.on(1.45, lop ? 0.5 : 0.62, p.hair * 0.4);
    const l = (lop ? 1.75 : 1) * big;
    const path = (
      [
        [-0.6, -0.6, 0],
        [2.6, 2.4, 0.2],
        [5.6, 0.6, 0.5],
        [6.6, -4.4, 0.9],
        [6.2, lop ? -10.5 : -8.6, 1.3],
      ] as V3[]
    ).map(
      ([x, y, z]) =>
        [q[0] + x * (lop ? 0.86 : 1) * big, q[1] + y * (y < 0 ? l : big), q[2] + z] as V3,
    );
    const wide = (t: number) =>
      (lop ? 2.5 : 2.7) *
      big *
      (0.42 + 0.58 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.62)) *
      Math.sqrt(Math.max(0.0002, 1 - t ** 5));
    const g = pipe(path, (t) => [wide(t), Math.max(0.05, 0.75 * Math.sqrt(1 - t ** 5))], {
      n: 30,
      around: 14,
      up: [0, 0.7, 0.7],
    });
    out.push({ id: 'ears', tone: 'a', geo: both(g), double: false, stuff: 'hair' });
    return out;
  }
  type Ear = {
    a: number;
    th: number;
    w: number;
    h: number;
    tip: number;
    lean: number;
    deep: number;
    bend?: number;
    round?: number;
  };
  const E = (
    {
      cat: { a: 1.3, th: 0.62, w: 4.4, h: 9.4, tip: 0.05, lean: 0.12, deep: 1.7 },
      fox: { a: 1.35, th: 0.6, w: 4.6, h: 12, tip: 0.03, lean: 0.16, deep: 1.9 },
      wolf: { a: 1.35, th: 0.62, w: 4.4, h: 10.6, tip: 0.08, lean: 0.22, deep: 1.9 },
      rabbit: { a: 1.4, th: 0.3, w: 2.6, h: 17, tip: 0.3, lean: 0.02, deep: 1.5, round: 1 },
      bear: { a: 1.35, th: 0.66, w: 4.2, h: 6.6, tip: 0.72, lean: 0.1, deep: 1.7, round: 1 },
      mouse: { a: 1.45, th: 0.68, w: 5.0, h: 8.2, tip: 0.8, lean: 0.1, deep: 1.6, round: 1 },
      sheep: {
        a: 1.55,
        th: 1.15,
        w: 2.2,
        h: 7.4,
        tip: 0.3,
        lean: 0.9,
        deep: 1.3,
        bend: 0.8,
        round: 1,
      },
      horse: { a: 1.3, th: 0.42, w: 2.9, h: 9.4, tip: 0.1, lean: 0.05, deep: 1.6 },
    } as Record<string, Ear>
  )[kind] as Ear;
  const half = (inner: boolean): Geo =>
    sheet(16, 16, (v, u) => {
      /* 一瓣耳朵：背面圓、正面凹 */
      const t = v;
      const wide =
        (E.round
          ? Math.sin(Math.min(1, 0.2 + t * 0.8) * Math.PI) ** 0.45 * 0.5 + 0.5 * (1 - t ** 3)
          : 1 - t ** 1.25) *
          (1 - E.tip) +
        E.tip * Math.sqrt(Math.max(0, 1 - t ** 4));
      const w = E.w * wide * (inner ? 0.7 : 1);
      const x = Math.cos(u * Math.PI) * w;
      const dz = inner ? 0.5 * Math.sin(u * Math.PI) - 0.08 : 0;
      const back = -Math.sin(u * Math.PI) * E.deep * wide ** 0.7;
      const l = (inner ? 0.08 + t * 0.84 : t) * E.h;
      const b = E.bend ? Math.max(0, t - 0.32) * E.bend : 0;
      const fall = Math.cos(b);
      return [
        x,
        l * (E.bend ? lerp(1, fall, 0.9) : 1),
        (inner ? dz * 0.5 - 0.25 : back) + (E.bend ? Math.sin(b) * l * 0.5 : 0),
      ];
    });
  const front = sheet(16, 10, (v, u) => {
    const g = half(false).position;
    const i = Math.round(v * 16) * 17 * 3;
    const [x, y, z] = [g[i] as number, g[i + 1] as number, g[i + 2] as number];
    return [x * (1 - u * 2), y, z - 0.45 * Math.sin(u * Math.PI)];
  });
  const outer = mergeGeos([half(false), front]);
  const inner = half(true);
  const place = (g: Geo, lift: number): Geo => {
    const q = p.on(E.a, E.th, p.hair * 0.4 + lift - 0.6);
    const lean = E.lean + E.th * 0.42;
    const c = Math.cos(-lean);
    const s = Math.sin(-lean);
    const yaw = 0.42;
    return withNormals(
      warp(g, (x0, y0, z0) => {
        const [x1, y1, z1] = [x0 * big, y0 * big, z0 * big];
        const x2 = x1 * Math.cos(yaw) + z1 * Math.sin(yaw);
        const z2 = -x1 * Math.sin(yaw) + z1 * Math.cos(yaw);
        return [q[0] + x2 * c - y1 * s, q[1] + x2 * s + y1 * c, q[2] + z2];
      }),
    );
  };
  const o = place(outer, 0);
  const i = place(inner, 0);
  out.push({ id: 'ears', tone: 'a', geo: both(o), double: true, stuff: 'hair' });
  out.push({ id: 'inner', tone: 'b', geo: both(i), double: true, line: 0, flat: true });
  return out;
}
export function hornParts(kind: (typeof HORNS)[number], p: Pate, big: number): Out {
  const out: Out = [];
  const push = (id: string, geo: Geo, tone: GearTone = 'a') =>
    out.push({ id, tone, geo, double: false, stuff: 'leather' });
  const horn = (a: number, th: number, path: readonly V3[], r: number, ridge = 0, n = 28): Geo => {
    const q = p.on(a, th, p.hair * 0.3 - 0.4);
    return pipe(
      path.map((v) => [q[0] + v[0] * big, q[1] + v[1] * big, q[2] + v[2] * big] as V3),
      (t) => {
        const w = r * big * (1 - t) ** 0.72 * (1 + ridge * Math.sin(t * 40)) + 0.03;
        return [w, w];
      },
      { n, around: 12, up: [0, 0, 1] },
    );
  };
  switch (kind) {
    case 'bud':
      push(
        'horn',
        both(
          horn(
            0.75,
            0.6,
            [
              [0, 0, 0],
              [0.8, 2.6, 0.9],
              [1.0, 5, 1.2],
            ],
            1.5,
          ),
        ),
      );
      break;
    case 'demon':
      push(
        'horn',
        both(
          horn(
            1.05,
            0.66,
            [
              [0, 0, 0],
              [2.4, 2.6, 0.4],
              [3.6, 6, -0.4],
              [2.0, 9.6, -1.4],
            ],
            1.5,
            0.03,
          ),
        ),
      );
      break;
    case 'oni':
      push(
        'horn',
        both(
          horn(
            0.62,
            0.74,
            [
              [0, 0, 0],
              [1, 4, 2],
              [1.2, 9, 2.2],
            ],
            1.5,
            0.04,
          ),
        ),
      );
      break;
    case 'ram':
      push(
        'horn',
        both(
          horn(
            1.35,
            0.72,
            Array.from({ length: 11 }, (_, i) => {
              const a = i * 0.56;
              const r = 3.9 * (1 - i * 0.045);
              return [
                0.6 + i * 0.42,
                Math.sin(a + 0.9) * r - 2.6,
                -Math.cos(a + 0.9) * r + 2.0,
              ] as V3;
            }),
            1.9,
            0.09,
            64,
          ),
        ),
      );
      break;
    case 'dragon':
      push(
        'horn',
        both(
          mergeGeos([
            horn(
              1.2,
              0.62,
              [
                [0, 0, 0],
                [1.6, 2, -2.4],
                [2.8, 4.4, -6],
                [2.6, 8, -10],
              ],
              1.6,
              0.05,
            ),
            horn(
              1.7,
              0.95,
              [
                [0, 0, 0],
                [1.4, 0.6, -2.4],
                [2.2, 1.6, -5],
              ],
              0.95,
            ),
          ]),
        ),
      );
      break;
    case 'unicorn': {
      const q = p.on(0, 0.72, p.hair * 0.3 - 0.4);
      push(
        'horn',
        sheet(
          60,
          14,
          (v, u) => {
            const r = 1.35 * big * (1 - v) + 0.02;
            const a = u * TAU;
            const tw = 1 + 0.12 * Math.sin(a + v * 38);
            return [
              q[0] + Math.cos(a) * r * tw,
              q[1] + v * 10.5 * big + Math.sin(a) * r * tw * -0.5,
              q[2] + v * 6 * big + Math.sin(a) * r * tw * 0.85,
            ];
          },
          { closed: true, flip: true },
        ),
      );
      break;
    }
    case 'deer':
      push(
        'horn',
        both(
          mergeGeos([
            horn(
              1.0,
              0.55,
              [
                [0, 0, 0],
                [2.4, 3.6, -0.6],
                [5.6, 7.4, -1.4],
                [5.8, 13, -0.6],
              ],
              0.95,
            ),
            horn(
              1.0,
              0.55,
              [
                [2.0, 3.0, -0.5],
                [2.6, 5.6, 1.6],
                [2.4, 7.6, 2.8],
              ],
              0.55,
            ),
            horn(
              1.0,
              0.55,
              [
                [4.8, 6.4, -1.2],
                [8.4, 8.6, -1],
                [9.6, 11.4, -0.2],
              ],
              0.55,
            ),
            horn(
              1.0,
              0.55,
              [
                [5.8, 9.4, -1.2],
                [4.4, 11.6, 0.2],
                [3.6, 13.4, 0.8],
              ],
              0.45,
            ),
          ]),
        ),
      );
      break;
    case 'broken':
      push(
        'horn',
        mergeGeos([
          horn(
            1.05,
            0.66,
            [
              [0, 0, 0],
              [2.4, 2.6, 0.4],
              [3.6, 6, -0.4],
              [2.0, 9.6, -1.4],
            ],
            1.5,
            0.03,
          ),
        ]),
      );
      push(
        'horn2',
        pipe(
          [p.on(-1.05, 0.66, 0), add(p.on(-1.05, 0.66, p.hair * 0.3), [-1.7, 2.4, 0.3])],
          (t) => [
            t > 0.98 ? 0.02 : 1.5 * big * (1 - t * 0.2),
            t > 0.98 ? 0.02 : 1.5 * big * (1 - t * 0.2),
          ],
          { n: 40, around: 9, up: [0, 0, 1] },
        ),
      );
      break;
    default:
      break;
  }
  return out;
}
export function haloParts(kind: (typeof HALOS)[number], p: Pate, big: number): Out {
  if (kind === 'none') return [];
  const top = p.on(0, 0, p.hair);
  const c: V3 = [0, top[1] + 6, top[2] - 2];
  const parts: Geo[] = [];
  const r = 6.4 * big;
  const flat = (g: Geo): Geo => warp(g, (x, y, z) => [c[0] + x, c[1] + z * 0.98, c[2] - y]);
  switch (kind) {
    case 'ring':
      parts.push(torus(c, r, 0.42));
      break;
    case 'double':
      parts.push(torus(c, r, 0.36), torus([c[0], c[1] + 1.7, c[2]], r * 0.62, 0.3));
      break;
    case 'star': {
      parts.push(torus(c, r, 0.3));
      const o = starLine(r * 0.98, 0.42);
      parts.push(
        pipe(
          [...o, o[0] as [number, number]].flatMap((q, i, all) => {
            const e = all[i + 1];
            const v = (k: readonly [number, number]): V3 => [c[0] + k[0], c[1], c[2] - k[1]];
            return e
              ? [
                  v(q),
                  v([lerp(q[0], e[0], 0.33), lerp(q[1], e[1], 0.33)]),
                  v([lerp(q[0], e[0], 0.67), lerp(q[1], e[1], 0.67)]),
                ]
              : [v(q)];
          }),
          () => [0.24, 0.24],
          { n: 150, around: 6 },
        ),
      );
      break;
    }
    case 'cross':
      parts.push(torus(c, r * 0.78, 0.32));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU;
        const long = i === 0 ? 1.5 : 1.2;
        const o: [number, number][] = [
          [-0.5, r * 0.6],
          [0.5, r * 0.6],
          [0.95, r * long],
          [0, r * long + 0.9],
          [-0.95, r * long],
        ];
        parts.push(
          flat(
            plate(
              o.map(
                ([x, y]) =>
                  [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] as const,
              ),
              0.4,
            ),
          ),
        );
      }
      break;
    case 'gear': {
      parts.push(torus(c, r * 0.8, 0.5));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const o: [number, number][] = [
          [-0.8, r * 0.82],
          [0.8, r * 0.82],
          [0.6, r * 1.12],
          [-0.6, r * 1.12],
        ];
        parts.push(
          flat(
            plate(
              o.map(
                ([x, y]) =>
                  [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] as const,
              ),
              0.6,
            ),
          ),
        );
      }
      break;
    }
    case 'broken':
      parts.push(
        torus(c, r, 0.42, { from: 0.06, to: 0.62 }),
        torus([c[0] + 0.5, c[1] - 0.6, c[2]], r, 0.4, { from: 0.68, to: 0.84 }),
        torus([c[0] - 0.4, c[1] + 0.8, c[2]], r * 1.02, 0.38, { from: 0.89, to: 0.99, n: 12 }),
      );
      break;
    case 'thorn': {
      parts.push(
        sheet(
          120,
          8,
          (v, u) => {
            const a = v * TAU;
            const b = u * TAU;
            const R = r + Math.sin(a * 7) * 0.5;
            const d = R + Math.cos(b) * 0.36;
            return [
              c[0] + Math.sin(a) * d,
              c[1] + Math.sin(b) * 0.36 + Math.cos(a * 7) * 0.5,
              c[2] + Math.cos(a) * d,
            ];
          },
          { closed: true, flip: true },
        ),
      );
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        const s = i % 2 ? 1 : -1;
        const q: V3 = [c[0] + Math.sin(a) * r, c[1], c[2] + Math.cos(a) * r];
        parts.push(
          pipe(
            [q, add(q, [Math.sin(a) * 1.4 * s, 0.9, Math.cos(a) * 1.4 * s])],
            (t) => [0.34 * (1 - t) + 0.01, 0.34 * (1 - t) + 0.01],
            { n: 4, around: 6 },
          ),
        );
      }
      break;
    }
    case 'petal':
      parts.push(flat(warp(bloom(r * 0.95, 8, 1, 0.04), (x, y, z) => [x, y, z])));
      break;
    default:
      break;
  }
  /* 稍微往前傾，正面才看得到形狀 */
  const g = warp(mergeGeos(parts), (x, y, z) => [x, y - (z - c[2]) * 0.42, z]);
  return [
    { id: 'halo', tone: 'a', geo: g, double: true, glow: 1, line: kind === 'petal' ? 0 : 0.5 },
  ];
}
export function earringParts(kind: (typeof EARRINGS)[number], h: HeadModel): Out {
  if (kind === 'none') return [];
  const x = h.reach(1, -0.32, -0.05) * 0.95 + 0.6;
  const at: V3 = [x, 5.6, -0.6];
  const list: Geo[] = [];
  switch (kind) {
    case 'stud':
      list.push(ball(at, 0.5, 1, 7));
      break;
    case 'hoop':
      list.push(
        warp(torus([0, 0, 0], 1.5, 0.16, { n: 32, m: 7 }), (a, b, c) => [
          at[0] + b,
          at[1] - 1.5 + a,
          at[2] + c,
        ]),
      );
      break;
    case 'drop':
      list.push(
        ball(at, 0.36, 1, 6),
        pipe([at, add(at, [0, -1.6, 0])], () => [0.09, 0.09], { n: 3, around: 5 }),
        ball(add(at, [0, -2.5, 0]), 0.75, 1.5, 7),
      );
      break;
    case 'tassel':
      list.push(
        ball(at, 0.4, 1, 6),
        ball(add(at, [0, -1.2, 0]), 0.6, 1, 6),
        pipe(
          [add(at, [0, -1.4, 0]), add(at, [0, -5.4, 0])],
          (t) => [0.4 + t * 0.35, 0.4 + t * 0.35],
          { n: 6, around: 10 },
        ),
      );
      break;
    case 'cross':
      list.push(
        pipe([at, add(at, [0, -4, 0])], () => [0.24, 0.24], { n: 4, around: 6 }),
        pipe([add(at, [0, -1.9, -1]), add(at, [0, -1.9, 1])], () => [0.24, 0.24], {
          n: 4,
          around: 6,
          up: [0, 1, 0],
        }),
      );
      break;
    default:
      list.push(
        ball(at, 0.36, 1, 6),
        warp(plate(starLine(1.3), 0.3), (a, b, c) => [at[0] + c - 0.1, at[1] - 1.7 + b, at[2] + a]),
      );
  }
  return [
    {
      id: 'earring',
      tone: 'a',
      geo: both(mergeGeos(list)),
      double: true,
      stuff: 'metal',
      line: 0.6,
    },
  ];
}

/* ---------- 翅膀、尾巴（建模姿勢的座標） ---------- */
export function wingParts(kind: (typeof WINGS)[number], root: V3, big: number): Out {
  const out: Out = [];
  if (kind === 'none') return out;
  const push = (id: string, tone: GearTone, one: Geo, more: Partial<GearPart> = {}) => {
    const g = withNormals(
      both(warp(one, (x, y, z) => [2.6 + x * big + root[0], root[1] + y * big, root[2] + z * big])),
    );
    const sway = Float32Array.from(
      { length: g.position.length / 3 },
      (_, i) => Math.max(0, Math.abs(g.position[i * 3] as number) - 6) / 90,
    );
    out.push({ id, tone, geo: g, double: true, bind: 'chest', sway, ...more });
  };
  /** 羽毛：從 from 往 dir */
  const feather = (from: V3, a: number, l: number, w: number, z: number): Geo =>
    sheet(8, 4, (v, u) => {
      const x =
        (u - 0.5) *
        2 *
        w *
        Math.sin(Math.min(1, v * 0.8 + 0.22) * Math.PI) ** 0.55 *
        (1 - v ** 6 * 0.3);
      const d = v * l;
      return [
        from[0] + Math.sin(a) * d + Math.cos(a) * x,
        from[1] - Math.cos(a) * d + Math.sin(a) * x,
        from[2] + z - v * v * l * 0.05 - (1 - (u * 2 - 1) ** 2) * 0.5,
      ];
    });
  const bone = (path: V3[], r: number) =>
    pipe(path, (t) => [r * (1 - t * 0.7), r * (1 - t * 0.7)], { n: 30, around: 9, up: [0, 0, 1] });
  switch (kind) {
    case 'angel':
    case 'crow':
    case 'small': {
      const s = kind === 'small' ? 0.6 : 1;
      const arm: V3[] = [
        [0, 0, 0],
        [9, 13, -5],
        [22, 22, -9],
        [36, 20, -11],
      ].map((v) => v.map((k) => k * s) as V3);
      const at = (t: number) => along(arm as HV3[], t) as V3;
      const rows: [number, number, number, number, GearTone][] = [
        [15, 46, 3.4, 0, 'a'],
        [13, 28, 3.0, 0.9, 'a'],
        [12, 15, 2.6, 1.8, kind === 'crow' ? 'a' : 'light'],
      ];
      rows.forEach(([n, l, w, z, tone], k) => {
        const g = mergeGeos(
          Array.from({ length: n }, (_, i) => {
            const t = (i + 0.4) / n;
            const a = lerp(-0.12, 1.42, t ** 1.25);
            const len = l * lerp(0.62, 1, Math.sin(t * Math.PI * 0.62 + 0.3)) * s;
            return feather(at(t), a, len, w * s, z * s + i * 0.05);
          }),
        );
        push(`feather${k}`, tone, g, { line: 0.8 });
      });
      push('arm', kind === 'crow' ? 'a' : 'light', bone(arm, 2.2 * s));
      break;
    }
    case 'devil':
    case 'dragon': {
      const k = kind === 'dragon' ? 1.28 : 1;
      const arm: V3[] = (
        [
          [0, 0, 0],
          [8, 12, -6],
          [18, 24, -9],
        ] as V3[]
      ).map((v) => v.map((q) => q * k) as V3);
      const wrist = arm[2] as V3;
      const tips: V3[] = (
        [
          [52, 20, -13],
          [48, -6, -12],
          [34, -24, -10],
          [15, -28, -6],
        ] as V3[]
      ).map((v) => v.map((q) => q * k) as V3);
      const root0: V3 = [1, -10 * k, -2];
      const bow = (a: V3, b: V3, t: number, up: number): V3 => [
        lerp(a[0], b[0], t),
        lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * up,
        lerp(a[2], b[2], t) - Math.sin(t * Math.PI) * 1.4,
      ];
      const ribs = [
        ...tips.map((p, i) => (t: number) => bow(wrist, p, t, (5 - i * 1.4) * k)),
        (t: number) => bow(wrist, root0, t, -2),
      ];
      const skin = mergeGeos(
        ribs.slice(0, -1).map((a, i) => {
          const b = ribs[i + 1] as (t: number) => V3;
          return sheet(12, 10, (v, u) => {
            const m = v * (1 - Math.sin(u * Math.PI) * 0.24);
            const [p, q] = [a(m), b(m)];
            return [
              lerp(p[0], q[0], u),
              lerp(p[1], q[1], u),
              lerp(p[2], q[2], u) - Math.sin(u * Math.PI) * v * 2.2,
            ];
          });
        }),
      );
      push('skin', 'b', skin, { line: 0.8 });
      push(
        'bone',
        'a',
        mergeGeos([
          bone(arm, 1.7 * k),
          ...ribs.slice(0, 4).map((r) =>
            bone(
              Array.from({ length: 6 }, (_, i) => r(i / 5)),
              0.95 * k,
            ),
          ),
          bone([wrist, add(wrist, [1.2, 3.4, 1.4])], 0.9 * k),
        ]),
      );
      break;
    }
    case 'butterfly':
    case 'fairy': {
      const wing = (
        a0: number,
        a1: number,
        r: number,
        bump: number,
        tone: GearTone,
        id: string,
        z: number,
      ) => {
        const f = (k: number) =>
          sheet(12, 24, (v, u) => {
            const a = lerp(a0, a1, u);
            const d =
              v *
              r *
              k *
              (0.62 +
                0.38 * Math.sin(u * Math.PI) ** 0.8 +
                bump * Math.abs(Math.sin(u * Math.PI * 4)));
            return [Math.cos(a) * d, Math.sin(a) * d + 2, -3 - z - Math.cos(a) * d * 0.28];
          });
        push(id, tone, f(1), {
          alpha: kind === 'fairy' ? 0.55 : 1,
          line: 0.9,
          ...(kind === 'fairy' ? { glow: 0.5 } : {}),
        });
        if (kind === 'butterfly')
          push(
            `${id}-in`,
            tone === 'a' ? 'b' : 'a',
            warp(f(0.68), (x, y, q) => [x + 1.4, y, q + 0.35]),
            { line: 0 },
          );
      };
      if (kind === 'butterfly') {
        wing(0.12, 1.36, 48, 0.05, 'a', 'up', 0);
        wing(-1.36, -0.02, 32, 0.07, 'a', 'low', 0.8);
      } else {
        wing(0.3, 0.98, 52, 0, 'a', 'up', 0);
        wing(-0.5, 0.12, 40, 0, 'b', 'mid', 0.5);
        wing(-1.2, -0.7, 26, 0, 'a', 'low', 1);
      }
      break;
    }
    case 'mecha': {
      const blade = (x: number, y: number, a: number, l: number, w: number) => {
        const o: [number, number][] = [
          [-w * 0.5, 0],
          [w * 0.4, -1],
          [w * 0.7, l * 0.62],
          [0, l],
          [-w * 0.55, l * 0.7],
        ];
        return warp(plate(o, 0.9), (px, py, pz) => [
          x + px * Math.cos(a) + py * Math.sin(a),
          y - px * Math.sin(a) + py * Math.cos(a),
          pz - 5 - py * 0.12,
        ]);
      };
      push(
        'blade',
        'a',
        mergeGeos([
          blade(6, 6, 0.85, 40, 6),
          blade(7, 2, 1.35, 44, 6),
          blade(6, -3, 1.85, 34, 5.4),
        ]),
        { stuff: 'metal' },
      );
      push(
        'edge',
        'b',
        mergeGeos(
          [
            blade(8, 7, 0.85, 34, 1.6),
            blade(9, 2, 1.35, 38, 1.6),
            blade(8, -3.4, 1.85, 28, 1.6),
          ].map((g) => warp(g, (x, y, z) => [x, y, z + 0.6])),
        ),
        { glow: 0.9, line: 0 },
      );
      push('hub', 'dark', ball([4, 1, -3], 4), { double: false });
      break;
    }
    default:
      break;
  }
  return out;
}
export function tailParts(kind: (typeof TAILS_GEAR)[number], root: V3, big: number): Out {
  const out: Out = [];
  if (kind === 'none') return out;
  const push = (id: string, tone: GearTone, geo: Geo, more: Partial<GearPart> = {}) => {
    const g = warp(geo, (x, y, z) => [root[0] + x * big, root[1] + y * big, root[2] + z * big]);
    out.push({
      id,
      tone,
      geo: g,
      double: false,
      bind: 'hips',
      stuff: 'hair',
      sway: Float32Array.from(
        { length: g.position.length / 3 },
        (_, i) =>
          Math.min(
            1,
            Math.hypot((geo.position[i * 3] as number) * 0.7, geo.position[i * 3 + 2] as number) /
              46,
          ) * 0.5,
      ),
      ...more,
    });
  };
  const tail = (path: V3[], r: (t: number) => number, n = 44, squash = 1) =>
    pipe(path, (t) => [r(t), r(t) * squash], { n, around: 16, up: [1, 0, 0.01] });
  const fluffy = (yaw: number, up: number, fat: number, long: number, id: string, order = 0) => {
    const turn = (x: number, y: number, z: number): V3 => [
      x * Math.cos(yaw) + z * Math.sin(yaw),
      y,
      -x * Math.sin(yaw) + z * Math.cos(yaw),
    ];
    const path = (
      [
        [0, 0, 0],
        [0, -4, -9],
        [0, -2 + up * 8, -20],
        [0, 10 + up * 20, -27],
        [0, 26 + up * 26, -24 + up * 2],
      ] as V3[]
    ).map(([x, y, z]) => turn(x, y * long, z * long - order));
    const g = tail(
      path,
      (t) =>
        fat *
        (0.32 + 0.9 * Math.sin(Math.min(1, t * 0.88 + 0.1) * Math.PI) ** 1.1) *
        (t > 0.86 ? Math.max(0.02, 1 - ((t - 0.86) / 0.14) ** 1.6) : 1) *
        (1 + 0.05 * Math.sin(t * 40)),
    );
    /* 尾尖另一個顏色 */
    const cut = (at: number) => {
      const n = 44;
      const ring = 17;
      const from = Math.round(at * n) * 16 * 6;
      void ring;
      return [
        { ...g, index: g.index.slice(0, from) },
        { ...g, index: g.index.slice(from) },
      ] as const;
    };
    const [a, b] = cut(0.74);
    push(id, 'a', a);
    push(`${id}t`, 'b', b);
  };
  switch (kind) {
    case 'cat':
      push(
        'tail',
        'a',
        tail(
          [
            [0, 0, 0],
            [0, -6, -9],
            [2, -12, -18],
            [6, -6, -25],
            [9, 6, -25],
            [8, 16, -20],
          ],
          (t) => (t > 0.94 ? 1.7 * Math.sqrt(Math.max(0.0004, 1 - ((t - 0.94) / 0.06) ** 2)) : 1.7),
        ),
      );
      break;
    case 'mouse':
      push(
        'tail',
        'a',
        tail(
          [
            [0, 0, 0],
            [0, -8, -8],
            [3, -20, -16],
            [8, -24, -26],
            [10, -14, -34],
            [6, -6, -36],
          ],
          (t) => 1.0 * (1 - t * 0.8),
        ),
      );
      break;
    case 'fox':
      fluffy(0.25, 0.15, 7.6, 1, 'tail');
      break;
    case 'wolf':
      fluffy(0.12, -0.75, 6.2, 0.9, 'tail');
      break;
    case 'nine':
      [-1.15, -0.86, -0.58, -0.29, 0, 0.29, 0.58, 0.86, 1.15].forEach((y, i) => {
        fluffy(y, 0.42 - Math.abs(y) * 0.42, 5.4, 1.12, `tail${i}`, Math.abs(y) * 2);
      });
      break;
    case 'rabbit':
      push(
        'tail',
        'a',
        sheet(
          12,
          24,
          (v, u) => {
            const [a, b] = [v * Math.PI, u * TAU];
            const k = 1 + 0.07 * Math.sin(b * 7) * Math.sin(a * 5);
            return [
              Math.sin(a) * Math.cos(b) * 5 * k,
              Math.cos(a) * 4.8 * k,
              Math.sin(a) * Math.sin(b) * 5 * k - 4,
            ];
          },
          { closed: true, flip: true },
        ),
      );
      break;
    case 'devil': {
      const path: V3[] = [
        [0, 0, 0],
        [0, -8, -8],
        [2, -18, -18],
        [8, -16, -30],
        [11, 0, -35],
        [6, 12, -33],
      ];
      push(
        'tail',
        'a',
        tail(path, (t) => 1.15 * (1 - t * 0.45)),
      );
      const o: [number, number][] = [
        [0, 6.6],
        [3.6, 0.6],
        [1.2, 1.4],
        [0, 0],
        [-1.2, 1.4],
        [-3.6, 0.6],
      ];
      push(
        'tip',
        'a',
        withNormals(
          warp(plate(o, 0.9), (x, y, z) => [
            6 + x * 0.9 - y * 0.42,
            11.6 + y * 0.92 + x * 0.3,
            -33.2 + z + y * 0.12,
          ]),
        ),
      );
      break;
    }
    case 'dragon': {
      const path: V3[] = [
        [0, 1, 2],
        [0, -10, -10],
        [1, -28, -24],
        [6, -46, -36],
        [16, -56, -48],
        [27, -52, -58],
      ];
      push(
        'tail',
        'a',
        tail(path, (t) => 6.6 * (1 - t) ** 0.9 + 0.1, 60),
      );
      push(
        'spike',
        'b',
        mergeGeos(
          Array.from({ length: 12 }, (_, i) => {
            const t = 0.06 + i * 0.072;
            const q = along(path as HV3[], t) as V3;
            const r = 6.6 * (1 - t) ** 0.9;
            return pipe(
              [add(q, [0, r * 0.55, -r * 0.55]), add(q, [0, r * 1.5 + 0.6, -r * 1.5 - 0.4])],
              (v) => [r * 0.34 * (1 - v) + 0.02, r * 0.34 * (1 - v) + 0.02],
              { n: 4, around: 6, up: [1, 0, 0] },
            );
          }),
        ),
        { stuff: 'leather' },
      );
      break;
    }
    case 'horse': {
      for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * 1.1;
        push(
          `tail${i}`,
          i % 3 === 1 ? 'b' : 'a',
          tail(
            [
              [Math.sin(a) * 0.6, 0, 0],
              [Math.sin(a) * 2.4, 1, -7],
              [Math.sin(a) * 6, -14, -13],
              [Math.sin(a) * 8, -34, -14 - Math.cos(a * 2) * 2],
              [Math.sin(a) * 6, -50, -11],
            ],
            (t) => 2.6 * Math.sin(Math.min(1, t * 0.9 + 0.08) * Math.PI) ** 0.6 + 0.02,
            26,
          ),
        );
      }
      break;
    }
    default:
      break;
  }
  return out;
}
