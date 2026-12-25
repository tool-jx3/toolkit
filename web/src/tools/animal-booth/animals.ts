/** 動物：耳朵、口鼻、角、尾巴、花紋是分開的零件，隨便混搭；每種動物是一組預設。 */
import {
  ball,
  chain,
  drum,
  egg,
  type Field,
  type P2,
  type P3,
  plate,
  polygon,
  type Shape,
  stick,
  union,
} from '@/core/sdf';
import {
  armShapes,
  BODY_K,
  bodyShapes,
  bodySolid,
  HEAD_AT,
  HEAD_K,
  headShapes,
  headSolid,
  legSolid,
  onHead,
  put,
} from './base';
import { all, any, band, dice, even, line, type Maker, oval, pair, puff, stripes } from './kit';

/* ---------- 耳朵（原點在頭上，+x 外側、+y 往上、+z 往前） ---------- */
export interface EarSpec {
  /** 在頭上的位置與轉角（度） */
  at: P3;
  turn: P3;
  /** 能晃多少 */
  soft: number;
}
const flap = (points: readonly P2[], thick: number, round: number, bow = 0) =>
  plate(points, thick, { round, bow });
const inner =
  (points: readonly P2[], by: number): Field =>
  (x, y, z) =>
    Math.max(polygon(points)(x, y) + by, (0.1 - z) * 2);
/** 前後壓扁 k 倍 */
const squash = (s: Shape, k: number): Shape => ({
  f: (x, y, z) => s.f(x, y, z * k) / k ** 0.75,
  at: s.at,
  r: s.r,
});
/** 圓圓的三角耳：底的半徑、尖端的位置與半徑 */
const coneEar =
  (base: number, tip: P3, top: number, by: number, flat = 2.1) =>
  (m: Maker, ink: string) => {
    const cone = stick([0, 0, 0], tip, base, top);
    m.put('ear', ink, squash(cone, flat), {
      mat: 'fur',
      m1: (x, y, z) => Math.max(cone.f(x, y, 0) + by, (0.12 - z) * 3),
      ink1: 'd',
    });
  };
const discEar =
  (r: P3, y: number, k: number, ink1 = 'd') =>
  (m: Maker, ink: string) =>
    m.put('ear', ink, egg([0, y, 0], r), {
      mat: 'fur',
      m1: oval(0, y - 0.1, r[0] * k, r[1] * k, 0.15),
      ink1,
    });
const EAR_LIST = {
  none: null,
  cat: [
    { at: [3.55, 8.0, 0.1], turn: [-4, 12, -17], soft: 0.3 },
    coneEar(2.35, [0.55, 3.1, 0], 0.6, 0.72),
  ],
  small: [
    { at: [3.5, 8.1, 0.2], turn: [-2, 14, -20], soft: 0.3 },
    coneEar(2.05, [0.35, 2.35, 0], 0.62, 0.68, 1.9),
  ],
  fox: [
    { at: [3.5, 7.9, 0], turn: [-4, 14, -18], soft: 0.3 },
    coneEar(2.45, [0.7, 4.3, 0], 0.5, 0.74),
  ],
  fennec: [
    { at: [3.6, 7.6, 0], turn: [-4, 16, -24], soft: 0.4 },
    coneEar(2.6, [1.5, 5.0, 0], 1.3, 0.78, 2.4),
  ],
  bear: [
    { at: [4.15, 8.2, -0.2], turn: [0, 14, -22], soft: 0.15 },
    discEar([2.05, 2.0, 1.15], 0.6, 0.6),
  ],
  mouse: [
    { at: [4.3, 8.0, -0.4], turn: [0, 14, -26], soft: 0.3 },
    discEar([3.0, 3.0, 0.85], 1.7, 0.7),
  ],
  tiny: [
    { at: [4.7, 7.2, -0.2], turn: [0, 18, -38], soft: 0.1 },
    discEar([1.35, 1.3, 0.9], 0.5, 0.58),
  ],
  koala: [
    { at: [4.9, 7.2, -0.3], turn: [0, 16, -40], soft: 0.25 },
    (m, ink) =>
      m.put(
        'ear',
        ink,
        [
          egg([0, 1.3, 0], [2.6, 2.5, 1.1]),
          ...[0, 1, 2, 3, 4, 5].map((i) => {
            const a = ((i * 42 - 15) * Math.PI) / 180;
            return ball([Math.cos(a) * 2.2, 1.3 + Math.sin(a) * 2.1, 0], 0.78);
          }),
        ],
        { mat: 'fur', k: 0.5, m1: oval(0, 1.2, 1.7, 1.6, 0.15), ink1: 'b' },
      ),
  ],
  rabbit: [
    { at: [2.35, 8.9, -0.2], turn: [-3, 6, -9], soft: 1 },
    (m, ink) =>
      m.put('ear', ink, puff([0, 3.2, 0], [1.5, 4.6, 0.95], 2.3), {
        mat: 'fur',
        m1: oval(0, 3.3, 0.85, 3.7, 0.15),
        ink1: 'd',
      }),
  ],
  lop: [
    { at: [4.0, 8.4, 0], turn: [0, 8, 0], soft: 0.8 },
    (m, ink) =>
      m.put(
        'ear',
        ink,
        [
          egg([0.3, 0.2, 0], [1.7, 1.2, 1.1]),
          put(puff([0, -3.0, 0], [1.75, 3.9, 0.95], 2.3), [1.75, 0.2, 0.35], -4, 0, 9),
        ],
        { mat: 'fur', k: 1.1, m1: oval(2.3, -3.2, 0.9, 2.7, 0.7), ink1: 'd' },
      ),
  ],
  puppy: [
    { at: [4.3, 7.9, 0.1], turn: [0, 6, 4], soft: 0.7 },
    (m, ink) =>
      m.put(
        'ear',
        ink,
        [
          egg([0.2, 0.1, 0], [1.6, 1.0, 1.2]),
          put(puff([0, -2.2, 0], [1.65, 2.9, 0.85], 2.3), [1.5, 0.3, 0.3], -4, 0, 10),
        ],
        { mat: 'fur', k: 1.1 },
      ),
  ],
  deer: [
    { at: [5.0, 6.9, -0.2], turn: [0, 14, -68], soft: 0.6 },
    (m, ink) =>
      m.put('ear', ink, puff([0, 1.7, 0], [1.25, 2.5, 0.75], 2.1), {
        mat: 'fur',
        m1: oval(0, 1.8, 0.72, 1.75, 0.1),
        ink1: 'd',
      }),
  ],
  sheep: [
    { at: [5.2, 5.9, 0.3], turn: [0, 10, -104], soft: 0.6 },
    (m, ink) =>
      m.put('ear', ink, puff([0, 1.5, 0], [1.2, 2.2, 0.7], 2.1), {
        mat: 'fur',
        m1: oval(0, 1.6, 0.68, 1.45, 0.1),
        ink1: 'd',
      }),
  ],
  pig: [
    { at: [3.7, 8.2, 0.5], turn: [22, 10, -22], soft: 0.5 },
    (m, ink) => {
      const pts: readonly P2[] = [
        [-1.9, -1.2],
        [2.0, -1.2],
        [1.0, 2.5],
        [0.2, 2.7],
      ];
      m.put(
        'ear',
        ink,
        [flap(pts, 0.75, 0.7, 0.3), put(egg([0, 0, 0], [0.9, 0.7, 0.6]), [0.6, 2.0, 0.6])],
        {
          mat: 'fur',
          k: 0.7,
          m1: inner(pts, 0.85),
          ink1: 'd',
        },
      );
    },
  ],
  tuft: [
    { at: [3.7, 8.4, 0.3], turn: [0, 0, -32], soft: 0.2 },
    (m, ink) => m.put('ear', ink, stick([0, -0.8, 0], [0.2, 2.2, 0], 1.2, 0.28), { mat: 'fur' }),
  ],
  frog: [
    { at: [3.4, 8.9, 1.5], turn: [0, 0, 0], soft: 0 },
    (m, ink) => m.put('ear', ink, ball([0, 0.2, 0], 1.95), { mat: 'fur' }),
  ],
  gill: [
    { at: [5.6, 5.6, -0.8], turn: [0, 0, 0], soft: 0.7 },
    (m) => {
      for (const [i, a] of [62, 22, -16].entries()) {
        const c = Math.cos((a * Math.PI) / 180);
        const s = Math.sin((a * Math.PI) / 180);
        const len = [3.7, 4.1, 3.3][i] as number;
        const at = (t: number, up = 0): P3 => [
          c * len * t - s * up,
          s * len * t + c * up + t * t * 0.7,
          -t * 0.7,
        ];
        m.put(
          'ear',
          'd',
          [
            chain([at(0), at(0.5), at(1)], [0.72, 0.6, 0.4]),
            ...[0.35, 0.55, 0.75, 0.93].flatMap((t) => [
              stick(at(t), at(t + 0.12, 1.05), 0.34, 0.24),
              stick(at(t), at(t + 0.12, -1.05), 0.34, 0.24),
            ]),
          ],
          { mat: 'fur', k: 0.25, cell: 0.13 },
        );
      }
    },
  ],
  fin: [
    { at: [5.4, 6.2, -0.6], turn: [0, 20, -34], soft: 0.4 },
    (m, ink) => {
      const pts: readonly P2[] = [
        [-1.2, -1],
        [1.4, -1],
        [2.7, 1.7],
        [1.5, 1.5],
        [1.4, 3.3],
        [0.2, 2.2],
        [-0.8, 3.5],
      ];
      m.put('ear', ink, flap(pts, 0.5, 0.4), {
        mat: 'fur',
        m1: inner(pts, 0.55),
        ink1: 'b',
        cell: 0.14,
      });
    },
  ],
} as const satisfies Record<string, null | readonly [EarSpec, (m: Maker, ink: string) => void]>;
export type Ears = keyof typeof EAR_LIST;
export const EARS = Object.keys(EAR_LIST) as Ears[];
export const earSpec = (id: Ears): EarSpec | null => EAR_LIST[id]?.[0] ?? null;

