/** 食物的形狀：冰、奶油、水果、餅乾與點心。每一種給顏色與亂數種子，做出形狀與疊放用的球。 */

import { BoxGeometry, Shape } from 'three';
import {
  ball,
  curve,
  dice,
  type Form,
  fbm,
  join,
  lathe,
  many,
  mix,
  noise,
  type Paint,
  type Part,
  painted,
  put,
  type RGB,
  rgb,
  skin,
  slab,
  spread,
  step,
  TAU,
  times,
  tube,
  type V3,
} from './mold';

export interface Look {
  /** 主要的顏色、第二個顏色 */
  a: RGB;
  b: RGB;
  seed: number;
}
export type Maker = (l: Look) => Form;

export const LEAF = rgb('#5d8f3a');
const LEAF_DARK = rgb('#3d6b2a');
const STEM = rgb('#6d8a3c');
const WOOD = rgb('#e6c894');
const WHITE = rgb('#fffaf2');
const CRUST = rgb('#d79a52');
const COCOA = rgb('#4a2a1c');

export const round = (r: number, y = 0): Form['balls'] => [[0, y, 0, r]];
export const one = (mat: Part['mat'], ...geo: Parameters<typeof join>[0]): Part => ({
  mat,
  geo: join(geo),
});

/* ---------- 冰 ---------- */

/** 挖出來的冰淇淋球：上面是刮過的紋路，下面有一圈裙邊 */
export function scoopSkin(r: number, seed: number, color: Paint) {
  const s = seed * 7.31;
  return ball(r, color, {
    nu: 110,
    nv: 72,
    shape: (d) => {
      const [x, y, z] = d;
      const a = Math.atan2(z, x);
      /* 刮痕：沿著斜斜的一圈圈 */
      const drag = noise((x * 0.5 + y * 0.9) * 13 + s, a * 1.3 + s, z * 2) - 0.5;
      const rough = fbm(x * 4 + s, y * 4, z * 4 + s, 4) - 0.5;
      const pit = Math.max(0, noise(x * 9 + s, y * 9 + s, z * 9) - 0.66) * 0.42;
      let k = 1 + drag * 0.05 + rough * 0.09 - pit;
      /* 裙邊 */
      const low = step(-0.35, -0.62, y);
      const frill = 0.5 + 0.5 * Math.sin(a * 9 + noise(a * 2 + s, 0, s) * 9);
      k += low * (0.05 + frill * 0.09 + (noise(a * 6 + s, y * 7, 1) - 0.5) * 0.16);
      const yy = y < -0.66 ? -0.66 - (y + 0.66) * -0.18 : y;
      return [x * k * r, yy * k * r, z * k * r];
    },
  });
}
export type Swirl = 'plain' | 'chips' | 'ripple' | 'dots';
export const scoop =
  (r: number, swirl: Swirl): Maker =>
  ({ a, b, seed }) => {
    const s = seed * 3.7;
    const base: Paint = (_u, _v, [x, y, z]) => {
      const t = fbm((x / r) * 3 + s, (y / r) * 3, (z / r) * 3, 3);
      const c = times(a, 0.93 + t * 0.14);
      if (swirl !== 'ripple') return c;
      const w = Math.sin((y / r) * 7 + fbm((x / r) * 2 + s, (y / r) * 2, (z / r) * 2 + s, 3) * 12);
      return mix(c, b, step(0.72, 0.93, w));
    };
    const parts: Part[] = [one('ice', scoopSkin(r, seed, base))];
    if (swirl === 'chips' || swirl === 'dots') {
      const g = dice(seed * 31 + 5);
      const chip = swirl === 'chips';
      const spots = spread(chip ? 46 : 150)
        .filter(() => g.next() > 0.25)
        .map((d) => {
          const n: V3 = [d[0] + g.signed() * 0.2, d[1] + g.signed() * 0.2, d[2] + g.signed() * 0.2];
          const l = Math.hypot(...n);
          const u: V3 = [n[0] / l, Math.max(-0.6, n[1] / l), n[2] / l];
          const k = r * (chip ? 0.985 : 0.995);
          return {
            at: [u[0] * k, u[1] * k, u[2] * k] as V3,
            up: chip ? ([u[0] + g.signed() * 0.7, u[1], u[2] + g.signed() * 0.7] as V3) : u,
            scale: g.range(0.7, 1.3),
            spin: g.range(0, 6),
          };
        });
      const bit = chip
        ? painted(new BoxGeometry(0.34, 0.1, 0.24), b)
        : ball(0.05, b, { nu: 6, nv: 4 });
      parts.push(one(chip ? 'choco' : 'plain', many(bit, spots)));
    }
    return { parts, balls: round(r * 0.98) };
  };

/** 沿著往上收的螺旋擠出來的奶油；teeth 是花嘴的齒數 */
export function piped(
  { turns, r, h, thick, teeth, depth, twist = 1.4 }: PipeOptions,
  color: Paint,
  seed: number,
) {
  const g = dice(seed);
  const lean = g.range(0, TAU);
  const start = g.range(0, TAU);
  const path = (t: number): V3 => {
    /* 前面九成繞圈，最後拉起一個尖 */
    const k = Math.min(1, t / 0.93);
    const tip = Math.max(0, (t - 0.93) / 0.07);
    const rr = r * (1 - k ** 1.25) + 0.02;
    const a = start + k * turns * TAU;
    return [
      Math.cos(a) * rr + Math.cos(lean) * tip * 0.18,
      k * h + tip * thick * 1.15,
      Math.sin(a) * rr + Math.sin(lean) * tip * 0.18,
    ];
  };
  return tube(
    path,
    (v) => {
      const k = Math.min(1, v / 0.93);
      const tip = Math.max(0, (v - 0.93) / 0.07);
      const grow = Math.min(1, v / 0.02);
      return thick * (1 - k * 0.42) * (0.55 + 0.45 * grow) * (1 - tip * 0.97);
    },
    color,
    {
      nu: teeth ? teeth * 5 : 26,
      nv: Math.round(turns * 46),
      lobe: (u, v) =>
        teeth
          ? 1 -
            depth * (0.5 - 0.5 * Math.cos(u * teeth * TAU + v * twist * TAU * turns)) ** 0.8 +
            (noise(u * 9, v * 40, seed) - 0.5) * 0.05
          : 1 + (noise(u * 4, v * 26, seed) - 0.5) * 0.07,
    },
  );
}
interface PipeOptions {
  turns: number;
  r: number;
  h: number;
  thick: number;
  teeth: number;
  depth: number;
  twist?: number;
}
const twoTone =
  (a: RGB, b: RGB, soft = 0.1): Paint =>
  (u) => {
    const w = Math.abs(((u * 2) % 1) - 0.5) * 2;
    return mix(a, b, u < 0.5 ? step(0.5 + soft, 0.5 - soft, w) * 0.9 : 0);
  };
export const cream =
  (o: PipeOptions, tall: number, wide: number): Maker =>
  ({ a, b, seed }) => ({
    parts: [
      one(
        'cream',
        put(piped(o, a[0] === b[0] && a[1] === b[1] ? a : twoTone(a, b), seed), [0, -tall / 2, 0]),
      ),
    ],
    balls: [
      [0, -tall / 2 + wide * 0.45, 0, wide],
      [0, tall * 0.12, 0, wide * 0.62],
      [0, tall * 0.42, 0, wide * 0.3],
    ],
  });
/** 玫瑰花嘴：一片片往外翻的奶油 */
export const creamRose: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const list = [ball(0.55, a, { nu: 18, nv: 12 })];
  for (let ring = 0; ring < 4; ring++) {
    const n = 3 + ring * 2;
    for (let i = 0; i < n; i++) {
      const base = (i / n) * TAU + ring * 0.7 + g.signed() * 0.1;
      const rr = 0.32 + ring * 0.36;
      const h = 1.3 - ring * 0.13;
      const wide = TAU / n / 1.35;
      list.push(
        skin(
          14,
          7,
          (u, v) => {
            const ang = base + (u - 0.5) * wide * 2;
            const edge = 1 - Math.abs(u - 0.5) ** 2 * 2.2;
            const flare = rr + v * v * (0.08 + ring * 0.1);
            return [
              Math.cos(ang) * flare,
              -0.35 + v * h * edge + Math.sin(u * 9 + ring) * 0.03 * v,
              Math.sin(ang) * flare,
            ];
          },
          (_u, v) => mix(b, a, step(0.2, 0.95, v)),
          false,
        ),
      );
    }
  }
  return {
    parts: [one('petal', ...list)],
    balls: [[0, 0.2, 0, 0.75], ...ringBalls(5, 0.95, 0.05, 0.55)],
  };
};
export const ringBalls = (n: number, at: number, y: number, r: number): Form['balls'] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    return [Math.cos(a) * at, y, Math.sin(a) * at, r] as const;
  });
