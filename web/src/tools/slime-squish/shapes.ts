/**
 * 造型：身體、肚子裡的東西、頭上戴的，都是用算式描述的形狀，再切成三角形。沒有任何外來的模型。
 *
 * `shapeKit` 是自給自足的函式，匯出時用 `toString()` 放進玩家的 HTML；裡面不可以用到函式外面的東西（型別除外）。
 * 座標：腳底在 y = 0，正面朝 +z，身體大約寬 2。
 */
import type { Sdf, V3 } from './jelly';

export const BODIES = [
  'dome',
  'drop',
  'mochi',
  'puddle',
  'egg',
  'cube',
  'pudding',
  'mold',
  'bun',
  'tower',
  'onigiri',
  'cat',
  'bunny',
  'bear',
  'devil',
  'ghost',
  'mushroom',
  'octopus',
  'star',
  'heart',
  'flower',
  'spiky',
  'skull',
] as const;
export type BodyKind = (typeof BODIES)[number];
export const CORES = [
  'none',
  'glow',
  'eyeball',
  'skull',
  'bones',
  'sword',
  'key',
  'coins',
  'gem',
  'potion',
  'd20',
  'ring',
  'fish',
  'star',
  'heart',
  'berry',
  'picture',
] as const;
export type CoreKind = (typeof CORES)[number];
export const HATS = [
  'none',
  'crown',
  'witch',
  'tophat',
  'ribbon',
  'flower',
  'sprout',
  'cherry',
  'cream',
  'candle',
  'halo',
  'horns',
  'santa',
  'sword',
] as const;
export type HatKind = (typeof HATS)[number];

export interface Mesh {
  pos: Float32Array;
  nor: Float32Array;
  idx: Uint32Array;
}
/** 小東西的一個零件 */
export interface Part extends Mesh {
  color: string;
  /** 用使用者選的顏色 */
  tint: boolean;
  metal: number;
  glow: number;
}
export interface Body {
  sdf: Sdf;
  lo: V3;
  hi: V3;
  /** 臉的中心高度與大小；size 0 是沒有臉 */
  face: { y: number; size: number };
  /** 頭頂 */
  hat: { at: V3; size: number };
  /** 肚子中間 */
  core: { y: number; size: number };
}
export interface ShapeKit {
  body(kind: BodyKind, wide: number, tall: number): Body;
  /** detail：一邊大約切幾格 */
  mesh(sdf: Sdf, lo: V3, hi: V3, detail: number): Mesh;
  core(kind: CoreKind): Part[];
  hat(kind: HatKind): Part[];
}