/* ---------- 頭上的角、毛 ---------- */
const HORN_LIST = {
  none: null,
  antler: (m: Maker) =>
    m.put(
      'head',
      'c',
      pair(
        union(
          [
            chain(
              [
                [1.9, 9.0, 0],
                [2.6, 11.2, -0.3],
                [3.6, 13.0, -0.2],
              ],
              [0.62, 0.55, 0.42],
            ),
            stick([2.45, 10.9, -0.3], [1.5, 12.7, 0], 0.5, 0.38),
            stick([3.0, 12.0, -0.3], [4.5, 12.0, 0], 0.46, 0.36),
          ],
          0.3,
        ),
      ),
      { mat: 'fur', cell: 0.14 },
    ),
  calf: (m: Maker) =>
    m.put(
      'head',
      'e',
      pair(
        chain(
          [
            [2.7, 8.6, 0],
            [3.4, 9.9, 0.1],
            [3.3, 10.9, 0.3],
          ],
          [0.85, 0.68, 0.3],
        ),
      ),
      { mat: 'cloth' },
    ),
  ram: (m: Maker) => {
    const pts: P3[] = [];
    const r: number[] = [];
    for (let i = 0; i <= 13; i++) {
      const a = 1.9 - i * 0.42;
      const big = 2.35 - i * 0.12;
      pts.push([5.3 + i * 0.09, 6.2 + Math.sin(a) * big, -0.6 - Math.cos(a) * big]);
      r.push(1.15 - i * 0.065);
    }
    m.put('head', 'e', pair(chain(pts, r)), {
      mat: 'cloth',
      m1: (_x, y, z) => {
        const a = Math.atan2(y - 6.2, -(z + 0.6));
        return Math.sin(a * 11) * 0.2 + 0.13;
      },
      ink1: 'c',
    });
  },
  unicorn: (m: Maker) =>
    m.put('head', 'e', stick([0, 8.9, 2.6], [0, 13.6, 4.0], 0.98, 0.16), {
      mat: 'satin',
      m1: (x, y, z) => {
        const t = y * 0.96 + z * 0.29;
        return Math.sin(t * 5.2 + Math.atan2(x, z - 2.6 - (y - 8.9) * 0.3) * 1) * 0.16 + 0.12;
      },
      ink1: '#ffffff',
      print: false,
    }),
  dragon: (m: Maker) =>
    m.put(
      'head',
      'e',
      pair(
        chain(
          [
            [2.6, 8.6, -0.8],
            [3.5, 10.6, -1.6],
            [3.9, 12.1, -3.1],
          ],
          [0.95, 0.68, 0.2],
        ),
      ),
      { mat: 'cloth', m1: stripes(0.9, 0.22), ink1: 'c' },
    ),
  devil: (m: Maker) =>
    m.put(
      'head',
      'e',
      pair(
        chain(
          [
            [2.6, 8.9, 1.2],
            [3.3, 10.4, 1.3],
            [3.0, 11.8, 1.6],
          ],
          [0.8, 0.6, 0.14],
        ),
      ),
      { mat: 'cloth' },
    ),
  crest: (m: Maker) =>
    m.put(
      'head',
      'a',
      [
        stick([0, 9.4, 0.2], [0.1, 11.4, -0.5], 0.62, 0.24),
        stick([0, 9.4, 0.2], [0.9, 11.0, -0.3], 0.55, 0.2),
        stick([0, 9.4, 0.2], [-0.8, 10.9, -0.2], 0.55, 0.2),
      ],
      { mat: 'fur', k: 0.3 },
    ),
  comb: (m: Maker) =>
    m.put(
      'head',
      'c',
      [ball([0, 10.0, 1.6], 0.95), ball([0, 10.7, 0.4], 1.15), ball([0, 10.3, -1.0], 0.95)],
      {
        mat: 'fur',
        k: 0.3,
      },
    ),
  bangs: (m: Maker) =>
    m.put(
      'head',
      'c',
      [
        put(egg([0, 0, 0], [1.1, 2.5, 0.8]), onHead(-4, 48, 0.1), -30, 0, 12),
        put(egg([0, 0, 0], [0.95, 2.3, 0.75]), onHead(12, 52, 0.1), -30, 0, -14),
        put(egg([0, 0, 0], [0.9, 2.1, 0.75]), onHead(-20, 54, 0.1), -30, 0, 32),
        egg([0, 9.6, -0.2], [1.5, 0.8, 1.7]),
        ...[0, 1, 2, 3, 4].map((i) => ball(onHead(180, 78 - i * 21, 0.15), 1.25 - i * 0.05)),
      ],
      { mat: 'fur', k: 0.6 },
    ),
} as const satisfies Record<string, null | ((m: Maker) => void)>;
export type Horns = keyof typeof HORN_LIST;
export const HORNS = Object.keys(HORN_LIST) as Horns[];