/** 湯匙刮出來的橄欖形 */
export const quenelle: Maker = ({ a, seed }) => ({
  parts: [
    one(
      'cream',
      ball(1, a, {
        nu: 60,
        nv: 44,
        shape: ([x, y, z]) => {
          const k = 1 + (noise(y * 9 + seed, x * 2, z * 2) - 0.5) * 0.05;
          const ridge = 1 + 0.16 * step(0.1, 0.9, z) * (1 - y * y);
          return [y * 1.85, x * 0.86 * k * ridge, z * 0.92 * k * ridge];
        },
      }),
    ),
  ],
  balls: [
    [0, 0, 0, 0.85],
    [1, 0, 0, 0.55],
    [-1, 0, 0, 0.55],
  ],
});
export const softServe: Maker = ({ a, b, seed }) =>
  cream({ turns: 4.4, r: 1.75, h: 4.1, thick: 0.86, teeth: 0, depth: 0 }, 5, 2)({ a, b, seed });
export const shaved: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const hill = (x: number, z: number) => 2.6 * Math.exp(-(x * x + z * z) * 0.32);
  const flakes = Array.from({ length: 1500 }, () => {
    const t = g.next();
    const ang = g.range(0, TAU);
    const r = Math.sqrt(t) * 2.35;
    const [x, z] = [Math.cos(ang) * r, Math.sin(ang) * r];
    const y = hill(x, z) - 1.2 + g.signed() * 0.1;
    const wet = step(0.3, 0.62, noise(ang * 1.4 + seed, 1, 1) * 0.6 + (y + 1.2) / 5.2);
    return {
      at: [x, y, z] as V3,
      up: [x * 0.5 + g.signed(), 1, z * 0.5 + g.signed()] as V3,
      scale: g.range(0.5, 1.25),
      spin: g.range(0, 6),
      color: mix(b, a, wet),
    };
  });
  const core = lathe(
    [0, 0.4, 0.8, 1.2, 1.6, 2, 2.3].map((r) => [r, hill(r, 0) - 1.28] as const).reverse(),
    b,
    { nv: 14 },
  );
  return {
    parts: [
      one('ice', core),
      one('ice', many(painted(new BoxGeometry(0.34, 0.05, 0.2), [1, 1, 1]), flakes)),
    ],
    balls: [[0, -0.25, 0, 0.8], [0, 0.7, 0, 0.7], ...ringBalls(6, 1.45, -0.55, 0.5)],
  };
};
export const popsicle: Maker = ({ a, b, seed }) => {
  const s = new Shape();
  s.moveTo(-1, 0);
  s.lineTo(-1, 2.9);
  s.absarc(0, 2.9, 1, Math.PI, 0, true);
  s.lineTo(1, 0);
  s.closePath();
  const body = slab(
    s,
    0.95,
    (_u, _v, [x, y]) => mix(b, a, step(1.4, 2.5, y + noise(x * 2 + seed, y, 0) * 0.7)),
    { bevel: 0.3 },
  );
  const wood = new Shape();
  wood.moveTo(-0.28, 0.4);
  wood.lineTo(-0.28, -1.4);
  wood.absarc(0, -1.4, 0.28, Math.PI, TAU, false);
  wood.lineTo(0.28, 0.4);
  return {
    parts: [one('candy', body), one('baked', slab(wood, 0.16, WOOD, { bevel: 0.04 }))],
    balls: [
      [0, 1.2, 0, 1],
      [0, 2.8, 0, 1],
    ],
    stick: 0.9,
  };
};
/** 有耳朵和臉的冰淇淋球 */
export const animalScoop =
  (kind: 'bear' | 'cat' | 'bunny' | 'ghost'): Maker =>
  ({ a, b, seed }) => {
    const r = 2.15;
    const parts = scoop(r, 'plain')({ a, b, seed }).parts;
    const dark = rgb('#3b241c');
    const face: ReturnType<typeof ball>[] = [];
    const on = (yaw: number, pitch: number, k = 1.0): V3 => [
      Math.sin(yaw) * Math.cos(pitch) * r * k,
      Math.sin(pitch) * r * k,
      Math.cos(yaw) * Math.cos(pitch) * r * k,
    ];
    for (const s of [-1, 1]) {
      const tall = kind === 'ghost' ? 0.36 : 0.2;
      face.push(
        put(
          ball(1, dark, { nu: 14, nv: 10 }),
          on(s * 0.36, 0.12, 0.99),
          [0, s * 20, 0],
          [0.18, tall, 0.1],
        ),
      );
    }
    if (kind === 'ghost')
      face.push(
        put(ball(1, dark, { nu: 14, nv: 10 }), on(0, -0.2, 0.99), [0, 0, 0], [0.2, 0.26, 0.1]),
      );
    else {
      parts.push(
        one(
          'cream',
          put(
            ball(1, mix(a, WHITE, 0.7), { nu: 20, nv: 14 }),
            on(0, -0.14, 0.93),
            [0, 0, 0],
            [0.56, 0.42, 0.34],
          ),
        ),
      );
      face.push(
        put(ball(1, dark, { nu: 12, nv: 8 }), [0, -0.12, r * 1.07], [0, 0, 0], [0.16, 0.11, 0.09]),
      );
    }
    parts.push(one('choco', ...face));
    if (kind !== 'ghost') {
      const ears: ReturnType<typeof ball>[] = [];
      for (const s of [-1, 1]) {
        if (kind === 'bear') {
          ears.push(
            put(ball(0.72, a, { nu: 22, nv: 16 }), [s * 1.45, 1.62, 0.1], [0, 0, 0], [1, 1, 0.6]),
          );
          ears.push(
            put(ball(0.42, b, { nu: 18, nv: 12 }), [s * 1.45, 1.62, 0.38], [0, 0, 0], [1, 1, 0.5]),
          );
        } else if (kind === 'cat')
          for (const [k, c, z] of [
            [1, a, 0],
            [0.62, b, 0.2],
          ] as const)
            ears.push(
              put(
                lathe(
                  [
                    [0.72, 0],
                    [0.62, 0.35],
                    [0.3, 0.98],
                    [0.04, 1.35],
                    [0, 1.38],
                  ],
                  c,
                  { nu: 20, nv: 14 },
                ),
                [s * 1.2, 1.45, 0.1 + z],
                [0, 0, -s * 22],
                [k, k, 0.45 * k],
              ),
            );
        else
          for (const [k, c, z] of [
            [1, a, 0],
            [0.62, b, 0.22],
          ] as const)
            ears.push(
              put(
                ball(1, c, { nu: 20, nv: 18 }),
                [s * 0.85, 2.95, z],
                [-6, 0, -s * 10],
                [0.5 * k, 1.55 * k, 0.3 * k],
              ),
            );
      }
      parts.push(one('cream', ...ears));
    }
    return {
      parts,
      balls:
        kind === 'bunny'
          ? [
              [0, 0, 0, r * 0.98],
              [0.85, 2.9, 0, 0.5],
              [-0.85, 2.9, 0, 0.5],
            ]
          : [[0, 0, 0, r * 0.98]],
    };
  };

/* ---------- 水果 ---------- */

