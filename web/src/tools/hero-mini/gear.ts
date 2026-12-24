/**
 * 手上的東西。座標：握的地方是 (0, 0, 0)，y 往上是大拇指的方向（刀尖），z 是手指的方向（刀刃）。單位公分。
 * 細的地方都畫得比真的粗，縮到 28～32 mm 還印得出來。
 */
import { type Side, signOf } from '@/core/doll/skeleton';
import {
  ball,
  box,
  chain,
  clip,
  drum,
  egg,
  type Frame,
  minus,
  moved,
  type P2,
  type P3,
  plate,
  ring,
  type Shape,
  spin,
  stick,
  toLocal,
  union,
} from '@/core/sdf';
import type { Kit, Tone } from './kit';
import type { Rig } from './rig';

export const ITEMS = [
  'none',
  'sword',
  'great',
  'katana',
  'rapier',
  'dagger',
  'axe',
  'greataxe',
  'hammer',
  'maul',
  'mace',
  'spear',
  'halberd',
  'scythe',
  'staff',
  'crook',
  'crystal',
  'wand',
  'bow',
  'crossbow',
  'pistol',
  'round',
  'kite',
  'tower',
  'book',
  'orb',
  'flame',
  'torch',
  'lantern',
  'potion',
  'mug',
  'lute',
  'skull',
  'banner',
] as const;
export type Item = (typeof ITEMS)[number];
export const SHIELDS: readonly Item[] = ['round', 'kite', 'tower'];
/** 手心朝上托著、不是握著 */
export const PALM_ITEMS: readonly Item[] = ['flame'];

const YZ = spin(0, -90, 0);
/** 平面圖形（橫的是刀刃方向）→ 立在 y–z 平面 */
const flat = (pts: readonly P2[], t: number, o: Parameters<typeof plate>[2] = {}): Shape =>
  moved(plate(pts, t, o), [0, 0, 0], YZ);
const mirrorX = (half: readonly P2[]): P2[] => [
  ...half,
  ...[...half].reverse().map(([x, y]): P2 => [-x, y]),
];

type Draw = (
  put: (s: Shape, tone: Tone, g?: string, k?: number) => void,
  at: { down: number; side: Side },
) => void;

const grip = (
  put: Parameters<Draw>[0],
  low: number,
  high: number,
  r = 1.7,
  tone: Tone = 'leather',
) => {
  put(stick([0, low, 0], [0, high, 0], r), tone);
  for (let y = low + 2; y < high - 1; y += 2.8) put(ring([0, y, 0], r - 0.1, 0.55), tone);
};
const pole = (put: Parameters<Draw>[0], low: number, high: number, r = 1.75, tone: Tone = 'wood') =>
  put(stick([0, low, 0], [0, high, 0], r), tone, 'pole');
const blade = (w: number, from: number, to: number, tip: number): P2[] =>
  mirrorX([
    [0, to],
    [w * 0.72, to - tip],
    [w, from],
  ]).filter((_, i, a) => i < a.length);