/** 鬃毛、羊毛、刺 */
const COAT_LIST = {
  none: null,
  mane: (m: Maker) => {
    const list: Shape[] = [];
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + 0.2;
      list.push(egg([Math.sin(a) * 6.0, 4.6 + Math.cos(a) * 5.2, -0.7], [2.15, 2.15, 2.0]));
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      list.push(egg([Math.sin(a) * 4.4, 4.6 + Math.cos(a) * 3.9, -3.2], [2.3, 2.3, 2.0]));
    }
    m.put('head', 'c', list, { mat: 'fur', k: 0.7 });
  },
  wool: (m: Maker) => {
    const r = dice(5);
    const list: Shape[] = [];
    for (let i = 0; i < 74; i++) {
      const el = 88 - (i / 74) * 118;
      const az = i * 137.5;
      const front = Math.cos((az * Math.PI) / 180) > 0.55;
      if (front && el < 44) continue;
      if (Math.cos((az * Math.PI) / 180) > -0.1 && el < 4) continue;
      list.push(ball(onHead(az, el, 0.25), 1.35 + r() * 0.35));
    }
    m.put('head', 'c', list, { mat: 'fur', k: 0.35 });
  },
  spines: (m: Maker) => {
    const r = dice(9);
    const list: Shape[] = [];
    for (let i = 0; i < 120; i++) {
      const el = 90 - (i / 120) * 122;
      const az = i * 137.5;
      if (Math.cos((az * Math.PI) / 180) > 0.05 && el < 62) continue;
      list.push(stick(onHead(az, el, -0.4), onHead(az, el, 1.35 + r() * 0.45), 0.9, 0.12));
    }
    /* 刺底下的皮也是深色 */
    list.push({
      f: (x, y, z) => Math.max(headSolid.f(x, y, z) - 0.22, z + 0.5 - Math.max(0, y - 6.2) * 0.75),
      at: HEAD_AT,
      r: 7.2,
    });
    m.put('head', 'c', list, {
      mat: 'fur',
      k: 0.2,
      m1: (x, y, z) => 1.0 - headSolid.f(x, y, z),
      ink1: 'b',
    });
    const back: Shape[] = [];
    for (let i = 0; i < 26; i++) {
      const y = 5.6 - (i % 5) * 1.35;
      const a = ((Math.floor(i / 5) - 2.5) * 27 + (i % 2) * 13) * (Math.PI / 180);
      const s = 3.15 - Math.abs(y - 2.6) * 0.28;
      back.push(
        stick(
          [Math.sin(a) * s, y, -Math.cos(a) * s * 0.88],
          [Math.sin(a) * (s + 1.4), y + 0.35, -Math.cos(a) * (s + 1.4) * 0.9],
          0.8,
          0.12,
        ),
      );
    }
    m.put(
      'wing',
      'c',
      back
        .map((s) => put(s, [0, -3.5, 2.6]))
        .concat({
          f: (x, y, z) => Math.max(bodySolid.f(x, y + 3.5, z - 2.6) - 0.12, z - 1.6),
          at: [0, -0.5, 2.6],
          r: 5.5,
        }),
      { mat: 'fur', k: 0.2 },
    );
  },
  ridge: (m: Maker) => {
    const pts: readonly P2[] = [
      [-1.4, -0.7],
      [1.4, -0.7],
      [0.3, 1.9],
      [-0.3, 1.9],
    ];
    const s = plate(pts, 0.55, { round: 0.46 });
    const list: Shape[] = [
      [62, 0.8],
      [90, 1.05],
      [118, 1.15],
      [146, 1.05],
      [172, 0.9],
    ].map(([a, k]) => {
      const el = a as number;
      const p = el <= 90 ? onHead(0, el, 0) : onHead(180, 180 - el, 0);
      return put(put(s, [0, 0, 0], 0, 90), p, 90 - el, 0, 0, k);
    });
    m.put('head', 'c', list, { mat: 'fur', cell: 0.14 });
    m.put(
      'wing',
      'c',
      [
        [1.4, -0.1, 1],
        [-0.6, -0.55, 1.05],
        [-2.6, -0.45, 0.9],
      ].map(([y, z, k]) =>
        put(put(s, [0, 0, 0], 0, 90), [0, y as number, z as number], -90, 0, 0, k),
      ),
      { mat: 'fur', cell: 0.14 },
    );
  },
  fluff: (m: Maker) =>
    m.put(
      'head',
      'b',
      pair(
        union(
          [
            stick([4.6, 2.9, 1.4], [6.9, 2.2, 1.2], 1.35, 0.3),
            stick([4.4, 1.9, 1.6], [6.2, 0.7, 1.3], 1.25, 0.28),
            stick([4.8, 4.0, 1.2], [7.0, 3.7, 0.9], 1.2, 0.26),
          ],
          0.4,
        ),
      ),
      { mat: 'fur' },
    ),
} as const satisfies Record<string, null | ((m: Maker) => void)>;
export type Coat = keyof typeof COAT_LIST;
export const COATS = Object.keys(COAT_LIST) as Coat[];