const BERRY: readonly (readonly [number, number])[] = [
  [0, -1.62],
  [0.42, -1.5],
  [0.82, -0.98],
  [1.14, -0.25],
  [1.27, 0.38],
  [1.12, 0.9],
  [0.66, 1.16],
  [0, 1.12],
];
const calyx = (r: number, y: number, n: number, seed: number, size = 1) => {
  const g = dice(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + g.signed() * 0.18;
    const len = (0.95 + g.next() * 0.4) * size;
    const lift = g.range(-0.1, 0.42);
    return skin(
      6,
      8,
      (u, v) => {
        const w = Math.sin(Math.min(1, v * 0.9 + 0.12) * Math.PI) ** 0.8 * 0.24 * size;
        const s = (u - 0.5) * 2 * w;
        const rr = 0.08 + v * len;
        return [
          Math.cos(a) * rr - Math.sin(a) * s,
          y + lift * v * v * 1.6 - v * v * (1 - lift) * 0.4 * (rr / r) + Math.abs(u - 0.5) * 0.12,
          Math.sin(a) * rr + Math.cos(a) * s,
        ];
      },
      (u, v) => mix(LEAF, LEAF_DARK, Math.abs(u - 0.5) * 1.4 + v * 0.2),
      false,
    );
  });
};
export const strawberry: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const wob = (x: number, y: number, z: number) => 1 + (noise(x + seed, y, z) - 0.5) * 0.14;
  const at = (ang: number, v: number): V3 => {
    const [r, y] = curve(BERRY, v) as [number, number];
    const k = wob(Math.cos(ang), y, Math.sin(ang));
    return [Math.cos(ang) * r * k, y, Math.sin(ang) * r * k];
  };
  const seeds: { at: V3; up: V3; scale: number }[] = [];
  for (let row = 0; row < 12; row++) {
    const v = 0.12 + row * 0.066;
    const n = Math.round(3 + (curve(BERRY, v)[0] as number) * 8);
    for (let i = 0; i < n; i++) {
      const ang = ((i + (row % 2) * 0.5) / n) * TAU + g.signed() * 0.05;
      const p = at(ang, v);
      seeds.push({ at: p, up: [p[0], 0.1 - p[1] * -0.25, p[2]], scale: 1 });
    }
  }
  const near = (p: V3) => {
    let d = 9;
    for (const s of seeds)
      d = Math.min(d, Math.hypot(p[0] - s.at[0], p[1] - s.at[1], p[2] - s.at[2]));
    return d;
  };
  const body = skin(
    96,
    64,
    (u, v) => {
      const p = at(u * TAU, v);
      const pit = 1 - 0.085 * step(0.17, 0.03, near(p));
      return [p[0] * pit, p[1], p[2] * pit];
    },
    (_u, v, p) => mix(times(a, 0.82 + 0.3 * step(0.02, 0.2, near(p))), b, step(0.8, 1, v) * 0.75),
  );
  const pip = put(
    ball(1, rgb('#e9b65a'), { nu: 6, nv: 5 }),
    [0, 0, 0],
    [0, 0, 0],
    [0.045, 0.035, 0.075],
  );
  return {
    parts: [
      one('fruit', body),
      one(
        'plain',
        many(
          pip,
          seeds.map((s) => ({ ...s, at: [s.at[0] * 0.97, s.at[1], s.at[2] * 0.97] as V3 })),
        ),
      ),
      one('petal', ...calyx(1.2, 1.12, 9, seed)),
      one(
        'plain',
        tube((t) => [t * 0.12, 1.05 + t * 0.62, t * 0.05], 0.075, STEM, { nu: 8, nv: 6 }),
      ),
    ],
    balls: [
      [0, 0.15, 0, 1.1],
      [0, -0.85, 0, 0.72],
    ],
  };
};
/** 切成一半的水果：正面是切面 */
const halved = (
  points: readonly (readonly [number, number])[],
  outer: Paint,
  cut: (r: number, y: number) => RGB,
  scale = 1,
) => {
  const back = skin(
    40,
    40,
    (u, v) => {
      const [r, y] = curve(points, v) as [number, number];
      const a = Math.PI + u * Math.PI;
      return [
        Math.cos(a) * Math.max(0, r) * scale,
        y * scale,
        Math.sin(a) * Math.max(0, r) * scale * 0.9,
      ];
    },
    outer,
    false,
  );
  const face = skin(
    64,
    56,
    (u, v) => {
      const [r, y] = curve(points, v) as [number, number];
      const x = (0.5 - u) * 2;
      return [x * Math.max(0, r) * scale, y * scale, 0.05 * (1 - x * x) * scale];
    },
    (u, v) => {
      const [r, y] = curve(points, v) as [number, number];
      return cut((0.5 - u) * 2 * Math.max(0, r), y);
    },
    false,
  );
  return { back, face };
};
export const strawberryHalf: Maker = ({ a, b, seed }) => {
  const { back, face } = halved(BERRY, a, (x, y) => {
    const v = (y + 1.62) / 2.78;
    const edge = (curve(BERRY, Math.min(1, v * 0.94 + 0.05))[0] as number) || 0.01;
    const t = Math.abs(x) / edge;
    const vein = 0.5 + 0.5 * Math.sin(y * 13 + Math.abs(x) * 7 + noise(x * 3 + seed, y * 3, 0) * 3);
    const core = Math.hypot(x / 0.3, (y - 0.1) / 0.85);
    let c = mix(mix(b, a, 0.32 + vein * 0.24), a, step(0.62, 0.98, t));
    c = mix(b, c, step(0.72, 1.08, core));
    return c;
  });
  return {
    parts: [one('fruit', back, face), one('petal', ...calyx(1.2, 1.12, 8, seed).slice(0, 8))],
    balls: [
      [0, 0.1, -0.35, 0.95],
      [0, -0.8, -0.25, 0.6],
    ],
  };
};
const cherryBody = (color: RGB, seed: number, r = 1) =>
  ball(
    r,
    (_u, v, p) =>
      times(color, 0.8 + noise(p[0] * 2 + seed, p[1] * 2, p[2] * 2) * 0.4 + (v > 0.97 ? -0.3 : 0)),
    {
      nu: 40,
      nv: 28,
      shape: ([x, y, z]) => {
        const dip = y > 0 ? 1 - 0.26 * Math.exp(-(x * x + z * z) * 14) : 1;
        return [x * r * 1.03, y * r * 0.94 * dip, z * r * 1.03];
      },
    },
  );
export const cherry: Maker = ({ a, seed }) => {
  const g = dice(seed);
  const [bx, bz] = [g.range(0.5, 1), g.signed() * 0.5];
  return {
    parts: [
      one('candy', cherryBody(a, seed)),
      one(
        'plain',
        tube(
          (t) => [bx * t * t, 0.68 + t * 2.3, bz * t * t],
          (v) => 0.045 + (v > 0.94 ? 0.05 : 0),
          STEM,
          {
            nu: 8,
            nv: 18,
          },
        ),
      ),
    ],
    balls: round(0.98),
  };
};
export const cherryPair: Maker = ({ a, seed }) => {
  const top: V3 = [0, 2.6, 0];
  const stalk = (x: number, z: number) =>
    tube(
      (t) => [
        x * (1 - t) + top[0] * t,
        0.68 + (top[1] - 0.68) * t + Math.sin(t * Math.PI) * 0.18,
        z * (1 - t),
      ],
      (v) => 0.045 + (v > 0.95 ? 0.05 : 0),
      STEM,
      { nu: 8, nv: 18 },
    );
  return {
    parts: [
      one(
        'candy',
        put(cherryBody(a, seed), [-0.98, 0, 0]),
        put(cherryBody(times(a, 0.88), seed + 3), [0.98, -0.1, 0.2]),
      ),
      one('plain', stalk(-0.98, 0), stalk(0.98, 0.2)),
    ],
    balls: [
      [-0.98, 0, 0, 0.96],
      [0.98, -0.1, 0.2, 0.96],
    ],
  };
};
const blueSkin = (a: RGB, b: RGB, seed: number, r: number) =>
  ball(
    r,
    (_u, _v, [x, y, z]) => {
      const q = Math.hypot(x, z) / r;
      if (y > 0 && q < 0.24) return times(a, 0.35);
      return mix(a, b, 0.25 + fbm((x / r) * 2 + seed, (y / r) * 2, (z / r) * 2) * 0.55);
    },
    {
      nu: 40,
      nv: 28,
      shape: ([x, y, z]) => {
        const q = Math.hypot(x, z);
        const ang = Math.atan2(z, x);
        const crown =
          y > 0 ? 0.13 * Math.exp(-((q - 0.33) ** 2) * 160) * (0.6 + 0.4 * Math.cos(ang * 5)) : 0;
        const pit = y > 0 ? 0.2 * step(0.32, 0.12, q) : 0;
        return [x * r, y * r * 0.88 + (crown - pit) * r, z * r];
      },
    },
  );
