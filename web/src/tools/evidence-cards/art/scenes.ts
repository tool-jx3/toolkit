/**
 * 底邊的剪影：遠的淡、近的深，畫在卡片下緣。全部自己畫的簡單形狀。
 */
import type { Shape } from '@/core/vector';
import { mix, num, type Pt, path, polygon, type Random, smooth } from '@/core/vector/kit';
import { iconShapes } from './icons';
import { box, disc, group, polar } from './pen';

export interface SceneCtx {
  w: number;
  h: number;
  u: number;
  near: string;
  far: string;
  /** 窗戶、燈 */
  light: string;
  rand: Random;
}
type Draw = (c: SceneCtx) => Shape[];
const f = (d: string, fill: string, opacity = 1): Shape => path(d, { fill, opacity });
/** 起伏的地面：最高離底 top（短邊的 %） */
const hill = (c: SceneCtx, top: number, rough: number, peaks = 3): string => {
  const pts: Pt[] = [];
  const k = c.rand.range(0, 6);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push([
      t * c.w,
      c.h -
        (top +
          Math.sin(t * peaks * 2 + k) * rough +
          Math.sin(t * peaks * 5 + k * 2) * rough * 0.4) *
          c.u,
    ]);
  }
  return `${smooth([[-c.w * 0.05, pts[0]![1]], ...pts, [c.w * 1.05, pts[16]![1]]])}V${num(c.h)}H${num(-c.w * 0.05)}Z`;
};
const ridge = (c: SceneCtx, top: number, step: number): string => {
  const pts: Pt[] = [[0, c.h]];
  let x = -step * c.u;
  let up = false;
  while (x < c.w + step * c.u) {
    pts.push([x, c.h - top * c.u * (up ? c.rand.range(0.72, 1.15) : c.rand.range(0.3, 0.55))]);
    x += step * c.u * c.rand.range(0.6, 1.3);
    up = !up;
  }
  return polygon([...pts, [c.w, c.h]]);
};
const pine = (x: number, y: number, s: number): string =>
  polygon([
    [x, y - s],
    [x + s * 0.17, y - s * 0.7],
    [x + s * 0.1, y - s * 0.7],
    [x + s * 0.25, y - s * 0.42],
    [x + s * 0.15, y - s * 0.42],
    [x + s * 0.32, y - s * 0.1],
    [x + s * 0.04, y - s * 0.1],
    [x + s * 0.04, y],
    [x - s * 0.04, y],
    [x - s * 0.04, y - s * 0.1],
    [x - s * 0.32, y - s * 0.1],
    [x - s * 0.15, y - s * 0.42],
    [x - s * 0.25, y - s * 0.42],
    [x - s * 0.1, y - s * 0.7],
    [x - s * 0.17, y - s * 0.7],
  ]);
const pines = (c: SceneCtx, top: number, big: number, gap: number, hole = 0): string => {
  let d = '';
  for (let x = 0; x < c.w; x += gap * c.u * c.rand.range(0.6, 1.4)) {
    const mid = Math.abs(x / c.w - 0.5);
    if (mid < hole) continue;
    d += pine(x, c.h - top * c.u + c.u, big * c.u * c.rand.range(0.6, 1) * (0.7 + mid * 0.8));
  }
  return d;
};
/** 放在底邊的一座東西：座標原點在地面中央，往上是負的，1 單位＝短邊 1% × k */
const put = (c: SceneCtx, x: number, ground: number, k: number, items: readonly Shape[]): Shape =>
  group(items, c.w * x, c.h - ground * c.u, c.u * k);
const winds = (list: readonly (readonly [number, number, number?, number?])[]): string =>
  list.map(([x, y, w = 1.6, h = 2.2]) => box(x, y, w, h)).join('');
const roof = (x: number, y: number, w: number, h: number, over = 1.4): string =>
  polygon([
    [x - over, y],
    [x + w / 2, y - h],
    [x + w + over, y],
  ]);
