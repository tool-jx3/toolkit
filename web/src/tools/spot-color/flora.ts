/** 線稿的花、葉子與蝴蝶：白底、主色的線、中間色的影子，畫在 100 × 100、中心 (0, 0) */
import type { Shape } from '@/core/vector';
import { circle, createRandom, num, type Pt, path, smooth } from '@/core/vector/kit';
import type { Inks } from './palettes';

export const FLORA = {
  rose: '玫瑰',
  camellia: '山茶',
  lily: '百合',
  peony: '牡丹',
  spider: '彼岸花',
  sprig: '枝葉',
  bouquet: '一束',
  butterfly: '蝴蝶',
  feather: '羽毛',
  thorn: '荊棘',
} as const;
export type FloraId = keyof typeof FLORA;

const polar = (r: number, a: number, x = 0, y = 0): Pt => [
  x + Math.cos(a) * r,
  y + Math.sin(a) * r,
];
interface Pen {
  c: Inks;
  /** 線的粗細 */
  w: number;
}
const ink = (p: Pen, d: string, k = 1): Shape =>
  path(d, { stroke: p.c.main, width: p.w * k, cap: 'round', join: 'round' });
const blank = (p: Pen, d: string): Shape =>
  path(d, { fill: p.c.paper, stroke: p.c.main, width: p.w, join: 'round' });

/** 一片花瓣：從中心往 a 的方向長，寬 2 × half（弧度）；邊有起伏，暗面在一側，根部有排線 */
function petal(
  p: Pen,
  r0: number,
  r1: number,
  a: number,
  half: number,
  seed: string,
  shade = 1,
): Shape[] {
  const r = createRandom(seed);
  const wave = r.range(0.02, 0.06);
  const rim = Array.from({ length: 9 }, (_, i): Pt => {
    const t = i / 8;
    const u = (t - 0.5) * 2;
    return polar(r1 * (1 - 0.2 * u ** 4 + Math.sin(t * 9 + r.next() * 0.8) * wave), a + u * half);
  });
  const root = [polar(r0, a + half * 0.7), polar(r0 * 0.8, a), polar(r0, a - half * 0.7)];
  const out: Shape[] = [blank(p, smooth([...rim, ...root], true))];
  /* 翻出來的邊 */
  const lip = rim.slice(1, 8).map(([x, y], i): Pt => {
    const k = 0.9 - 0.12 * Math.sin((i / 6) * Math.PI);
    return [x * k, y * k];
  });
  const side = r.next() < 0.5 ? 1 : -1;
  const dark = [
    polar(r1 * 0.9, a + side * half * 0.92),
    polar(r1 * 0.9, a + side * half * 0.4),
    polar(r1 * 0.76, a + side * half * 0.12),
    polar(r0 * 1.2, a + side * half * 0.1),
    polar(r0 * 1.04, a + side * half * 0.7),
    polar(r1 * 0.6, a + side * half * 0.96),
  ];
  if (shade > 0) out.push(path(smooth(dark, true), { fill: p.c.soft, opacity: 0.9 * shade }));
  out.push(ink(p, smooth(lip), 0.7));
  let hatch = '';
  for (let i = 0; i < 9; i++) {
    const b = a + ((i - 4) / 4.5) * half * 0.8;
    const [x, y] = polar(Math.max(r0, r1 * 0.68), b);
    const [u, v] = polar(r1 * r.range(0.74, 0.88), b + r.signed() * 0.03);
    hatch += `M${num(x)} ${num(y)}L${num(u)} ${num(v)}`;
  }
  out.push(ink(p, hatch, 0.42));
  return out;
}
function leaf(p: Pen, x: number, y: number, len: number, a: number, fat = 0.3): Shape[] {
  const at = (u: number, v: number): Pt => [
    x + Math.cos(a) * u * len - Math.sin(a) * v * len,
    y + Math.sin(a) * u * len + Math.cos(a) * v * len,
  ];
  const up = [at(0, 0), at(0.3, -fat * 0.86), at(0.66, -fat * 0.7), at(1, 0)];
  const down = [at(0.68, fat * 0.62), at(0.3, fat * 0.8)];
  let veins = '';
  for (let i = 1; i < 6; i++)
    for (const s of [-1, 1]) {
      const [q, w] = [at(i / 6.5, 0), at(i / 6.5 + 0.15, s * fat * 0.62 * (1 - i / 9))];
      veins += `M${num(q[0])} ${num(q[1])}L${num(w[0])} ${num(w[1])}`;
    }
  return [
    blank(p, smooth([...up, ...down], true)),
    path(`${smooth([at(0, 0), ...[at(0.3, fat * 0.8), at(0.68, fat * 0.62)], at(1, 0)])}Z`, {
      fill: p.c.soft,
    }),
    ink(p, `M${at(0, 0).map(num).join(' ')}L${at(1, 0).map(num).join(' ')}`, 0.8),
    ink(p, veins, 0.45),
  ];
}
function rose(p: Pen, k: number, seed: string): Shape[] {
  const r = createRandom(seed);
  const out: Shape[] = [];
  for (const [n, r0, r1, half, turn] of [
    [5, 20, 46, 0.86, 0.2],
    [5, 15, 36, 0.8, 0.9],
    [4, 10, 26, 0.95, 0.4],
    [3, 5, 17.5, 1.2, 1.5],
  ] as const)
    for (let i = 0; i < n; i++)
      out.push(
        ...petal(
          p,
          r0 * k,
          r1 * k * r.range(0.95, 1.05),
          turn + (i * Math.PI * 2) / n + r.signed() * 0.12,
          half,
          `${seed}${n}${i}${r1}`,
        ),
      );
  out.push(
    path(
      smooth(
        Array.from({ length: 10 }, (_, i) => polar(9.6 * k, (i * Math.PI) / 5)),
        true,
      ),
      { fill: p.c.soft, stroke: p.c.main, width: p.w },
    ),
  );
  const coil = Array.from({ length: 26 }, (_, i) => polar((9 - i * 0.32) * k, i * 0.62 + 0.4));
  out.push(ink(p, smooth(coil), 0.9));
  return out;
}
function many(
  p: Pen,
  n: number,
  rings: readonly (readonly [number, number, number])[],
  seed: string,
): Shape[] {
  return rings.flatMap(([r0, r1, half], j) =>
    Array.from({ length: n }, (_, i) =>
      petal(p, r0, r1, (i * Math.PI * 2) / n + (j * Math.PI) / n - 0.5, half, `${seed}${j}${i}`),
    ).flat(),
  );
}
const stamens = (p: Pen, n: number, r: number, spread: number, seed: string): Shape[] => {
  const q = createRandom(seed);
  const tips = Array.from({ length: n }, (_, i) =>
    polar(r * q.range(0.72, 1), (i * Math.PI * 2) / n + q.signed() * spread),
  );
  return [
    ink(
      p,
      tips
        .map(
          ([x, y]) =>
            `M0 0Q${num(x * 0.4 + y * 0.12)} ${num(y * 0.4 - x * 0.12)} ${num(x)} ${num(y)}`,
        )
        .join(''),
      0.7,
    ),
    ...tips.map(([x, y]) =>
      circle(x, y, p.w * 1.5 + 0.6, { fill: p.c.gold, stroke: p.c.main, width: p.w * 0.4 }),
    ),
  ];
};