export const blueberry: Maker = ({ a, b, seed }) => ({
  parts: [one('fruit', blueSkin(a, b, seed, 0.72))],
  balls: round(0.68),
});
export const berries: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const at: V3[] = [
    [0, -0.1, 0.55],
    [-0.72, -0.15, -0.25],
    [0.74, -0.15, -0.2],
    [0.05, 0.86, 0],
  ];
  return {
    parts: [
      one(
        'fruit',
        ...at.map((p, i) =>
          put(blueSkin(a, b, seed + i, 0.7), p, [
            g.range(-60, 60),
            g.range(0, 360),
            g.range(-50, 50),
          ]),
        ),
      ),
    ],
    balls: at.map((p) => [...p, 0.66] as const),
  };
};
const drupes =
  (n: number, r: number, tall: number, leaf: boolean): Maker =>
  ({ a, b, seed }) => {
    const g = dice(seed);
    const spots = spread(n).map((d) => {
      const k = 1 - Math.max(0, -d[1]) * 0.16;
      const at: V3 = [d[0] * r * k, d[1] * tall, d[2] * r * k];
      return {
        at,
        up: [d[0], d[1], d[2]] as V3,
        scale: g.range(0.9, 1.12),
        color: mix(a, b, g.next() * 0.5) as RGB,
      };
    });
    const bead = ball(0.33, [1, 1, 1], { nu: 14, nv: 10 });
    const parts: Part[] = [
      one('candy', many(bead, spots)),
      one(
        'fruit',
        put(ball(1, times(a, 0.5), { nu: 16, nv: 12 }), [0, 0, 0], [0, 0, 0], [r, tall, r]),
      ),
    ];
    if (leaf) parts.push(one('petal', ...calyx(0.9, tall + 0.22, 6, seed, 0.7)));
    return { parts, balls: round(Math.min(r, tall) + 0.2) };
  };
export const raspberry = drupes(62, 0.72, 0.78, false);
export const blackberry = drupes(58, 0.74, 0.92, true);
export const currant: Maker = ({ a, seed }) => {
  const g = dice(seed);
  const stem = (t: number): V3 => [0.5 * Math.sin(t * 2.2), 2 - t * 3.6, 0.25 * t];
  const list: ReturnType<typeof ball>[] = [];
  const twigs: ReturnType<typeof ball>[] = [];
  for (let i = 0; i < 13; i++) {
    const t = 0.16 + (i / 13) * 0.84;
    const p = stem(t);
    const ang = i * 2.4;
    const q: V3 = [p[0] + Math.cos(ang) * 0.5, p[1] - 0.2, p[2] + Math.sin(ang) * 0.45];
    const r = 0.36 - t * 0.09 + g.signed() * 0.02;
    list.push(put(ball(r, a, { nu: 20, nv: 14 }), q));
    list.push(put(ball(0.05, times(COCOA, 1), { nu: 6, nv: 4 }), [q[0], q[1] - r, q[2]]));
    twigs.push(
      tube(
        (k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k],
        0.025,
        STEM,
        { nu: 5, nv: 2 },
      ),
    );
  }
  twigs.push(tube(stem, 0.045, STEM, { nu: 6, nv: 16 }));
  return {
    parts: [one('candy', ...list), one('plain', ...twigs)],
    balls: [
      [0.3, 1, 0, 0.6],
      [0.45, 0, 0.1, 0.6],
      [0.2, -1, 0.2, 0.5],
    ],
  };
};
export const grape: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'candy',
      put(
        ball(
          1,
          (_u, v, p) =>
            mix(a, b, step(0.6, 1, v) * 0.5 + noise(p[0] * 3 + seed, p[1] * 3, 0) * 0.25),
          {
            nu: 32,
            nv: 24,
          },
        ),
        [0, 0, 0],
        [0, 0, 0],
        [0.88, 1.04, 0.88],
      ),
    ),
    one(
      'plain',
      tube((t) => [0, 0.98 + t * 0.2, 0], 0.07, STEM, { nu: 6, nv: 2 }),
    ),
  ],
  balls: round(0.9),
});
/** 圓片：切面的顏色由（離中心多遠 0～1、角度）決定 */
const disk = (
  r: number,
  thick: number,
  face: (q: number, a: number) => RGB,
  rim: Paint,
  part: [number, number] = [0, TAU],
  bump: (q: number, a: number) => number = () => 0,
) => {
  const full = part[1] - part[0] >= TAU - 0.01;
  const nu = Math.max(24, Math.round((96 * (part[1] - part[0])) / TAU));
  const ang = (u: number) => part[0] + u * (part[1] - part[0]);
  const side = (s: number) =>
    skin(
      nu,
      24,
      (u, v) => {
        const q = s > 0 ? v : 1 - v;
        const a = ang(u);
        const e = step(1, 0.9, q) * 0.06 - 0.06 + bump(q, a);
        return [Math.cos(a) * q * r, Math.sin(a) * q * r, s * (thick / 2 + e)];
      },
      (u, v) => face(s > 0 ? v : 1 - v, ang(u)),
      full,
    );
  const list = [
    side(1),
    side(-1),
    skin(
      nu,
      4,
      (u, v) => {
        const a = ang(u);
        const k = 1 + Math.sin(v * Math.PI) * 0.025;
        return [Math.cos(a) * r * k, Math.sin(a) * r * k, (0.5 - v) * (thick - 0.12)];
      },
      rim,
      full,
    ),
  ];
  if (!full)
    for (const [i, a] of part.entries())
      list.push(
        skin(
          12,
          2,
          (u, v) => {
            const q = i ? 1 - u : u;
            return [Math.cos(a) * q * r, Math.sin(a) * q * r, (0.5 - v) * thick];
          },
          (u) => face(i ? 1 - u : u, a),
          false,
        ),
      );
  return join(list);
};
const citrusFace =
  (a: RGB, b: RGB, seed: number, n = 10) =>
  (q: number, ang: number): RGB => {
    const pith = rgb('#fff4d8');
    if (q > 0.93) return b;
    if (q > 0.86) return mix(pith, b, step(0.88, 0.93, q));
    const t = ((ang / TAU) * n + 100) % 1;
    const wall = Math.min(t, 1 - t) * q * (TAU / n);
    const seg = step(0.012, 0.05, wall) * step(0.07, 0.13, q) * step(0.86, 0.81, q);
    const cellx = noise(q * 13 + seed, ang * 7 * (0.4 + q), seed);
    return mix(pith, times(a, 0.82 + cellx * 0.42), seg);
  };
export const citrus =
  (r: number, part: [number, number] = [0, TAU]): Maker =>
  ({ a, b, seed }) => ({
    parts: [
      one(
        'candy',
        disk(r, 0.42, citrusFace(a, b, seed), b, part, (q, ang) =>
          q < 0.84 && q > 0.1 ? (noise(q * 14, ang * 9 * q, seed) - 0.5) * 0.05 : 0,
        ),
      ),
    ],
    balls:
      part[1] - part[0] >= TAU - 0.01
        ? [
            [0, 0, 0, 0.42],
            ...Array.from({ length: 8 }, (_, i) => {
              const g = (i / 8) * TAU;
              return [Math.cos(g) * (r - 0.35), Math.sin(g) * (r - 0.35), 0, 0.35] as const;
            }),
          ]
        : [
            [0, r * 0.4, 0, 0.4],
            [r * 0.65, r * 0.25, 0, 0.35],
            [-r * 0.65, r * 0.25, 0, 0.35],
          ],
  });