const cross = (x: number, y: number, s: number): string =>
  box(x - s * 0.1, y - s, s * 0.2, s) + box(x - s * 0.32, y - s * 0.72, s * 0.64, s * 0.2);
const buildings = (
  c: SceneCtx,
  low: number,
  high: number,
  wide: number,
  light?: string,
): Shape[] => {
  let d = '';
  let win = '';
  for (let x = -2 * c.u; x < c.w; ) {
    const w = c.rand.range(0.6, 1.3) * wide * c.u;
    const h = c.rand.range(low, high) * c.u;
    d += box(x, c.h - h, w + 0.5, h);
    const top = c.rand.int(0, 4);
    if (top === 0) d += box(x + w * 0.45, c.h - h - 3 * c.u, 0.4 * c.u, 3 * c.u);
    if (top === 1) d += box(x + w * 0.2, c.h - h - 1.4 * c.u, w * 0.5, 1.5 * c.u);
    if (top === 2)
      d += polygon([
        [x, c.h - h + 1],
        [x + w, c.h - h + 1],
        [x + w, c.h - h - 2.4 * c.u],
      ]);
    if (light)
      for (let yy = c.h - h + 1.4 * c.u; yy < c.h - c.u; yy += 2.2 * c.u)
        for (let xx = x + c.u; xx < x + w - 1.2 * c.u; xx += 1.9 * c.u)
          if (c.rand.next() < 0.4) win += box(xx, yy, 0.8 * c.u, 1.1 * c.u);
    x += w;
  }
  return [f(d, light ? c.near : c.far), ...(light && win ? [f(win, light, 0.85)] : [])];
};
const waves = (c: SceneCtx, top: number, fill: string, len = 7, amp = 1): Shape => {
  let d = `M${num(-len * c.u)} ${num(c.h - top * c.u)}`;
  for (let x = -len; x < c.w / c.u + len; x += len)
    d += `q${num((len * c.u) / 4)} ${num(-amp * c.u)} ${num((len * c.u) / 2)} 0t${num((len * c.u) / 2)} 0`;
  return f(`${d}V${num(c.h)}H${num(-len * c.u)}Z`, fill);
};
const moon = (c: SceneCtx, x: number, y: number, r: number): Shape =>
  f(disc(c.w * x, c.h - y * c.u, r * c.u), c.light, 0.5);