/* ---------- 口鼻：mouth＝嘴巴畫在哪裡（高度、大小） ---------- */
export interface MuzzleSpec {
  mouth: readonly [y: number, size: number];
  /** 有鳥嘴：嘴巴畫在鳥嘴下面，平常不畫 */
  beak?: boolean;
}
const NOSE = '#4a3330';
const lobes = (r: P3, y = 2.35, z = 4.65): Shape => egg([0, y, z], r);
const MUZZLE_LIST = {
  none: [{ mouth: [2.55, 1] }, null],
  cat: [
    { mouth: [2.35, 1] },
    (m: Maker) =>
      m.put('head', 'e', egg([0, 2.95, 5.62], [0.52, 0.36, 0.4]), { mat: 'plastic', cell: 0.1 }),
  ],
  dog: [
    { mouth: [1.95, 1.05] },
    (m: Maker) => {
      m.put('head', 'b', lobes([2.5, 1.7, 1.75]), { mat: 'fur', face: true });
      m.put('head', 'e', egg([0, 3.15, 6.3], [0.86, 0.58, 0.5]), { mat: 'plastic', cell: 0.1 });
    },
  ],
  bear: [
    { mouth: [2.1, 1] },
    (m: Maker) => {
      m.put('head', 'b', lobes([2.15, 1.55, 1.5], 2.55), { mat: 'fur', face: true });
      m.put('head', 'e', egg([0, 3.25, 6.02], [0.78, 0.54, 0.45]), { mat: 'plastic', cell: 0.1 });
    },
  ],
  fox: [
    { mouth: [1.8, 0.95] },
    (m: Maker) => {
      m.put(
        'head',
        'b',
        [egg([0, 2.3, 4.7], [2.2, 1.45, 1.4]), stick([0, 2.5, 5.0], [0, 2.75, 6.5], 1.15, 0.6)],
        { mat: 'fur', face: true, k: 0.8 },
      );
      m.put('head', 'e', egg([0, 3.0, 7.0], [0.62, 0.48, 0.45]), { mat: 'plastic', cell: 0.1 });
    },
  ],
  mouse: [
    { mouth: [2.0, 0.9] },
    (m: Maker) => {
      m.put('head', 'a', egg([0, 2.6, 4.9], [1.6, 1.25, 1.3]), { mat: 'fur', face: true });
      m.put('head', 'e', ball([0, 2.95, 6.2], 0.62), { mat: 'fur', cell: 0.1 });
    },
  ],
  pig: [
    { mouth: [1.35, 0.95] },
    (m: Maker) =>
      m.put(
        'head',
        'e',
        put(drum([0, -1.0, 0], 1.0, 1.0, 1.0, { round: 0.5 }), [0, 2.6, 5.3], 90, 0, 0, 1.55),
        { mat: 'fur', m1: even(oval(0.6, 2.6, 0.3, 0.5, 5)), ink1: 'c' },
      ),
  ],
  cow: [
    { mouth: [1.45, 1.05] },
    (m: Maker) =>
      m.put('head', 'e', puff([0, 2.3, 4.55], [3.0, 1.75, 1.7], 2.3), {
        mat: 'fur',
        face: true,
        m1: even(oval(0.95, 2.85, 0.38, 0.3, 4)),
        ink1: NOSE,
      }),
  ],
  koala: [
    { mouth: [1.45, 0.95] },
    (m: Maker) =>
      m.put('head', 'e', puff([0, 3.35, 5.45], [1.0, 1.45, 0.85], 2.5), {
        mat: 'plastic',
        cell: 0.12,
      }),
  ],
  seal: [
    { mouth: [2.0, 1] },
    (m: Maker) => {
      m.put('head', 'b', pair(egg([0.95, 2.4, 4.9], [1.25, 1.1, 1.15]), 0.25), {
        mat: 'fur',
        face: true,
        m1: even(
          any(
            ...[
              [1.3, 2.7],
              [1.65, 2.3],
              [1.1, 2.2],
            ].map(([x, y]) => oval(x as number, y as number, 0.11, 0.11, 4)),
          ),
        ),
        ink1: NOSE,
      });
      m.put('head', 'e', egg([0, 3.15, 5.85], [0.7, 0.48, 0.45]), { mat: 'plastic', cell: 0.1 });
    },
  ],
  chick: [
    { mouth: [1.75, 0.85], beak: true },
    (m: Maker) =>
      m.put(
        'head',
        'e',
        [egg([0, 3.0, 5.4], [1.05, 0.62, 1.0]), egg([0, 2.7, 5.3], [0.8, 0.5, 0.75])],
        {
          mat: 'cloth',
          k: 0.1,
          cell: 0.12,
          print: false,
          m1: (_x, y, z) => Math.abs(y - 2.78) - 0.05 + Math.max(0, 5.4 - z) * 0.2,
          ink1: '#b8662a',
        },
      ),
  ],
  duck: [
    { mouth: [1.35, 0.9], beak: true },
    (m: Maker) =>
      m.put(
        'head',
        'e',
        [
          puff([0, 2.75, 5.7], [2.2, 0.62, 1.75], 2.4),
          egg([0, 3.2, 5.2], [1.2, 0.8, 1.1]),
          puff([0, 2.3, 5.4], [1.7, 0.45, 1.3], 2.4),
        ],
        {
          mat: 'cloth',
          k: 0.35,
          cell: 0.13,
          print: false,
          m1: any(
            even(oval(0.55, 3.35, 0.14, 0.18, 5.6)),
            (x, y, z) => Math.abs(y - 2.42 - x * x * 0.03) - 0.06 + Math.max(0, 5.3 - z) * 0.3,
          ),
          ink1: '#a9612a',
        },
      ),
  ],
  penguin: [
    { mouth: [1.75, 0.85], beak: true },
    (m: Maker) =>
      m.put('head', 'e', stick([0, 2.95, 5.0], [0, 2.75, 6.5], 0.82, 0.3), {
        mat: 'cloth',
        cell: 0.12,
        print: false,
      }),
  ],
  owl: [
    { mouth: [1.35, 0.8], beak: true },
    (m: Maker) =>
      m.put('head', 'e', stick([0, 3.4, 5.4], [0, 2.3, 5.75], 0.68, 0.18), {
        mat: 'cloth',
        cell: 0.11,
        print: false,
      }),
  ],
  frog: [{ mouth: [2.5, 1.9] }, null],
  dragon: [
    { mouth: [1.7, 1.15] },
    (m: Maker) =>
      m.put(
        'head',
        'b',
        [puff([0, 2.4, 4.7], [2.8, 1.6, 1.9], 2.3), pair(ball([1.0, 3.35, 5.7], 0.62))],
        {
          mat: 'fur',
          face: true,
          k: 0.6,
          m1: even(oval(1.0, 3.45, 0.24, 0.17, 4)),
          ink1: NOSE,
        },
      ),
  ],
} as const satisfies Record<string, readonly [MuzzleSpec, null | ((m: Maker) => void)]>;
export type Muzzle = keyof typeof MUZZLE_LIST;
export const MUZZLES = Object.keys(MUZZLE_LIST) as Muzzle[];
export const muzzleSpec = (id: Muzzle): MuzzleSpec => MUZZLE_LIST[id][0];