export const kiwi: Maker = ({ a, b, seed }) => {
  const seedAt = (q: number, ang: number) => {
    const t = ((ang / TAU) * 26 + 100) % 1;
    const w = Math.abs(t - 0.5) * q * (TAU / 26);
    const wob = noise(Math.floor((ang / TAU) * 26 + 100) * 3.1, 0, seed) * 0.12;
    return step(0.045, 0.02, w) * step(0.05, 0.03, Math.abs(q - 0.36 - wob));
  };
  return {
    parts: [
      one(
        'fruit',
        disk(
          1.75,
          0.55,
          (q, ang) => {
            const ray = noise(ang * 14, q * 2, seed);
            let c = mix(rgb('#f4f3d2'), a, step(0.16, 0.42, q + ray * 0.12));
            c = mix(c, times(a, 0.72), step(0.55, 0.95, q) * 0.7);
            c = mix(c, [0.012, 0.01, 0.012], seedAt(q, ang));
            return q > 0.96 ? b : c;
          },
          b,
        ),
      ),
    ],
    balls: citrus(1.75)({ a, b, seed }).balls,
  };
};
export const banana: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'fruit',
      disk(
        1.2,
        0.62,
        (q, ang) => {
          const t = ((ang / TAU) * 3 + 100) % 1;
          const y = step(0.1, 0.02, Math.abs(t - 0.5) * q);
          const dots =
            step(0.16, 0.12, Math.abs(q - 0.26)) * step(0.62, 0.72, noise(ang * 4, q * 9, seed));
          return mix(
            mix(a, times(a, 0.86), step(0.42, 0.5, q)),
            b,
            Math.max(y * step(0.55, 0.2, q) * 0.5, dots),
          );
        },
        times(a, 0.95),
      ),
    ),
  ],
  balls: citrus(1.2)({ a, b, seed }).balls.map(([x, y, z]) => [x, y, z, 0.3] as const),
});
/** 月牙形的切片（桃子、芒果、橘瓣、蘋果） */
export const wedge =
  (skinTint: number, rough = 0): Maker =>
  ({ a, b, seed }) => ({
    parts: [
      one(
        'fruit',
        skin(
          36,
          40,
          (u, v) => {
            const ang = (v - 0.5) * 2.7;
            const thin = Math.cos((v - 0.5) * Math.PI) ** 0.6;
            const c = u * TAU;
            /* 切面是水滴形：外側圓、內側尖 */
            const out = Math.cos(c);
            const w = Math.sin(c) * 0.62 * (out > 0 ? 1 : 1 + out * 0.75) * thin;
            const d = 1.35 + out * 0.62 * thin + (noise(u * 9, v * 14, seed) - 0.5) * rough;
            return [Math.sin(ang) * d, 0.5 - Math.cos(ang) * d * 0.92 + 0.6, w];
          },
          (u, v, p) => {
            const out = Math.cos(u * TAU);
            const g = noise(p[0] * 2.4 + seed, p[1] * 7, p[2] * 3);
            return mix(
              times(a, 0.9 + g * 0.2),
              b,
              step(0.35, 0.8, out) * skinTint +
                step(-0.6, -1, out) * 0.3 * step(0.2, 0.5, v) * step(0.8, 0.5, v) * skinTint,
            );
          },
        ),
      ),
    ],
    balls: [
      [0, -0.25, 0, 0.55],
      [0.95, 0.1, 0, 0.45],
      [-0.95, 0.1, 0, 0.45],
    ],
  });
export const melonBall: Maker = ({ a, seed }) => ({
  parts: [
    one(
      'fruit',
      ball(
        0.95,
        (_u, _v, p) => times(a, 0.88 + noise(p[0] * 6 + seed, p[1] * 6, p[2] * 6) * 0.22),
        {
          shape: ([x, y, z]) => {
            const k = 0.95 * (1 + (noise(x * 3 + seed, y * 3, z * 3) - 0.5) * 0.06);
            return [x * k, Math.min(y, 0.82) * k, z * k];
          },
        },
      ),
    ),
  ],
  balls: round(0.9),
});
export const melonWedge: Maker = ({ a, b, seed }) => {
  const s = new Shape();
  s.moveTo(0, -1.7);
  s.lineTo(1.35, 1.05);
  s.quadraticCurveTo(0, 1.75, -1.35, 1.05);
  s.closePath();
  const pips: V3[] = [
    [-0.45, 0.45, 0],
    [0.4, 0.5, 0],
    [0, 0.05, 0],
    [-0.2, -0.55, 0],
    [0.22, -0.4, 0],
  ];
  const pip = put(ball(1, COCOA, { nu: 8, nv: 6 }), [0, 0, 0], [0, 0, 0], [0.09, 0.15, 0.05]);
  const rim = (x: number) => 1.05 + 0.35 * (1 - (x / 1.35) ** 2);
  const grid = slab(s, 0.7, a, { bevel: 0.05, curveSegments: 16 });
  grid.dispose();
  /* 用格點畫，顏色才分得出果肉、白邊和皮 */
  const face = (z: number) =>
    skin(
      24,
      36,
      (u, v) => {
        const y0 = -1.7;
        const half = 1.35 * v;
        const x = (u - 0.5) * 2 * half * (z > 0 ? 1 : -1);
        const top = rim(x);
        return [x, y0 + (top - y0) * v, z];
      },
      (u, v) => {
        const g = noise(u * 8 + seed, v * 14, z);
        const c = mix(times(a, 0.86 + g * 0.26), rgb('#f6f7dc'), step(0.86, 0.9, v));
        return mix(c, b, step(0.93, 0.96, v));
      },
      false,
    );
  const edge = (side: number) =>
    skin(
      2,
      36,
      (u, v) => [side * 1.35 * v, -1.7 + (1.05 + 1.7) * v, side * (0.5 - u) * 0.7],
      (_u, v) => mix(mix(a, rgb('#f6f7dc'), step(0.86, 0.9, v)), b, step(0.93, 0.96, v)),
      false,
    );
  const top = skin(
    24,
    3,
    (u, v) => {
      const x = (u - 0.5) * 2.7;
      return [x, rim(x) + Math.sin(v * Math.PI) * 0.03, (0.5 - v) * 0.7];
    },
    (u) => times(b, noise(u * 22, 0, seed) > 0.5 ? 0.5 : 1),
    false,
  );
  return {
    parts: [
      one('fruit', face(0.35), face(-0.35), edge(1), edge(-1), top),
      one(
        'choco',
        many(
          pip,
          pips.flatMap((p) =>
            [0.34, -0.34].map((z) => ({
              at: [p[0], p[1], z] as V3,
              up: [0, 1, 0.0001] as V3,
              scale: 1,
            })),
          ),
        ),
      ),
    ],
    balls: [
      [0, 0.6, 0, 0.6],
      [0.8, 0.8, 0, 0.45],
      [-0.8, 0.8, 0, 0.45],
      [0, -0.6, 0, 0.5],
      [0, -1.3, 0, 0.3],
    ],
  };
};
const FIG: readonly (readonly [number, number])[] = [
  [0, -1.25],
  [0.75, -1.15],
  [1.25, -0.55],
  [1.2, 0.15],
  [0.75, 0.8],
  [0.32, 1.35],
  [0.16, 1.7],
  [0, 1.72],
];
export const fig: Maker = ({ a, b, seed }) => {
  const { back, face } = halved(
    FIG,
    (_u, v, p) => mix(a, LEAF, step(0.55, 1, v) * 0.6 + noise(p[0] * 9, p[1] * 2, seed) * 0.2),
    (x, y) => {
      const v = (y + 1.25) / 2.97;
      const edge = (curve(FIG, Math.min(1, v * 0.92 + 0.06))[0] as number) || 0.01;
      const q = Math.hypot(x / 0.92, (y + 0.28) / 0.98);
      const grain = noise(x * 13 + seed, y * 13, 2);
      let c = mix(times(b, 0.55 + grain * 0.9), rgb('#f3e2c4'), step(0.7, 0.98, q + grain * 0.16));
      c = mix(c, a, step(0.9, 1, Math.abs(x) / edge));
      return mix(
        c,
        rgb('#f7d9a5'),
        step(0.8, 0.86, noise(x * 21 + seed, y * 21, 7)) * step(0.85, 0.6, q),
      );
    },
  );
  return {
    parts: [one('fruit', back, face)],
    balls: [
      [0, -0.2, -0.4, 1],
      [0, 0.9, -0.2, 0.4],
    ],
  };
};
/** 兔子蘋果：皮切成兩隻耳朵 */
export const appleBunny: Maker = ({ a, b, seed }) => {
  const at = (u: number, v: number, out = 0): V3 => {
    const ang = (v - 0.5) * 2.5;
    const w = (u - 0.5) * 1.15;
    const thin = Math.cos((v - 0.5) * 2.6) ** 0.5;
    const r = 1.5 + out;
    return [
      Math.sin(ang) * r,
      Math.cos(ang) * r * Math.cos(w * 0.9) * 0.8 - 0.75,
      Math.sin(w) * r * thin * 0.86,
    ];
  };
  const flesh = skin(20, 24, (u, v) => at(u, v), a, false);
  const under = [0, 1].map((e) =>
    skin(
      8,
      24,
      (u, v) => {
        const p = at(e, v);
        const k = e ? u : 1 - u;
        return [p[0] * (1 - k * 0.55), p[1] * (1 - k) + -0.75 * k, p[2] * (1 - k)];
      },
      (u, v) => mix(a, times(a, 0.9), noise(u * 5 + seed, v * 9, e)),
      false,
    ),
  );
  /* 皮：前半連著，後半分成兩隻翹起來的耳朵 */
  const coat = [-1, 1].map((s) =>
    skin(
      8,
      22,
      (u, v) => {
        const t = Math.min(1, v * 1.02);
        const split = step(0.32, 1, t);
        const mid = s * (0.012 + split * 0.2);
        const half = 0.5 - 0.02;
        const x =
          0.5 +
          (s > 0
            ? mid + u * (half - mid - split * 0.12)
            : mid * 1 - (1 - u) * (half + mid - split * 0.12));
        const lift = split * split * 0.52;
        return at(x, 0.04 + t * 0.86, 0.045 + lift);
      },
      b,
      false,
    ),
  );
  const eye = ball(0.09, COCOA, { nu: 8, nv: 6 });
  const eyes = many(
    eye,
    [-1, 1].map((s) => {
      const p = at(0.5 + s * 0.24, 0.17, 0.07);
      return { at: p, up: [0, 1, 0] as V3, scale: 1 };
    }),
  );
  return {
    parts: [
      one('fruit', put(join([flesh, ...under]), [0, 0, 0])),
      one('petal', ...coat),
      one('choco', eyes),
    ],
    balls: [
      [0, -0.3, 0, 0.65],
      [0.75, -0.35, 0, 0.45],
      [-0.75, -0.35, 0, 0.45],
    ],
  };
};