export function shapeKit(): ShapeKit {
  const { abs, atan2, cos, hypot, max, min, PI, sin, sqrt } = Math;
  const clamp = (v: number, a: number, b: number) => max(a, min(b, v));
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const smin = (a: number, b: number, k: number) => {
    const t = max(k - abs(a - b), 0) / k;
    return min(a, b) - t * t * k * 0.25;
  };
  const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
  const ell = (x: number, y: number, z: number, a: number, b: number, c: number) => {
    const k0 = hypot(x / a, y / b, z / c);
    const k1 = hypot(x / (a * a), y / (b * b), z / (c * c));
    return k1 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
  };
  /** 兩端粗細不同的棒子 */
  const cap = (
    x: number,
    y: number,
    z: number,
    a: readonly number[],
    b: readonly number[],
    r1: number,
    r2: number,
  ) => {
    const bx = b[0] - a[0];
    const by = b[1] - a[1];
    const bz = b[2] - a[2];
    const px = x - a[0];
    const py = y - a[1];
    const pz = z - a[2];
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
    return hypot(px - bx * t, py - by * t, pz - bz * t) - mix(r1, r2, t);
  };
  const box = (x: number, y: number, z: number, a: number, b: number, c: number, r: number) => {
    const qx = abs(x) - a + r;
    const qy = abs(y) - b + r;
    const qz = abs(z) - c + r;
    return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
  };
  /** 直立的圓柱（可以上下不同粗） */
  const tube = (
    x: number,
    y: number,
    z: number,
    r1: number,
    r2: number,
    half: number,
    r: number,
  ) => {
    const t = clamp((y + half) / (2 * half), 0, 1);
    const d = hypot(x, z) - mix(r1, r2, t);
    return smax(d / hypot(1, (r1 - r2) / (2 * half)), abs(y) - half, r);
  };
  const torus = (x: number, y: number, z: number, big: number, small: number) =>
    hypot(hypot(x, y) - big, z) - small;
  /** 把 2D 的形狀吹得圓圓鼓鼓 */
  const puff = (d2: number, z: number, thick: number, r: number) => {
    const a = max(d2 + r, 0);
    const b = max(abs(z) - thick + r, 0);
    return hypot(a, b) + min(max(d2 + r, abs(z) - thick + r), 0) - r;
  };
  const star2 = (x: number, y: number, big: number, small: number, points: number) => {
    const step = PI / points;
    let a = atan2(x, y);
    a = abs(((((a + step) % (2 * step)) + 2 * step) % (2 * step)) - step);
    const l = hypot(x, y);
    const px = l * sin(a);
    const py = l * cos(a);
    const ex = small * sin(step);
    const ey = small * cos(step);
    const dx = ex;
    const dy = ey - big;
    const t = clamp((px * dx + (py - big) * dy) / (dx * dx + dy * dy), 0, 1);
    const qx = px - dx * t;
    const qy = py - big - dy * t;
    return hypot(qx, qy) * (dx * (py - big) - dy * px > 0 ? 1 : -1);
  };
  const heart2 = (px: number, py: number) => {
    const x = abs(px);
    const y = py;
    if (x + y > 1) return hypot(x - 0.25, y - 0.75) - sqrt(2) / 4;
    const m = 0.5 * max(x + y, 0);
    return min(hypot(x, y - 1), hypot(x - m, y - m)) * (x > y ? 1 : -1);
  };
  const spots = (n: number): V3[] =>
    Array.from({ length: n }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = sqrt(1 - y * y);
      const a = i * 2.39996;
      return [r * cos(a), y, r * sin(a)];
    });

  /** 每一種身體：算式、範圍的一半寬、高、一半深，臉、頭頂、肚子 */
  type Plan = [
    sdf: Sdf,
    size: V3,
    face: [y: number, size: number],
    hat: [y: number, z: number, size: number],
    core: [y: number, size: number],
  ];
  const floor = (d: number, y: number, k = 0.22) => smax(d, -y, k);
  const thorns = spots(34);
  const plans: Record<BodyKind, () => Plan> = {
    dome: () => [
      (x, y, z) => floor(ell(x, y - 0.18, z, 1.08, 1.12, 1.04), y, 0.26),
      [1.12, 1.34, 1.08],
      [0.62, 1],
      [1.26, 0, 1],
      [0.58, 1],
    ],
    drop: () => [
      (x, y, z) =>
        floor(
          smin(
            ell(x, y - 0.72, z, 1.02, 0.84, 0.98),
            cap(x, y, z, [0, 1.1, 0], [0.03, 1.92, 0], 0.5, 0.05),
            0.42,
          ),
          y,
        ),
      [1.08, 2.02, 1.04],
      [0.68, 1],
      [1.72, 0, 0.62],
      [0.7, 0.95],
    ],
    mochi: () => [
      (x, y, z) => floor(ell(x, y - 0.5, z, 1.18, 0.66, 1.1), y),
      [1.24, 1.2, 1.16],
      [0.56, 0.9],
      [1.12, 0, 1],
      [0.52, 0.8],
    ],
    puddle: () => [
      (x, y, z) => {
        const a = atan2(z, x);
        const r = 1 + 0.1 * sin(a * 3 + 0.6) + 0.07 * sin(a * 5 + 2);
        const skirt = ell(x / r, y - 0.14, z / r, 1.42, 0.34, 1.26) * 0.8;
        return floor(smin(skirt, ell(x, y - 0.52, z, 0.92, 0.68, 0.86), 0.5), y, 0.12);
      },
      [1.68, 1.28, 1.52],
      [0.66, 0.84],
      [1.17, 0, 0.8],
      [0.54, 0.76],
    ],
    egg: () => [
      (x, y, z) => {
        const s = 1 + 0.16 * (y - 0.9);
        return floor(ell(x * s, y - 0.93, z * s, 0.88, 1.02, 0.86), y);
      },
      [1.02, 2.02, 1],
      [0.92, 0.92],
      [1.9, 0, 0.76],
      [0.82, 0.95],
    ],
    cube: () => [
      (x, y, z) => box(x, y - 0.82, z, 0.86, 0.82, 0.86, 0.2),
      [0.9, 1.68, 0.9],
      [0.86, 1],
      [1.62, 0, 0.95],
      [0.82, 1],
    ],
    pudding: () => [
      (x, y, z) => tube(x, y - 0.62, z, 1.06, 0.76, 0.62, 0.17),
      [1.1, 1.28, 1.1],
      [0.52, 0.84],
      [1.22, 0, 0.92],
      [0.56, 0.86],
    ],
    mold: () => [
      (x, y, z) => {
        const a = atan2(z, x);
        const deep = 0.075 * cos(a * 10) * clamp(hypot(x, z) * 2, 0, 1);
        const d = tube(x, y - 0.6, z, 1.1 + deep, 0.72 + deep, 0.6, 0.2) * 0.86;
        return smax(d, 0.3 - hypot(x, y - 1.44, z), 0.14);
      },
      [1.2, 1.26, 1.2],
      [0.46, 0.76],
      [1.12, 0, 0.8],
      [0.5, 0.8],
    ],
    bun: () => [
      (x, y, z) => {
        const a = atan2(z, x);
        const up = clamp((y - 0.7) / 0.5, 0, 1);
        const fold = 0.05 * up * cos(a * 11 + y * 5) * clamp(hypot(x, z) * 3, 0, 1);
        const d = ell(x, y - 0.56, z, 1.14, 0.78, 1.1) - fold;
        return floor(smin(d, ell(x, y - 1.33, z, 0.17, 0.14, 0.17), 0.22) * 0.9, y);
      },
      [1.22, 1.52, 1.18],
      [0.56, 0.9],
      [1.42, 0, 0.72],
      [0.56, 0.86],
    ],
    tower: () => [
      (x, y, z) =>
        floor(
          smin(
            smin(ell(x, y - 0.44, z, 1.12, 0.52, 1.08), ell(x, y - 1.1, z, 0.82, 0.42, 0.8), 0.1),
            ell(x, y - 1.6, z, 0.52, 0.32, 0.5),
            0.08,
          ),
          y,
        ),
      [1.16, 1.96, 1.12],
      [1.1, 0.6],
      [1.88, 0, 0.7],
      [0.5, 0.7],
    ],
    onigiri: () => [
      (x, y, z) => {
        const w = clamp((y - 0.26) / 1.1, 0, 1);
        const d2 = hypot(max(abs(x) - mix(0.62, 0, w), 0), y - clamp(y, 0.42, 1.3)) - 0.42;
        return puff(d2, z, 0.52, 0.34);
      },
      [1.08, 1.76, 0.58],
      [0.72, 0.86],
      [1.68, 0, 0.72],
      [0.68, 0.76],
    ],
    cat: () => [
      (x, y, z) => {
        const q = abs(x);
        const ear = cap(q, y, z * 1.5, [0.55, 1.1, 0], [0.74, 1.72, 0], 0.32, 0.045) * 0.75;
        const tail = cap(x, y, z, [0.7, 0.3, -0.75], [1.12, 0.62, -0.98], 0.17, 0.12);
        return floor(smin(smin(ell(x, y - 0.7, z, 1.08, 0.8, 0.98), ear, 0.2), tail, 0.2), y);
      },
      [1.26, 1.82, 1.14],
      [0.68, 0.94],
      [1.46, 0, 0.84],
      [0.68, 0.94],
    ],
    bunny: () => [
      (x, y, z) => {
        const q = abs(x);
        const ear = smin(
          cap(q, y, z * 1.3, [0.3, 1.2, 0], [0.4, 2.0, -0.04], 0.17, 0.21),
          cap(q, y, z * 1.3, [0.4, 2.0, -0.04], [0.46, 2.3, 0], 0.2, 0.11),
          0.1,
        );
        const tail = hypot(x, y - 0.42, z + 0.98) - 0.22;
        return floor(
          smin(smin(ell(x, y - 0.7, z, 1.02, 0.8, 0.95), ear * 0.82, 0.18), tail, 0.1),
          y,
        );
      },
      [1.08, 2.46, 1.24],
      [0.7, 0.92],
      [1.48, 0, 0.62],
      [0.68, 0.92],
    ],
    bear: () => [
      (x, y, z) => {
        const q = abs(x);
        let d = smin(
          ell(x, y - 0.72, z, 0.66, 0.68, 0.52),
          ell(x, y - 1.5, z, 0.6, 0.54, 0.5),
          0.16,
        );
        d = smin(d, ell(q - 0.44, y - 1.98, z, 0.2, 0.2, 0.14), 0.1);
        d = smin(d, ell(x, y - 1.4, z - 0.44, 0.25, 0.18, 0.16), 0.1);
        d = smin(d, cap(q, y, z, [0.52, 1.0, 0.14], [0.6, 0.8, 0.56], 0.19, 0.17), 0.1);
        return smin(d, cap(q, y, z, [0.4, 0.24, 0.1], [0.5, 0.24, 0.6], 0.24, 0.24), 0.12);
      },
      [0.84, 2.24, 0.92],
      [1.52, 0.7],
      [2.02, 0, 0.62],
      [0.74, 0.62],
    ],
    devil: () => [
      (x, y, z) => {
        const q = abs(x);
        const horn = smin(
          cap(q, y, z, [0.48, 1.22, 0.05], [0.86, 1.62, 0.05], 0.2, 0.13),
          cap(q, y, z, [0.86, 1.62, 0.05], [0.78, 2.0, 0.08], 0.13, 0.03),
          0.08,
        );
        const tail = smin(
          cap(x, y, z, [0.5, 0.2, -0.8], [1.16, 0.44, -0.92], 0.14, 0.07),
          cap(x, y, z, [1.16, 0.44, -0.92], [1.3, 0.94, -0.86], 0.07, 0.06),
          0.06,
        );
        const tip = ell(x - 1.31, y - 1.05, z + 0.86, 0.17, 0.2, 0.1);
        const body = ell(x, y - 0.66, z, 1.06, 0.82, 1);
        return floor(smin(smin(body, horn, 0.12), min(tail, tip), 0.12), y);
      },
      [1.52, 2.08, 1.1],
      [0.66, 0.94],
      [1.46, 0, 0.8],
      [0.64, 0.94],
    ],
    ghost: () => [
      (x, y, z) => {
        const a = atan2(z, x);
        const low = clamp(1 - y / 0.9, 0, 1);
        const r = 0.8 + low * (0.16 + 0.1 * cos(a * 7));
        const wall = hypot(x, z) - r;
        const d = y > 1.12 ? hypot(x, y - 1.12, z) - 0.8 : wall * 0.85;
        const arm = cap(abs(x), y, z, [0.66, 1.0, 0.1], [1.06, 1.12, 0.26], 0.17, 0.12);
        return floor(smin(d, arm, 0.14), y, 0.14);
      },
      [1.22, 1.96, 1.1],
      [1.2, 0.84],
      [1.9, 0, 0.8],
      [0.8, 0.86],
    ],
    mushroom: () => [
      (x, y, z) => {
        const lid = smax(ell(x, y - 1.0, z, 1.22, 0.9, 1.22), 1.02 - y - 0.12 * hypot(x, z), 0.16);
        const stem = ell(x, y - 0.52, z, 0.76, 0.84, 0.74);
        return floor(smin(lid, stem, 0.1), y, 0.16);
      },
      [1.28, 1.94, 1.28],
      [0.54, 0.72],
      [1.86, 0, 0.86],
      [1.2, 0.86],
    ],
    octopus: () => [
      (x, y, z) => {
        const step = PI / 4;
        const a = atan2(z, x) + step / 2;
        const t = a - step * Math.floor(a / step) - step / 2;
        const l = hypot(x, z);
        const px = l * cos(t);
        const pz = l * sin(t);
        const leg = smin(
          cap(px, y, pz, [0.45, 0.5, 0], [1.1, 0.17, 0], 0.27, 0.17),
          cap(px, y, pz, [1.1, 0.17, 0], [1.42, 0.38, 0], 0.17, 0.09),
          0.1,
        );
        return floor(smin(ell(x, y - 1.12, z, 0.88, 0.82, 0.84), leg, 0.24), y, 0.08);
      },
      [1.56, 1.98, 1.56],
      [1.0, 0.84],
      [1.92, 0, 0.86],
      [1.1, 0.8],
    ],
    star: () => [
      (x, y, z) => puff(star2(x, y - 1.11, 1.3, 0.68, 5) - 0.04, z, 0.42, 0.3),
      [1.3, 2.5, 0.48],
      [1.09, 0.78],
      [2.2, 0, 0.6],
      [1.09, 0.66],
    ],
    heart: () => [
      (x, y, z) => puff(heart2(x / 1.72, (y + 0.02) / 1.66) * 1.6, z, 0.54, 0.4),
      [1.16, 1.9, 0.6],
      [1.0, 0.86],
      [1.52, 0, 0.7],
      [0.94, 0.74],
    ],
    flower: () => [
      (x, y, z) => {
        const py = y - 0.98;
        let d = ell(x, py, z, 0.62, 0.62, 0.44);
        for (let i = 0; i < 5; i++) {
          const a = (i * 2 * PI) / 5;
          const px = x - sin(a) * 0.66;
          const qy = py - cos(a) * 0.66;
          d = smin(d, ell(px, qy, z, 0.46, 0.46, 0.34), 0.12);
        }
        return floor(d, y, 0.1);
      },
      [1.16, 2.14, 0.5],
      [0.98, 0.74],
      [2.04, 0, 0.66],
      [0.98, 0.66],
    ],
    spiky: () => [
      (x, y, z) => {
        const py = y - 0.92;
        let d = hypot(x, py, z) - 0.84;
        const l = hypot(x, py, z);
        if (l < 1.7)
          for (const s of thorns) {
            const t = x * s[0] + py * s[1] + z * s[2];
            if (t < 0.5) continue;
            const side = sqrt(max(0, l * l - t * t));
            d = smin(d, max((side - (1.26 - t) * 0.42) * 0.9, t - 1.24), 0.1);
          }
        return floor(d, y, 0.12);
      },
      [1.28, 2.18, 1.28],
      [0.94, 0.8],
      [1.86, 0, 0.7],
      [0.92, 0.82],
    ],
    skull: () => [
      (x, y, z) => {
        const q = abs(x);
        let d = ell(x, y - 1.14, z + 0.06, 0.94, 0.86, 0.96);
        d = smin(d, box(x, y - 0.36, z - 0.22, 0.52, 0.36, 0.5, 0.16), 0.22);
        d = smax(d, -ell(q - 0.38, y - 1.02, z - 0.84, 0.27, 0.27, 0.36), 0.08);
        d = smax(d, -cap(q, y, z, [0.02, 0.76, 0.88], [0.08, 0.62, 0.9], 0.07, 0.09), 0.05);
        const gap = abs(q - Math.round(q / 0.2) * 0.2) - 0.02;
        return smax(d, -max(gap, abs(y - 0.24) - 0.17, 0.5 - z), 0.04);
      },
      [1, 2.04, 1.08],
      [1.0, 0],
      [1.94, 0, 0.9],
      [1.1, 0.84],
    ],
  };
  const body: ShapeKit['body'] = (kind, wide, tall) => {
    const [d, size, face, hat, core] = (plans[kind] ?? plans.dome)();
    const thin = min(wide, tall);
    const across = min(wide, tall, 1.2);
    return {
      sdf: (x, y, z) => d(x / wide, y / tall, z / wide) * thin,
      lo: [-size[0] * wide, 0, -size[2] * wide],
      hi: [size[0] * wide, size[1] * tall, size[2] * wide],
      face: { y: face[0] * tall, size: face[1] * across },
      hat: { at: [0, hat[0] * tall, hat[1] * wide], size: hat[2] * wide },
      core: { y: core[0] * tall, size: core[1] * thin },
    };
  };

  /* ---------- 切成三角形（每一格一個點，再貼到表面上） ---------- */
  const mesh: ShapeKit['mesh'] = (sdf, lo, hi, detail) => {
    const s = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / detail;
    const org = lo.map((v) => v - s * 1.5);
    const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 4);
    const val = new Float32Array(nx * ny * nz).fill(9);
    /* 先看大塊：離表面很遠的不用一格一格算 */
    const B = 4;
    for (let k = 0; k < nz; k += B)
      for (let j = 0; j < ny; j += B)
        for (let i = 0; i < nx; i += B) {
          const mid = (B - 1) / 2;
          const c = sdf(org[0] + (i + mid) * s, org[1] + (j + mid) * s, org[2] + (k + mid) * s);
          const far = abs(c) > s * B * 1.9;
          for (let c2 = k; c2 < min(nz, k + B); c2++)
            for (let b = j; b < min(ny, j + B); b++)
              for (let a = i; a < min(nx, i + B); a++)
                val[a + nx * (b + ny * c2)] = far
                  ? c
                  : sdf(org[0] + a * s, org[1] + b * s, org[2] + c2 * s);
        }
    const cell = new Int32Array(nx * ny * nz).fill(-1);
    const pos: number[] = [];
    const nor: number[] = [];
    const idx: number[] = [];
    const e = s * 0.35;
    const slope = (p: number[]) => {
      const g = [
        sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]),
        sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]),
        sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e),
      ];
      const l = hypot(g[0], g[1], g[2]) || 1;
      return { n: [g[0] / l, g[1] / l, g[2] / l], k: l / (2 * e) };
    };
    const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          let x = 0;
          let y = 0;
          let z = 0;
          let n = 0;
          let mask = 0;
          for (let c = 0; c < 8; c++)
            if (val[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) mask |= 1 << c;
          if (mask === 0 || mask === 255) continue;
          for (let c = 0; c < 8; c++)
            for (const bit of [1, 2, 4]) {
              const d = c | bit;
              if (d === c || ((mask >> c) & 1) === ((mask >> d) & 1)) continue;
              const a = val[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
              const b = val[at(i + (d & 1), j + ((d >> 1) & 1), k + (d >> 2))];
              const t = a / (a - b);
              x += (c & 1) + (bit === 1 ? t : 0);
              y += ((c >> 1) & 1) + (bit === 2 ? t : 0);
              z += (c >> 2) + (bit === 4 ? t : 0);
              n++;
            }
          const p = [org[0] + (i + x / n) * s, org[1] + (j + y / n) * s, org[2] + (k + z / n) * s];
          let g = slope(p);
          const d = clamp(sdf(p[0], p[1], p[2]) / max(0.4, g.k), -s * 0.5, s * 0.5);
          for (let a = 0; a < 3; a++) p[a] -= g.n[a] * d;
          g = slope(p);
          cell[at(i, j, k)] = pos.length / 3;
          pos.push(p[0], p[1], p[2]);
          nor.push(g.n[0], g.n[1], g.n[2]);
        }
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) idx.push(a, c, b, a, d, c);
      else idx.push(a, b, c, a, c, d);
    };
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const inside = val[at(i, j, k)] < 0;
          if (inside !== val[at(i + 1, j, k)] < 0)
            quad(
              cell[at(i, j - 1, k - 1)],
              cell[at(i, j, k - 1)],
              cell[at(i, j, k)],
              cell[at(i, j - 1, k)],
              !inside,
            );
          if (inside !== val[at(i, j + 1, k)] < 0)
            quad(
              cell[at(i - 1, j, k - 1)],
              cell[at(i - 1, j, k)],
              cell[at(i, j, k)],
              cell[at(i, j, k - 1)],
              !inside,
            );
          if (inside !== val[at(i, j, k + 1)] < 0)
            quad(
              cell[at(i - 1, j - 1, k)],
              cell[at(i, j - 1, k)],
              cell[at(i, j, k)],
              cell[at(i - 1, j, k)],
              !inside,
            );
        }
    return {
      pos: Float32Array.from(pos),
      nor: Float32Array.from(nor),
      idx: Uint32Array.from(idx),
    };
  };

  /* ---------- 小東西：大約在 −1～1 之間 ---------- */
  interface Piece {
    f: Sdf;
    r: V3;
    c?: V3;
    color: string;
    tint?: boolean;
    metal?: number;
    glow?: number;
    n?: number;
  }
  const make = (list: Piece[]): Part[] =>
    list.map(({ f, r, c = [0, 0, 0], color, tint = false, metal = 0, glow = 0, n = 26 }) => ({
      ...mesh(
        f,
        [c[0] - r[0], c[1] - r[1], c[2] - r[2]],
        [c[0] + r[0], c[1] + r[1], c[2] + r[2]],
        n,
      ),
      color,
      tint,
      metal,
      glow,
    }));
  const bone = (x: number, y: number, z: number, a: V3, b: V3, r: number) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = hypot(dx, dy);
    const nx = (-dy / l) * r * 1.1;
    const ny = (dx / l) * r * 1.1;
    let d = cap(x, y, z, a, b, r * 0.72, r * 0.72);
    for (const p of [a, b])
      for (const s of [-1, 1])
        d = smin(d, hypot(x - p[0] - nx * s, y - p[1] - ny * s, z - p[2]) - r * 1.15, r * 0.5);
    return d;
  };
  const skullOf = (x: number, y: number, z: number) => {
    const q = abs(x);
    let d = ell(x, y - 0.2, z, 0.72, 0.68, 0.74);
    d = smin(d, box(x, y + 0.5, z - 0.16, 0.4, 0.3, 0.38, 0.12), 0.16);
    d = smax(d, -ell(q - 0.29, y - 0.1, z - 0.66, 0.21, 0.22, 0.3), 0.05);
    d = smax(d, -cap(q, y, z, [0, -0.12, 0.7], [0.05, -0.22, 0.7], 0.05, 0.07), 0.03);
    const gap = abs(q - Math.round(q / 0.16) * 0.16) - 0.018;
    return smax(d, -max(gap, abs(y + 0.6) - 0.14, 0.36 - z), 0.03);
  };
  const ico: V3[] = [];
  {
    const g = (1 + sqrt(5)) / 2;
    const u = 1 / sqrt(3);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        for (const c of [-1, 1]) ico.push([a * u, b * u, c * u]);
        ico.push([0, (a / g) * u, b * g * u]);
        ico.push([(a / g) * u, b * g * u, 0]);
        ico.push([a * g * u, 0, (b / g) * u]);
      }
  }
  const gemOf = (x: number, y: number, z: number) => {
    let d = max(y - 0.42, -9);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      const p = x * cos(a) + z * sin(a);
      d = max(d, p * 0.74 + (y - 0.42) * 0.67 - 0.42, -y * 0.62 + p * 0.78 - 0.55);
    }
    return d;
  };
  const cores: Partial<Record<CoreKind, () => Part[]>> = {
    glow: () =>
      make([
        {
          f: (x, y, z) => hypot(x, y, z) - 0.5,
          r: [0.52, 0.52, 0.52],
          color: '#ffd76a',
          tint: true,
          glow: 1,
        },
      ]),
    eyeball: () =>
      make([
        { f: (x, y, z) => hypot(x, y, z) - 0.7, r: [0.72, 0.72, 0.72], color: '#fbf6ee', n: 30 },
        {
          f: (x, y, z) => max(hypot(x, y, z) - 0.72, 0.52 - z),
          r: [0.5, 0.5, 0.12],
          c: [0, 0, 0.62],
          color: '#c8402f',
          tint: true,
          n: 30,
        },
        {
          f: (x, y, z) => max(hypot(x, y, z) - 0.745, 0.65 - z),
          r: [0.38, 0.38, 0.07],
          c: [0, 0, 0.7],
          color: '#15090c',
          n: 24,
        },
      ]),
    skull: () =>
      make([{ f: skullOf, r: [0.76, 0.9, 0.78], c: [0, 0.04, 0], color: '#f1e6cd', n: 44 }]),
    bones: () =>
      make([
        {
          f: (x, y, z) => bone(x, y, z, [-0.62, -0.42, 0.1], [0.62, 0.42, 0.1], 0.13),
          r: [0.9, 0.72, 0.3],
          c: [0, 0, 0.1],
          color: '#f1e6cd',
          n: 40,
        },
        {
          f: (x, y, z) => bone(x, y, z, [-0.62, 0.42, -0.14], [0.62, -0.42, -0.14], 0.13),
          r: [0.9, 0.72, 0.3],
          c: [0, 0, -0.14],
          color: '#e6d8ba',
          n: 40,
        },
      ]),
    sword: () =>
      make([
        {
          f: (x, y, z) =>
            max(
              abs(x) * 0.55 + abs(z) * 1.9 - 0.075,
              abs(x) - 0.13,
              abs(x) * 0.8 + y - 0.98,
              -0.42 - y,
            ),
          r: [0.16, 0.74, 0.08],
          c: [0, 0.3, 0],
          color: '#dfe7f2',
          metal: 1,
          n: 60,
        },
        {
          f: (x, y, z) => box(x, y + 0.44 - 0.06 * x * x, z, 0.36, 0.06, 0.08, 0.04),
          r: [0.4, 0.14, 0.12],
          c: [0, -0.42, 0],
          color: '#d9a441',
          tint: true,
          metal: 0.8,
          n: 34,
        },
        {
          f: (x, y, z) => cap(x, y, z, [0, -0.48, 0], [0, -0.82, 0], 0.062, 0.055),
          r: [0.08, 0.26, 0.08],
          c: [0, -0.65, 0],
          color: '#5b3a28',
          n: 28,
        },
        {
          f: (x, y, z) => hypot(x, y + 0.88, z) - 0.095,
          r: [0.1, 0.1, 0.1],
          c: [0, -0.88, 0],
          color: '#d9a441',
          tint: true,
          metal: 0.8,
          n: 12,
        },
      ]),
    key: () =>
      make([
        {
          f: (x, y, z) => {
            let d = torus(x, y - 0.55, z, 0.24, 0.075);
            d = smin(d, cap(x, y, z, [0, 0.28, 0], [0, -0.78, 0], 0.07, 0.07), 0.05);
            d = min(d, box(x - 0.16, y + 0.68, z, 0.16, 0.055, 0.045, 0.02));
            return min(d, box(x - 0.13, y + 0.48, z, 0.13, 0.055, 0.045, 0.02));
          },
          r: [0.34, 0.9, 0.1],
          color: '#e0b04a',
          tint: true,
          metal: 0.9,
          n: 56,
        },
      ]),
    coins: () =>
      make(
        (
          [
            [-0.42, -0.3, 0.1, 0.5],
            [0.36, -0.38, 0.16, -0.4],
            [0.02, 0.02, -0.1, 0.9],
            [-0.3, 0.42, 0.12, -0.7],
            [0.42, 0.34, -0.06, 0.3],
          ] as const
        ).map(([cx, cy, cz, t]) => ({
          f: (x: number, y: number, z: number) => {
            const px = x - cx;
            const py = (y - cy) * cos(t) - (z - cz) * sin(t);
            const pz = (y - cy) * sin(t) + (z - cz) * cos(t);
            const r = hypot(px, py);
            return smax(r - 0.26, abs(pz) - (r > 0.2 ? 0.055 : 0.035), 0.02);
          },
          r: [0.28, 0.28, 0.28] as V3,
          c: [cx, cy, cz] as V3,
          color: '#f0b93a',
          tint: true,
          metal: 0.9,
          n: 24,
        })),
      ),
    gem: () =>
      make([
        {
          f: gemOf,
          r: [0.98, 0.72, 0.98],
          c: [0, -0.18, 0],
          color: '#ff5d7e',
          tint: true,
          metal: 0.45,
          glow: 0.18,
          n: 46,
        },
      ]),
    potion: () =>
      make([
        {
          f: (x, y, z) =>
            smin(hypot(x, y + 0.24, z) - 0.5, tube(x, y - 0.38, z, 0.17, 0.17, 0.24, 0.04), 0.14),
          r: [0.54, 0.7, 0.54],
          c: [0, -0.06, 0],
          color: '#d94b7a',
          tint: true,
          glow: 0.3,
          n: 40,
        },
        {
          f: (x, y, z) => tube(x, y - 0.6, z, 0.22, 0.22, 0.05, 0.03),
          r: [0.24, 0.08, 0.24],
          c: [0, 0.6, 0],
          color: '#eef4f6',
          n: 24,
        },
        {
          f: (x, y, z) => tube(x, y - 0.74, z, 0.13, 0.16, 0.11, 0.03),
          r: [0.18, 0.13, 0.18],
          c: [0, 0.74, 0],
          color: '#a9713f',
          n: 20,
        },
      ]),
    d20: () =>
      make([
        {
          f: (x, y, z) => {
            let d = -9;
            for (const p of ico) d = max(d, x * p[0] + y * p[1] + z * p[2]);
            return d - 0.62;
          },
          r: [0.82, 0.82, 0.82],
          color: '#7a4be0',
          tint: true,
          metal: 0.2,
          n: 44,
        },
      ]),
    ring: () =>
      make([
        {
          f: (x, y, z) => torus(x, y + 0.18, z, 0.46, 0.085),
          r: [0.56, 0.56, 0.1],
          c: [0, -0.18, 0],
          color: '#e9bd55',
          metal: 0.95,
          n: 44,
        },
        {
          f: (x, y, z) => gemOf(x * 3.1, (y - 0.5) * 3.1, z * 3.1) / 3.1,
          r: [0.32, 0.26, 0.32],
          c: [0, 0.46, 0],
          color: '#58c8f2',
          tint: true,
          metal: 0.45,
          glow: 0.2,
          n: 26,
        },
      ]),
    fish: () =>
      make([
        {
          f: (x, y, z) => {
            const fin = max(abs(z) - 0.05, abs(y) - 0.04 - (x - 0.42) * 0.85, 0.42 - x, x - 0.92);
            const top = max(ell(x - 0.02, y - 0.3, z, 0.3, 0.22, 0.045), 0.1 - y);
            return smin(smin(ell(x + 0.14, y, z, 0.64, 0.36, 0.22), fin, 0.08), top, 0.06);
          },
          r: [0.92, 0.58, 0.26],
          color: '#ff8a4a',
          tint: true,
          n: 46,
        },
        {
          f: (x, y, z) => hypot(x + 0.5, y - 0.09, abs(z) - 0.17) - 0.07,
          r: [0.08, 0.08, 0.26],
          c: [-0.5, 0.09, 0],
          color: '#1c1a22',
          n: 22,
        },
      ]),
    star: () =>
      make([
        {
          f: (x, y, z) => puff(star2(x, y, 0.84, 0.4, 5) - 0.03, z, 0.2, 0.14),
          r: [0.86, 0.88, 0.24],
          color: '#ffd34d',
          tint: true,
          glow: 0.35,
          n: 42,
        },
      ]),
    heart: () =>
      make([
        {
          f: (x, y, z) => puff(heart2(x / 1.24, (y + 0.68) / 1.24) * 1.2, z, 0.28, 0.2),
          r: [0.86, 0.84, 0.32],
          c: [0, 0.04, 0],
          color: '#ff4d6d',
          tint: true,
          glow: 0.12,
          n: 40,
        },
      ]),
    berry: () =>
      make([
        {
          f: (x, y, z) => {
            const s = 1 + 0.42 * clamp((0.3 - y) / 1, 0, 1);
            const a = atan2(z, x) * 7 + (Math.round(y * 5) % 2) * PI;
            return (
              ell(x * s, y + 0.06, z * s, 0.56, 0.66, 0.56) * 0.8 +
              0.012 * max(0, cos(a) * cos(y * 5 * PI * 2))
            );
          },
          r: [0.6, 0.72, 0.6],
          c: [0, -0.06, 0],
          color: '#e8303f',
          tint: true,
          n: 40,
        },
        {
          f: (x, y, z) => {
            const a = atan2(z, x);
            const l = hypot(x, z);
            const d = max(l - 0.3 - 0.16 * cos(a * 6), abs(y - 0.56 + l * 0.42) - 0.035) * 0.7;
            return smin(d, cap(x, y, z, [0, 0.52, 0], [0.05, 0.78, 0], 0.04, 0.045), 0.05);
          },
          r: [0.48, 0.24, 0.48],
          c: [0, 0.6, 0],
          color: '#3f9a45',
          n: 36,
        },
      ]),
  };
  const petal =
    (n: number, out: number, r: number, thick: number) => (x: number, y: number, z: number) => {
      let d = 9;
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * PI) / n;
        d = smin(d, ell(x - sin(a) * out, y - cos(a) * out, z, r, r, thick), 0.03);
      }
      return d;
    };
  /** 頭上的東西：y = 0 是頭頂 */
  const hats: Partial<Record<HatKind, () => Part[]>> = {
    crown: () =>
      make([
        {
          f: (x, y, z) => {
            const a = atan2(z, x);
            const wave = abs((((a / (2 * PI)) * 6 + 6) % 1) - 0.5) * 2;
            const r = hypot(x, z) - 0.4 - y * 0.12;
            return max(abs(r) - 0.035, y - 0.2 - wave * 0.26, -0.1 - y) * 0.75;
          },
          r: [0.54, 0.32, 0.54],
          c: [0, 0.18, 0],
          color: '#f2bd3d',
          tint: true,
          metal: 0.9,
          n: 54,
        },
        {
          f: (x, y, z) => {
            const a = (Math.round((atan2(z, x) / (2 * PI)) * 6) * 2 * PI) / 6;
            return hypot(x - cos(a) * 0.485, y - 0.49, z - sin(a) * 0.485) - 0.06;
          },
          r: [0.56, 0.07, 0.56],
          c: [0, 0.49, 0],
          color: '#fff2c4',
          metal: 0.5,
          n: 48,
        },
        {
          f: (x, y, z) => {
            const a = ((Math.round((atan2(z, x) / (2 * PI)) * 6 - 0.5) + 0.5) * 2 * PI) / 6;
            return hypot(x - cos(a) * 0.44, y - 0.06, z - sin(a) * 0.44) - 0.062;
          },
          r: [0.52, 0.08, 0.52],
          c: [0, 0.06, 0],
          color: '#e2395a',
          metal: 0.3,
          n: 48,
        },
      ]),
    witch: () =>
      make([
        {
          f: (x, y, z) => {
            const brim = ell(x, y - 0.02 - 0.05 * sin(x * 3), z, 0.82, 0.055, 0.82);
            const bend = x - 0.16 * max(0, y - 0.5) ** 1.5 * 2;
            const cone = cap(bend, y, z, [0, 0, 0], [0.06, 1.12, 0], 0.42, 0.04);
            return max(smin(brim * 0.6, cone, 0.06), -0.08 - y) * 0.85;
          },
          r: [0.86, 0.66, 0.86],
          c: [0, 0.56, 0],
          color: '#4a2f78',
          tint: true,
          n: 52,
        },
        {
          f: (x, y, z) => max(abs(hypot(x, z) - 0.42 + y * 0.32) - 0.03, abs(y - 0.13) - 0.06),
          r: [0.48, 0.08, 0.48],
          c: [0, 0.13, 0],
          color: '#f0b93a',
          metal: 0.4,
          n: 46,
        },
      ]),
    tophat: () =>
      make([
        {
          f: (x, y, z) =>
            min(
              tube(x, y - 0.36, z, 0.38, 0.43, 0.38, 0.05),
              tube(x, y - 0.01, z, 0.68, 0.68, 0.035, 0.03),
            ),
          r: [0.7, 0.42, 0.7],
          c: [0, 0.36, 0],
          color: '#23222c',
          tint: true,
          n: 48,
        },
        {
          f: (x, y, z) => tube(x, y - 0.13, z, 0.405, 0.415, 0.075, 0.02),
          r: [0.44, 0.1, 0.44],
          c: [0, 0.13, 0],
          color: '#c43a4b',
          n: 40,
        },
      ]),
    ribbon: () =>
      make([
        {
          f: (x, y, z) => {
            const q = abs(x);
            const wing = ell(q - 0.34, y - 0.18 - q * 0.12, z, 0.31, 0.22, 0.12);
            const hole = ell(q - 0.4, y - 0.2 - q * 0.12, z - 0.12, 0.13, 0.09, 0.09);
            const tail = cap(q, y, z, [0.08, 0.1, 0.02], [0.3, -0.16, 0.08], 0.07, 0.1);
            return min(smax(wing, -hole, 0.05), tail, ell(x, y - 0.17, z - 0.03, 0.12, 0.13, 0.12));
          },
          r: [0.7, 0.42, 0.24],
          c: [0, 0.14, 0.02],
          color: '#e8506e',
          tint: true,
          n: 54,
        },
      ]),
    flower: () =>
      make([
        {
          f: (x, y, z) => petal(6, 0.23, 0.17, 0.06)(x, z - 0.02, y - 0.12 - 0.2 * hypot(x, z)),
          r: [0.44, 0.16, 0.44],
          c: [0, 0.16, 0.02],
          color: '#ffffff',
          tint: true,
          n: 48,
        },
        {
          f: (x, y, z) => ell(x, y - 0.17, z - 0.02, 0.13, 0.09, 0.13),
          r: [0.14, 0.1, 0.14],
          c: [0, 0.17, 0.02],
          color: '#f6b92f',
          n: 16,
        },
      ]),
    sprout: () =>
      make([
        {
          f: (x, y, z) => {
            const q = abs(x);
            const leaf = ell(
              (q - 0.34) * 0.9 + (y - 0.52) * 0.42,
              (y - 0.52) * 0.9 - (q - 0.34) * 0.42,
              z,
              0.31,
              0.1,
              0.17,
            );
            return smin(cap(x, y, z, [0, -0.12, 0], [0, 0.4, 0], 0.05, 0.045), leaf, 0.05);
          },
          r: [0.7, 0.46, 0.22],
          c: [0, 0.32, 0],
          color: '#5cb84a',
          tint: true,
          n: 50,
        },
      ]),
    cherry: () =>
      make([
        {
          f: (x, y, z) => smax(hypot(x, y - 0.22, z) - 0.27, 0.05 - hypot(x, y - 0.54, z), 0.08),
          r: [0.3, 0.3, 0.3],
          c: [0, 0.22, 0],
          color: '#d8203a',
          tint: true,
          metal: 0.15,
          n: 28,
        },
        {
          f: (x, y, z) =>
            cap(x - 0.25 * max(0, y - 0.4) ** 1.4, y, z, [0, 0.42, 0], [0, 0.94, 0], 0.024, 0.034),
          r: [0.2, 0.3, 0.06],
          c: [0.12, 0.7, 0],
          color: '#5f7a35',
          n: 34,
        },
      ]),
    cream: () =>
      make([
        {
          f: (x, y, z) => {
            const a = atan2(z, x);
            const r = max(0.02, 0.46 * (1 - (y + 0.04) / 0.72));
            const d = hypot(x, z) - r - 0.05 * sin(a * 6 + y * 9) * clamp(r * 4, 0, 1);
            return smax(d * 0.62, -0.08 - y, 0.05);
          },
          r: [0.56, 0.42, 0.56],
          c: [0, 0.32, 0],
          color: '#fff6e4',
          tint: true,
          n: 48,
        },
      ]),
    candle: () =>
      make([
        {
          f: (x, y, z) =>
            tube(x, y - 0.26, z, 0.09, 0.09, 0.32, 0.03) - 0.012 * sin(atan2(z, x) * 2 + y * 22),
          r: [0.12, 0.36, 0.12],
          c: [0, 0.26, 0],
          color: '#8fd0f5',
          tint: true,
          n: 36,
        },
        {
          f: (x, y, z) =>
            ell(
              x * (1 + max(0, y - 0.76) * 2.4),
              y - 0.78,
              z * (1 + max(0, y - 0.76) * 2.4),
              0.09,
              0.17,
              0.09,
            ),
          r: [0.1, 0.18, 0.1],
          c: [0, 0.78, 0],
          color: '#ffb52e',
          glow: 1.4,
          n: 22,
        },
      ]),
    halo: () =>
      make([
        {
          f: (x, y, z) => torus(x, z, y - 0.42, 0.44, 0.055),
          r: [0.52, 0.08, 0.52],
          c: [0, 0.42, 0],
          color: '#ffe27a',
          tint: true,
          glow: 0.8,
          n: 48,
        },
      ]),
    horns: () =>
      make([
        {
          f: (x, y, z) => {
            const q = abs(x);
            return smin(
              cap(q, y, z, [0.36, -0.18, 0], [0.62, 0.22, 0], 0.16, 0.12),
              cap(q, y, z, [0.62, 0.22, 0], [0.54, 0.64, 0.05], 0.12, 0.02),
              0.06,
            );
          },
          r: [0.8, 0.5, 0.2],
          c: [0, 0.2, 0],
          color: '#3a2430',
          tint: true,
          n: 54,
        },
      ]),
    santa: () =>
      make([
        {
          f: (x, y, z) =>
            smin(
              cap(x, y, z, [0, 0.02, 0], [0.12, 0.5, 0], 0.4, 0.22),
              cap(x, y, z, [0.12, 0.5, 0], [0.52, 0.52, 0.04], 0.21, 0.08),
              0.12,
            ),
          r: [0.62, 0.52, 0.44],
          c: [0.1, 0.34, 0],
          color: '#d42a3a',
          tint: true,
          n: 48,
        },
        {
          f: (x, y, z) => hypot(hypot(x, z) - 0.39, (y - 0.03) * 0.9) - 0.11,
          r: [0.52, 0.14, 0.52],
          c: [0, 0.03, 0],
          color: '#ffffff',
          n: 44,
        },
        {
          f: (x, y, z) => hypot(x - 0.6, y - 0.5, z - 0.05) - 0.14,
          r: [0.15, 0.15, 0.15],
          c: [0.6, 0.5, 0.05],
          color: '#ffffff',
          n: 18,
        },
      ]),
    /* 插在頭上的劍 */
    sword: () =>
      (cores.sword as () => Part[])().map((p) => {
        const pos = p.pos.slice();
        const nor = p.nor.slice();
        const a = 0.24;
        const spin = (v: Float32Array, move: number) => {
          for (let i = 0; i < v.length; i += 3) {
            const x = v[i];
            const y = -v[i + 1];
            v[i] = x * cos(a) - y * sin(a);
            v[i + 1] = x * sin(a) + y * cos(a) + move;
            v[i + 2] = -v[i + 2];
          }
        };
        spin(pos, 0.5);
        spin(nor, 0);
        return { ...p, pos, nor };
      }),
  };
  return {
    body,
    mesh,
    core: (kind) => cores[kind]?.() ?? [],
    hat: (kind) => hats[kind]?.() ?? [],
  };
}