function butterfly(p: Pen): Shape[] {
  const wing: Shape[] = [
    blank(p, 'M2 -6C12 -34 32 -46 46 -40C52 -28 42 -8 26 0C16 4 6 2 2 -2Z'),
    path('M30 -43C40 -46 46 -42 47 -36C48 -24 40 -8 27 -1C36 -14 38 -30 30 -43Z', {
      fill: p.c.main,
    }),
    path('M14 -26C22 -36 28 -38 32 -34C30 -26 22 -16 12 -10C10 -16 11 -20 14 -26Z', {
      fill: p.c.soft,
    }),
    blank(p, 'M2 0C16 2 34 6 36 18C36 30 26 36 20 34C22 42 16 46 14 40C12 28 6 16 2 6Z'),
    path('M20 34C28 34 36 28 36 18C34 12 28 8 22 6C28 16 26 28 20 34Z', { fill: p.c.soft }),
    ink(
      p,
      'M3 -5L44 -38M3 -4L46 -26M3 -3L38 -8M3 2L34 18M3 4L20 33M20 -19L30 -40M24 -14L43 -22',
      0.6,
    ),
    circle(38, -34, 1.6, { fill: p.c.paper }),
    circle(42, -28, 1.4, { fill: p.c.paper }),
    circle(40, -20, 1.3, { fill: p.c.paper }),
    circle(22, 24, 3, { fill: p.c.gold, stroke: p.c.main, width: p.w * 0.6 }),
  ];
  return [
    ...wing,
    { type: 'group', mirror: true, items: wing },
    path('M0 -16C3 -12 3 10 0 26C-3 10 -3 -12 0 -16Z', { fill: p.c.deep }),
    ink(p, 'M0 -14C2 -24 8 -32 14 -34M0 -14C-2 -24 -8 -32 -14 -34', 0.7),
  ];
}
function feather(p: Pen): Shape[] {
  const r = createRandom('spot-feather');
  const spine = (t: number): Pt => [Math.sin(t * 1.9) * 12 - 6, -46 + t * 92];
  const rim = (s: number): Pt[] =>
    Array.from({ length: 15 }, (_, i) => {
      const t = 0.02 + (i / 14) * 0.76;
      const w =
        Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.86 + 0.12) *
        14 *
        (i % 4 === 3 ? 0.68 : 1) *
        (s < 0 ? 0.8 : 1);
      const [x, y] = spine(t);
      return [x + s * w, y + w * 0.5];
    });
  let barbs = '';
  for (let i = 0; i < 44; i++) {
    const t = 0.04 + (i / 44) * 0.74;
    const [x, y] = spine(t);
    for (const s of [-1, 1]) {
      const w = Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.86 + 0.12) * 12 * r.range(0.5, 0.95);
      barbs += `M${num(x)} ${num(y)}l${num(s * w)} ${num(w * 0.62)}`;
    }
  }
  const line = Array.from({ length: 12 }, (_, i) => spine(i / 11));
  return [
    blank(p, `${smooth([...rim(-1).reverse(), ...rim(1)])}Z`),
    path(`${smooth([...line.slice(0, 10), ...rim(1).reverse()])}Z`, {
      fill: p.c.soft,
      opacity: 0.8,
    }),
    ink(p, barbs, 0.42),
    ink(p, smooth(line), 1.4),
  ];
}