const ITEM: Record<Exclude<Item, 'none'>, Draw> = {
  sword: (put) => {
    grip(put, -5, 6);
    put(ball([0, -7.4, 0], 2.6), 'trim');
    put(
      union([
        box([0, 7.4, 0], [1.7, 1.5, 9.6], 1),
        ball([0, 7.4, 9.4], 1.9),
        ball([0, 7.4, -9.4], 1.9),
      ]),
      'trim',
    );
    put(
      minus(
        flat(blade(3.7, 8, 74, 9), 1.5, { edge: 2.6, thin: 0.75 }),
        union([stick([1.9, 10, 0], [1.9, 56, 0], 0.75), stick([-1.9, 10, 0], [-1.9, 56, 0], 0.75)]),
      ),
      'metal',
    );
  },
  great: (put) => {
    grip(put, -21, 7, 1.8);
    put(ball([0, -23.4, 0], 3), 'trim');
    put(
      union([
        stick([0, 8, 0], [0, 10.6, 14], 1.9, 1.5),
        stick([0, 8, 0], [0, 10.6, -14], 1.9, 1.5),
      ]),
      'trim',
    );
    put(
      minus(
        flat(blade(5.2, 9, 104, 12), 1.8, { edge: 3.4, thin: 0.8 }),
        union([stick([2.2, 12, 0], [2.2, 84, 0], 0.95), stick([-2.2, 12, 0], [-2.2, 84, 0], 0.95)]),
      ),
      'metal',
    );
    put(
      flat(
        [
          [-7, 21],
          [7, 21],
          [4.8, 26],
          [-4.8, 26],
        ],
        1.4,
        { round: 0.6 },
      ),
      'metal',
    );
  },
  katana: (put) => {
    grip(put, -18, 6, 1.6, 'dark');
    put(moved(drum([0, -0.9, 0], 0.9, 4.6, 4.6, { round: 0.6 }), [0, 7.4, 0]), 'trim');
    const curve = (y: number) => -((y - 8) ** 2) / 1150;
    const ys = [8, 22, 36, 50, 64, 76];
    put(
      flat(
        [
          ...ys.map((y): P2 => [2.7 + curve(y), y]),
          [curve(84) - 0.6, 83],
          ...[...ys].reverse().map((y): P2 => [-2.1 + curve(y), y]),
        ],
        1.35,
        { edge: 2.4, thin: 0.7 },
      ),
      'metal',
    );
  },
  rapier: (put) => {
    grip(put, -5, 5, 1.5, 'dark');
    put(ball([0, -7, 0], 2.2), 'trim');
    put(stick([0, 7, 9.6], [0, 7, -9.6], 1.1), 'trim');
    put(
      chain(
        [
          [0, 7, 7],
          [0, 1, 8],
          [0, -5, 4.4],
          [0, -7, 0],
        ],
        [1.1, 1.1, 1.1, 1.1],
      ),
      'trim',
    );
    put(
      clip(minus(ball([0, 2.6, 0], 7), ball([0, 0.6, 0], 6.6)), (_x, y) => 5.4 - y),
      'trim',
    );
    put(stick([0, 7, 0], [0, 88, 0], 1.45, 0.8), 'metal');
  },
  dagger: (put) => {
    grip(put, -4, 5, 1.5);
    put(ball([0, -6, 0], 2), 'trim');
    put(box([0, 6, 0], [1.4, 1.2, 5.6], 0.8), 'trim');
    put(flat(blade(3, 6, 32, 9), 1.4, { edge: 2.2, thin: 0.75 }), 'metal');
  },
  axe: (put) => {
    pole(put, -16, 42);
    put(box([0, 36, 0], [2.4, 5, 3.4], 0.8), 'metal');
    put(
      flat(
        [
          [2, 40],
          [9, 46],
          [13.6, 48],
          [16, 36],
          [13.6, 24],
          [9, 27],
          [2, 32],
        ],
        1.9,
        { edge: 7, thin: 0.6 },
      ),
      'metal',
    );
    put(
      flat(
        [
          [-2, 38],
          [-8.4, 36],
          [-2, 34],
        ],
        1.4,
        { round: 0.3 },
      ),
      'metal',
    );
  },
  greataxe: (put) => {
    pole(put, -36, 74, 1.9);
    put(box([0, 62, 0], [2.7, 7, 3.6], 0.8), 'metal');
    for (const s of [1, -1])
      put(
        flat(
          [
            [2, 67],
            [10, 76],
            [17, 80],
            [21.4, 62],
            [17, 44],
            [10, 48],
            [2, 57],
          ].map(([x, y]): P2 => [(x as number) * s, y as number]),
          2.1,
          { edge: 9, thin: 0.6 },
        ),
        'metal',
      );
    put(stick([0, 74, 0], [0, 84, 0], 2, 0.6), 'metal');
    put(ball([0, -37, 0], 2.8), 'trim');
  },
  hammer: (put) => {
    pole(put, -16, 38);
    put(box([0, 38, 0], [5.4, 5.4, 9.6], 1), 'metal');
    for (const z of [6.4, -6.4]) put(box([0, 38, z], [6.2, 6.2, 1.4], 0.7), 'trim');
    put(ring([0, 31, 0], 2, 1), 'trim');
  },
  maul: (put) => {
    pole(put, -38, 62, 2);
    put(box([0, 64, 0], [8.4, 8.4, 15], 1.4), 'metal');
    for (const z of [11.4, -11.4]) put(box([0, 64, z], [9.4, 9.4, 2], 0.8), 'trim');
    put(egg([8.4, 64, 0], [1.4, 4, 4]), 'glow');
    put(egg([-8.4, 64, 0], [1.4, 4, 4]), 'glow');
    put(ball([0, -39, 0], 2.8), 'trim');
  },
  mace: (put) => {
    pole(put, -12, 32, 1.7, 'metal');
    put(ball([0, 38, 0], 5), 'metal');
    for (let i = 0; i < 6; i++)
      put(
        moved(
          plate(
            [
              [0, 30],
              [7.6, 34],
              [8.4, 39],
              [5, 45],
              [0, 46],
            ],
            1.2,
            { round: 0.4 },
          ),
          [0, 0, 0],
          spin(0, i * 60, 0),
        ),
        'metal',
      );
    put(ball([0, 47, 0], 1.7), 'trim');
    put(ball([0, -13, 0], 2.4), 'trim');
  },
  spear: (put, { down }) => {
    pole(put, -down, 78);
    put(
      flat(
        mirrorX([
          [0, 104],
          [4.6, 88],
          [2.4, 80],
        ]),
        1.7,
        { edge: 3.4, thin: 0.7 },
      ),
      'metal',
    );
    put(stick([0, 74, 0], [0, 84, 0], 2.4, 1.6), 'metal');
    put(
      chain(
        [
          [0, 74, 1.6],
          [0.8, 68, 4.4],
          [0, 62, 5],
        ],
        [1.4, 1.8, 0.8],
      ),
      'second',
    );
  },
  halberd: (put, { down }) => {
    pole(put, -down, 86);
    put(
      flat(
        [
          [1, 84],
          [10, 90],
          [16, 90],
          [18, 76],
          [15, 64],
          [9, 66],
          [1, 72],
        ],
        1.8,
        { edge: 7, thin: 0.6 },
      ),
      'metal',
    );
    put(
      flat(
        [
          [-1, 82],
          [-13, 76],
          [-1, 74],
        ],
        1.4,
        { round: 0.3 },
      ),
      'metal',
    );
    put(
      flat(
        mirrorX([
          [0, 110],
          [2.8, 94],
          [2, 84],
        ]),
        1.6,
        { edge: 2, thin: 0.8 },
      ),
      'metal',
    );
  },
  scythe: (put, { down }) => {
    pole(put, -down, 78);
    put(
      flat(
        [
          [-3, 80],
          [8, 82],
          [22, 78],
          [35, 67],
          [44, 50],
          [32, 62],
          [20, 68],
          [8, 71],
          [-3, 71],
        ],
        1.6,
        { edge: 5, thin: 0.6 },
      ),
      'metal',
    );
    put(union([box([0, 75, 0], [2.8, 6, 3.2], 1)]), 'trim');
  },
  staff: (put, { down }) => {
    pole(put, -down, 62, 1.8);
    for (const y of [48, 54]) put(ring([0, y, 0], 1.9, 0.9), 'trim');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const P = (r: number, y: number): P3 => [Math.cos(a) * r, y, Math.sin(a) * r];
      put(
        chain([P(1, 58), P(6.4, 63), P(7, 70), P(3.4, 76)], [1.6, 1.4, 1.3, 0.9]),
        'trim',
        'claw',
        0.6,
      );
    }
    put(ball([0, 69, 0], 5.6), 'glow');
  },
  crook: (put, { down }) => {
    put(
      chain(
        [
          [0, -down, 0],
          [0.8, -down / 2, 0.6],
          [0, 0, 0],
          [-0.7, 30, 0.6],
          [0.4, 58, 0],
          [0, 68, -2],
          [0, 77, 3],
          [0, 78, 11],
          [0, 71, 15.4],
          [0, 64.6, 11],
          [0, 67.4, 6.6],
        ],
        [1.6, 1.8, 1.8, 2, 2.4, 2.6, 2.7, 2.6, 2.3, 1.9, 1.2],
      ),
      'wood',
      'crook',
    );
    put(
      chain(
        [
          [0, 40, 0],
          [0, 47, -4.6],
          [0, 52, -5.4],
        ],
        [1.4, 1.2, 0.8],
      ),
      'wood',
      'crook',
      1,
    );
    for (const [y, z] of [
      [50, -7],
      [56, -6.4],
      [55, -9.4],
    ] as const)
      put(egg([0, y, z], [1.2, 3, 2.2]), 'plant');
  },
  crystal: (put, { down }) => {
    pole(put, -down, 56, 1.8, 'metal');
    put(
      chain(
        [
          [0, 56, 0],
          [0, 61, 6.6],
          [0, 71, 8.4],
          [0, 79, 4],
        ],
        [2, 1.8, 1.7, 1.2],
      ),
      'metal',
      'moon',
      0.6,
    );
    put(
      chain(
        [
          [0, 56, 0],
          [0, 61, -6.6],
          [0, 71, -8.4],
          [0, 79, -4],
        ],
        [2, 1.8, 1.7, 1.2],
      ),
      'metal',
      'moon',
      0.6,
    );
    put(
      union([
        drum([0, 53, 0], 68, 1.7, 4.8, { sides: 6 }),
        drum([0, 68, 0], 83, 4.8, 0.4, { sides: 6 }),
      ]),
      'glow',
    );
  },
  wand: (put) => {
    put(stick([0, -6, 0], [0, 28, 0], 2, 1.6), 'wood');
    put(ring([0, 6, 0], 1.6, 0.7), 'trim');
    put(
      moved(
        plate(
          Array.from({ length: 10 }, (_, i): P2 => {
            const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
            const r = i % 2 ? 2.6 : 6;
            return [Math.cos(a) * r, Math.sin(a) * r];
          }),
          1.5,
          { round: 0.4 },
        ),
        [0, 31, 0],
        YZ,
      ),
      'glow',
    );
  },
  bow: (put) => {
    grip(put, -5, 5, 1.8);
    for (const s of [1, -1]) {
      put(
        chain(
          [
            [0, 4 * s, 0],
            [0, 20 * s, 1.6],
            [0, 38 * s, -4.6],
            [0, 50 * s, -14],
            [0, 55 * s, -13],
          ],
          [1.8, 1.9, 1.7, 1.3, 1],
        ),
        'wood',
        'bow',
        0.4,
      );
      put(ring([0, 12 * s, 0.8], 1.8, 0.7), 'trim');
    }
  },
  crossbow: (put) => {
    put(stick([0, -4, 0], [0, 4, 0], 1.7), 'wood');
    put(box([0, 6.4, 10], [2.1, 2.5, 22], 1), 'wood');
    put(box([0, 3.4, -14], [1.9, 4.4, 4], 1), 'wood');
    for (const s of [1, -1]) {
      put(
        chain(
          [
            [0, 7.4, 28],
            [12 * s, 7.4, 26],
            [21 * s, 7.4, 19],
          ],
          [1.8, 1.6, 1.1],
        ),
        'metal',
        'limb',
        0.4,
      );
      put(stick([21 * s, 7.4, 19], [0, 9, 6], 0.85), 'light');
    }
    put(stick([0, 9.4, 4], [0, 9.4, 34], 1.1, 0.8), 'wood');
    put(ring([0, 0, 0], 0.1, 0.1), 'metal');
  },
  pistol: (put) => {
    put(
      chain(
        [
          [0, -4.6, -3],
          [0, 2, 0],
          [0, 6.4, 3],
        ],
        [2.3, 1.9, 2.1],
      ),
      'wood',
      'grip',
      0.6,
    );
    put(stick([0, 7.6, 2], [0, 7.6, 25], 1.9, 1.7), 'metal');
    put(ring([0, 0, 0], 0.1, 0.1), 'metal');
    put(
      moved(
        minus(drum([0, -1.3, 0], 1.3, 2.7, 2.9), drum([0, -3, 0], 3, 1.3, 1.3)),
        [0, 7.6, 25],
        spin(90, 0, 0),
      ),
      'trim',
    );
    put(
      chain(
        [
          [0, 9.4, 3],
          [0, 11.8, 0.4],
        ],
        [1.1, 0.8],
      ),
      'trim',
    );
  },
  round: () => {},
  kite: () => {},
  tower: () => {},
  book: (put, { side }) => {
    /* 攤開的書：靠在手掌上，書頁朝著自己 */
    const s = signOf(side);
    for (const v of [1, -1]) {
      put(
        moved(box([8.4 * v, 6, 0], [8.6, 11.4, 1], 0.5), [-1 * s, 2, 4.4], spin(0, 90 - 20 * v, 0)),
        'main',
      );
      put(
        moved(
          box([7.8 * v, 6, -1.4 * s], [7.6, 10.2, 1.5], 0.5),
          [-1 * s, 2, 4.4],
          spin(0, 90 - 20 * v, 0),
        ),
        'light',
      );
    }
  },
  orb: (put) => {
    put(ball([0, 11, 1], 8), 'glow');
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      put(
        chain(
          [
            [0, 0, 0],
            [Math.cos(a) * 5, 2.6, 1 + Math.sin(a) * 5],
            [Math.cos(a) * 8, 8.6, 1 + Math.sin(a) * 8],
          ],
          [2.2, 1.6, 1],
        ),
        'trim',
        'claw',
        0.6,
      );
    }
  },
  flame: () => {},
  torch: (put) => {
    pole(put, -13, 22, 1.8);
    put(drum([0, 17, 0], 26, 2.4, 4.2, { round: 0.8 }), 'metal');
    for (const [x, z, h, r] of [
      [0, 0, 24, 4.6],
      [2, 1.4, 17, 3.2],
      [-1.8, 1.6, 15, 3.2],
      [0.4, -2.4, 18, 3.2],
    ] as const)
      put(
        chain(
          [
            [x, 26, z],
            [x * 1.3 + 0.8, 26 + h * 0.5, z * 1.3],
            [x * 0.5 - 0.6, 26 + h, z * 0.4],
          ],
          [r, r * 0.8, 0.5],
        ),
        'glow',
        'fire',
        0.6,
      );
  },
  lantern: (put) => {
    put(stick([0, 0, -5], [0, 0, 5], 1.3), 'metal');
    put(minus(ring([0, 0, 0], 4.6, 1.1), ball([0, 0, 0], 0.1)), 'metal');
    put(stick([0, -1, 0], [0, -8, 0], 1.3), 'metal');
    put(drum([0, -11, 0], -7, 5.4, 2, { sides: 6 }), 'metal');
    put(drum([0, -21, 0], -10.6, 4, 4, { sides: 6 }), 'glow');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      put(
        stick(
          [Math.cos(a) * 4.5, -21, Math.sin(a) * 4.5],
          [Math.cos(a) * 4.5, -10.6, Math.sin(a) * 4.5],
          0.85,
        ),
        'metal',
      );
    }
    put(drum([0, -24, 0], -21, 5.6, 5.2, { sides: 6 }), 'metal');
  },
  potion: (put) => {
    put(ball([0, 6.6, 1], 5.4), 'glow');
    put(stick([0, -2, 0.6], [0, 6, 1], 2.4, 3), 'glow');
    put(drum([0, 10.4, 1], 16, 2.3, 2.3, { round: 0.4 }), 'glow');
    put(ring([0, 15.4, 1], 2.1, 0.8), 'trim');
    put(drum([0, 15, 1], 18.4, 1.8, 2.1, { round: 0.5 }), 'wood');
  },
  mug: (put) => {
    put(
      minus(drum([0, -5, 6.4], 8.4, 4.7, 5.1, { round: 0.5 }), drum([0, 6.4, 6.4], 12, 3.7, 3.8)),
      'wood',
    );
    put(egg([0, 8.4, 6.4], [4.6, 2.4, 4.6]), 'light');
    for (const y of [-3, 5]) put(ring([0, y, 6.4], 4.9, 0.7), 'metal');
    put(
      chain(
        [
          [0, 6, 2],
          [0, 5, -1.2],
          [0, -2, -1.2],
          [0, -3, 2],
        ],
        [1.3, 1.3, 1.3, 1.3],
      ),
      'wood',
    );
  },
  lute: (put, { side }) => {
    const s = signOf(side);
    /* 琴頸在手上，琴身往另一邊 */
    put(box([0, -24, 0], [2.2, 28, 1.6], 1), 'wood');
    put(moved(box([0, 6, 0], [2.4, 5, 1.5], 0.9), [0, 4, 0], spin(24, 0, 0)), 'wood');
    put(egg([0, -56, 0], [12.4, 16, 7]), 'wood', 'body', 2);
    void s;
    put(ball([0, -52, 6.2], 3.4), 'dark');
    put(box([0, -62, 6.6], [4.6, 0.9, 1], 0.5), 'dark');
    for (const x of [-1, 1]) put(stick([x, -62, 7.2], [x, 6, 2], 0.5), 'trim');
    for (const y of [6, 10]) for (const x of [-3.6, 3.6]) put(ball([x, y, 0], 1.1), 'trim');
  },
  skull: (put) => {
    put(
      union([egg([0, 9.4, 1.4], [6, 6.4, 7]), box([0, 3.4, 4], [3.2, 2.6, 3], 1)], 1.4),
      'light',
      'sk',
    );
    put(stick([0, -2, 0], [0, 4, 1], 2.2, 2.6), 'light', 'sk', 1);
  },
  banner: (put, { down }) => {
    pole(put, -down, 96, 1.7);
    put(stick([0, 90, -2], [0, 90, 25], 1.3), 'wood');
    put(
      moved(
        plate(
          [
            [1, 90],
            [24, 90],
            [24, 46],
            [12.5, 54],
            [1, 46],
          ],
          1.3,
        ),
        [0, 0, 0],
        YZ,
      ),
      'main',
      'flag',
    );
    put(
      moved(
        plate(
          mirrorX([
            [0, 80],
            [6, 71],
            [0, 60],
          ]),
          1.9,
          { round: 0.4 },
        ),
        [0, 0, 12.5],
        YZ,
      ),
      'trim',
    );
    put(egg([0, 99, 0], [2, 4.4, 2]), 'trim');
  },
};
const LONG: readonly Item[] = ['spear', 'halberd', 'scythe', 'staff', 'crook', 'crystal', 'banner'];