/* ---------- 餅乾與點心 ---------- */

export const bake =
  (c: RGB, seed: number): Paint =>
  (_u, _v, [x, y, z]) => {
    const g = fbm(x * 1.7 + seed, y * 1.7, z * 1.7 + seed, 3);
    return mix(times(c, 0.72), times(c, 1.18), g);
  };
export const macaron: Maker = ({ a, b, seed }) => {
  const shell = (s: number) => {
    const g = lathe(
      [
        [0, 0.72],
        [0.85, 0.66],
        [1.35, 0.42],
        [1.5, 0.12],
        [1.46, 0.02],
      ],
      a,
      { nu: 72, nv: 20 },
    );
    const foot = skin(
      90,
      8,
      (u, v) => {
        const ang = u * TAU;
        const k =
          1.42 + (0.12 + 0.12 * noise(ang * 14 + seed, v * 5, s)) * Math.sin(v * Math.PI) ** 0.6;
        return [Math.cos(ang) * k, 0.04 - v * 0.26, Math.sin(ang) * k];
      },
      (u, v) => times(a, 0.82 + 0.24 * noise(u * 80, v * 6, seed)),
    );
    /* 由上往下轉出來的面是反的，翻過來 */
    for (const x of [g, foot]) {
      const i = x.index;
      if (i)
        for (let k = 0; k < i.count; k += 3) {
          const t = i.getX(k);
          i.setX(k, i.getX(k + 1));
          i.setX(k + 1, t);
        }
      x.computeVertexNormals();
    }
    return put(join([g, foot]), [0, s * 0.3, 0], [s > 0 ? 0 : 180, 0, 0]);
  };
  const filling = lathe(
    [
      [0, -0.2],
      [1.2, -0.2],
      [1.38, 0],
      [1.2, 0.2],
      [0, 0.2],
    ],
    b,
    { nu: 40, nv: 12 },
  );
  return {
    parts: [one('plain', shell(1), shell(-1)), one('cream', filling)],
    balls: [[0, 0, 0, 0.95], ...ringBalls(8, 0.85, 0, 0.62)],
  };
};
export const cookie: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const top = (r: number, ang: number) =>
    0.24 +
    0.16 * (1 - (r / 1.6) ** 2) +
    (fbm(Math.cos(ang) * r * 1.6 + seed, 0, Math.sin(ang) * r * 1.6, 3) - 0.5) * 0.3;
  const edge = (ang: number) =>
    1.6 + (noise(Math.cos(ang) * 2 + seed, Math.sin(ang) * 2, 0) - 0.5) * 0.26;
  const body = skin(
    64,
    22,
    (u, v) => {
      const ang = u * TAU;
      const e = edge(ang);
      if (v > 0.5) {
        const q = 1 - (v - 0.5) * 2;
        return [
          Math.cos(ang) * e * q,
          top(q * 1.6, ang) * (1 - q ** 8 * 0.6),
          Math.sin(ang) * e * q,
        ];
      }
      const q = v * 2;
      return [Math.cos(ang) * e * q, -0.24 + q ** 6 * 0.2, Math.sin(ang) * e * q];
    },
    bake(a, seed),
  );
  const chips = Array.from({ length: 13 }, (_, i) => {
    const ang = i * 2.4 + g.signed() * 0.3;
    const r = Math.sqrt((i + 0.6) / 13) * 1.38;
    return {
      at: [Math.cos(ang) * r, top(r, ang) + 0.04, Math.sin(ang) * r] as V3,
      up: [g.signed() * 0.4, 1, g.signed() * 0.4] as V3,
      scale: g.range(0.75, 1.3),
    };
  });
  const chip = lathe(
    [
      [0.2, -0.08],
      [0.21, 0],
      [0.12, 0.12],
      [0, 0.2],
    ],
    b,
    { nu: 12, nv: 6 },
  );
  return {
    parts: [one('baked', put(join([body]), [0, 0, 0])), one('choco', many(chip, chips))],
    balls: [[0, 0, 0, 0.36], ...ringBalls(9, 1.25, 0, 0.34)],
  };
};
export const sandwich: Maker = ({ a, b, seed }) => {
  const disc = (s: number) =>
    skin(
      96,
      30,
      (u, v) => {
        const ang = u * TAU;
        const wave = 1.5 + 0.035 * Math.cos(ang * 32);
        if (v < 0.12)
          return [Math.cos(ang) * wave * (v / 0.12), 0.16, Math.sin(ang) * wave * (v / 0.12)].map(
            (x, i) => (i === 1 ? -0.14 : x),
          ) as unknown as V3;
        const q = 1 - (v - 0.12) / 0.88;
        const carve =
          q < 0.86 && q > 0.8
            ? -0.05
            : q < 0.76
              ? 0.045 * step(0.5, 0.8, Math.abs(Math.sin(ang * 4)) * Math.sin(q * 9))
              : 0;
        return [Math.cos(ang) * wave * q, 0.14 + carve - q ** 14 * 0.08, Math.sin(ang) * wave * q];
      },
      bake(a, seed + s),
    );
  return {
    parts: [
      one('baked', put(disc(1), [0, 0.3, 0]), put(disc(2), [0, -0.3, 0], [180, 0, 0])),
      one(
        'cream',
        lathe(
          [
            [0, -0.18],
            [1.34, -0.18],
            [1.4, 0],
            [1.34, 0.18],
            [0, 0.18],
          ],
          b,
          { nu: 48, nv: 14 },
        ),
      ),
    ],
    balls: [[0, 0, 0, 0.5], ...ringBalls(8, 1.02, 0, 0.46)],
  };
};
/** 捲心酥：斜斜的條紋 */
export const wafer: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'baked',
      tube(
        (t) => [0, t * 7.4, 0],
        (v) => 0.42 + 0.012 * Math.sin(v * 90),
        (u, v) => {
          const w = (u + v * 7) % 1;
          return mix(
            times(a, 0.9 + noise(u * 5, v * 30, seed) * 0.2),
            b,
            step(0.5, 0.56, w) * step(0.86, 0.8, w),
          );
        },
        { nu: 36, nv: 90 },
      ),
    ),
    one(
      'choco',
      put(
        lathe(
          [
            [0, 0],
            [0.27, 0],
            [0.27, 0.02],
            [0, 0.02],
          ],
          times(b, 0.4),
          { nu: 20, sharp: true },
        ),
        [0, 7.4, 0],
      ),
    ),
  ],
  balls: [2.5, 4, 5.5, 7].map((y) => [0, y, 0, 0.42] as const),
  stick: 2.4,
});
export const pocky: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'baked',
      tube((t) => [0, t * 1.9, 0], 0.17, bake(b, seed), { nu: 14, nv: 12 }),
    ),
    one(
      'choco',
      tube(
        (t) => [0, 1.8 + t * 6.2, 0],
        (v) => 0.23 * (0.93 + 0.1 * noise(v * 12, seed, 0)) * (v > 0.98 ? 0.7 : 1),
        a,
        { nu: 18, nv: 60 },
      ),
    ),
  ],
  balls: [2.5, 4, 5.5, 7].map((y) => [0, y, 0, 0.24] as const),
  stick: 2.3,
});
/** 甜筒：倒過來像帽子 */
export const cone: Maker = ({ a, seed }) => {
  const h = 4.6;
  const body = skin(
    72,
    60,
    (u, v) => {
      const ang = u * TAU;
      const r = 1.45 * (1 - v) + 0.08;
      const g1 = Math.abs(((((u * 11 + v * 5) % 1) + 1) % 1) - 0.5);
      const g2 = Math.abs(((((u * 11 - v * 5) % 1) + 1) % 1) - 0.5);
      const ridge = 0.075 * step(0.36, 0.5, Math.max(g1, g2));
      return [Math.cos(ang) * (r + ridge), v * h - h * 0.3, Math.sin(ang) * (r + ridge)];
    },
    bake(a, seed),
  );
  const tip = put(ball(0.09, times(a, 0.8), { nu: 14, nv: 8 }), [0, h * 0.7, 0]);
  const rim = tube(
    (t) => [Math.cos(t * TAU) * 1.52, -h * 0.3, Math.sin(t * TAU) * 1.52],
    0.12,
    times(a, 0.85),
    { nu: 8, nv: 48, closed: true },
  );
  return {
    parts: [one('baked', body, tip, rim)],
    balls: [
      [0, -0.7, 0, 1.2],
      [0, 0.7, 0, 0.8],
      [0, 2, 0, 0.45],
      [0, 3, 0, 0.2],
    ],
  };
};
export const waffle: Maker = ({ a, seed }) => {
  const s = 1.5;
  const h = (x: number, y: number) => {
    const g = (t: number) => Math.abs((((((t / s) * 2 + 0.5) % 1) + 1) % 1) - 0.5);
    return 0.34 - 0.2 * step(0.2, 0.32, Math.max(0, 0.5 - Math.max(0.5 - g(x), 0.5 - g(y))));
  };
  const face = (z: number) =>
    skin(
      48,
      48,
      (u, v) => {
        const [x, y] = [(u - 0.5) * 2 * s * (z > 0 ? 1 : -1), (v - 0.5) * 2 * s];
        const edge = Math.min(1, (1 - Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2) * 14);
        return [x, y, z * h(x, y) * (0.55 + 0.45 * edge)];
      },
      bake(a, seed),
      false,
    );
  const rim = tube(
    (t) => {
      const k = (t * 4) % 1;
      const side = Math.floor(t * 4) % 4;
      const [x, y] = (
        [
          [-1 + 2 * k, -1],
          [1, -1 + 2 * k],
          [1 - 2 * k, 1],
          [-1, 1 - 2 * k],
        ] as const
      )[side] as readonly [number, number];
      return [x * s, y * s, 0];
    },
    0.22,
    times(a, 0.92),
    { nu: 10, nv: 64, closed: true },
  );
  return {
    parts: [one('baked', face(1), face(-1), rim)],
    balls: [
      [0, 0, 0, 0.36],
      ...[-1, 1].flatMap((x) => [-1, 1].map((y) => [x * 1.15, y * 1.15, 0, 0.36] as const)),
    ],
  };
};
export const pretzel: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const path = (t: number): V3 => {
    const k = t * 2 - 1;
    const pts = [
      [-0.75, -1.05, 0.12],
      [-0.1, -0.2, 0.14],
      [0.55, 0.35, -0.12],
      [1.45, 0.55, 0],
      [1.35, -0.65, 0],
      [0, -1.25, 0],
    ];
    const s = k < 0 ? 1 : -1;
    const p = curve(pts, k < 0 ? 1 + k : 1 - k) as [number, number, number];
    return [p[0] * s, -p[1], p[2] * s];
  };
  const salt = Array.from({ length: 34 }, () => {
    const p = path(g.range(0.04, 0.96));
    return {
      at: [p[0] + g.signed() * 0.12, p[1] + g.signed() * 0.12, p[2] + 0.23] as V3,
      up: [g.signed(), g.signed(), 1] as V3,
      scale: g.range(0.7, 1.2),
      spin: g.range(0, 3),
    };
  });
  return {
    parts: [
      one(
        'choco',
        tube(path, (v) => 0.26 - 0.08 * Math.abs(v - 0.5) ** 3 * 8 * 0.6, bake(a, seed), {
          nu: 14,
          nv: 110,
        }),
      ),
      one('plain', many(painted(new BoxGeometry(0.1, 0.1, 0.1), b), salt)),
    ],
    balls: [
      [0, 1.2, 0, 0.27],
      [1.35, 0.4, 0, 0.27],
      [-1.35, 0.4, 0, 0.27],
      [0.9, -0.55, 0, 0.27],
      [-0.9, -0.55, 0, 0.27],
      [0, 0, 0, 0.3],
    ],
  };
};
export const donut: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const torus = (r: number, k: number, color: Paint, cut: (u: number, v: number) => number) =>
    skin(
      56,
      26,
      (u, v) => {
        const [p, q] = [u * TAU, -v * TAU];
        const c = r * cut(u, v);
        return [
          Math.cos(p) * (k + Math.cos(q) * c),
          Math.sin(q) * c,
          Math.sin(p) * (k + Math.cos(q) * c),
        ];
      },
      color,
    );
  const dough = torus(
    0.62,
    1.12,
    (u, v, p) =>
      mix(
        times(b, 0.85),
        times(b, 1.3),
        step(0.2, 0, Math.abs(p[1])) * 0.8 + noise(u * 30, v * 8, seed) * 0.2,
      ),
    () => 1,
  );
  /* 糖霜只蓋上面，邊緣流下來 */
  const icing = skin(
    72,
    18,
    (u, v) => {
      const p = u * TAU;
      const drip = 0.16 + (noise(Math.cos(p) * 2.6 + seed, Math.sin(p) * 2.6, 0) - 0.4) * 0.8;
      const q = Math.PI + drip + 0.12 - v * (Math.PI + drip * 2);
      const c = 0.67 - 0.06 * (Math.abs(v - 0.5) * 2) ** 8;
      return [
        Math.cos(p) * (1.12 + Math.cos(q) * c),
        Math.sin(q) * c,
        Math.sin(p) * (1.12 + Math.cos(q) * c),
      ];
    },
    a,
  );
  const hues = ['#ffffff', '#ffd34d', '#6fc7e8', '#ff8fb0', '#9ad36a'].map(rgb);
  const sprinkles = Array.from({ length: 46 }, () => {
    const p = g.range(0, TAU);
    const q = g.range(0.5, 2.6);
    return {
      at: [
        Math.cos(p) * (1.12 + Math.cos(q) * 0.69),
        Math.sin(q) * 0.69,
        Math.sin(p) * (1.12 + Math.cos(q) * 0.69),
      ] as V3,
      up: [g.signed(), g.signed() * 0.4, g.signed()] as V3,
      scale: 1,
      color: g.pick(hues),
    };
  });
  return {
    parts: [
      one('baked', dough),
      one('choco', icing),
      one(
        'plain',
        many(
          tube((t) => [0, (t - 0.5) * 0.26, 0], 0.045, [1, 1, 1], { nu: 6, nv: 2 }),
          sprinkles,
        ),
      ),
    ],
    balls: ringBalls(8, 1.12, 0, 0.63),
  };
};
export const pudding: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'candy',
      lathe(
        [
          [0, -1.1],
          [1.6, -1.1],
          [1.62, -1],
          [1.32, 0.75],
          [1.22, 0.9],
          [0, 0.9],
        ],
        (_u, _v, p) => times(a, 0.95 + noise(p[0] * 5, p[1] * 5, seed) * 0.08),
        { nu: 48, nv: 30 },
      ),
    ),
    one(
      'candy',
      skin(
        60,
        12,
        (u, v) => {
          const ang = u * TAU;
          const drip =
            0.75 -
            Math.max(0, noise(Math.cos(ang) * 2.2 + seed, Math.sin(ang) * 2.2, 0) - 0.35) * 2.3;
          if (v > 0.5) {
            const q = 1 - (v - 0.5) * 2;
            return [Math.cos(ang) * 1.24 * q, 0.95 - q ** 8 * 0.03, Math.sin(ang) * 1.24 * q];
          }
          const y = drip + (0.92 - drip) * v * 2;
          const r = 1.36 - (y - 0.55) * 0.18 + 0.03;
          return [
            Math.cos(ang) * r * (v > 0.44 ? 0.96 : 1),
            y,
            Math.sin(ang) * r * (v > 0.44 ? 0.96 : 1),
          ];
        },
        b,
      ),
    ),
  ],
  balls: [
    [0, -0.1, 0, 0.98],
    ...ringBalls(7, 0.92, -0.45, 0.62),
    ...ringBalls(7, 0.72, 0.35, 0.56),
  ],
});
export const mochi: Maker = ({ a, seed }) => ({
  parts: [
    one(
      'petal',
      ball(
        1.2,
        (_u, _v, p) =>
          mix(a, WHITE, step(0.45, 0.7, noise(p[0] * 3 + seed, p[1] * 3, p[2] * 3)) * 0.35),
        {
          shape: ([x, y, z]) => [x * 1.25, (y < 0 ? y * 0.62 : y * 0.92) * 1.15, z * 1.25],
        },
      ),
    ),
  ],
  balls: [[0, 0.05, 0, 0.98], ...ringBalls(6, 0.5, -0.1, 0.7)],
});
export const dango: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'candy',
      ...[
        [2.6, b],
        [4.15, WHITE],
        [5.7, a],
      ].map(([y, c]) =>
        put(
          ball(0.86, c as RGB, { shape: ([p, q, r]) => [p * 0.88, q * 0.8, r * 0.88] }),
          [0, y as number, 0],
          [0, seed * 40, 0],
        ),
      ),
    ),
    one(
      'baked',
      tube(
        (t) => [0, t * 6.9, 0],
        (v) => 0.09 * (v > 0.95 ? 0.4 : 1),
        WOOD,
        { nu: 8, nv: 20 },
      ),
    ),
  ],
  balls: [2.6, 4.15, 5.7].map((y) => [0, y, 0, 0.82] as const),
  stick: 1.6,
});
export const pancake: Maker = ({ a, b, seed }) => {
  const one1 = (y: number, r: number, k: number) => {
    const g = dice(seed + k);
    return put(
      lathe(
        [
          [0, -0.24],
          [r * 0.9, -0.24],
          [r, 0],
          [r * 0.9, 0.24],
          [0, 0.26],
        ],
        (_u, _v, p) => {
          const top = step(0.1, 0.2, Math.abs(p[1]));
          return mix(
            times(a, 1.5),
            times(a, 0.75 + noise(p[0] * 2 + k, p[2] * 2, seed) * 0.4),
            top,
          );
        },
        { nu: 44, nv: 18 },
      ),
      [g.signed() * 0.12, y, g.signed() * 0.12],
    );
  };
  return {
    parts: [
      one('baked', one1(-0.55, 1.75, 1), one1(-0.05, 1.68, 2), one1(0.45, 1.6, 3)),
      one(
        'cream',
        put(painted(new BoxGeometry(0.8, 0.3, 0.8, 2, 2, 2), b), [0.1, 0.85, 0], [4, 25, 0]),
      ),
    ],
    balls: [[0, 0, 0, 0.85], ...ringBalls(8, 1.15, -0.2, 0.6), ...ringBalls(6, 1, 0.3, 0.55)],
  };
};
export const marshmallow: Maker = ({ a, b, seed }) => ({
  parts: [
    one(
      'petal',
      lathe(
        [
          [0, -0.62],
          [0.62, -0.62],
          [0.78, -0.42],
          [0.8, 0.4],
          [0.62, 0.62],
          [0, 0.64],
        ],
        (_u, v, p) =>
          mix(a, b, step(0.45, 0.85, v + (noise(p[0] * 3, p[2] * 3, seed) - 0.5) * 0.3) * 0.75),
        { nu: 32, nv: 18 },
      ),
    ),
  ],
  balls: [
    [0, 0.1, 0, 0.66],
    [0, -0.1, 0, 0.66],
  ],
});
export const cottonCandy: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const tufts = spread(26).map((d, i) =>
    put(
      ball(
        g.range(0.75, 1.05),
        (_u, _v, p) => mix(a, b, step(0.35, 0.65, noise(p[0] * 0.8 + seed, p[1] * 0.8, i * 0.2))),
        {
          nu: 26,
          nv: 18,
          shape: ([x, y, z]) => {
            const k = 0.95 + (fbm(x * 4 + i, y * 4, z * 4, 3) - 0.5) * 0.5;
            return [x * k, y * k, z * k];
          },
        },
      ),
      [d[0] * 1.35, d[1] * 1.05, d[2] * 1.35],
    ),
  );
  return { parts: [one('petal', ...tufts)], balls: [[0, 0, 0, 1.75]] };
};
export const popcorn: Maker = ({ a, b, seed }) => {
  const g = dice(seed);
  const at: V3[] = [
    [0, 0, 0],
    [1.1, -0.1, 0.3],
    [-1, -0.1, 0.4],
    [0.2, -0.1, -1],
    [0.1, 0.8, 0.1],
  ];
  const list = at.flatMap((p, k) =>
    Array.from({ length: 6 }, (_, i) =>
      put(
        ball(g.range(0.28, 0.42), (_u, v) => mix(b, a, step(0.05, 0.4, v)), {
          nu: 14,
          nv: 10,
          shape: ([x, y, z]) => {
            const s = 0.38 * (1 + (noise(x * 3 + k + i, y * 3, z * 3) - 0.5) * 0.5);
            return [x * s, y * s, z * s];
          },
        }),
        [p[0] + g.signed() * 0.36, p[1] + g.signed() * 0.32, p[2] + g.signed() * 0.36],
      ),
    ),
  );
  return { parts: [one('petal', ...list)], balls: at.map((p) => [...p, 0.55] as const) };
};
export const croissant: Maker = ({ a, seed }) => ({
  parts: [
    one(
      'baked',
      tube(
        (t) => {
          const k = (t - 0.5) * 2.5;
          return [Math.sin(k) * 1.55, 1.2 - Math.cos(k) * 1.25, 0];
        },
        (v) => {
          const w = Math.sin(v * Math.PI) ** 0.75;
          const f = (v * 9) % 1;
          return 0.1 + w * 0.62 * (0.84 + 0.22 * f ** 0.6);
        },
        (u, v, p) => {
          const f = (v * 9) % 1;
          return mix(
            times(a, 0.62),
            times(a, 1.25),
            f * 0.7 + fbm(p[0] * 3 + seed, p[1] * 3, u * 6) * 0.35,
          );
        },
        { nu: 26, nv: 108 },
      ),
    ),
  ],
  balls: [
    [0, -0.02, 0, 0.66],
    [0.85, 0.2, 0, 0.55],
    [-0.85, 0.2, 0, 0.55],
    [1.4, 0.75, 0, 0.3],
    [-1.4, 0.75, 0, 0.3],
  ],
});
export const cakeSlice: Maker = ({ a, b, seed }) => {
  const tri = (r: number) => {
    const s = new Shape();
    s.moveTo(0, -1.6 * r);
    s.lineTo(1.05 * r, 1.1 * r);
    s.quadraticCurveTo(0, 1.5 * r, -1.05 * r, 1.1 * r);
    s.closePath();
    return s;
  };
  const layer = (z: number, thick: number, c: Paint) =>
    put(slab(tri(1), thick, c, { bevel: 0.03 }), [0, z, 0], [90, 0, 0]);
  return {
    parts: [
      one(
        'baked',
        layer(-0.7, 0.5, bake(rgb('#f0c878'), seed)),
        layer(0.1, 0.5, bake(rgb('#f0c878'), seed + 1)),
      ),
      one('cream', layer(-0.3, 0.34, b), layer(0.52, 0.4, a)),
      one(
        'cream',
        put(
          piped({ turns: 2, r: 0.28, h: 0.4, thick: 0.24, teeth: 7, depth: 0.35 }, a, seed),
          [0, 0.72, 0.75],
        ),
      ),
    ],
    balls: [
      [0, -0.1, 0.4, 0.75],
      [0.5, -0.1, 0.7, 0.55],
      [-0.5, -0.1, 0.7, 0.55],
      [0, -0.1, -0.7, 0.45],
    ],
  };
};
export { COCOA, CRUST, WHITE, WOOD };
