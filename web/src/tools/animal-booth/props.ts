/** 手上拿的東西。原點是手的位置、+y 往上、正面朝 +z。 */
import {
  ball,
  box,
  chain,
  egg,
  type Field,
  type P2,
  type P3,
  plate,
  ring,
  type Shape,
  stick,
} from '@/core/sdf';
import { put } from './base';
import type { Item } from './clothes';
import { any, band, even, line, type Maker, pair } from './kit';
import { bow, cross, heartPlate, heartPts, hoop, knob, starPlate } from './shapes';

/** grip 單手握著、palm 放在手心上、hang 從手往下掛、hug 兩手捧在胸前、both 兩手各一個 */
export type Way = 'grip' | 'palm' | 'hang' | 'hug' | 'both';
export interface Prop extends Item {
  way: Way;
  /** 往哪裡移一點 */
  at?: P3;
  /** 往外側歪幾度 */
  tilt?: number;
  /** 上面可以寫字 */
  text?: boolean;
}
const GOLD = '#e9bd55';
const WHITE = '#fffdf8';
const WOOD = '#9a6a45';
const P = (
  label: string,
  way: Way,
  ink: Item['ink'],
  make: Item['make'],
  more: Partial<Prop> = {},
): Prop => ({ label, way, ink, make, ...more });

/** 立著的圓筒，底在 y＝0 */
const cup = (a: number, b: number, h: number, round = 0.15, inside = 0): Shape => ({
  f: (x, y, z) => {
    const t = Math.max(0, Math.min(1, y / h));
    const q = Math.hypot(x, z);
    const r = a + (b - a) * t;
    const d = q - r + round;
    const e = Math.max(-y, y - h) + round;
    const s = (d > 0 && e > 0 ? Math.hypot(d, e) - round : Math.max(d, e) - round) * 0.92;
    return inside ? Math.max(s, -Math.max(q - r + inside, 0.3 - y) * 0.92) : s;
  },
  at: [0, h / 2, 0],
  r: Math.hypot(h / 2, Math.max(a, b)) + 0.2,
});
const up = (s: Shape | readonly Shape[], y: number, z = 0, x = 0, k = 1): Shape[] =>
  (Array.isArray(s) ? (s as Shape[]) : [s as Shape]).map((v) => put(v, [x, y, z], 0, 0, 0, k));
const pole = (a: number, b: number, r = 0.22): Shape => stick([0, a, 0], [0, b, 0], r, r);
const spiral =
  (turns: number, step: number, r = 0.13): Field =>
  (x, y, z) => {
    const q = Math.hypot(x, y - step);
    const a = Math.atan2(y - step, x) / (Math.PI * 2);
    const v = q / 0.62 - a;
    return Math.max(Math.abs(v - Math.round(v)) * 0.62 - r, q - turns, -99 + z * 0);
  };
/* 二十面體的面 */
const G = (1 + Math.sqrt(5)) / 2;
const FACES: P3[] = (() => {
  const list: P3[] = [];
  const k = 1 / Math.sqrt(3);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      for (const c of [-1, 1]) list.push([a * k, b * k, c * k]);
      const [u, v] = [(a / G) * k, b * G * k];
      list.push([0, u, v], [u, v, 0], [v, 0, u]);
    }
  return list;
})();
const faces = (x: number, y: number, z: number): [number, number] => {
  let [a, b] = [-9, -9];
  for (const n of FACES) {
    const d = x * n[0] + y * n[1] + z * n[2];
    if (d > a) [a, b] = [d, a];
    else if (d > b) b = d;
  }
  return [a, b];
};
const FISH: P2[] = [
  [-2.5, 0.1],
  [-1.7, 1.05],
  [-0.3, 1.35],
  [1.1, 0.8],
  [1.7, 0.35],
  [2.7, 1.2],
  [2.5, 0],
  [2.7, -1.2],
  [1.7, -0.35],
  [1.1, -0.8],
  [-0.3, -1.3],
  [-1.7, -0.95],
];
const rose = (m: Maker, ink: string, at: P3, r: number) =>
  m.put(
    'hold',
    ink,
    [
      ball(at, r * 0.72),
      ...Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return egg(
          [at[0] + Math.cos(a) * r * 0.45, at[1] - r * 0.1, at[2] + Math.sin(a) * r * 0.45],
          [r * 0.62, r * 0.72, r * 0.62],
        );
      }),
    ],
    {
      print: false,
      cell: 0.12,
      m1: (x, _y, z) => {
        const v =
          (Math.hypot(x - at[0], z - at[2]) * 2.2) / r +
          Math.atan2(x - at[0], z - at[2]) / (Math.PI * 2);
        return Math.abs(v - Math.round(v)) * 0.4 - 0.06;
      },
      ink1: 'b',
    },
  );