/** 盾牌：正面朝手背的方向，上面永遠朝上 */
function shieldFrame(r: Rig, side: Side): Frame {
  const h = r.frame(`hand${side}`);
  const o = r.at(`hand${side}`, [2.6 * signOf(side), -5, 0]);
  const p = r.at(`hand${side}`, [6 * signOf(side), -5, 0]);
  let [x, y, z] = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
  const l = Math.hypot(x, y, z) || 1;
  [x, y, z] = [x / l, y / l, z / l];
  const yaw = (Math.atan2(x, z) * 180) / Math.PI;
  const pitch = (-Math.asin(Math.max(-0.5, Math.min(0.5, y))) * 180) / Math.PI;
  return { p: o, q: spin(pitch, yaw, 0), s: h.s };
}
const SHIELD: Record<string, { shape: readonly P2[]; bow: number }> = {
  round: {
    shape: Array.from(
      { length: 40 },
      (_, i): P2 => [Math.cos((i / 40) * Math.PI * 2) * 21, Math.sin((i / 40) * Math.PI * 2) * 21],
    ),
    bow: 3,
  },
  kite: {
    shape: mirrorX([
      [0, 24],
      [9, 23],
      [16.6, 19],
      [18, 9],
      [15, -8],
      [8, -25],
      [0, -35],
    ]),
    bow: 4.4,
  },
  tower: {
    shape: mirrorX([
      [0, 34],
      [14, 32],
      [18, 29],
      [18, -30],
      [14, -34],
      [0, -36],
    ]),
    bow: 5.4,
  },
};
export const EMBLEMS = ['none', 'cross', 'star', 'moon', 'lion', 'tree', 'skull', 'flame'] as const;
export type Emblem = (typeof EMBLEMS)[number];
const starPts = (n: number, a: number, b: number): P2[] =>
  Array.from({ length: n * 2 }, (_, i): P2 => {
    const t = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? b : a;
    return [Math.cos(t) * r, Math.sin(t) * r];
  });