/* ---------- 尾巴（原點在背後下面，-z 往後） ---------- */
const curve = (n: number, f: (t: number) => P3): P3[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));
const radii = (n: number, f: (t: number) => number) =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));
const TAIL_LIST = {
  none: null,
  cat: (m: Maker) =>
    m.put(
      'tail',
      'a',
      chain(
        curve(9, (t) => [Math.sin(t * 2.4) * 2.6, t * 4.6 - 0.4, -0.2 - Math.sin(t * 2.2) * 2.4]),
        radii(9, () => 0.72),
      ),
      { mat: 'fur', m2: (_x, y) => (3.5 - y) * 1, ink2: 'c' },
    ),
  tiger: (m: Maker) =>
    m.put(
      'tail',
      'a',
      chain(
        curve(9, (t) => [Math.sin(t * 2.4) * 2.8, t * 5 - 0.4, -0.2 - Math.sin(t * 2.2) * 2.6]),
        radii(9, () => 0.82),
      ),
      { mat: 'fur', m2: any(stripes(1.25, 0.45, 0.3), (_x, y) => 4.2 - y), ink2: 'c' },
    ),
  lion: (m: Maker) => {
    const pts = curve(9, (t) => [
      Math.sin(t * 2.2) * 3.0,
      t * 4.2 - 0.4,
      -0.2 - Math.sin(t * 2.2) * 2.6,
    ]);
    m.put(
      'tail',
      'a',
      chain(
        pts,
        radii(9, () => 0.5),
      ),
      { mat: 'fur' },
    );
    m.put('tail', 'c', egg(pts[9] as P3, [1.15, 1.35, 1.1]), { mat: 'fur' });
  },
  fox: (m: Maker) =>
    m.put(
      'tail',
      'a',
      chain(
        curve(8, (t) => [
          t * 2.2 + Math.sin(t * 3) * 1.0,
          -0.3 + t * 4.6 - t * t * 0.4,
          -0.4 - Math.sin(t * 2.4) * 3.2,
        ]),
        [0.7, 1.35, 1.85, 2.1, 2.1, 1.85, 1.45, 0.95, 0.35],
      ),
      { mat: 'fur', m1: (x, y) => 3.0 - y * 0.9 - x * 0.1 + Math.sin(x * 5) * 0.12, ink1: 'b' },
    ),
  wolf: (m: Maker) =>
    m.put(
      'tail',
      'a',
      chain(
        curve(8, (t) => [t * 1.6, 0.2 + Math.sin(t * 2.2) * 1.2 - t * t * 1.2, -0.3 - t * 4.2]),
        [0.7, 1.1, 1.45, 1.6, 1.55, 1.35, 1.05, 0.65, 0.2],
      ),
      { mat: 'fur', m2: (_x, _y, z) => z + 3.5, ink2: 'c' },
    ),
  curl: (m: Maker) =>
    m.put(
      'tail',
      'a',
      chain(
        curve(12, (t) => {
          const a = t * 5.2 - 1.2;
          return [0.3 + t * 0.8, 1.7 + Math.sin(a) * 1.35, -1.4 - Math.cos(a) * 1.2];
        }),
        radii(12, (t) => 0.95 - t * 0.35),
      ),
      { mat: 'fur', m1: (_x, y, z) => Math.hypot(y - 1.7, z + 1.4) - 1.2, ink1: 'b' },
    ),
  puff: (m: Maker) => m.put('tail', 'b', ball([0, 0.3, -0.5], 1.55), { mat: 'fur' }),
  short: (m: Maker) => m.put('tail', 'a', ball([0, 0.2, -0.4], 1.1), { mat: 'fur' }),
  squirrel: (m: Maker) =>
    m.put(
      'tail',
      'a',
      chain(
        curve(12, (t) => {
          const y = t < 0.72 ? t * 11.5 : 8.28 + Math.sin((t - 0.72) * 6.2) * 1.0;
          const z =
            -1.0 -
            Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.75) * 2.4 -
            Math.max(0, t - 0.72) * 9;
          return [0, y - 0.2, z];
        }),
        [0.8, 1.5, 2.0, 2.35, 2.5, 2.6, 2.6, 2.5, 2.3, 2.05, 1.75, 1.35, 0.85],
      ),
      { mat: 'fur', m2: (x, _y, z) => Math.max(Math.abs(x) - 0.5, z + 2.6), ink2: 'c' },
    ),
  ringed: (m: Maker) =>
    m.put(
      'tail',
      'a',
      chain(
        curve(9, (t) => [t * 2.6, -0.2 + t * 4.0, -0.4 - Math.sin(t * 2.5) * 2.7]),
        [0.8, 1.35, 1.6, 1.7, 1.7, 1.65, 1.5, 1.3, 1.0, 0.6],
      ),
      { mat: 'fur', m2: stripes(1.5, 0.72, 0.4), ink2: 'c' },
    ),
  mouse: (m: Maker) =>
    m.put(
      'tail',
      'd',
      chain(
        curve(12, (t) => [Math.sin(t * 4.2) * 1.9, -0.3 + t * 3.6, -0.2 - Math.sin(t * 2.6) * 3.2]),
        radii(12, (t) => 0.42 - t * 0.2),
      ),
      { mat: 'fur', cell: 0.13 },
    ),
  pig: (m: Maker) =>
    m.put(
      'tail',
      'a',
      chain(
        curve(18, (t) => {
          const a = t * 9;
          return [Math.sin(a) * 0.6, 0.4 + Math.cos(a) * 0.6, -0.2 - t * 2.0];
        }),
        radii(18, () => 0.27),
      ),
      { mat: 'fur', cell: 0.11 },
    ),
  cow: (m: Maker) => {
    const pts = curve(8, (t) => [t * 1.8, 0.3 - t * t * 2.0, -0.3 - Math.sin(t * 2) * 1.9]);
    m.put(
      'tail',
      'a',
      chain(
        pts,
        radii(8, () => 0.34),
      ),
      { mat: 'fur', cell: 0.13 },
    );
    m.put('tail', 'c', egg(pts[8] as P3, [0.8, 1.05, 0.8]), { mat: 'fur' });
  },
  bird: (m: Maker) =>
    m.put(
      'tail',
      'a',
      [-26, 0, 26].map((a) => put(egg([0, 0, -1.4], [0.85, 0.5, 1.8]), [0, 0.1, 0], 28, a, 0)),
      {
        mat: 'fur',
        k: 0.4,
      },
    ),
  flat: (m: Maker) =>
    m.put(
      'tail',
      'a',
      [stick([0, -0.4, 0], [0, -0.5, -2.2], 1.05, 0.8), egg([0, -0.5, -3.2], [1.0, 0.5, 1.6])],
      {
        mat: 'fur',
        k: 0.8,
      },
    ),
  dragon: (m: Maker) => {
    const pts = curve(9, (t) => [
      t * 3.4,
      -0.8 - Math.sin(t * 2.6) * 0.5 + t * t * 2.4,
      -0.2 - Math.sin(t * 2.2) * 3.4,
    ]);
    m.put(
      'tail',
      'a',
      chain(
        pts,
        radii(9, (t) => 1.45 - t * 1.1),
      ),
      { mat: 'fur' },
    );
    const [x, y, z] = pts[9] as P3;
    m.put(
      'tail',
      'c',
      put(
        plate(
          [
            [-1.25, 0],
            [0, -0.5],
            [1.25, 0],
            [0, 2.2],
          ],
          0.4,
          { round: 0.32 },
        ),
        [x, y - 0.1, z],
        0,
        30,
        -30,
      ),
      { mat: 'fur', cell: 0.13 },
    );
  },
  dino: (m: Maker) => {
    const pts = curve(8, (t) => [Math.sin(t * 2) * 1.0, -0.9 - t * 0.7 + t * t * 0.9, -t * 5.6]);
    m.put(
      'tail',
      'a',
      chain(
        pts,
        radii(8, (t) => 2.0 - t * 1.75),
      ),
      { mat: 'fur' },
    );
  },
  fish: (m: Maker) =>
    m.put(
      'tail',
      'a',
      [
        stick([0, -0.4, 0.2], [0, -0.7, -2.2], 1.3, 0.62),
        pair(put(egg([0, 0, 0], [0.72, 0.34, 1.5]), [0.95, -0.7, -3.3], 0, -36, 0)),
      ],
      {
        mat: 'fur',
        k: 0.7,
      },
    ),
  axolotl: (m: Maker) => {
    const pts = curve(8, (t) => [Math.sin(t * 2.4) * 1.0, -0.4 + t * 0.6, -t * 4.8]);
    m.put(
      'tail',
      'a',
      chain(
        pts,
        radii(8, (t) => 1.1 - t * 0.8),
      ),
      { mat: 'fur' },
    );
    m.put(
      'tail',
      'd',
      put(
        plate(
          [
            [0.4, -0.2],
            [5.4, 0.3],
            [3.4, 2.4],
            [1.6, 2.1],
          ],
          0.26,
          { round: 0.2 },
        ),
        [0.3, 0, 0],
        0,
        80,
        0,
      ),
      { mat: 'fur', cell: 0.13 },
    );
  },
} as const satisfies Record<string, null | ((m: Maker) => void)>;
export type Tail = keyof typeof TAIL_LIST;
export const TAILS = Object.keys(TAIL_LIST) as Tail[];

/* ---------- 花紋：每一塊的 [淺色 b, 深色 c] ---------- */
interface MarkSpec {
  head?: readonly [Field | null, Field | null];
  body?: readonly [Field | null, Field | null];
  arm?: readonly [Field | null, Field | null];
  leg?: readonly [Field | null, Field | null];
  /** 耳朵用哪個顏色 */
  ear?: 'a' | 'b' | 'c';
}
const belly = oval(0, 2.0, 2.3, 2.6, 0.4);
const paw =
  (y: number): Field =>
  (_x, v) =>
    v - y;
const lowFace = oval(0, 1.1, 5.0, 2.9, 0.6);
const N = null;
/** 頭頂往前看的放射狀條紋：額頭三條、兩側兩條 */
const brow = any(
  line(
    [
      [0, 9.9],
      [0, 6.9],
    ],
    0.42,
    0.5,
  ),
  even(
    line(
      [
        [1.75, 9.8],
        [1.4, 7.4],
      ],
      0.38,
      0.5,
    ),
  ),
);
const sides = even(
  any(
    line(
      [
        [7.4, 4.4],
        [5.0, 4.0],
      ],
      0.32,
      -3,
    ),
    line(
      [
        [7.4, 2.9],
        [5.1, 2.9],
      ],
      0.32,
      -3,
    ),
  ),
);
/** 鼻子往上到額頭、越來越窄的一道 */
const blaze =
  (low: number, high: number, r: number): Field =>
  (x, y, z) =>
    Math.max(
      Math.abs(x) - r * Math.sqrt(Math.max(0, Math.min(1, (high - y) / (high - low)))),
      low - y,
      0.5 - z,
    );