export const PROP_LIST = {
  /* 冒險與調查 */
  magnifier: P(
    '放大鏡',
    'grip',
    ['#7a4f38', GOLD, '#dff4ff'],
    (m) => {
      m.put('hold', 'a', pole(-1.6, 1.4, 0.36), { mat: 'plastic', print: false });
      m.put('hold', 'b', [...up(hoop(1.75, 0.3), 3.6), pole(1.3, 1.9, 0.26)], {
        mat: 'metal',
        print: false,
      });
      m.put('hold', 'c', up(egg([0, 0, 0], [1.65, 1.65, 0.34]), 3.6), {
        mat: 'glass',
        print: false,
      });
    },
    { tilt: 14 },
  ),
  lantern: P('提燈', 'hang', ['#4a4550', '#ffd66b', GOLD], (m) => {
    m.put(
      'hold',
      'a',
      [
        ...up(cup(1.35, 1.35, 0.4, 0.12), -4.7),
        ...up(cup(1.35, 0.7, 0.8, 0.12), -2.1),
        ...[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + 0.78;
          return stick(
            [Math.sin(a) * 1.15, -4.5, Math.cos(a) * 1.15],
            [Math.sin(a) * 1.15, -2, Math.cos(a) * 1.15],
            0.12,
          );
        }),
        chain(
          [
            [-0.7, -1.4, 0],
            [-0.75, -0.4, 0],
            [0, 0.05, 0],
            [0.75, -0.4, 0],
            [0.7, -1.4, 0],
          ],
          [0.12, 0.12, 0.12, 0.12, 0.12],
        ),
      ],
      { mat: 'metal', cell: 0.12, print: false },
    );
    m.put('hold', 'b', egg([0, -3.2, 0], [0.62, 1.0, 0.62]), { mat: 'glow', print: false });
  }),
  d20: P(
    '二十面骰',
    'palm',
    ['#7a5cc9', '#f6e3a1', '#f6e3a1'],
    (m) =>
      m.put(
        'hold',
        'a',
        { f: (x, y, z) => faces(x, y, z)[0] - 1.9, at: [0, 0, 0], r: 2.5 },
        {
          mat: 'plastic',
          print: false,
          m1: (x, y, z) => {
            const [a, b] = faces(x, y, z);
            return (a - b) * 0.8 - 0.075;
          },
          ink1: 'b',
        },
      ),
    { at: [0, 2.6, 0.4] },
  ),
  dice: P(
    '六面骰',
    'palm',
    ['#fdf6ee', '#d9434f', '#33303c'],
    (m) => {
      const s = put(box([0, 0, 0], [1.25, 1.25, 1.25], 0.35), [0, 0, 0], 14, 28, 6);
      m.put('hold', 'a', s, { mat: 'plastic', print: false });
      m.put('hold', 'b', put(egg([0, 0, 1.22], [0.42, 0.42, 0.12]), [0, 0, 0], 14, 28, 6), {
        print: false,
        mat: 'plastic',
        cell: 0.09,
      });
      m.put(
        'hold',
        'c',
        [
          [-0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
          [0.5, -0.5],
          [0, 0],
        ].map(([a, b]) =>
          put(egg([-1.22, a as number, b as number], [0.12, 0.22, 0.22]), [0, 0, 0], 14, 28, 6),
        ),
        { print: false, mat: 'plastic', cell: 0.08 },
      );
    },
    { at: [0, 2.2, 0.4] },
  ),
  grimoire: P('魔法書', 'hug', ['#5b3f8f', GOLD, '#fbf3e2'], (m) => {
    m.put(
      'hold',
      'a',
      [
        box([0, 0, 0.55], [2.1, 2.5, 0.16], 0.14),
        box([0, 0, -0.55], [2.1, 2.5, 0.16], 0.14),
        box([-2.0, 0, 0], [0.2, 2.5, 0.65], 0.18),
      ],
      { mat: 'leather', print: false },
    );
    m.put('hold', 'c', box([0.05, 0, 0], [1.9, 2.3, 0.45], 0.06), { mat: 'paper', print: false });
    m.put(
      'hold',
      'b',
      [
        ...up(starPlate(1.0, 0.2, 0.1), 0.1, 0.78),
        ...up(hoop(1.35, 0.1), 0.1, 0.75),
        ...[
          [1.85, 2.25],
          [1.85, -2.25],
          [-1.85, 2.25],
          [-1.85, -2.25],
        ].map(([x, y]) => box([x as number, y as number, 0.6], [0.34, 0.34, 0.2], 0.12)),
      ],
      { mat: 'metal', print: false, cell: 0.1 },
    );
  }),
  openbook: P('打開的書', 'hug', ['#b0444c', '#fbf6ea', '#8f8577'], (m) => {
    const page = (t: number, y0: number): Shape => ({
      f: (x, y, z) => {
        const v = Math.abs(x);
        const h = y0 + 0.34 * Math.sin(Math.min(1, v / 2.9) * 2.6);
        return Math.max(Math.abs(z - h) - t, v - 2.9, Math.abs(y) - 1.95) * 0.85;
      },
      at: [0, 0, 0.2],
      r: 3.7,
    });
    m.put(
      'hold',
      'a',
      put(
        { ...page(0.14, -0.25), f: (x, y, z) => page(0.14, -0.25).f(x * 0.95, y * 0.93, z) },
        [0, 0, 0],
        -48,
      ),
      { mat: 'leather', print: false },
    );
    m.put('hold', 'b', put(page(0.24, 0.1), [0, 0, 0], -48), { mat: 'paper', print: false });
    m.put(
      'hold',
      'c',
      put(page(0.02, 0.35), [0, 0, 0], -48).at
        ? [0.9, 0.3, -0.3, -0.9, -1.4, 1.4].flatMap((y) =>
            [1.4, -1.4].map((x) =>
              put(box([x, y, 0.62], [0.95, 0.06, 0.05], 0.03), [0, 0, 0], -48),
            ),
          )
        : [],
      { cell: 0.07, print: false },
    );
  }),
  scroll: P('藏寶圖', 'hug', ['#f3e0b5', '#b5894f', '#d9434f'], (m) => {
    m.put(
      'hold',
      'a',
      {
        f: (x, y, z) =>
          Math.max(
            Math.abs(z - 0.12 * Math.sin(x * 1.4)) - 0.12,
            Math.abs(x) - 2.7,
            Math.abs(y) - 1.8,
          ) * 0.85,
        at: [0, 0, 0],
        r: 3.4,
      },
      {
        mat: 'paper',
        print: false,
        m1: line(
          [
            [-1.9, -0.9],
            [-1.2, 0.2],
            [-0.2, -0.3],
            [0.5, 0.5],
            [1.2, 0.3],
          ],
          0.09,
          0,
        ),
        ink1: 'b',
        m2: any(
          line(
            [
              [1.3, 0.9],
              [2.1, 0.1],
            ],
            0.13,
            0,
          ),
          line(
            [
              [2.1, 0.9],
              [1.3, 0.1],
            ],
            0.13,
            0,
          ),
        ),
        ink2: 'c',
      },
    );
    m.put(
      'hold',
      'b',
      [1, -1].map((k) => stick([k * 2.75, -2.1, 0], [k * 2.75, 2.1, 0], 0.32, 0.32)),
      { print: false },
    );
  }),
  wand: P(
    '星星魔杖',
    'grip',
    ['#ff9cc0', '#ffd45e', WHITE],
    (m) => {
      m.put('hold', 'a', pole(-1.6, 3.4, 0.24), { mat: 'plastic', print: false });
      m.put('hold', 'b', up(starPlate(1.55, 0.6, 0.4), 4.7), { mat: 'plastic', print: false });
      m.put(
        'hold',
        'c',
        bow(1.1).map((s) => put(s, [0, 3.0, 0.25], 0, 0, 0, 0.85)),
        { mat: 'satin', print: false, cell: 0.1 },
      );
    },
    { tilt: 12 },
  ),
  staff: P('法杖', 'grip', [WOOD, '#6fd0e8', GOLD], (m) => {
    m.put(
      'hold',
      'a',
      [
        chain(
          [
            [0, -4.4, 0],
            [0.1, 0, 0],
            [0, 4.4, 0],
          ],
          [0.24, 0.3, 0.34],
        ),
        chain(
          [
            [0, 4.3, 0],
            [-1.1, 5.2, 0],
            [-0.9, 6.7, 0],
            [0.3, 7.4, 0],
          ],
          [0.36, 0.34, 0.28, 0.16],
        ),
        chain(
          [
            [0, 4.3, 0],
            [0.9, 5.0, 0],
            [1.1, 5.9, 0],
          ],
          [0.32, 0.26, 0.14],
        ),
      ],
      { k: 0.2, print: false },
    );
    m.put('hold', 'b', ball([0.05, 6.0, 0], 0.85), { mat: 'plastic', print: false });
    m.put('hold', 'c', up(cup(0.45, 0.45, 0.35, 0.1), 3.3), {
      mat: 'metal',
      cell: 0.1,
      print: false,
    });
  }),
  sword: P(
    '長劍',
    'grip',
    ['#dfe5ee', '#7a3f3a', GOLD],
    (m) => {
      m.put(
        'hold',
        'a',
        {
          f: (x, y, z) => {
            const w = 0.62 * Math.min(1, (7.6 - y) / 1.2);
            return Math.max(Math.abs(x) + Math.abs(z) * 2.6 - w, 1.1 - y, y - 7.6) * 0.36;
          },
          at: [0, 4.3, 0],
          r: 3.6,
        },
        { mat: 'metal', print: false, cell: 0.13 },
      );
      m.put('hold', 'b', pole(-1.3, 0.9, 0.3), { mat: 'leather', print: false });
      m.put(
        'hold',
        'c',
        [
          box([0, 1.1, 0], [1.45, 0.24, 0.34], 0.2),
          ball([0, -1.6, 0], 0.45),
          pair(ball([1.5, 1.1, 0], 0.36)),
        ],
        { mat: 'metal', print: false },
      );
    },
    { tilt: 10 },
  ),
  shield: P('盾牌', 'hug', ['#4d69ad', '#dfe5ee', GOLD], (m) => {
    const s = (k: number, t: number): Shape =>
      plate(
        [
          [-2.3 * k, 2.2 * k],
          [0, 2.7 * k],
          [2.3 * k, 2.2 * k],
          [2.2 * k, -0.4 * k],
          [1.3 * k, -2.0 * k],
          [0, -3.0 * k],
          [-1.3 * k, -2.0 * k],
          [-2.2 * k, -0.4 * k],
        ],
        t,
        { round: 0.2 },
      );
    m.put('hold', 'b', s(1.12, 0.5), { mat: 'metal', print: false });
    m.put('hold', 'a', s(0.95, 0.8), {});
    m.put(
      'hold',
      'c',
      cross(1.35, 0.3).map((c) => put(c, [0, 0.1, 0.45])),
      { mat: 'metal', print: false },
    );
  }),
  bowarrow: P('弓', 'grip', [WOOD, '#f4efe2', '#e2574c'], (m) => {
    m.put(
      'hold',
      'a',
      chain(
        [
          [-1.7, 4.1, 0],
          [0.1, 2.6, 0],
          [0.5, 0, 0],
          [0.1, -2.6, 0],
          [-1.7, -4.1, 0],
        ],
        [0.16, 0.28, 0.34, 0.28, 0.16],
      ),
      { print: false },
    );
    m.put('hold', 'b', stick([-1.7, 4.0, 0], [-1.7, -4.0, 0], 0.06), { cell: 0.07, print: false });
    m.put(
      'hold',
      'c',
      bow(0.6).map((s) => put(s, [0.35, 1.2, 0.3], 0, 0, 0, 0.6)),
      { cell: 0.09, print: false },
    );
  }),
  axe: P('戰斧', 'grip', ['#cbd3de', WOOD, GOLD], (m) => {
    m.put('hold', 'b', pole(-3.6, 5.0, 0.28), { print: false });
    m.put(
      'hold',
      'a',
      pair(
        plate(
          [
            [0.2, 3.2],
            [1.3, 2.6],
            [2.5, 1.9],
            [2.9, 3.6],
            [2.5, 5.3],
            [1.3, 4.6],
            [0.2, 4.2],
          ],
          0.36,
          { round: 0.14 },
        ),
      ),
      { mat: 'metal', print: false },
    );
    m.put('hold', 'c', ball([0, 5.2, 0], 0.42), { mat: 'metal', print: false });
  }),
  potion: P(
    '藥水',
    'palm',
    ['#f07fa8', '#eaf6ff', '#9a6a45'],
    (m) => {
      m.put(
        'hold',
        'a',
        {
          ...ball([0, 1.5, 0], 1.36),
          f: (x, y, z) => Math.max(Math.hypot(x, y - 1.5, z) - 1.36, y - 2.0),
        },
        { mat: 'plastic', print: false },
      );
      m.put(
        'hold',
        'b',
        [
          ball([0, 1.5, 0], 1.6),
          stick([0, 2.7, 0], [0, 3.7, 0], 0.62, 0.56),
          ring([0, 3.75, 0], 0.62, 0.2),
        ],
        { mat: 'glass', print: false },
      );
      m.put('hold', 'c', stick([0, 3.7, 0], [0, 4.2, 0], 0.5, 0.52), { print: false });
      m.put(
        'hold',
        WHITE,
        [ball([0.5, 1.6, 1.0], 0.17), ball([-0.3, 1.1, 1.2], 0.13), ball([-0.6, 1.8, 0.9], 0.11)],
        { mat: 'glow', print: false, cell: 0.07 },
      );
    },
    { at: [0, 1.0, 0.4] },
  ),
  torch: P('火把', 'grip', [WOOD, '#ff9a3d', '#ffe07a'], (m) => {
    m.put(
      'hold',
      'a',
      [stick([0, -2.4, 0], [0, 2.4, 0], 0.26, 0.42), ...up(cup(0.55, 0.8, 0.9, 0.15), 2.2)],
      { print: false },
    );
    m.put(
      'hold',
      'b',
      [
        egg([0, 3.9, 0], [0.95, 1.2, 0.95]),
        stick([0, 4.4, 0], [0.25, 6.2, 0], 0.6, 0.08),
        stick([0.5, 4.0, 0], [0.95, 5.2, 0], 0.4, 0.06),
      ],
      { k: 0.4, mat: 'glow', print: false },
    );
    m.put('hold', 'c', egg([0, 3.75, 0.55], [0.55, 0.8, 0.55]), { mat: 'glow', print: false });
  }),
  candle: P(
    '燭台',
    'palm',
    [WHITE, GOLD, '#ffb347'],
    (m) => {
      m.put(
        'hold',
        'b',
        [...up(cup(1.1, 1.5, 0.35, 0.12), 0), put(hoop(0.45, 0.13), [1.75, 0.35, 0])],
        { mat: 'metal', print: false },
      );
      m.put(
        'hold',
        'a',
        [
          ...up(cup(0.6, 0.6, 2.2, 0.15), 0.3),
          stick([0.45, 2.3, 0.3], [0.5, 1.6, 0.34], 0.18, 0.13),
        ],
        { mat: 'plastic', print: false, k: 0.1 },
      );
      m.put(
        'hold',
        'c',
        [egg([0, 3.1, 0], [0.32, 0.5, 0.32]), stick([0, 3.2, 0], [0.05, 3.95, 0], 0.24, 0.04)],
        { mat: 'glow', k: 0.15, print: false, cell: 0.1 },
      );
    },
    { at: [0, 1.1, 0.4] },
  ),
  key: P(
    '大鑰匙',
    'grip',
    [GOLD, '#d9434f', '#d9434f'],
    (m) => {
      m.put(
        'hold',
        'a',
        [
          pole(-1.6, 3.2, 0.3),
          ...up(hoop(1.05, 0.34), 4.4),
          put(ball([0, 0, 0], 0.42), [0, 5.85, 0]),
          box([0.75, -1.3, 0], [0.6, 0.24, 0.22], 0.12),
          box([0.6, -0.55, 0], [0.45, 0.24, 0.22], 0.12),
        ],
        { mat: 'metal', print: false },
      );
      m.put('hold', 'b', up(heartPlate(0.62, 0.4, 0.25), 4.4), {
        mat: 'plastic',
        cell: 0.1,
        print: false,
      });
    },
    { tilt: 12 },
  ),
  crystal: P('水晶球', 'hug', ['#b9d8ff', '#6a4a9c', '#ffffff'], (m) => {
    m.put('hold', 'a', ball([0, 0.4, 0], 1.95), { mat: 'glass', print: false });
    m.put('hold', '#8f7df0', ball([0, 0.3, -0.2], 1.25), {
      mat: 'glow',
      print: false,
      m1: (x, y, z) => Math.sin(x * 3 + y * 2) * Math.cos(z * 3 - y) * 0.5 + 0.15,
      ink1: '#f3b6ec',
    });
    m.put('hold', 'c', up(starPlate(0.42, 0.2, 0.1, 4, 0.35), 0.9, 1.35, 0.4), {
      mat: 'glow',
      print: false,
      cell: 0.07,
    });
    m.put('hold', 'b', up(cup(1.6, 1.1, 0.9, 0.3), -2.2), { mat: 'satin', print: false });
  }),
  letter: P('邀請函', 'hug', ['#fff3e2', '#d9434f', '#e3c9a4'], (m) => {
    m.put('hold', 'a', box([0, 0, 0], [2.4, 1.6, 0.12], 0.1), {
      mat: 'paper',
      print: false,
      m1: any(
        line(
          [
            [-2.4, 1.6],
            [0, -0.2],
            [2.4, 1.6],
          ],
          0.06,
          0,
        ),
        line(
          [
            [-2.4, -1.6],
            [-0.7, 0.2],
          ],
          0.045,
          0,
        ),
        line(
          [
            [2.4, -1.6],
            [0.7, 0.2],
          ],
          0.045,
          0,
        ),
      ),
      ink1: 'c',
    });
    m.put('hold', 'b', up(heartPlate(0.55, 0.3, 0.2), -0.1, 0.2), {
      mat: 'plastic',
      print: false,
      cell: 0.09,
    });
  }),
  chest: P('寶箱', 'hug', ['#a8693c', GOLD, '#ffe07a'], (m) => {
    m.put(
      'hold',
      'a',
      [
        box([0, -0.7, 0], [2.3, 1.1, 1.5], 0.15),
        put(box([0, 0.95, 0], [2.3, 0.75, 1.5], 0.6), [0, 0.1, -1.4], -38),
      ],
      { print: false, m1: even((x) => Math.abs(x - 1.5) - 0.24), ink1: 'b' },
    );
    m.put(
      'hold',
      'c',
      [
        egg([0, 0.45, 0], [2.0, 0.6, 1.2]),
        ball([0.8, 0.95, 0.3], 0.42),
        ball([-0.6, 0.95, 0.4], 0.45),
        ball([-0.1, 1.0, -0.2], 0.45),
        ball([1.4, 0.7, 0.4], 0.35),
      ],
      { mat: 'metal', print: false },
    );
    m.put('hold', 'b', up(knob(0.5), -0.2, 1.5), { mat: 'metal', print: false });
  }),
  scythe: P('死神鐮刀', 'grip', ['#c3cad6', '#5a4050', '#d9434f'], (m) => {
    m.put('hold', 'b', pole(-4.2, 6.6, 0.26), { print: false });
    m.put(
      'hold',
      'a',
      {
        f: (x, y, z) => {
          const d = Math.hypot(x + 0.2, y - 2.6) - 4.3;
          const e = Math.hypot(x + 0.6, y - 1.7) - 4.35;
          return Math.max(d, -e, Math.abs(z) - 0.14, x - 0.3, 4.2 - y + (x + 4.2) * 0) * 0.85;
        },
        at: [-2, 5.6, 0],
        r: 3.6,
      },
      { mat: 'metal', print: false, cell: 0.1 },
    );
    m.put('hold', 'c', ball([0, 6.5, 0], 0.42), { mat: 'plastic', print: false });
  }),
  /* 告示與應援 */
  sign: P(
    '手舉牌',
    'hug',
    [WHITE, '#f2a0ae', WOOD],
    (m) => {
      m.put('hold', 'b', box([0, 0, -0.15], [3.9, 2.7, 0.24], 0.22), { print: false });
      m.put('hold', 'a', box([0, 0, 0.05], [3.55, 2.35, 0.2], 0.12), {
        mat: 'paper',
        sign: true,
        print: false,
      });
    },
    { text: true, at: [0, 0.6, 0] },
  ),
  picket: P(
    '立牌',
    'grip',
    [WHITE, '#8fb8ec', WOOD],
    (m) => {
      m.put('hold', 'c', stick([0, -7.8, -0.3], [0, 0, -0.3], 0.26), { print: false });
      m.put('hold', 'b', box([0, 0, -0.15], [3.9, 2.7, 0.24], 0.7), { print: false });
      m.put('hold', 'a', box([0, 0, 0.05], [3.55, 2.35, 0.2], 0.55), {
        mat: 'paper',
        sign: true,
        print: false,
      });
    },
    { text: true, at: [0, 5.6, 0.5] },
  ),
  uchiwa: P(
    '應援扇',
    'grip',
    ['#33303c', '#ff8fb0', WHITE],
    (m) => {
      m.put('hold', 'c', [stick([0, -4.6, 0], [0, -1.8, 0], 0.24, 0.3)], {
        mat: 'plastic',
        print: false,
      });
      m.put('hold', 'b', egg([0, 0, 0], [3.7, 2.75, 0.24]), { mat: 'plastic', print: false });
      m.put(
        'hold',
        'a',
        {
          f: (x, y, z) =>
            Math.max(Math.hypot(x / 3.45, y / 2.5) * 2.5 - 2.5, Math.abs(z - 0.18) - 0.16) * 0.9,
          at: [0, 0, 0.2],
          r: 3.6,
        },
        { mat: 'paper', sign: true, print: false },
      );
    },
    { text: true, at: [0, 3.9, 0.4] },
  ),
  flag: P('小旗子', 'grip', ['#f2647c', WOOD, GOLD], (m) => {
    m.put('hold', 'b', pole(-1.8, 5.4, 0.17), { print: false, cell: 0.12 });
    m.put('hold', 'c', ball([0, 5.6, 0], 0.34), { mat: 'metal', print: false });
    m.put(
      'hold',
      'a',
      {
        f: (x, y, z) =>
          Math.max(
            Math.abs(z - 0.22 * Math.sin(x * 1.5)) - 0.09,
            -x,
            x - 3.7,
            Math.abs(y - 4.0) - 1.15,
          ) * 0.85,
        at: [1.9, 4, 0],
        r: 2.4,
      },
      { cell: 0.12 },
    );
  }),
  lightstick: P(
    '應援手燈',
    'grip',
    ['#8fd4ff', WHITE, '#ffd45e'],
    (m) => {
      m.put(
        'hold',
        'b',
        [...up(cup(0.42, 0.5, 2.6, 0.2), -1.5), ...up(cup(0.9, 1.0, 0.5, 0.15), 1.0)],
        { mat: 'plastic', print: false },
      );
      m.put('hold', 'a', { ...ball([0, 2.8, 0], 1.5) }, { mat: 'glass', print: false });
      m.put('hold', 'c', up(starPlate(0.85, 0.5, 0.35), 2.8), { mat: 'glow', print: false });
    },
    { tilt: 10 },
  ),
  pompoms: P('啦啦隊彩球', 'both', ['#ffd45e', '#ff8fb0', '#ff8fb0'], (m) =>
    m.put(
      'arm',
      'a',
      Array.from({ length: 46 }, (_, i) => {
        const y = 1 - ((i + 0.5) / 46) * 2;
        const a = i * 2.399;
        const q = Math.sqrt(1 - y * y);
        return stick(
          [0, -3.1, 0.1],
          [Math.cos(a) * q * 2.3, -3.1 + y * 2.3, 0.1 + Math.sin(a) * q * 2.3],
          0.5,
          0.2,
        );
      }),
      {
        mat: 'satin',
        print: false,
        m1: (x, y, z) => {
          const i = Math.round(
            ((1 -
              Math.max(-1, Math.min(1, (y + 3.1) / Math.max(0.01, Math.hypot(x, y + 3.1, z))))) /
              2) *
              7,
          );
          return i % 2 ? -0.2 : 0.2;
        },
        ink1: 'b',
      },
    ),
  ),
  mic: P(
    '麥克風',
    'grip',
    ['#33303c', '#c9ced8', '#ff8fb0'],
    (m) => {
      m.put('hold', 'a', stick([0, -1.6, 0], [0, 1.6, 0], 0.36, 0.56), {
        mat: 'plastic',
        print: false,
        m1: band(1.0, 1.25),
        ink1: 'c',
      });
      m.put('hold', 'b', ball([0, 2.4, 0], 0.98), { mat: 'metal', print: false });
    },
    { tilt: -14, at: [0, 0.4, 0.8] },
  ),
  trophy: P('獎盃', 'hug', [GOLD, '#5a4632', WHITE], (m) => {
    m.put(
      'hold',
      'a',
      [
        ...up(cup(0.9, 1.7, 2.6, 0.2, 0.3), -0.2),
        pole(-1.6, 0, 0.32),
        egg([0, -1.6, 0], [0.9, 0.3, 0.9]),
        pair(
          chain(
            [
              [1.6, 1.9, 0],
              [2.6, 1.7, 0],
              [2.5, 0.7, 0],
              [1.2, 0.3, 0],
            ],
            [0.2, 0.2, 0.2, 0.2],
          ),
        ),
      ],
      { mat: 'metal', print: false },
    );
    m.put('hold', 'b', up(box([0, 0, 0], [1.2, 0.5, 1.2], 0.12), -2.2), { print: false });
    m.put('hold', 'c', up(starPlate(0.6, 0.2, 0.12), 1.1, 1.45), {
      mat: 'metal',
      print: false,
      cell: 0.09,
    });
  }),
  /* 花與禮物 */
  bouquet: P(
    '花束',
    'hug',
    ['#f59db4', '#fff0f3', '#8fbf7c'],
    (m) => {
      m.put(
        'hold',
        '#fff6ea',
        {
          f: (x, y, z) => {
            const t = Math.max(0, Math.min(1, (y + 3) / 3.6));
            const a = Math.atan2(x, z);
            const r = 0.5 + t * 1.9 + 0.12 * Math.sin(a * 9) * t;
            return Math.max(Math.hypot(x, z) - r, -3 - y, y - 0.6 - 0.3 * Math.sin(a * 5)) * 0.75;
          },
          at: [0, -1.2, 0],
          r: 3.2,
        },
        { mat: 'paper', print: false },
      );
      m.put(
        'hold',
        'c',
        [
          [-1.7, 1.2, 0.6],
          [1.8, 1.1, 0.4],
          [0, 2.4, -0.4],
          [-0.9, 0.6, 1.6],
          [1.1, 0.5, 1.6],
        ].map((p) => egg(p as unknown as P3, [0.75, 0.75, 0.55])),
        { print: false },
      );
      for (const [i, p] of (
        [
          [-1.15, 1.6, 0.8],
          [1.15, 1.7, 0.7],
          [0, 1.15, 1.6],
          [0, 2.35, 0.4],
          [-1.75, 0.9, -0.2],
          [1.9, 0.9, -0.2],
        ] as P3[]
      ).entries())
        rose(m, i % 2 ? '#fff0f3' : 'a', p, 0.98);
      m.put(
        'hold',
        'a',
        bow(1.3).map((s) => put(s, [0, -1.2, 1.7], -16)),
        { mat: 'satin', print: false, cell: 0.11 },
      );
    },
    { at: [0, 0.8, 0] },
  ),
  rose: P(
    '一朵玫瑰',
    'grip',
    ['#d9344a', '#a8203a', '#5f8a4a'],
    (m) => {
      m.put(
        'hold',
        'c',
        [
          chain(
            [
              [0, -1.8, 0],
              [0.1, 0.5, 0],
              [0, 2.9, 0],
            ],
            [0.13, 0.15, 0.16],
          ),
          put(egg([0.85, 0, 0], [0.95, 0.42, 0.13]), [0.1, 1.4, 0], 0, 0, 30),
          put(egg([-0.85, 0, 0], [0.95, 0.42, 0.13]), [0.1, 0.9, 0], 0, 0, -30),
          egg([0, 2.95, 0], [0.6, 0.3, 0.6]),
        ],
        { print: false, cell: 0.1 },
      );
      rose(m, 'a', [0, 3.8, 0], 1.15);
    },
    { tilt: 14 },
  ),
  sunflower: P(
    '向日葵',
    'grip',
    ['#ffc93d', '#7a4f2c', '#6fa552'],
    (m) => {
      m.put(
        'hold',
        'c',
        [pole(-1.8, 3.4, 0.2), put(egg([1.0, 0, 0], [1.1, 0.55, 0.14]), [0, 1.2, 0], 0, 0, 26)],
        { print: false },
      );
      m.put(
        'hold',
        'a',
        Array.from({ length: 13 }, (_, i) => {
          const a = (i / 13) * Math.PI * 2;
          return put(
            egg([0, 1.65, 0], [0.42, 0.85, 0.16]),
            [0, 4.6, 0.1],
            -10,
            0,
            (a * 180) / Math.PI,
          );
        }),
        { print: false, cell: 0.11 },
      );
      m.put('hold', 'b', put(egg([0, 0, 0], [1.2, 1.2, 0.42]), [0, 4.6, 0.25], -10), {
        print: false,
        mat: 'knit',
      });
    },
    { tilt: 10 },
  ),
  balloon: P(
    '氣球',
    'hang',
    ['#ff7f97', WHITE, WHITE],
    (m) => {
      m.put(
        'hold',
        'a',
        [egg([0, 12.2, 0], [2.3, 2.7, 2.3]), stick([0, 9.2, 0], [0, 9.6, 0], 0.4, 0.14)],
        { mat: 'plastic', print: false },
      );
      m.put(
        'hold',
        'b',
        chain(
          [
            [0, 0, 0],
            [0.4, 3, 0],
            [-0.3, 6, 0],
            [0, 9.3, 0],
          ],
          [0.07, 0.07, 0.07, 0.07],
        ),
        { cell: 0.08, print: false },
      );
    },
    { tilt: 8 },
  ),
  heartballoon: P(
    '愛心氣球',
    'hang',
    ['#f2546e', WHITE, WHITE],
    (m) => {
      m.put('hold', 'a', up(plate(heartPts(2.6), 1.7, { round: 0.85 }), 11.6), {
        mat: 'plastic',
        print: false,
      });
      m.put(
        'hold',
        'b',
        chain(
          [
            [0, 0, 0],
            [0.4, 3, 0],
            [-0.3, 6, 0],
            [0, 9.2, 0],
          ],
          [0.07, 0.07, 0.07, 0.07],
        ),
        { cell: 0.08, print: false },
      );
    },
    { tilt: 8 },
  ),
  heart: P('抱愛心', 'hug', ['#f2647c', WHITE, WHITE], (m) =>
    m.put('hold', 'a', up(plate(heartPts(2.7), 1.9, { round: 0.95 }), 0.2), {
      mat: 'fur',
      print: false,
    }),
  ),
  star: P('抱星星', 'hug', ['#ffd45e', '#33272f', '#f7a2a8'], (m) =>
    m.put('hold', 'a', up(starPlate(2.9, 1.6, 0.9, 5, 0.6), 0), {
      mat: 'fur',
      print: false,
      m1: even((x, y, z) => Math.max(Math.hypot(x - 0.65, y - 0.15) - 0.27, -z)),
      m2: even((x, y, z) => Math.max(Math.hypot(x - 1.1, (y + 0.35) * 1.3) - 0.24, -z)),
    }),
  ),
  gift: P('禮物', 'hug', ['#8fc4f5', '#fff0a8', WHITE], (m) => {
    m.put('hold', 'a', box([0, -0.3, 0], [2.0, 1.7, 1.7], 0.16), {
      m1: any(
        (x) => Math.abs(x) - 0.36,
        (_x, _y, z) => Math.abs(z) - 0.36,
      ),
      ink1: 'b',
    });
    m.put(
      'hold',
      'b',
      bow(0).map((s) => put(s, [0, 1.8, 0.3], -20, 0, 0, 1.25)),
      { mat: 'satin', print: false },
    );
  }),
  teddy: P('小熊玩偶', 'hug', ['#d9a671', '#fbe6cb', '#4a3330'], (m) => {
    m.put(
      'hold',
      'a',
      [
        egg([0, 1.2, 0], [1.75, 1.5, 1.35]),
        egg([0, -1.0, 0], [1.35, 1.3, 1.15]),
        pair(egg([1.25, 2.3, 0], [0.6, 0.6, 0.4])),
        pair(egg([1.35, -0.5, 0.4], [0.5, 0.75, 0.5])),
        pair(egg([0.85, -2.0, 0.6], [0.65, 0.6, 0.8])),
      ],
      {
        mat: 'fur',
        print: false,
        k: 0.12,
        m1: any(
          (x, y, z) => Math.max(Math.hypot(x, (y + 0.95) * 0.95) - 0.8, 0.4 - z),
          (x, y, z) => Math.max(Math.hypot(x * 0.9, y - 0.8) - 0.52, 0.8 - z),
        ),
        ink1: 'b',
        m2: any(
          even((x, y, z) => Math.max(Math.hypot(x - 0.72, y - 1.35) - 0.19, -z)),
          (x, y, z) => Math.max(Math.hypot(x * 0.8, y - 0.98) - 0.18, -z),
        ),
        ink2: 'c',
      },
    );
    m.put(
      'hold',
      '#e2574c',
      bow(0).map((s) => put(s, [0, -0.15, 1.15], 0, 0, 0, 0.6)),
      { mat: 'satin', cell: 0.09, print: false },
    );
  }),
  /* 吃的 */
  cake: P(
    '草莓蛋糕',
    'palm',
    [WHITE, '#ee5765', '#ffd98a'],
    (m) => {
      m.put('hold', '#dfe6f0', up(cup(2.0, 2.3, 0.25, 0.1), 0), { mat: 'plastic', print: false });
      m.put('hold', 'c', up(cup(1.75, 1.75, 1.9, 0.25), 0.25), {
        print: false,
        m1: any(band(1.35, 9), band(0.85, 1.05)),
        ink1: 'a',
      });
      m.put(
        'hold',
        'a',
        Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return ball([Math.cos(a) * 1.35, 2.25, Math.sin(a) * 1.35], 0.4);
        }),
        { print: false },
      );
      m.put(
        'hold',
        'b',
        [
          egg([0, 2.75, 0], [0.68, 0.8, 0.68]),
          ...[0, 2, 4, 6].map((i) => {
            const a = (i / 8) * Math.PI * 2 + 0.39;
            return egg([Math.cos(a) * 1.35, 2.5, Math.sin(a) * 1.35], [0.3, 0.38, 0.3]);
          }),
        ],
        { mat: 'plastic', print: false, cell: 0.11 },
      );
    },
    { at: [0, 1.1, 0.5] },
  ),
  birthday: P(
    '生日蛋糕',
    'hug',
    ['#ffc3d0', WHITE, '#ffb347'],
    (m) => {
      m.put(
        'hold',
        'a',
        [...up(cup(2.3, 2.3, 1.7, 0.25), -1.8), ...up(cup(1.6, 1.6, 1.3, 0.25), -0.2)],
        {
          print: false,
          m1: (x, y, z) => {
            const a = Math.atan2(x, z);
            const wave = 0.22 * Math.cos(a * 9);
            return y > -0.15 ? 0.75 + wave - y : -0.65 + wave - y;
          },
          ink1: 'b',
        },
      );
      m.put(
        'hold',
        '#8fc4f5',
        [-0.8, 0, 0.8].map((x) => stick([x, 1.0, 0.3], [x, 2.1, 0.3], 0.13)),
        { cell: 0.09, print: false },
      );
      m.put(
        'hold',
        'c',
        [-0.8, 0, 0.8].map((x) => egg([x, 2.5, 0.3], [0.2, 0.34, 0.2])),
        { mat: 'glow', cell: 0.08, print: false },
      );
    },
    { at: [0, 0.6, 0] },
  ),
  icecream: P(
    '冰淇淋',
    'grip',
    ['#ffb7c8', '#fff3d8', '#e0a05a'],
    (m) => {
      m.put('hold', 'c', stick([0, -1.6, 0], [0, 1.6, 0], 0.18, 1.15), {
        print: false,
        mat: 'knit',
      });
      m.put('hold', 'a', [ball([0, 2.4, 0], 1.45), ring([0, 1.75, 0], 1.2, 0.38)], {
        k: 0.2,
        print: false,
      });
      m.put('hold', 'b', ball([0.1, 4.1, 0], 1.12), { print: false });
      m.put('hold', '#d9344a', ball([0.1, 5.3, 0], 0.42), { mat: 'plastic', print: false });
    },
    { tilt: 8 },
  ),
  lollipop: P(
    '棒棒糖',
    'grip',
    ['#ff8fb0', WHITE, WHITE],
    (m) => {
      m.put('hold', 'c', pole(-1.7, 2.4, 0.17), { mat: 'plastic', cell: 0.11, print: false });
      m.put('hold', 'a', up(egg([0, 0, 0], [1.8, 1.8, 0.62]), 4.0), {
        mat: 'plastic',
        print: false,
        m1: spiral(9, 4.0),
        ink1: 'b',
      });
    },
    { tilt: 12 },
  ),
  candycane: P('拐杖糖', 'grip', [WHITE, '#d9344a', '#4f8a5b'], (m) => {
    m.put(
      'hold',
      'a',
      chain(
        [
          [0, -1.8, 0],
          [0, 3.6, 0],
          [0.5, 4.7, 0],
          [1.6, 4.8, 0],
          [2.1, 3.8, 0],
        ],
        [0.42, 0.42, 0.42, 0.42, 0.42],
      ),
      {
        mat: 'plastic',
        print: false,
        m1: (x, y, z) => {
          const v = (y + x * 0.9 + z * 0.4) * 1.0;
          return Math.abs(v - Math.round(v)) * 0.7 - 0.17;
        },
        ink1: 'b',
      },
    );
    m.put(
      'hold',
      'c',
      bow(0.9).map((s) => put(s, [0, 2.1, 0.4], 0, 0, 0, 0.8)),
      { mat: 'satin', print: false, cell: 0.1 },
    );
  }),
  boba: P(
    '珍珠奶茶',
    'palm',
    ['#e2bd92', '#3f2c26', '#f2869c'],
    (m) => {
      m.put('hold', 'a', up(cup(1.0, 1.35, 3.2, 0.2), 0), {
        mat: 'plastic',
        print: false,
        m1: (x, y, z) => {
          if (y > 1.35) return 1;
          const u = (Math.atan2(x, z) * 6) / Math.PI;
          const v = y / 0.48;
          const q = Math.floor(v);
          const s = u + (q % 2) * 0.5;
          return Math.hypot((s - Math.round(s)) * 0.62, (v - q - 0.5) * 0.48) - 0.2;
        },
        ink1: 'b',
      });
      m.put(
        'hold',
        WHITE,
        [
          ...up(cup(1.48, 1.48, 0.3, 0.1), 3.15),
          {
            ...ball([0, 3.4, 0], 1.3),
            f: (x, y, z) => Math.max(Math.hypot(x, (y - 3.4) * 1.3, z) - 1.25, 3.4 - y),
          },
        ],
        { mat: 'plastic', print: false },
      );
      m.put('hold', 'c', stick([0.1, 3.8, 0], [0.55, 6.1, 0], 0.26), {
        mat: 'plastic',
        print: false,
      });
    },
    { at: [0, 1.0, 0.4] },
  ),
  coffee: P(
    '咖啡杯',
    'palm',
    ['#8fb8a0', '#6b4230', WHITE],
    (m) => {
      m.put('hold', 'c', up(cup(1.7, 1.95, 0.25, 0.1), 0), { mat: 'plastic', print: false });
      m.put(
        'hold',
        'a',
        [...up(cup(1.05, 1.35, 1.8, 0.15, 0.22), 0.25), put(hoop(0.55, 0.18), [1.7, 1.2, 0])],
        { mat: 'plastic', print: false },
      );
      m.put('hold', 'b', up(cup(1.1, 1.1, 0.2, 0.05), 1.55), { mat: 'plastic', print: false });
      m.put(
        'hold',
        WHITE,
        [
          chain(
            [
              [-0.3, 2.6, 0],
              [-0.55, 3.3, 0],
              [-0.2, 4.0, 0],
            ],
            [0.16, 0.2, 0.08],
          ),
          chain(
            [
              [0.4, 2.7, 0],
              [0.15, 3.5, 0],
              [0.5, 4.4, 0],
            ],
            [0.16, 0.2, 0.08],
          ),
        ],
        { mat: 'glass', print: false, cell: 0.1 },
      );
    },
    { at: [0, 1.1, 0.5] },
  ),
  donut: P(
    '甜甜圈',
    'grip',
    ['#ff9fb6', '#e0a868', '#ffe07a'],
    (m) => {
      m.put('hold', 'b', up(hoop(1.5, 0.85), 1.9), { print: false });
      m.put(
        'hold',
        'a',
        {
          f: (x, y, z) => {
            const d = Math.hypot(Math.hypot(x, y - 1.9) - 1.5, z) - 0.95;
            const a = Math.atan2(x, y - 1.9);
            return Math.max(d, 0.1 + 0.14 * Math.sin(a * 7) - z);
          },
          at: [0, 1.9, 0],
          r: 2.6,
        },
        { mat: 'plastic', print: false },
      );
      m.put(
        'hold',
        'c',
        Array.from({ length: 13 }, (_, i) => {
          const a = i * 2.1;
          const q = 1.5 + 0.38 * Math.sin(i * 4.7);
          return put(
            stick([-0.14, 0, 0], [0.14, 0, 0], 0.09),
            [Math.sin(a) * q, 1.9 + Math.cos(a) * q, 0.94],
            0,
            0,
            i * 57,
          );
        }),
        { mat: 'plastic', print: false, cell: 0.07 },
      );
    },
    { at: [0, 0.6, 0.9] },
  ),
  taiyaki: P(
    '鯛魚燒',
    'grip',
    ['#dd9a55', '#b06d34', '#6b3f22'],
    (m) =>
      m.put('hold', 'a', put(plate(FISH, 1.1, { round: 0.5 }), [0, 2.0, 0], 0, 0, -90), {
        print: false,
        m1: any(
          (x, y, z) => Math.max(Math.hypot(x - 0.1, y - 3.7) - 0.17, -z),
          (x, y, z) =>
            Math.max(Math.abs(Math.hypot(x, y - 4.6) - 1.6) - 0.06, -z, Math.abs(x) - 0.95),
          (x, y, z) =>
            Math.max(
              Math.abs(Math.hypot(((x * 1.6 + 60.5) % 1) - 0.5, ((y * 1.6 + 60) % 1) - 0.5) - 0.4) -
                0.07,
              y - 2.7,
              0.6 - y,
              -z,
            ),
        ),
        ink1: 'b',
      }),
    { at: [0, 0.4, 0.9] },
  ),
  onigiri: P('御飯糰', 'hug', [WHITE, '#33403a', '#e2574c'], (m) =>
    m.put(
      'hold',
      'a',
      plate(
        [
          [-2.1, -1.7],
          [2.1, -1.7],
          [0, 2.1],
        ],
        1.7,
        { round: 0.85 },
      ),
      {
        mat: 'knit',
        print: false,
        m1: (x, y) => Math.max(Math.abs(x) - 0.85, y + 0.35),
        ink1: 'b',
      },
    ),
  ),
  strawberry: P('大草莓', 'hug', ['#ee4d5e', '#ffe9a8', '#6fa552'], (m) => {
    m.put(
      'hold',
      'a',
      [stick([0, 0.1, 0], [0, -1.7, 0], 1.95, 0.6), egg([0, 0.4, 0], [2.0, 1.5, 1.9])],
      {
        k: 0.4,
        mat: 'plastic',
        print: false,
        m1: (x, y, z) => {
          const u = (Math.atan2(x, z) * 4.5) / Math.PI;
          const v = y * 1.15 + 9;
          const q = Math.floor(v);
          const s = u + (q % 2) * 0.5;
          return Math.hypot((s - Math.round(s)) * 1.25, (v - q - 0.5) * 0.6) - 0.12;
        },
        ink1: 'b',
      },
    );
    m.put(
      'hold',
      'c',
      [
        ...Array.from({ length: 6 }, (_, i) =>
          put(egg([0, 0, 0.95], [0.48, 0.17, 1.0]), [0, 1.55, 0], 24, i * 60),
        ),
        stick([0, 1.5, 0], [0.15, 2.5, 0], 0.2),
      ],
      { k: 0.12, print: false },
    );
  }),
  carrot: P(
    '紅蘿蔔',
    'grip',
    ['#f5893c', '#d96c24', '#7fb85a'],
    (m) => {
      m.put('hold', 'a', stick([0, -1.9, 0], [0, 2.4, 0], 0.22, 1.0), {
        print: false,
        m1: any(
          (x, y) => Math.max(Math.abs(y - 1.9) - 0.06, x),
          (x, y) => Math.max(Math.abs(y - 1.0) - 0.06, -x),
          (x, y) => Math.max(Math.abs(y - 0.1) - 0.06, x),
        ),
        ink1: 'b',
      });
      m.put(
        'hold',
        'c',
        [-26, 0, 26].map((a) => put(egg([0, 1.0, 0], [0.32, 1.25, 0.32]), [0, 3.1, 0], 0, 0, a)),
        { print: false },
      );
    },
    { tilt: 10 },
  ),
  fish: P(
    '小魚乾',
    'grip',
    ['#8fb0cc', '#dfe9f2', '#33272f'],
    (m) =>
      m.put('hold', 'a', put(plate(FISH, 0.9, { round: 0.42 }), [0, 1.9, 0], 0, 0, -90), {
        mat: 'satin',
        print: false,
        m1: (x) => x + 0.35,
        ink1: 'b',
        m2: (x, y, z) => Math.max(Math.hypot(x - 0.15, y - 3.6) - 0.2, -z),
        ink2: 'c',
      }),
    { at: [0, 0.4, 0.9] },
  ),
  bone: P(
    '骨頭',
    'hug',
    ['#fdf3e0', WHITE, WHITE],
    (m) =>
      m.put(
        'hold',
        'a',
        [
          stick([-1.8, 0, 0], [1.8, 0, 0], 0.62),
          ...[-2.1, 2.1].flatMap((x) => [ball([x, 0.6, 0], 0.88), ball([x, -0.6, 0], 0.88)]),
        ],
        { k: 0.35, print: false, mat: 'plastic' },
      ),
    { tilt: 0 },
  ),
  ramen: P(
    '拉麵',
    'hug',
    ['#c8353f', '#f7d98a', WHITE],
    (m) => {
      m.put(
        'hold',
        'a',
        {
          f: (x, y, z) => {
            const t = Math.max(0, Math.min(1, (y + 1.6) / 2.3));
            const r = 1.0 + 1.6 * Math.sqrt(t);
            return (
              Math.max(
                Math.hypot(x, z) - r,
                -1.6 - y,
                y - 0.7,
                -Math.max(Math.hypot(x, z) - r + 0.24, -0.9 - y),
              ) * 0.8
            );
          },
          at: [0, -0.4, 0],
          r: 3,
        },
        { mat: 'plastic', print: false, m1: band(0.1, 0.35), ink1: WHITE },
      );
      m.put('hold', '#b97a3e', up(cup(2.25, 2.35, 0.3, 0.05), 0.0), {
        mat: 'plastic',
        print: false,
      });
      m.put(
        'hold',
        'b',
        Array.from({ length: 9 }, (_, i) =>
          chain(
            [
              [-1.7 + i * 0.18, 0.35, -1.0 + (i % 3) * 0.2],
              [-0.4 + i * 0.05, 0.62, i * 0.14 - 0.5],
              [1.1, 0.38, -0.9 + i * 0.26],
            ],
            [0.15, 0.17, 0.15],
          ),
        ),
        { print: false, cell: 0.1 },
      );
      m.put(
        'hold',
        'c',
        [
          egg([1.0, 0.6, 0.9], [0.85, 0.32, 0.65]),
          put(cup(0.62, 0.62, 0.2, 0.08), [-0.9, 0.5, 1.1], 14),
        ],
        {
          print: false,
          cell: 0.1,
          m1: (x, y, z) => Math.max(Math.hypot(x - 1.0, z - 0.9) - 0.36, 0.5 - y),
          ink1: '#ffb347',
        },
      );
      m.put(
        'hold',
        '#33403a',
        put(box([0, 0, 0], [0.75, 0.95, 0.06], 0.05), [-0.6, 0.9, -1.7], -14),
        { print: false },
      );
    },
    { at: [0, 0, 0.4] },
  ),
  popcorn: P('爆米花', 'hug', [WHITE, '#d9434f', '#fff0b8'], (m) => {
    m.put('hold', 'a', up(cup(1.4, 1.95, 3.0, 0.12), -2.2), {
      print: false,
      m1: (x, _y, z) => {
        const u = ((Math.atan2(x, z) * 7) / (Math.PI * 2)) * 2;
        return (Math.abs(u - Math.round(u / 2) * 2) - 0.5) * 0.7;
      },
      ink1: 'b',
    });
    m.put(
      'hold',
      'c',
      Array.from({ length: 26 }, (_, i) => {
        const a = i * 2.4;
        const q = Math.sqrt(i / 26) * 1.75;
        return ball([Math.cos(a) * q, 1.0 + (1.75 - q) * 0.55, Math.sin(a) * q], 0.5);
      }),
      { print: false, cell: 0.14 },
    );
  }),
  /* 生活與娛樂 */
  umbrella: P(
    '雨傘',
    'grip',
    ['#ff9fb6', WHITE, WOOD],
    (m) => {
      m.put(
        'hold',
        'c',
        [
          pole(-2.0, 9.4, 0.17),
          chain(
            [
              [0, -2, 0],
              [0.1, -2.8, 0],
              [0.8, -2.9, 0],
              [1.0, -2.2, 0],
            ],
            [0.24, 0.24, 0.24, 0.24],
          ),
        ],
        { print: false, cell: 0.12 },
      );
      m.put(
        'hold',
        'a',
        {
          f: (x, y, z) => {
            const a = Math.atan2(x, z);
            const q = Math.hypot(x, z);
            const s = Math.abs(Math.cos(a * 4));
            const h = 9.6 - (q / 5.3) ** 2 * 3.0 - (1 - s) * 0.35 * (q / 5.3);
            return Math.max(Math.abs(y - h) - 0.24, q - 5.3 - s * 0.22) * 0.72;
          },
          at: [0, 8, 0],
          r: 6,
        },
        { cell: 0.19 },
      );
      m.put('hold', 'b', ball([0, 9.9, 0], 0.3), { print: false });
    },
    { tilt: 14, at: [0, 0, -0.6] },
  ),
  guitar: P(
    '吉他',
    'hug',
    ['#d98a4a', '#6b4230', '#f3dcb0'],
    (m) => {
      const at = (s: Shape): Shape => put(s, [0, -0.2, 0], 0, 0, -58);
      m.put(
        'hold',
        'a',
        [at(egg([0, -1.6, 0], [2.0, 1.75, 0.6])), at(egg([0, 0.4, 0], [1.5, 1.35, 0.6]))],
        { k: 0.5, mat: 'plastic', print: false },
      );
      m.put(
        'hold',
        'b',
        [
          at(box([0, 3.6, 0.45], [0.36, 2.9, 0.2], 0.1)),
          at(box([0, 6.9, 0.4], [0.55, 0.75, 0.2], 0.15)),
          at(put(cup(0.62, 0.62, 0.2, 0.05), [0, -0.1, 0.45], 90)),
          at(box([0, -2.1, 0.6], [0.7, 0.16, 0.14], 0.08)),
        ],
        { print: false },
      );
      m.put(
        'hold',
        'c',
        [-0.18, 0, 0.18].map((x) => at(stick([x, -2.1, 0.78], [x, 6.6, 0.7], 0.035))),
        { cell: 0.07, print: false },
      );
    },
    { at: [0, -0.2, 0.3] },
  ),
  camera: P('相機', 'hug', ['#f3eee6', '#5a4b48', '#8fd0ea'], (m) => {
    m.put(
      'hold',
      'a',
      [box([0, 0, 0], [2.0, 1.3, 0.75], 0.35), box([0.2, 1.4, 0], [0.7, 0.3, 0.5], 0.2)],
      { mat: 'plastic', print: false, m1: (_x, y) => Math.abs(y + 0.15) - 0.6, ink1: 'b' },
    );
    m.put(
      'hold',
      'b',
      [put(cup(1.0, 0.95, 0.9, 0.15), [0, 0, 0.6], 90), ball([-1.3, 1.4, 0], 0.3)],
      { mat: 'plastic', print: false },
    );
    m.put('hold', 'c', egg([0, 0, 1.5], [0.68, 0.68, 0.2]), { mat: 'plastic', print: false });
  }),
  phone: P(
    '手機',
    'grip',
    ['#ff9fb6', '#33303c', '#a9dcff'],
    (m) => {
      m.put('hold', 'a', box([0, 1.6, 0], [1.05, 1.95, 0.22], 0.2), {
        mat: 'plastic',
        print: false,
        m1: (x, y, z) => Math.max(Math.abs(x) - 0.85, Math.abs(y - 1.6) - 1.7, z),
        ink1: 'b',
      });
      m.put('hold', '#33303c', [ball([-0.55, 3.0, 0.2], 0.24), ball([-0.55, 2.4, 0.2], 0.24)], {
        mat: 'plastic',
        cell: 0.08,
        print: false,
      });
      m.put('hold', WHITE, up(heartPlate(0.42, 0.14, 0.08), 1.2, 0.25), {
        mat: 'plastic',
        cell: 0.08,
        print: false,
      });
    },
    { at: [0, 0.6, 0.9] },
  ),
  game: P('掌上遊戲機', 'hug', ['#8fd0c0', '#33403a', '#f2647c'], (m) => {
    m.put('hold', 'a', box([0, 0, 0], [2.7, 1.3, 0.32], 0.35), {
      mat: 'plastic',
      print: false,
      m1: (x, y, z) => Math.max(Math.abs(x) - 1.35, Math.abs(y) - 0.95, -z),
      ink1: 'b',
    });
    m.put(
      'hold',
      '#33303c',
      cross(0.42, 0.14).map((s) => put(s, [-2.0, 0.15, 0.36], 0, 0, 0)),
      { mat: 'plastic', cell: 0.08, print: false },
    );
    m.put('hold', 'c', [ball([2.15, 0.35, 0.36], 0.2), ball([1.8, -0.05, 0.36], 0.2)], {
      mat: 'plastic',
      cell: 0.08,
      print: false,
    });
  }),
  brush: P(
    '大畫筆',
    'grip',
    [WOOD, '#f2647c', '#c9ced8'],
    (m) => {
      m.put('hold', 'a', stick([0, -2.8, 0], [0, 2.4, 0], 0.16, 0.36), { print: false });
      m.put('hold', 'c', up(cup(0.42, 0.5, 1.0, 0.1), 2.4), { mat: 'metal', print: false });
      m.put('hold', '#5a4038', egg([0, 4.0, 0], [0.62, 1.0, 0.62]), { mat: 'fur', print: false });
      m.put(
        'hold',
        'b',
        [egg([0, 4.6, 0], [0.6, 0.75, 0.6]), stick([0, 4.8, 0], [0.1, 5.7, 0], 0.4, 0.05)],
        { k: 0.2, mat: 'plastic', print: false },
      );
    },
    { tilt: 14 },
  ),
  fan: P(
    '摺扇',
    'grip',
    ['#fff3e2', '#c8353f', GOLD],
    (m) => {
      m.put(
        'hold',
        'a',
        {
          f: (x, y, z) => {
            const q = Math.hypot(x, y + 1);
            const a = Math.atan2(x, y + 1);
            const w = ((((a * 11) / 1.2) % 1) + 1) % 1;
            return (
              Math.max(
                Math.abs(z - Math.abs(w - 0.5) * 0.28) - 0.17,
                q - 5.4,
                2.3 - q,
                (Math.abs(a) - 1.15) * 3,
              ) * 0.7
            );
          },
          at: [0, 2, 0],
          r: 5.2,
        },
        { mat: 'paper', m1: (x, y) => 5.0 - Math.hypot(x, y + 1), ink1: 'b' },
      );
      m.put(
        'hold',
        'c',
        Array.from({ length: 9 }, (_, i) => {
          const a = -1.08 + (i / 8) * 2.16;
          return stick([0, -1, 0], [Math.sin(a) * 2.6, -1 + Math.cos(a) * 2.6, 0], 0.1, 0.13);
        }),
        { cell: 0.09, print: false },
      );
    },
    { at: [0, 0.6, 0.9] },
  ),
  sparkler: P(
    '仙女棒',
    'grip',
    ['#ffe07a', '#8a8a96', '#ffb347'],
    (m) => {
      m.put('hold', 'b', pole(-1.6, 3.4, 0.09), { mat: 'metal', cell: 0.08, print: false });
      m.put(
        'hold',
        'a',
        Array.from({ length: 24 }, (_, i) => {
          const y = 1 - ((i + 0.5) / 24) * 2;
          const a = i * 2.399;
          const q = Math.sqrt(1 - y * y);
          const l = i % 2 ? 1.9 : 1.2;
          return stick(
            [Math.cos(a) * q * 0.3, 4.2 + y * 0.3, Math.sin(a) * q * 0.3],
            [Math.cos(a) * q * l, 4.2 + y * l, Math.sin(a) * q * l],
            0.12,
            0.03,
          );
        }),
        { mat: 'glow', cell: 0.09, print: false },
      );
      m.put('hold', 'c', ball([0, 4.2, 0], 0.42), { mat: 'glow', print: false });
    },
    { tilt: 12 },
  ),
  broom: P('魔女掃帚', 'grip', [WOOD, '#dcae62', '#c8353f'], (m) => {
    m.put(
      'hold',
      'a',
      chain(
        [
          [0, -4.4, 0],
          [0.12, 0, 0],
          [0, 4.6, 0],
        ],
        [0.26, 0.28, 0.28],
      ),
      { print: false },
    );
    m.put(
      'hold',
      'b',
      [
        egg([0, 6.4, 0], [1.2, 1.7, 1.0]),
        ...Array.from({ length: 9 }, (_, i) =>
          stick(
            [0, 5.0, 0],
            [Math.sin(i * 0.7) * 1.25, 8.4 + (i % 3) * 0.25, Math.cos(i * 0.7) * 0.9],
            0.45,
            0.14,
          ),
        ),
      ],
      { k: 0.25, print: false },
    );
    m.put('hold', 'c', up(ring([0, 0, 0], 0.55, 0.26), 5.0), { print: false });
  }),
  racket: P(
    '網球拍',
    'grip',
    ['#4f86c6', '#f4efe2', '#d8ea5a'],
    (m) => {
      m.put(
        'hold',
        'a',
        [
          pole(-1.6, 2.2, 0.32),
          put({ ...ring([0, 0, 0], 1.75, 0.24) }, [0, 4.7, 0], 90, 0, 0, 1.12),
          chain(
            [
              [0, 2.2, 0],
              [0.8, 3.2, 0],
            ],
            [0.24, 0.2],
          ),
          chain(
            [
              [0, 2.2, 0],
              [-0.8, 3.2, 0],
            ],
            [0.24, 0.2],
          ),
        ],
        { mat: 'plastic', print: false },
      );
      m.put(
        'hold',
        'b',
        [-1.2, -0.6, 0, 0.6, 1.2].flatMap((v) => {
          const h = Math.sqrt(1.9 * 1.9 - v * v);
          return [
            stick([v, 4.7 - h, 0], [v, 4.7 + h, 0], 0.045),
            stick([-h, 4.7 + v, 0], [h, 4.7 + v, 0], 0.045),
          ];
        }),
        { cell: 0.07, print: false },
      );
      m.put('hold', 'c', ball([1.5, 3.1, 0.8], 0.62), { mat: 'fur', print: false });
    },
    { tilt: 10 },
  ),
  ball: P('足球', 'hug', [WHITE, '#33303c', '#33303c'], (m) =>
    m.put('hold', 'a', ball([0, 0, 0], 2.05), {
      mat: 'plastic',
      print: false,
      m1: (x, y, z) => {
        const V: P3[] = [];
        for (const a of [-1, 1])
          for (const b of [-1, 1]) V.push([0, a, b * G], [a, b * G, 0], [b * G, 0, a]);
        const r = Math.hypot(x, y, z) || 1;
        let d = 9;
        for (const v of V)
          d = Math.min(
            d,
            Math.acos(Math.min(1, (x * v[0] + y * v[1] + z * v[2]) / (r * Math.hypot(...v)))) * 2 -
              0.66,
          );
        return d;
      },
      ink1: 'b',
    }),
  ),
  bag: P('購物袋', 'hang', ['#ffd9e2', '#f2647c', WHITE], (m) => {
    m.put('hold', 'a', box([0, -3.2, 0], [1.6, 1.75, 0.8], 0.1), {
      m1: (x, y, z) => {
        const [u, v] = [x / 0.72, (y + 3.2) / 0.72];
        return Math.max(((u * u + v * v - 0.6) ** 3 - u * u * v ** 3) * 0.6, -z);
      },
      ink1: 'b',
    });
    m.put(
      'hold',
      'b',
      [0.55, -0.55].map((z) =>
        chain(
          [
            [-0.8, -1.5, z],
            [-0.7, -0.3, z * 0.4],
            [0, 0.05, 0],
            [0.7, -0.3, z * 0.4],
            [0.8, -1.5, z],
          ],
          [0.09, 0.09, 0.09, 0.09, 0.09],
        ),
      ),
      { cell: 0.08, print: false },
    );
  }),
  basket: P('野餐籃', 'hang', ['#c9945a', '#e2574c', WHITE], (m) => {
    m.put(
      'hold',
      'a',
      [
        box([0, -3.6, 0], [1.9, 1.15, 1.25], 0.35),
        chain(
          [
            [-1.7, -2.6, 0],
            [-1.3, -0.8, 0],
            [0, -0.1, 0],
            [1.3, -0.8, 0],
            [1.7, -2.6, 0],
          ],
          [0.18, 0.18, 0.18, 0.18, 0.18],
        ),
      ],
      { mat: 'knit', print: false },
    );
    m.put(
      'hold',
      'c',
      {
        f: (x, y, z) => Math.max(Math.hypot(x / 2.15, (y + 2.9) / 0.75, z / 1.5) - 1, -9) * 0.75,
        at: [0, -2.9, 0],
        r: 2.3,
      },
      {
        print: false,
        m1: (x, _y, z) => {
          const c = (v: number) => Math.abs(((((v * 0.9) % 1) + 1) % 1) - 0.5) - 0.25;
          const [a, b] = [c(x), c(z)];
          return a * b > 0 ? 0.15 : -0.15;
        },
        ink1: 'b',
      },
    );
  }),
} as const satisfies Record<string, Prop>;