/** 盾牌上的浮雕（大約 ±10） */
const emblem = (e: Emblem): Shape | null => {
  const t = 1.7;
  switch (e) {
    case 'none':
      return null;
    case 'cross':
      return union([box([0, 0, 0], [2.3, 12, t], 0.4), box([0, 3, 0], [8.4, 2.3, t], 0.4)]);
    case 'star':
      return plate(starPts(5, 11, 4.6), t, { round: 0.4 });
    case 'moon':
      return minus(
        moved(drum([0, -t, 0], t, 10, 10), [0, 0, 0], spin(90, 0, 0)),
        moved(drum([4.4, -9, -1.4], 9, 8.4, 8.4), [0, 0, 0], spin(90, 0, 0)),
      );
    case 'lion':
      return union(
        [
          plate(starPts(12, 11, 8), t * 0.7, { round: 0.4 }),
          egg([0, -0.4, 1], [6, 6.6, 2.6]),
          egg([0, -3, 3], [2.7, 2.2, 1.6]),
          ball([2.4, 1.6, 3], 0.9),
          ball([-2.4, 1.6, 3], 0.9),
        ],
        0.3,
      );
    case 'tree':
      return union(
        [
          stick([0, -11, 0], [0, 1, 0], 1.8, 1.4),
          ...[
            [0, 6.4, 5],
            [5.4, 2.4, 3.9],
            [-5.4, 2.4, 3.9],
            [3.4, 7.4, 3.6],
            [-3.4, 7.4, 3.6],
          ].map(([x, y, r]) =>
            egg([x as number, y as number, 0], [r as number, r as number, t + 0.6]),
          ),
        ],
        0.6,
      );
    case 'skull':
      return minus(
        union([egg([0, 2.6, 0], [7.4, 7, 3.4]), box([0, -5, 0], [4, 3.6, 2.4], 1)], 1),
        union([
          ball([2.9, 1.4, 3], 2.1),
          ball([-2.9, 1.4, 3], 2.1),
          box([0, -6, 3], [0.5, 3, 1.6]),
          box([2, -6, 3], [0.5, 3, 1.6]),
          box([-2, -6, 3], [0.5, 3, 1.6]),
        ]),
      );
    case 'flame':
      return union(
        [
          chain(
            [
              [0, -7, 0],
              [2.2, 0, 0],
              [-1, 6, 0],
              [1.6, 12, 0],
            ],
            [4.6, 4.2, 2.6, 0.6],
          ),
          chain(
            [
              [-3, -6, 0],
              [-6.4, 0, 0],
              [-5, 6, 0],
            ],
            [3, 2.6, 0.5],
          ),
          chain(
            [
              [3, -6, 0],
              [6.6, -1, 0],
              [6.4, 4, 0],
            ],
            [3, 2.4, 0.5],
          ),
        ],
        0.6,
      );
  }
};
function putShield(k: Kit, r: Rig, side: Side, item: Item, mark: Emblem): void {
  const fr = shieldFrame(r, side);
  const { shape, bow } = SHIELD[item] as { shape: readonly P2[]; bow: number };
  const body = moved(plate(shape, 1.8, { bow, round: 0.6 }), [0, 0, 3]);
  k.put(fr, body, 'main', { g: `sh${side}` });
  const inner = plate(
    shape.map(([x, y]): P2 => [x * 0.87, y * 0.9 - (item === 'round' ? 0 : 0.4)]),
    9,
    { bow },
  );
  k.put(
    fr,
    minus(moved(plate(shape, 2.7, { bow, round: 0.6 }), [0, 0, 3]), moved(inner, [0, 0, 3])),
    'metal',
    { g: `rim${side}` },
  );
  const e = emblem(mark);
  if (e) k.put(fr, moved(e, [0, item === 'kite' ? 3 : 0, 4.6]), 'trim', { g: `em${side}` });
  else k.put(fr, egg([0, 0, 4], [4.6, 4.6, 3.6]), 'metal', { g: `em${side}` });
  /* 把手：盾和拳頭接在一起 */
  k.put(fr, box([0, 0, 0.4], [2.4, 3.4, 2.6], 1), 'leather');
}