const backs = (step: number, wide: number, from: number): Field =>
  all(stripes(step, wide, from), (x, _y, z) => z + 0.2 - Math.abs(x) * 0.55);
const blob =
  (x: number, y: number, z: number, r: number): Field =>
  (a, b, c) =>
    Math.sqrt((a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2) -
    r -
    Math.sin(a * 1.7 + b) * 0.25 -
    Math.cos(b * 1.9 + c * 1.3) * 0.2;
const MARK_LIST: Record<string, MarkSpec> = {
  plain: {},
  belly: { body: [belly, N] },
  muzzle: { head: [lowFace, N], body: [belly, N] },
  cheeks: {
    head: [
      any(
        even(oval(3.3, 2.1, 2.9, 2.5, 0.2)),
        oval(0, 1.0, 3.6, 2.4, 0.4),
        even(oval(2.3, 6.35, 0.72, 0.52, 1)),
      ),
      N,
    ],
    body: [any(belly, oval(0, 4.6, 2.2, 1.6, 0.4)), N],
    arm: [paw(-2.4), N],
    leg: [paw(-1.5), N],
  },
  fox: {
    head: [any(even(oval(3.3, 2.0, 3.0, 2.6, 0.2)), oval(0, 1.0, 3.6, 2.4, 0.4)), N],
    body: [any(belly, oval(0, 4.6, 2.2, 1.6, 0.4)), N],
    arm: [N, paw(-1.9)],
    leg: [N, paw(-1.0)],
  },
  tabby: {
    head: [oval(0, 1.5, 3.1, 1.9, 0.6), any(brow, sides)],
    body: [belly, backs(1.6, 0.6, 0.4)],
    arm: [paw(-3.0), stripes(1.2, 0.4, 0.2)],
    leg: [paw(-1.7), N],
  },
  tiger: {
    head: [
      any(oval(0, 1.4, 3.3, 2.1, 0.6), even(oval(2.6, 5.75, 1.1, 0.8, 1))),
      any(
        line(
          [
            [0, 9.9],
            [0, 6.6],
          ],
          0.42,
          0.3,
        ),
        line(
          [
            [-1.3, 7.9],
            [0, 7.4],
            [1.3, 7.9],
          ],
          0.36,
          0.3,
        ),
        line(
          [
            [-1.7, 9.2],
            [0, 8.7],
            [1.7, 9.2],
          ],
          0.36,
          0.3,
        ),
        sides,
        even(
          line(
            [
              [7.4, 1.6],
              [5.2, 1.9],
            ],
            0.32,
            -3,
          ),
        ),
      ),
    ],
    body: [belly, backs(1.5, 0.62, 0.2)],
    arm: [N, stripes(1.15, 0.42, 0.1)],
    leg: [N, N],
  },
  calico: {
    head: [blob(4.2, 7.4, 2.2, 3.5), blob(-4.6, 7.8, 1.4, 3.3)],
    body: [blob(-2.4, 3.2, -1.8, 2.3), blob(2.6, 1.8, -1.6, 2.2)],
    ear: 'c',
  },
  tux: {
    head: [any(oval(0, 1.3, 3.4, 2.6, 0.4), blaze(1, 7.2, 0.9)), N],
    body: [any(belly, oval(0, 4.6, 2.0, 1.8, 0.4)), N],
    arm: [paw(-2.4), N],
    leg: [paw(-1.6), N],
  },
  point: {
    head: [N, any(oval(0, 2.9, 3.7, 2.7, 1), oval(0, 5.0, 1.7, 1.9, 1))],
    arm: [N, paw(-2.4)],
    leg: [N, paw(-1.3)],
    ear: 'c',
  },
  mask: {
    head: [
      any(
        oval(0, 1.3, 3.0, 1.9, 0.6),
        even(
          line(
            [
              [1.0, 6.4],
              [4.4, 5.9],
              [5.6, 4.9],
            ],
            0.55,
            0,
          ),
        ),
      ),
      any(
        even(oval(3.1, 3.7, 2.6, 1.65, 0)),
        line(
          [
            [0, 9.6],
            [0, 5.8],
          ],
          0.5,
          0.5,
        ),
      ),
    ],
    body: [belly, N],
    arm: [N, paw(-2.3)],
    leg: [N, paw(-1.5)],
  },
  panda: {
    head: [
      N,
      even((x, y, z) =>
        oval(
          0,
          0,
          1.55,
          1.95,
          1,
        )((x - 2.95) * 0.86 + (y - 3.75) * 0.5, (y - 3.75) * 0.86 - (x - 2.95) * 0.5, z),
      ),
    ],
    body: [N, band(4.1, 9)],
    arm: [N, () => -1],
    leg: [N, () => -1],
    ear: 'c',
  },
  hood: {
    head: [any(even(oval(2.35, 4.15, 2.75, 2.75, 0.2)), oval(0, 2.0, 4.3, 2.6, 0.2)), N],
    body: [oval(0, 2.4, 2.8, 3.9, 0.3), N],
  },
  redpanda: {
    head: [
      any(
        oval(0, 1.7, 2.6, 1.9, 0.8),
        even(oval(2.7, 6.0, 1.15, 0.75, 1)),
        even(oval(5.0, 2.6, 1.7, 1.5, -1)),
      ),
      even(
        line(
          [
            [3.2, 2.6],
            [3.6, 0.6],
            [3.4, -0.6],
          ],
          0.62,
          0.5,
        ),
      ),
    ],
    body: [N, oval(0, 2.6, 2.6, 4.2, 0.2)],
    arm: [N, () => -1],
    leg: [N, () => -1],
    ear: 'b',
  },
  cow: {
    head: [N, any(blob(4.6, 6.4, 1.8, 3.2), blob(-1.6, 9.2, -2.4, 2.6))],
    body: [N, any(blob(2.8, 4.0, 1.4, 1.7), blob(-2.8, 1.6, -0.6, 1.9), blob(0.6, 3.4, -3.2, 1.6))],
    arm: [N, blob(0.8, -1.2, 0.6, 1.1)],
    leg: [N, paw(-2.0)],
  },
  spots: {
    head: [
      any(
        oval(0, 1.4, 3.0, 1.9, 0.6),
        ...[
          [1.5, 8.7],
          [-1.5, 8.7],
          [0, 7.9],
          [3.0, 8.0],
          [-3.0, 8.0],
        ].map(([x, y]) => oval(x as number, y as number, 0.42, 0.38, 0.5)),
      ),
      N,
    ],
    body: [
      any(belly, (x, y, z) => {
        const a = Math.atan2(x, -z);
        const row = Math.round(y / 1.3);
        const u = a * 3 + (row % 2) * 0.75;
        return Math.max(Math.hypot(u - Math.round(u / 1.5) * 1.5, y - row * 1.3) - 0.34, z + 0.4);
      }),
      N,
    ],
  },
  bicolor: {
    head: [any(oval(0, 1.2, 5.6, 3.2, -1), blaze(1, 9.3, 1.25)), N],
    body: [any(belly, oval(0, 4.6, 2.6, 1.8, 0)), N],
    arm: [paw(-2.3), N],
    leg: [paw(-1.4), N],
  },
  husky: {
    head: [
      any(
        even(oval(2.7, 3.2, 2.6, 2.4, 0.3)),
        oval(0, 1.4, 4.4, 2.6, 0.2),
        even(oval(2.3, 6.2, 0.95, 0.75, 1)),
        blaze(3, 6.6, 0.75),
      ),
      N,
    ],
    body: [any(belly, oval(0, 4.4, 2.3, 1.9, 0.2)), N],
    arm: [paw(-2.4), N],
    leg: [paw(-1.6), N],
  },
  half: {
    head: [N, (x) => x],
    body: [N, (x) => -x],
  },
  socks: {
    body: [N, N],
    arm: [N, paw(-2.5)],
    leg: [N, paw(-1.5)],
    ear: 'c',
  },
  otter: {
    head: [any(oval(0, 1.2, 4.6, 3.0, 0.2), oval(0, 2.4, 3.0, 2.0, 0.4)), N],
    body: [oval(0, 3.4, 2.5, 4.4, 0.3), N],
  },
  owl: {
    head: [any(even(oval(2.6, 4.0, 2.7, 2.7, 0.3))), N],
    body: [
      belly,
      even(
        any(
          ...[
            [0, 3.0],
            [1.0, 3.0],
            [0.5, 2.0],
            [1.4, 2.0],
            [0, 1.0],
            [1.0, 1.0],
          ].map(([x, y]) => oval(x as number, y as number, 0.28, 0.34, 0.4)),
        ),
      ),
    ],
  },
  scales: {
    head: [N, N],
    body: [
      (x, y, z) => Math.max(oval(0, 2.6, 2.3, 4.0, 0.3)(x, y, z)),
      all(oval(0, 2.6, 2.3, 4.0, 0.3), stripes(1.15, 0.2, 0)),
    ],
  },
};
export type FurMark =
  | 'plain'
  | 'belly'
  | 'muzzle'
  | 'cheeks'
  | 'fox'
  | 'tabby'
  | 'tiger'
  | 'calico'
  | 'tux'
  | 'point'
  | 'mask'
  | 'panda'
  | 'hood'
  | 'redpanda'
  | 'cow'
  | 'spots'
  | 'bicolor'
  | 'husky'
  | 'half'
  | 'socks'
  | 'otter'
  | 'owl'
  | 'scales';
export const FUR_MARKS = Object.keys(MARK_LIST) as FurMark[];
/** 眼睛、嘴巴畫在哪個顏色上（深色的地方線條換成亮的） */
export const eyeOn = (mark: FurMark): 'a' | 'b' | 'c' =>
  mark === 'hood' || mark === 'owl' || mark === 'husky'
    ? 'b'
    : mark === 'panda' || mark === 'mask'
      ? 'c'
      : 'a';
const LIGHT_MOUTH: readonly FurMark[] = [
  'muzzle',
  'cheeks',
  'fox',
  'tabby',
  'tiger',
  'tux',
  'mask',
  'hood',
  'redpanda',
  'spots',
  'bicolor',
  'husky',
  'otter',
];
export const mouthOn = (mark: FurMark, muzzle: Muzzle): keyof Fur =>
  ['dog', 'bear', 'fox', 'dragon', 'seal'].includes(muzzle)
    ? 'b'
    : muzzle === 'cow'
      ? 'e'
      : LIGHT_MOUTH.includes(mark)
        ? 'b'
        : mark === 'point'
          ? 'c'
          : 'a';
export const earInk = (mark: FurMark): 'a' | 'b' | 'c' => MARK_LIST[mark]?.ear ?? 'a';

/** 整個身體（沒有耳朵、口鼻、尾巴） */
export function makeFur(m: Maker, mark: string): void {
  const s = MARK_LIST[mark] ?? {};
  const o = (v?: readonly [Field | null, Field | null]) => ({
    mat: 'fur' as const,
    m1: v?.[0] ?? undefined,
    m2: v?.[1] ?? undefined,
  });
  m.put('head', 'a', headShapes, { ...o(s.head), k: HEAD_K, face: true, cell: 0.2 });
  m.put('body', 'a', bodyShapes, { ...o(s.body), k: BODY_K, cell: 0.2 });
  m.put('arm', 'a', armShapes, { ...o(s.arm), k: 0.8 });
  m.put('leg', 'a', legSolid, o(s.leg));
}
export const makeEars = (m: Maker, id: string, ink: string): void =>
  EAR_LIST[id as Ears]?.[1](m, ink);
export const makeHorns = (m: Maker, id: string): void => HORN_LIST[id as Horns]?.(m);
/** low：戴了帽子，頭頂的毛壓下去（只留旁邊的） */
export function makeCoat(m: Maker, id: string, low = false): void {
  const from = m.pieces.length;
  COAT_LIST[id as Coat]?.(m);
  if (!low || id === 'mane') return;
  for (const p of m.pieces.slice(from))
    p.solids.push({
      f: (_x, y) => 7.7 - y,
      at: [0, 12, 0],
      r: 12,
      tone: 0,
      group: 0,
      k: 0.6,
      mode: 'cut',
    });
}
export const makeTail = (m: Maker, id: string): void => TAIL_LIST[id as Tail]?.(m);
export const makeMuzzle = (m: Maker, id: string): void => MUZZLE_LIST[id as Muzzle]?.[1]?.(m);

/* ---------- 動物 ---------- */
export interface Fur {
  a: string;
  b: string;
  c: string;
  d: string;
  e: string;
}
export interface Animal {
  ears: Ears;
  horns: Horns;
  coat: Coat;
  muzzle: Muzzle;
  tail: Tail;
  mark: FurMark;
  fur: Fur;
}
const A = (
  ears: Ears,
  muzzle: Muzzle,
  tail: Tail,
  mark: FurMark,
  a: string,
  b: string,
  c: string,
  d: string,
  e: string,
  more: Partial<Pick<Animal, 'horns' | 'coat'>> = {},
): Animal => ({
  ears,
  horns: 'none',
  coat: 'none',
  muzzle,
  tail,
  mark,
  fur: { a, b, c, d, e },
  ...more,
});
const PINK = '#f6b3b0';
export const ANIMAL_LIST = {
  cat: A('cat', 'cat', 'cat', 'muzzle', '#f3e9e2', '#fffaf5', '#d9cbc4', PINK, '#ef9a9a'),
  tabby: A('cat', 'cat', 'cat', 'tabby', '#f0b273', '#fff3e2', '#c9803f', PINK, '#e58a84'),
  calico: A('cat', 'cat', 'cat', 'calico', '#fff8ef', '#f0a45c', '#5b4a48', PINK, '#ef9a9a'),
  tuxedo: A('cat', 'cat', 'cat', 'tux', '#474352', '#fffaf5', '#393543', '#b98a94', '#ef9a9a'),
  siamese: A('cat', 'cat', 'cat', 'point', '#f4e6d2', '#fffaf0', '#96705e', '#a57a70', '#5a4038'),
  rabbit: A(
    'rabbit',
    'cat',
    'puff',
    'belly',
    '#fff4ee',
    '#ffffff',
    '#ecd9d2',
    '#f8b9b7',
    '#ef9a9a',
  ),
  lop: A('lop', 'cat', 'puff', 'muzzle', '#d9b48f', '#fff3e4', '#b88b64', '#eec1ad', '#c97c74'),
  bear: A('bear', 'bear', 'short', 'belly', '#b98258', '#f3dcc0', '#8f5f3d', '#e3b78f', '#4a3330'),
  polar: A('bear', 'bear', 'short', 'plain', '#fbfaf6', '#ffffff', '#d8dde2', '#dfe4ea', '#3b3a44'),
  panda: A('bear', 'bear', 'short', 'panda', '#fffdf8', '#ffffff', '#3d3a44', '#57525e', '#3d3a44'),
  shiba: A('small', 'dog', 'curl', 'cheeks', '#e9a765', '#fff6ea', '#c9854a', '#fbe3cb', '#43302b'),
  puppy: A(
    'puppy',
    'dog',
    'wolf',
    'bicolor',
    '#d8a878',
    '#fff7ec',
    '#8d5f42',
    '#eec1ad',
    '#43302b',
  ),
  husky: A('small', 'dog', 'wolf', 'husky', '#7e8798', '#fbfcff', '#5c6474', '#e8c9c8', '#2f2d38'),
  fox: A('fox', 'fox', 'fox', 'fox', '#ee934f', '#fff6ea', '#5a3f3a', '#5a3f3a', '#3f2f2f'),
  fennec: A(
    'fennec',
    'fox',
    'fox',
    'muzzle',
    '#f3d9ae',
    '#fffaf0',
    '#c39a6b',
    '#fbd6c4',
    '#4a3330',
  ),
  wolf: A('fox', 'dog', 'wolf', 'husky', '#8f8a99', '#f2eff4', '#5f5b6b', '#d9c4c8', '#2f2d38'),
  hamster: A(
    'tiny',
    'cat',
    'short',
    'bicolor',
    '#edb77c',
    '#fffaf2',
    '#c98f58',
    '#f6b9ae',
    '#ef9a9a',
  ),
  mouse: A(
    'mouse',
    'mouse',
    'mouse',
    'belly',
    '#b9b6c3',
    '#f5f2f6',
    '#8f8c9b',
    '#f6bcc0',
    '#f29aa2',
  ),
  lion: A('bear', 'bear', 'lion', 'muzzle', '#f6c878', '#fff2da', '#c9743a', '#fbe0b4', '#5a3a30', {
    coat: 'mane',
  }),
  tiger: A('bear', 'bear', 'tiger', 'tiger', '#f5a94e', '#fff6e6', '#4a3c3a', '#fff0dc', '#d9807c'),
  redpanda: A(
    'bear',
    'bear',
    'ringed',
    'redpanda',
    '#d6713d',
    '#fff3e4',
    '#5a3733',
    '#5a3733',
    '#3a2a2a',
  ),
  raccoon: A(
    'bear',
    'dog',
    'ringed',
    'mask',
    '#a3a1ad',
    '#f8f6f5',
    '#4d4a58',
    '#6d6a78',
    '#33303b',
  ),
  otter: A('tiny', 'seal', 'flat', 'otter', '#9a6f55', '#f0d9bf', '#74503b', '#c79a80', '#43302b'),
  seal: A('none', 'seal', 'fish', 'plain', '#f1f3f6', '#ffffff', '#c3cbd6', '#dfe5ec', '#3b3a44'),
  deer: A('deer', 'dog', 'puff', 'spots', '#cf9361', '#fff3e2', '#7a5138', '#f6cdb6', '#4a3330', {
    horns: 'antler',
  }),
  sheep: A('sheep', 'cat', 'puff', 'plain', '#f7dfcf', '#fffaf2', '#fffaf2', '#f6bdb2', '#d98f86', {
    coat: 'wool',
  }),
  goat: A('sheep', 'cat', 'short', 'belly', '#efe9e2', '#ffffff', '#b59a80', '#f3c5bc', '#c9ad8e', {
    horns: 'ram',
  }),
  cow: A('deer', 'cow', 'cow', 'cow', '#fffdf8', '#ffffff', '#4b444c', '#f6bdb8', '#f5bcb4', {
    horns: 'calf',
  }),
  pig: A('pig', 'pig', 'pig', 'plain', '#f9c4c0', '#ffe2dd', '#d98a8a', '#f2a5a5', '#f3a3a3'),
  koala: A(
    'koala',
    'koala',
    'none',
    'belly',
    '#a9aebb',
    '#f4f2f4',
    '#868b99',
    '#f3dfe2',
    '#3d3a44',
  ),
  squirrel: A(
    'small',
    'cat',
    'squirrel',
    'muzzle',
    '#c67c49',
    '#fff1de',
    '#8a4f2f',
    '#f1c3a8',
    '#6a3f34',
  ),
  hedgehog: A(
    'tiny',
    'mouse',
    'none',
    'belly',
    '#f6dcc0',
    '#fff6e8',
    '#8c6750',
    '#f0b9a6',
    '#5a3f3a',
    { coat: 'spines' },
  ),
  capybara: A(
    'tiny',
    'dog',
    'none',
    'plain',
    '#b98a5e',
    '#a87850',
    '#8a613f',
    '#7a5a45',
    '#4f3a30',
  ),
  penguin: A(
    'none',
    'penguin',
    'bird',
    'hood',
    '#4d566e',
    '#fffdf8',
    '#39405a',
    '#4d566e',
    '#f3a53f',
  ),
  chick: A(
    'none',
    'chick',
    'bird',
    'plain',
    '#ffdf73',
    '#fff1b8',
    '#f2bd3d',
    '#ffdf73',
    '#f39a3b',
    { horns: 'crest' },
  ),
  chicken: A(
    'none',
    'chick',
    'bird',
    'plain',
    '#fffaf0',
    '#ffffff',
    '#e2524e',
    '#fffaf0',
    '#f3a53f',
    { horns: 'comb' },
  ),
  duck: A('none', 'duck', 'bird', 'plain', '#fffdf4', '#ffffff', '#e8dfc8', '#fffdf4', '#f7a93b'),
  owl: A('tuft', 'owl', 'bird', 'owl', '#a5815f', '#f8ead4', '#7a5a40', '#a5815f', '#eeb04a'),
  frog: A('frog', 'frog', 'none', 'otter', '#8fc46b', '#f3f6cf', '#5f9648', '#8fc46b', '#5f9648'),
  axolotl: A(
    'gill',
    'frog',
    'axolotl',
    'belly',
    '#fbd3d8',
    '#fff1f0',
    '#eeaab4',
    '#ee7f95',
    '#ee7f95',
  ),
  dino: A(
    'none',
    'dragon',
    'dino',
    'scales',
    '#8ccba0',
    '#f6f3cf',
    '#e98f5e',
    '#8ccba0',
    '#5f9a78',
    { coat: 'ridge' },
  ),
  dragon: A(
    'fin',
    'dragon',
    'dragon',
    'scales',
    '#d9626a',
    '#fbe3b4',
    '#a63f4c',
    '#fbe3b4',
    '#f0dcb0',
    { horns: 'dragon', coat: 'ridge' },
  ),
  unicorn: A(
    'small',
    'cat',
    'wolf',
    'plain',
    '#fdf8fc',
    '#ffffff',
    '#c9a6ee',
    '#f9c3dc',
    '#f7cf72',
    { horns: 'unicorn' },
  ),
  devil: A('fox', 'cat', 'dragon', 'belly', '#7b6a9c', '#cbbce4', '#4d3f6b', '#e58fa8', '#e25a72', {
    horns: 'devil',
  }),
} as const satisfies Record<string, Animal>;
export type AnimalId = keyof typeof ANIMAL_LIST;
export const ANIMALS = Object.keys(ANIMAL_LIST) as AnimalId[];