const RAW = {
  none: ['沒有', () => []],
  lodge: [
    '雪山山莊',
    (c) => [
      f(ridge(c, 26, 11), c.far, 0.6),
      f(pines(c, 6, 13, 4, 0.16), mix(c.near, c.far, 0.5)),
      put(c, 0.5, 5, 0.9, [
        f(
          `${box(-12, -8, 24, 9)}${roof(-12, -8, 24, 9, 2.6)}${box(5, -17, 3, 7)}${box(-20, -5, 9, 6)}${roof(-20, -5, 8, 4)}`,
          c.near,
        ),
        f(
          winds([
            [-9, -6],
            [-5, -6],
            [3, -6],
            [7, -6],
            [-1, -12.4, 2, 2.4],
            [-17, -3.4],
          ]),
          c.light,
          0.95,
        ),
        f(box(-1.4, -4.6, 2.8, 4.6), c.light, 0.6),
      ]),
      f(hill(c, 5, 1.2), c.near),
    ],
  ],
  city: ['城市', (c) => [...buildings(c, 10, 26, 7), ...buildings(c, 5, 16, 9, c.light)]],
  mansion: [
    '洋館',
    (c) => [
      moon(c, 0.72, 26, 5),
      f(pines(c, 3, 13, 5, 0.26), c.far, 0.8),
      put(c, 0.5, 2.6, 1, [
        f(
          `${box(-20, -11, 40, 12)}${box(-5, -16, 10, 6)}${roof(-5, -16, 10, 8)}${box(-22, -17, 8, 18)}${roof(-22, -17, 8, 9)}${box(14, -17, 8, 18)}${roof(14, -17, 8, 9)}${roof(-14, -11, 9, 4)}${roof(5, -11, 9, 4)}`,
          c.near,
        ),
        f(
          winds([
            [-19, -14],
            [-19, -8],
            [17.4, -14],
            [17.4, -8],
            [-11.4, -8],
            [-7.4, -8],
            [5.6, -8],
            [9.6, -8],
            [-1.2, -14.6, 2.4, 3],
          ]),
          c.light,
          0.9,
        ),
        f('M-2 1V-4A2 2 0 0 1 2 -4V1Z', c.light, 0.65),
      ]),
      f(hill(c, 2.6, 0.5), c.near),
    ],
  ],
  church: [
    '教堂',
    (c) => [
      f(hill(c, 9, 2), c.far, 0.7),
      put(c, 0.5, 4, 1, [
        f(
          `${box(-4, -20, 8, 21)}${roof(-4, -20, 8, 11, 0.8)}${cross(0, -30, 5)}${box(-15, -10, 30, 11)}${polygon(
            [
              [-16, -10],
              [-13, -15],
              [13, -15],
              [16, -10],
            ],
          )}`,
          c.near,
        ),
        f(
          `${disc(0, -15.5, 1.9)}${[-12, -8, 6.4, 10.4].map((x) => `M${x} -2.6V-6.4A0.8 0.8 0 0 1 ${x + 1.6} -6.4V-2.6Z`).join('')}M-1.7 1V-4.4A1.7 1.7 0 0 1 1.7 -4.4V1Z`,
          c.light,
          0.9,
        ),
      ]),
      f(hill(c, 4, 1), c.near),
    ],
  ],
  graves: [
    '墓園',
    (c) => {
      let d = '';
      for (let x = 4; x < c.w / c.u; x += c.rand.range(7, 12)) {
        const s = c.rand.range(0.8, 1.3);
        const kind = c.rand.int(0, 2);
        const [X, Y] = [x * c.u, c.h - 4 * c.u];
        const q = (v: number) => num(v * s * c.u);
        d +=
          kind === 1
            ? cross(X, Y + c.u, 9 * s * c.u)
            : kind === 2
              ? box(X - 2 * s * c.u, Y - 6 * s * c.u, 4 * s * c.u, 8 * s * c.u) +
                polygon([
                  [X - 2.6 * s * c.u, Y - 6 * s * c.u],
                  [X, Y - 9 * s * c.u],
                  [X + 2.6 * s * c.u, Y - 6 * s * c.u],
                ])
              : `M${num(X - 2.6 * s * c.u)} ${num(Y + c.u)}v${q(-6)}a${q(2.6)} ${q(2.6)} 0 0 1 ${q(5.2)} 0v${q(6)}Z`;
      }
      return [
        moon(c, 0.22, 26, 5.5),
        put(c, 0.87, 3, 1.1, [
          path(
            'M0 0C-1 -8 1 -10 0 -16M0 -9C-4 -12 -6 -14 -7 -19M0 -12C4 -14 6 -15 8 -20M-4 -13C-6 -13 -8 -13 -10 -15M4 -14.6C5 -17 4 -19 4 -21M0 -16C-1 -19 -2 -21 -1 -24',
            { stroke: c.far, width: 1.1, cap: 'round' },
          ),
        ]),
        f(hill(c, 7, 1.6), c.far, 0.7),
        f(d, c.near),
        f(hill(c, 4, 0.8), c.near),
      ];
    },
  ],
  forest: [
    '森林',
    (c) => [
      f(pines(c, 5, 30, 5), c.far, 0.5),
      f(pines(c, 4, 22, 5), mix(c.near, c.far, 0.5)),
      f(pines(c, 2, 15, 5), c.near),
      f(hill(c, 3, 0.8), c.near),
    ],
  ],
  mountains: [
    '群山',
    (c) => [
      f(ridge(c, 30, 12), c.far, 0.45),
      f(ridge(c, 21, 9), mix(c.near, c.far, 0.55), 0.9),
      f(ridge(c, 11, 7), c.near),
    ],
  ],
  sea: [
    '海浪與帆船',
    (c) => [
      moon(c, 0.28, 18, 6),
      put(c, 0.68, 9, 1, [f('M-6 -1H7L5 3H-4ZM0 -2V-15L-6 -3ZM1 -2V-12L7 -3Z', c.near)]),
      waves(c, 10, c.far, 9),
      waves(c, 6.6, mix(c.near, c.far, 0.5), 7, 1.2),
      waves(c, 3.4, c.near, 8, 1.4),
    ],
  ],
  lighthouse: [
    '燈塔',
    (c) => [
      f(
        polygon([
          [c.w * 0.76, c.h - 25 * c.u],
          [0, c.h - 33 * c.u],
          [0, c.h - 20 * c.u],
        ]),
        c.light,
        0.26,
      ),
      waves(c, 9, c.far, 9),
      put(c, 0.76, 6, 1, [
        f(
          'M-3 1L-2 -15H2L3 1ZM-2.8 -15H2.8V-16.2H-2.8ZM-1.8 -20.6L0 -23L1.8 -20.6ZM-12 3C-9 -2 -5 -1 -2 -1.4C4 -2 8 -1 13 4Z',
          c.near,
        ),
        f(box(-1.5, -20.6, 3, 4.4), c.light),
        f('M-2.6 -5H2.6L2.4 -8H-2.4ZM-2.2 -11H2.2L2.1 -13.4H-2.1Z', c.light, 0.4),
      ]),
      waves(c, 4, c.near, 8, 1.2),
    ],
  ],
  train: [
    '夜行列車',
    (c) => {
      const cars: Shape[] = [];
      const L = 25;
      for (let x = c.w / c.u - 3; x > -L; x -= L)
        cars.push(
          group(
            [
              f(
                `M0 0V-8.4Q0 -10 1.6 -10H${L - 2.6}Q${L - 1} -10 ${L - 1} -8.4V0Z${[4, 7, 17, 20].map((q) => disc(q, 0.6, 1.3)).join('')}`,
                c.near,
              ),
              f(
                winds([
                  [2.4, -7.6, 2.8, 3],
                  [6.6, -7.6, 2.8, 3],
                  [10.8, -7.6, 2.8, 3],
                  [15, -7.6, 2.8, 3],
                  [19.2, -7.6, 2.8, 3],
                ]),
                c.light,
                0.9,
              ),
            ],
            (x - L) * c.u,
            c.h - 5.4 * c.u,
            c.u,
          ),
        );
      return [
        f(ridge(c, 22, 13), c.far, 0.5),
        ...cars,
        f(
          box(0, c.h - 4 * c.u, c.w, 0.7 * c.u) +
            Array.from({ length: Math.ceil(c.w / c.u / 6) }, (_, i) =>
              box(i * 6 * c.u, c.h - 3.4 * c.u, 1 * c.u, 3.4 * c.u),
            ).join(''),
          c.near,
        ),
        f(hill(c, 1.6, 0.3), c.near),
      ];
    },
  ],
  desert: [
    '沙漠',
    (c) => [
      moon(c, 0.7, 22, 7),
      put(c, 0.3, 7, 1.1, [
        f(
          polygon([
            [-13, 1],
            [0, -15],
            [13, 1],
          ]),
          mix(c.near, c.far, 0.45),
        ),
        f(
          polygon([
            [0, -15],
            [13, 1],
            [4, 1],
          ]),
          c.near,
          0.5,
        ),
        f(
          polygon([
            [8, 1],
            [17, -9],
            [26, 1],
          ]),
          mix(c.near, c.far, 0.6),
        ),
      ]),
      f(hill(c, 8, 2.4, 2), c.far),
      f(hill(c, 4, 1.8, 2), c.near),
    ],
  ],
  castle: [
    '城堡',
    (c) => {
      const tower = (x: number, w: number, h: number) =>
        box(x, -h, w, h + 1) +
        Array.from({ length: 3 }, (_, i) =>
          box(x - 0.6 + (i * (w + 1.2)) / 2.6, -h - 1.8, (w + 1.2) / 4.6, 2),
        ).join('') +
        box(x - 0.6, -h, w + 1.2, 1);
      return [
        f(hill(c, 12, 3), c.far, 0.6),
        put(c, 0.5, 5, 1, [
          f(
            `${tower(-20, 6, 13)}${tower(-9, 5, 18)}${tower(4, 5, 18)}${tower(14, 6, 13)}${box(-20, -8, 40, 9)}${tower(-3, 6, 13)}${roof(-9.6, -19.6, 6.2, 7, 0)}${roof(3.4, -19.6, 6.2, 7, 0)}`,
            c.near,
          ),
          f(
            `M-2 1V-3.6A2 2 0 0 1 2 -3.6V1Z${winds([
              [-17.6, -10, 1.2, 2.4],
              [16.4, -10, 1.2, 2.4],
              [-7, -15, 1.2, 2.4],
              [6, -15, 1.2, 2.4],
              [-0.6, -10, 1.2, 2.4],
            ])}`,
            c.light,
            0.9,
          ),
        ]),
        f(hill(c, 5, 1.4), c.near),
      ];
    },
  ],
  shrine: [
    '鳥居',
    (c) => [
      moon(c, 0.5, 20, 9),
      f(hill(c, 9, 2.6), c.far, 0.7),
      f(pines(c, 4, 15, 6, 0.2), mix(c.near, c.far, 0.4)),
      put(c, 0.5, 3, 1.1, [
        f(
          `M-12 -17Q0 -14.6 12 -17L12.6 -14.4Q0 -12.4 -12.6 -14.4Z${box(-9.6, -11, 19.2, 1.6)}${box(-0.8, -13.6, 1.6, 3)}M-8.4 -13.6H-6.4L-6 1H-8.6ZM8.4 -13.6H6.4L6 1H8.6Z`,
          c.near,
        ),
      ]),
      f(hill(c, 3, 0.6), c.near),
    ],
  ],
  factory: [
    '工廠',
    (c) => [
      ...buildings(c, 7, 13, 12),
      put(c, 0.5, 1, 1, [
        f(
          `${box(-26, -9, 50, 10)}${[-26, -18, -10, -2]
            .map((x) =>
              polygon([
                [x, -9],
                [x, -14],
                [x + 8, -9],
              ]),
            )
            .join(
              '',
            )}${box(9, -26, 3.4, 18)}${box(15, -22, 3.4, 14)}${box(8.4, -26.6, 4.6, 1.4)}${box(14.4, -22.6, 4.6, 1.4)}`,
          c.near,
        ),
        f(
          winds([-23, -17, -11, -5, 1, 7, 13, 19].map((x) => [x, -6, 3, 2.4] as const)),
          c.light,
          0.85,
        ),
        f(
          `${disc(13, -30, 2.4)}${disc(16.4, -32, 3)}${disc(21, -33.4, 3.6)}${disc(20, -26, 2)}${disc(23, -27, 2.6)}`,
          c.far,
          0.7,
        ),
      ]),
    ],
  ],
  town: [
    '小鎮屋頂',
    (c) => {
      const row = (top: number, k: number) => {
        let d = '';
        for (let x = -3; x < c.w / c.u; ) {
          const w = c.rand.range(7, 12) * k;
          const h = c.rand.range(5, 9) * k + top;
          d +=
            box(x * c.u, c.h - h * c.u, w * c.u, h * c.u) +
            roof(x * c.u, c.h - h * c.u + 1, w * c.u, c.rand.range(3, 6) * k * c.u, 0.8 * c.u);
          if (c.rand.next() < 0.6)
            d += box((x + w * 0.68) * c.u, c.h - (h + 5 * k) * c.u, 1.4 * k * c.u, 4 * k * c.u);
          x += w;
        }
        return d;
      };
      const a = row(5, 1);
      let win = '';
      for (let x = 2; x < c.w / c.u - 2; x += c.rand.range(3, 6))
        win += box(x * c.u, c.h - c.rand.range(4.4, 7) * c.u, 1.3 * c.u, 1.7 * c.u);
      return [f(a, c.far, 0.8), f(row(0, 1.1), c.near), f(win, c.light, 0.9)];
    },
  ],
  park: [
    '遊樂園',
    (c) => {
      const R = 13;
      const wheel = Array.from({ length: 12 }, (_, i) => polar(0, -18, R, i * 30));
      return [
        put(c, 0.72, 2, 1, [
          path(
            `${disc(0, -18, R)}${disc(0, -18, R - 2)}${wheel.map((p) => `M0 -18L${num(p[0])} ${num(p[1])}`).join('')}M-7 1L0 -18L7 1`,
            { stroke: c.near, width: 0.6 },
          ),
          ...wheel.map((p, i) => f(disc(p[0], p[1] + 1, 1.5), i % 2 ? c.near : c.light)),
          f(disc(0, -18, 1.6), c.near),
        ]),
        put(c, 0.24, 2, 1, [
          f(
            `M-13 -8L0 -18L13 -8Q11 -5.6 8.7 -8Q6.4 -5.6 4.3 -8Q2.2 -5.6 0 -8Q-2.2 -5.6 -4.3 -8Q-6.4 -5.6 -8.7 -8Q-11 -5.6 -13 -8Z${box(-11, -8, 1.2, 9)}${box(9.8, -8, 1.2, 9)}${box(-0.5, -21, 1, 13)}M0.4 -21L5 -19.6L0.4 -18Z`,
            c.near,
          ),
          f('M-10 1V-6.6H10V1Z', c.light, 0.5),
        ]),
        f(hill(c, 2.6, 0.5), c.near),
      ];
    },
  ],
  school: [
    '校舍',
    (c) => [
      f(hill(c, 10, 2), c.far, 0.5),
      put(c, 0.5, 2, 1, [
        f(
          `${box(-32, -13, 64, 14)}${box(-6, -19, 12, 20)}${box(-33, -14, 66, 1.4)}${box(-6.8, -20, 13.6, 1.4)}${box(-0.4, -25, 0.8, 5)}`,
          c.near,
        ),
        f(
          winds(
            [-30, -26, -22, -18, -14, -10, 8, 12, 16, 20, 24, 28].flatMap(
              (x) =>
                [
                  [x, -11, 2.4, 2.2],
                  [x, -7, 2.4, 2.2],
                  [x, -3, 2.4, 2.2],
                ] as const,
            ),
          ),
          c.light,
          0.75,
        ),
        f(disc(0, -15, 2.4), c.light),
        path('M0 -16.6V-15H1.2', { stroke: c.near, width: 0.5 }),
        f(box(-2.6, -5, 5.2, 6), c.light, 0.6),
      ]),
      f(hill(c, 2, 0.3), c.near),
    ],
  ],
  shelves: [
    '書架',
    (c) => {
      let a = '';
      let b = '';
      for (let x = 0; x < c.w / c.u; ) {
        const w = c.rand.range(1.2, 3.2);
        const h = c.rand.range(8, 13);
        const d = box(x * c.u, c.h - (h + 2.4) * c.u, (w - 0.2) * c.u, h * c.u);
        if (c.rand.next() < 0.5) a += d;
        else b += d;
        x += w;
      }
      return [
        f(a, c.near),
        f(b, mix(c.near, c.far, 0.55)),
        f(box(0, c.h - 2.6 * c.u, c.w, 2.6 * c.u), c.near),
      ];
    },
  ],
  grass: [
    '草叢與蝶',
    (c) => {
      const blades = (n: number, top: number) => {
        let d = '';
        for (let i = 0; i < n; i++) {
          const x = c.rand.range(0, c.w);
          const h = c.rand.range(0.4, 1) * top * c.u;
          const b = c.rand.signed() * 4 * c.u;
          d += `M${num(x - 0.5 * c.u)} ${num(c.h)}Q${num(x)} ${num(c.h - h * 0.6)} ${num(x + b)} ${num(c.h - h)}Q${num(x + c.u)} ${num(c.h - h * 0.5)} ${num(x + 0.6 * c.u)} ${num(c.h)}Z`;
        }
        return d;
      };
      return [
        f(blades(90, 17), c.far, 0.8),
        f(blades(110, 11), c.near),
        ...[0.16, 0.8, 0.9].map((x, i) =>
          group(
            iconShapes('butterfly', c.near),
            c.w * x,
            c.h - [22, 24, 17][i]! * c.u,
            [0.05, 0.06, 0.036][i]! * c.u,
            [-14, 16, -20][i],
          ),
        ),
      ];
    },
  ],
  cloudSea: [
    '雲海',
    (c) => {
      const puff = (top: number, r: number) => {
        let d = box(0, c.h - top * c.u, c.w, top * c.u);
        for (let x = 0; x < c.w / c.u + r; x += r * 1.2) {
          const q = r * c.rand.range(0.7, 1.15);
          d += disc(x * c.u, c.h - top * c.u, q * c.u);
        }
        return d;
      };
      return [
        f(puff(10, 6), c.far, 0.5),
        f(puff(6, 5), mix(c.near, c.far, 0.6), 0.8),
        f(puff(1.4, 4.4), c.near, 0.9),
      ];
    },
  ],
  stage: [
    '舞台布幕',
    (c) => {
      const folds = (side: number) =>
        Array.from({ length: 5 }, (_, i) => {
          const x0 = i * 3.6 * c.u;
          const x1 = (i + 1) * 3.6 * c.u;
          return f(
            `M${num(side ? c.w - x0 : x0)} 0H${num(side ? c.w - x1 : x1)}C${num(side ? c.w - x1 * 1.1 : x1 * 1.1)} ${num(c.h * 0.4)} ${num(side ? c.w - x1 * 0.8 : x1 * 0.8)} ${num(c.h * 0.7)} ${num(side ? c.w - x1 : x1)} ${num(c.h)}H${num(side ? c.w - x0 : x0)}C${num(side ? c.w - x0 * 0.8 : x0 * 0.8)} ${num(c.h * 0.7)} ${num(side ? c.w - x0 * 1.1 : x0 * 1.1)} ${num(c.h * 0.4)} ${num(side ? c.w - x0 : x0)} 0Z`,
            i % 2 ? c.near : mix(c.near, c.far, 0.35),
          );
        });
      return [
        ...folds(0),
        ...folds(1),
        f(box(0, c.h - 5 * c.u, c.w, 5 * c.u), c.near),
        f(
          Array.from({ length: 9 }, (_, i) =>
            disc((c.w * (i + 0.5)) / 9, c.h - 5 * c.u, 1.2 * c.u),
          ).join(''),
          c.light,
          0.9,
        ),
      ];
    },
  ],
} satisfies Record<string, readonly [string, Draw]>;

export type SceneId = keyof typeof RAW;
export const SCENE_IDS = Object.keys(RAW) as SceneId[];
export const sceneName = (id: SceneId): string => RAW[id][0];
export const sceneShapes = (id: SceneId, c: SceneCtx): Shape[] => (RAW[id][1] as Draw)(c);