/** 掌心上的火焰、魔法 */
function putFlame(k: Kit, r: Rig, side: Side): void {
  const p = r.at(`hand${side}`, [-2.4 * signOf(side), -7.4, 0]);
  const fr: Frame = { p, q: spin(0, 0, 0), s: r.s };
  k.put(fr, ball([0, 1.6, 0], 4.4), 'glow', { g: `fl${side}`, k: 1 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = 13 + (i % 3) * 4;
    k.put(
      fr,
      chain(
        [
          [Math.cos(a) * 1.6, 1, Math.sin(a) * 1.6],
          [Math.cos(a + 0.7) * 4.6, h * 0.45, Math.sin(a + 0.7) * 4.6],
          [Math.cos(a + 1.8) * 2.4, h, Math.sin(a + 1.8) * 2.4],
        ],
        [2.8, 2.2, 0.5],
      ),
      'glow',
      { g: `fl${side}`, k: 0.5 },
    );
  }
  k.put(
    fr,
    chain(
      [
        [0, 2, 0],
        [1.4, 12, 0.6],
        [-0.4, 24, 0],
      ],
      [3.6, 2.8, 0.6],
    ),
    'glow',
    { g: `fl${side}`, k: 0.5 },
  );
}

export function putItem(k: Kit, r: Rig, side: Side, item: Item, mark: Emblem, long = false): void {
  if (item === 'none') return;
  if (SHIELDS.includes(item)) {
    putShield(k, r, side, item, mark);
    return;
  }
  if (item === 'flame') {
    putFlame(k, r, side);
    return;
  }
  const fr = r.grip(side);
  /* 長的東西：直直拿著時剛好碰到地 */
  const up = toLocal({ ...fr, p: [0, 0, 0], s: 1 }, [0, 1, 0]);
  const height = (fr.p[1] - r.floor) / r.s;
  const touch = height / Math.max(0.3, Math.abs(up[1]));
  const down = LONG.includes(item)
    ? up[1] > 0.93 && !long
      ? touch + 1
      : Math.min(58, touch + 1)
    : 0;
  let hung = fr;
  if (item === 'lantern') hung = { p: fr.p, q: spin(0, 30, 0), s: fr.s };
  if (item === 'skull' || item === 'book' || item === 'orb') {
    /* 朝前、朝上 */
    const f = r.ground;
    hung = { p: fr.p, q: item === 'book' ? fr.q : f.q, s: fr.s };
  }
  ITEM[item]((s, tone, g, kk) => k.put(hung, s, tone, { g: g && `${g}${side}`, k: kk }), {
    down,
    side,
  });
  if (item === 'skull')
    for (const s of [1, -1])
      k.put(hung, ball([2.4 * s, 8.6, 7.6], 1.7), 'dark', { g: `sk${side}`, mode: 'cut' });
}

/** 拉弓：弦與箭接到右手 */
export function putArrow(k: Kit, r: Rig): void {
  const fr = r.grip('L');
  const pull = toLocal(fr, r.at('handR', [2.4, -15, 0]));
  for (const s of [1, -1])
    k.put(fr, stick([0, 54 * s, -13.4], pull, 0.75), 'light', { g: 'string' });
  k.put(fr, stick(pull, [0, 2.6, 16], 1, 0.95), 'wood', { g: 'arrow' });
  k.put(fr, stick([0, 2.6, 14], [0, 2.6, 22], 2, 0.5), 'metal', { g: 'arrow' });
}