export function flora(id: FloraId, c: Inks, w: number): Shape[] {
  const p: Pen = { c, w };
  switch (id) {
    case 'rose':
      return [...leaf(p, -26, 26, 34, 2.5), ...leaf(p, 30, 22, 32, 0.5), ...rose(p, 0.94, 'rose')];
    case 'camellia':
      return [
        ...leaf(p, 14, 26, 34, 0.9, 0.36),
        ...leaf(p, -20, 24, 34, 2.4, 0.36),
        ...many(
          p,
          5,
          [
            [14, 42, 0.78],
            [10, 31, 0.76],
          ],
          'camellia',
        ),
        ...stamens(p, 18, 13, 0.1, 'camellia-s'),
      ];
    case 'peony':
      return [
        ...leaf(p, 24, 24, 32, 0.7, 0.24),
        ...leaf(p, -24, 26, 32, 2.3, 0.24),
        ...many(
          p,
          8,
          [
            [20, 46, 0.5],
            [16, 38, 0.5],
            [12, 30, 0.5],
            [8, 21, 0.52],
          ],
          'peony',
        ),
        ...stamens(p, 12, 8, 0.2, 'peony-s'),
      ];
    case 'lily': {
      const one = (a: number, len: number, wide: number, dark: boolean): Shape[] => {
        const at = (u: number, v: number): Pt => [
          Math.cos(a) * u - Math.sin(a) * v,
          Math.sin(a) * u + Math.cos(a) * v,
        ];
        const up = [
          at(2, 0),
          at(len * 0.3, -wide),
          at(len * 0.7, -wide * 0.8),
          at(len, -wide * 0.1),
        ];
        const down = [at(len * 0.72, wide * 0.8), at(len * 0.3, wide)];
        return [
          blank(p, smooth([...up, ...down], true)),
          path(
            `${smooth([at(2, 0), at(len * 0.3, wide * (dark ? 1 : 0.55)), at(len * 0.72, wide * (dark ? 0.8 : 0.4)), at(len, 0)])}Z`,
            { fill: c.soft },
          ),
          ink(
            p,
            `M${at(3, 0).map(num).join(' ')}L${at(len * 0.93, 0)
              .map(num)
              .join(' ')}`,
            0.7,
          ),
          ink(
            p,
            [-0.45, 0.45]
              .map((k) =>
                smooth([at(6, 0), at(len * 0.4, wide * k), at(len * 0.8, wide * k * 0.6)]),
              )
              .join(''),
            0.4,
          ),
        ];
      };
      return [
        ...leaf(p, -8, 14, 44, 2.2, 0.13),
        ...leaf(p, 8, 14, 44, 1, 0.13),
        ...[0, 1, 2].flatMap((i) =>
          one(-Math.PI / 2 + 0.52 + (i * Math.PI * 2) / 3, 46, 9, i !== 1),
        ),
        ...[0, 1, 2].flatMap((i) =>
          one(-Math.PI / 2 - 0.52 + (i * Math.PI * 2) / 3, 47, 12, i === 1),
        ),
        ...stamens(p, 6, 22, 0.12, 'lily-s'),
      ];
    }
    case 'spider': {
      const r = createRandom('spot-spider');
      const out: Shape[] = [ink(p, 'M0 4C2 20 -2 34 1 50', 2.4)];
      /* 花瓣往外翻再捲回來：中間寬、尾巴尖 */
      const curl = (a: number, len: number): string => {
        const s = Math.cos(a) >= 0 ? 1 : -1;
        const at = (t: number): Pt => {
          const [x, y] = polar(len * Math.sin(Math.min(1, t * 1.15) * 1.57), a);
          const back = Math.max(0, t - 0.55) / 0.45;
          return [x - s * back ** 2 * 9, y - back ** 1.5 * 13 + 4 * t];
        };
        const l: Pt[] = [];
        const q: Pt[] = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          const [x, y] = at(t);
          const [u, v] = at(t + 0.01);
          const n = Math.hypot(u - x, v - y) || 1;
          const w = Math.sin(Math.min(1, t * 0.94 + 0.06) * Math.PI) ** 0.7 * 2.6 + 0.2;
          l.push([x - ((v - y) / n) * w, y + ((u - x) / n) * w]);
          q.push([x + ((v - y) / n) * w, y - ((u - x) / n) * w]);
        }
        return `${smooth([...l, ...q.reverse()])}Z`;
      };
      for (let i = 0; i < 18; i++) {
        const a = Math.PI + (i / 17) * Math.PI * 1.24 - 0.38 + r.signed() * 0.06;
        const [x, y] = polar(48, a);
        const s = Math.cos(a) >= 0 ? 1 : -1;
        if (i % 2 === 0) {
          out.push(
            ink(
              p,
              `M0 0C${num(x * 0.5)} ${num(y * 0.3 + 3)} ${num(x * 0.95)} ${num(y * 0.8)} ${num(x + s)} ${num(y - 8)}`,
              0.7,
            ),
          );
          out.push(circle(x + s, y - 8, p.w * 1.2 + 0.5, { fill: c.gold }));
        }
        out.push(
          path(curl(a, r.range(33, 40)), {
            fill: i % 3 === 1 ? c.soft : c.main,
            stroke: i % 3 === 1 ? c.main : c.paper,
            width: p.w * 0.6,
          }),
        );
      }
      return out;
    }
    case 'sprig': {
      const stem: Pt[] = [
        [-40, 40],
        [-14, 20],
        [8, -6],
        [34, -42],
      ];
      const out: Shape[] = [ink(p, smooth(stem), 1.5)];
      for (const [x, y, len, a] of [
        [-30, 33, 24, -1.9],
        [-24, 29, 24, 0.4],
        [-12, 18, 26, -2.1],
        [-6, 12, 26, 0.3],
        [5, -2, 26, -2.3],
        [11, -10, 24, 0.1],
        [20, -23, 22, -2.3],
        [25, -30, 20, 0],
        [34, -42, 20, -0.95],
      ] as const)
        out.push(...leaf(p, x, y, len, a, 0.24));
      return out;
    }
    case 'bouquet':
      return [
        ...leaf(p, -20, -14, 34, -2.4),
        ...leaf(p, 14, -20, 34, -1),
        ...leaf(p, 26, 14, 28, 0.4),
        ...leaf(p, -28, 20, 26, 2.7),
        ...leaf(p, 2, 28, 26, 1.7),
        { type: 'group', x: 22, y: -6, items: rose(p, 0.5, 'b1') },
        { type: 'group', x: -20, y: -8, items: rose(p, 0.58, 'b2') },
        { type: 'group', x: 2, y: 16, items: rose(p, 0.66, 'b3') },
      ];
    case 'butterfly':
      return butterfly(p);
    case 'feather':
      return feather(p);
    default: {
      const stem = Array.from({ length: 13 }, (_, i): Pt => [-48 + i * 8, Math.sin(i * 0.8) * 9]);
      const out: Shape[] = [ink(p, smooth(stem), 2.2)];
      stem.forEach(([x, y], i) => {
        if (!i || i === 12) return;
        const s = i % 2 ? -1 : 1;
        out.push(
          path(
            `M${num(x - 3)} ${num(y)}Q${num(x)} ${num(y + s * 3)} ${num(x + 3)} ${num(y + s * 10)}Q${num(x + 4)} ${num(y + s * 3)} ${num(x + 4)} ${num(y)}Z`,
            { fill: c.main },
          ),
        );
        if (i % 3 === 0) out.push(...leaf(p, x, y, 16, s > 0 ? -1.2 : 1.2, 0.34));
      });
      return out;
    }
  }
}
