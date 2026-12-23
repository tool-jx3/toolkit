/**
 * 剪紙風的小東西（2026-12-23，魔女結界、魔女檔案；自己畫的，畫在 100 × 100、中心 (0, 0)）。顏色用名字：a、b、c 是三個主要的顏色，p 是紙白，k 是線條色。
 * 只有剪影的用共用紋樣（core/vector/emblems）。
 */

import { charm } from './charms';
import { type EmblemId, emblem } from './emblems';
import type { Shape } from './index';
import { circle, line, mix, path, polygon, rect, star, text } from './kit';

export interface Ink {
  a: string;
  b: string;
  c: string;
  p: string;
  k: string;
}
type Draw = (i: Ink) => Shape[];
const TAU = Math.PI * 2;
const at = (n: number, i: number, r: number, turn = 0): [number, number] => [
  Math.cos((TAU * i) / n + turn) * r,
  Math.sin((TAU * i) / n + turn) * r,
];
const cut =
  (id: EmblemId, tone: keyof Ink): Draw =>
  (i) => [emblem(id, 0, 0, 98, { fill: i[tone] })];
/** 鐘面：指針的位置每個都不一樣 */
const dial =
  (h: number, m: number, tone: 'a' | 'b' | 'c'): Draw =>
  (i) => [
    circle(0, 0, 49, { fill: i[tone] }),
    circle(0, 0, 41, { fill: i.p }),
    ...Array.from({ length: 12 }, (_, n) => {
      const [x, y] = at(12, n, 33, -Math.PI / 2);
      return text(
        ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][n]!,
        x,
        y,
        9,
        {
          anchor: 'middle',
          fill: i.k,
          weight: 700,
          family: 'Georgia, serif',
          rotate: n * 30,
        },
      );
    }),
    line(0, 0, ...at(12, h, 19, -Math.PI / 2), { stroke: i.k, width: 5, cap: 'round' }),
    line(0, 0, ...at(60, m, 29, -Math.PI / 2), { stroke: i.k, width: 3, cap: 'round' }),
    circle(0, 0, 4, { fill: i[tone] }),
  ];
const eye: Draw = (i) => [
  path('M-49 4C-30 -28 30 -28 49 4C30 28 -30 28 -49 4Z', { fill: i.p }),
  circle(0, 0, 20, { fill: i.b }),
  circle(0, 0, 10, { fill: i.k }),
  circle(-6, -7, 4, { fill: i.p }),
  path(
    'M-49 4C-30 -28 30 -28 49 4M-34 -14L-42 -26M-18 -23L-22 -37M0 -26L0 -41M18 -23L22 -37M34 -14L42 -26',
    { stroke: i.k, width: 4, cap: 'round' },
  ),
];
const scissors: Draw = (i) => [
  path('M-6 6L30 -48L36 -44L6 12ZM6 6L-30 -48L-36 -44L-6 12Z', { fill: mix(i.p, i.k, 0.22) }),
  path('M-4 6L-16 22M4 6L16 22', { stroke: i.a, width: 8, cap: 'round' }),
  circle(-20, 34, 12, { stroke: i.a, width: 7 }),
  circle(20, 34, 12, { stroke: i.a, width: 7 }),
  circle(0, 2, 3.5, { fill: i.k }),
];
const button: Draw = (i) => [
  circle(0, 0, 44, { fill: i.c }),
  circle(0, 0, 32, { stroke: mix(i.c, i.k, 0.4), width: 4 }),
  ...[
    [-9, -9],
    [9, -9],
    [-9, 9],
    [9, 9],
  ].map(([x, y]) => circle(x!, y!, 5, { fill: i.k })),
  path('M-9 -9L9 9M9 -9L-9 9', { stroke: i.p, width: 3 }),
];
const chair: Draw = (i) => [
  path('M-24 -48L-18 -48L-18 6L-24 6ZM18 -48L24 -48L24 6L18 6Z', { fill: i.b }),
  path('M-26 -50C-14 -40 14 -40 26 -50L24 -28C10 -22 -10 -22 -24 -28Z', { fill: i.b }),
  rect(-3, -28, 6, 34, { fill: i.b }),
  path('M-28 2L28 2L34 14L-34 14Z', { fill: i.a }),
  path(
    'M-30 14L-24 14L-28 50L-34 50ZM30 14L24 14L28 50L34 50ZM-14 14L-9 14L-10 40L-15 40ZM14 14L9 14L10 40L15 40Z',
    { fill: i.b },
  ),
];
/** 小手下：兩隻腳、一個大眼睛，戴著東西 */
const minion =
  (hat: 'bow' | 'top' | 'leaf'): Draw =>
  (i) => [
    path('M-12 26L-16 48M12 26L16 48', { stroke: i.k, width: 4, cap: 'round' }),
    path('M-26 48L-12 48M12 48L26 48', { stroke: i.k, width: 5, cap: 'round' }),
    path('M0 -26C24 -26 34 -6 32 12C30 30 14 32 0 32C-14 32 -30 30 -32 12C-34 -6 -24 -26 0 -26Z', {
      fill: i.p,
    }),
    path('M-31 4L-48 -8M31 4L48 -8', { stroke: i.k, width: 4, cap: 'round' }),
    circle(0, 0, 13, { fill: i.a }),
    circle(2, 0, 6, { fill: i.k }),
    path('M-16 20L-8 24L0 20L8 24L16 20', { stroke: i.k, width: 3, join: 'round' }),
    ...(hat === 'top'
      ? [
          rect(-15, -50, 30, 24, { fill: i.k }),
          rect(-24, -28, 48, 6, { fill: i.k }),
          rect(-15, -34, 30, 5, { fill: i.b }),
        ]
      : hat === 'bow'
        ? [
            path('M0 -30L-24 -44L-24 -18ZM0 -30L24 -44L24 -18Z', { fill: i.b }),
            circle(0, -31, 6, { fill: i.c }),
          ]
        : [
            path(
              'M0 -26C-4 -42 -22 -48 -30 -44C-28 -32 -14 -26 0 -26ZM0 -26C4 -42 22 -48 30 -44C28 -32 14 -26 0 -26Z',
              { fill: i.b },
            ),
          ]),
  ];

const PROPS = {
  eye,
  scissors,
  button,
  chair,
  minionBow: minion('bow'),
  minionTop: minion('top'),
  minionLeaf: minion('leaf'),
  cupcake: (i) => [
    path('M-32 6L32 6L22 48L-22 48Z', { fill: i.b }),
    path('M-20 8L-14 48M-7 8L-5 48M7 8L5 48M20 8L14 48', {
      stroke: mix(i.b, i.k, 0.35),
      width: 2.5,
    }),
    path(
      'M-40 8C-46 -8 -32 -16 -26 -16C-28 -30 -12 -36 -6 -34C-4 -44 8 -44 8 -34C18 -36 28 -28 26 -16C36 -16 46 -6 40 8C28 14 -28 14 -40 8Z',
      { fill: i.a },
    ),
    path('M-28 -4C-10 -12 14 -12 30 -4M-16 -20C-4 -26 8 -26 18 -20', {
      stroke: i.p,
      width: 4,
      cap: 'round',
    }),
    circle(1, -42, 8, { fill: i.c }),
  ],
  lolly: (i) => [
    line(0, 8, 0, 50, { stroke: i.p, width: 6, cap: 'round' }),
    circle(0, -16, 33, { fill: i.a }),
    path('M0 -16C6 -24 16 -18 14 -8C10 6 -14 6 -20 -10C-26 -30 -4 -46 16 -38', {
      stroke: i.p,
      width: 6,
      cap: 'round',
    }),
  ],
  donut: (i) => [
    path('M-46 0A46 46 0 1 1 46 0A46 46 0 1 1 -46 0ZM-14 0A14 14 0 1 0 14 0A14 14 0 1 0 -14 0Z', {
      fill: i.c,
    }),
    path(
      'M-40 -4C-38 -30 -14 -42 4 -40C28 -38 42 -20 40 2C36 10 32 0 26 8C20 16 14 8 14 2A14 14 0 1 0 -14 2C-14 14 -24 18 -28 8C-32 2 -36 12 -40 -4Z',
      { fill: i.a },
    ),
    ...[
      [-26, -14],
      [-10, -30],
      [12, -28],
      [28, -12],
      [-22, 0],
    ].map(([x, y], n) => rect(x!, y!, 8, 3, { fill: n % 2 ? i.b : i.p })),
  ],
  cake: (i) => [
    path('M-46 20L30 -20L46 8L46 38L-46 46Z', { fill: i.c }),
    path('M-46 20L30 -20L46 8L-46 24Z', { fill: i.p }),
    path('M-46 32L46 20L46 27L-46 38Z', { fill: i.a }),
    path('M14 -22C10 -38 30 -46 34 -30C36 -20 26 -12 20 -14Z', { fill: i.a }),
    path('M16 -30L8 -38M22 -34L20 -44', { stroke: i.b, width: 4, cap: 'round' }),
  ],
  teacup: (i) => [
    path('M-38 -12L30 -12C30 16 16 32 -4 32C-24 32 -38 16 -38 -12Z', { fill: i.p }),
    path('M29 -4C48 -8 48 18 22 16', { stroke: i.p, width: 7 }),
    path('M-37 0L29 0L27 8L-35 8Z', { fill: i.a }),
    path('M-46 36L38 36L28 44L-36 44Z', { fill: i.b }),
    path('M-16 -20C-24 -30 -8 -34 -16 -46M4 -20C-4 -30 12 -34 4 -46', {
      stroke: i.k,
      width: 3,
      cap: 'round',
    }),
  ],
  candy: (i) => [
    path('M-20 -4L-48 -24L-46 0L-48 22ZM20 -4L48 -24L46 0L48 22Z', { fill: i.b }),
    circle(0, 0, 25, { fill: i.c }),
    path('M-20 -14C-6 -8 -6 8 -20 14M2 -25C14 -10 14 10 2 25', { stroke: i.p, width: 6 }),
  ],
  mask: (i) => [
    path('M-44 -30C-18 -42 18 -42 44 -30C46 6 28 42 0 46C-28 42 -46 6 -44 -30Z', { fill: i.p }),
    path(
      'M-30 -12C-24 -22 -10 -20 -8 -10C-14 -4 -26 -4 -30 -12ZM30 -12C24 -22 10 -20 8 -10C14 -4 26 -4 30 -12Z',
      { fill: i.k },
    ),
    path('M-22 12C-10 32 10 32 22 12C10 20 -10 20 -22 12Z', { fill: i.a }),
    path('M-20 -4L-22 10M20 -4L22 10', { stroke: i.b, width: 4, cap: 'round' }),
  ],
  mask2: (i) => [
    path('M-44 -30C-18 -42 18 -42 44 -30C46 6 28 42 0 46C-28 42 -46 6 -44 -30Z', { fill: i.c }),
    path(
      'M-30 -8C-24 -20 -10 -18 -8 -10C-16 -14 -24 -12 -30 -8ZM30 -8C24 -20 10 -18 8 -10C16 -14 24 -12 30 -8Z',
      { fill: i.k },
    ),
    path('M-20 28C-10 12 10 12 20 28C10 20 -10 20 -20 28Z', { fill: i.k }),
    path('M-18 0C-24 10 -22 16 -18 16C-14 16 -12 10 -18 0Z', { fill: i.b }),
  ],
  curtain: (i) => [
    path(
      'M-48 -50L48 -50L48 -34C30 -38 34 0 14 20C26 28 30 40 30 50L48 50L48 -50ZM48 -50L-48 -50L-48 50L-30 50C-30 40 -26 28 -14 20C-34 0 -30 -38 -48 -34Z',
      { fill: i.a },
    ),
    path(
      'M-50 -50L50 -50L50 -36Q41 -24 33 -36Q25 -24 17 -36Q8 -24 0 -36Q-8 -24 -17 -36Q-25 -24 -33 -36Q-41 -24 -50 -36Z',
      { fill: mix(i.a, i.k, 0.3) },
    ),
    path(
      'M-40 -30C-38 0 -30 14 -24 18M40 -30C38 0 30 14 24 18M-42 48C-42 36 -36 26 -26 22M42 48C42 36 36 26 26 22',
      { stroke: mix(i.a, i.k, 0.35), width: 3 },
    ),
    rect(-34, 16, 18, 6, { fill: i.b }),
    rect(16, 16, 18, 6, { fill: i.b }),
  ],
  chandelier: (i) => [
    line(0, -50, 0, -14, { stroke: i.k, width: 4 }),
    path('M-40 0C-40 26 40 26 40 0M-22 4C-22 20 22 20 22 4', {
      stroke: i.b,
      width: 6,
      cap: 'round',
    }),
    path('M-8 -16L8 -16L5 24L0 34L-5 24Z', { fill: i.b }),
    ...[-40, -22, 22, 40].flatMap((x) => [
      rect(x - 4, -16, 8, 18, { fill: i.p }),
      path(`M${x} -34C${x + 8} -24 ${x + 5} -18 ${x} -17C${x - 5} -18 ${x - 8} -24 ${x} -34Z`, {
        fill: i.c,
      }),
    ]),
  ],
  card: (i) => [
    rect(-30, -44, 60, 88, { fill: i.p, radius: 7 }),
    rect(-25, -39, 50, 78, { stroke: i.a, width: 2, radius: 4 }),
    charm('heart', 0, 0, 34, { fill: i.a }),
    charm('heart', -18, -30, 11, { fill: i.a }),
    charm('heart', 18, 30, 11, { fill: i.a }, 180),
  ],
  tulip: (i) => [
    path('M0 0C-2 20 2 34 0 50', { stroke: i.b, width: 6 }),
    path('M0 44C-20 40 -32 24 -34 8C-16 14 -4 26 0 44ZM0 46C16 40 28 30 32 16C16 18 4 28 0 46Z', {
      fill: i.b,
    }),
    path(
      'M-24 -44C-16 -36 -12 -34 -9 -30L0 -48L9 -30C12 -34 16 -36 24 -44C32 -18 22 2 0 4C-22 2 -32 -18 -24 -44Z',
      { fill: i.a },
    ),
    path('M0 -46C-10 -28 -10 -10 0 2C10 -10 10 -28 0 -46Z', { fill: mix(i.a, i.p, 0.4) }),
  ],
  mushroom: (i) => [
    path('M-14 0L14 0C10 20 14 36 20 46L-20 46C-14 36 -10 20 -14 0Z', { fill: i.p }),
    path('M-46 4C-44 -30 -20 -46 0 -46C20 -46 44 -30 46 4C24 12 -24 12 -46 4Z', { fill: i.a }),
    circle(-20, -16, 8, { fill: i.p }),
    circle(8, -28, 9, { fill: i.p }),
    circle(26, -8, 6, { fill: i.p }),
  ],
  cage: (i) => [
    path('M0 -50C5 -50 5 -42 0 -42C-5 -42 -5 -50 0 -50', { stroke: i.k, width: 3 }),
    path('M-34 36L-34 -8C-34 -30 -18 -42 0 -42C18 -42 34 -30 34 -8L34 36Z', {
      fill: mix(i.p, i.b, 0.25),
    }),
    path(
      'M-34 36L-34 -8C-34 -30 -18 -42 0 -42C18 -42 34 -30 34 -8L34 36M-20 36L-20 -14C-18 -30 -8 -40 0 -42C8 -40 18 -30 20 -14L20 36M-7 36L-7 -40M7 36L7 -40M-34 -6L34 -6',
      { stroke: i.k, width: 3 },
    ),
    path('M-14 18C-14 6 4 2 10 10L22 12L12 18C8 26 -8 28 -14 18Z', { fill: i.a }),
    rect(-40, 34, 80, 10, { fill: i.k, radius: 3 }),
  ],
  fence: (i) => [
    ...[-40, -20, 0, 20, 40].map((x) =>
      path(`M${x - 6} 48L${x - 6} -20L${x} -34L${x + 6} -20L${x + 6} 48Z`, { fill: i.p }),
    ),
    rect(-50, -8, 100, 7, { fill: i.p }),
    rect(-50, 24, 100, 7, { fill: i.p }),
    path('M-48 20C-30 0 -20 30 0 10C20 -8 30 26 48 4', { stroke: i.b, width: 5 }),
    circle(-26, 12, 7, { fill: i.a }),
    circle(22, 4, 7, { fill: i.a }),
  ],
  clockA: dial(10, 9, 'a'),
  clockB: dial(4, 40, 'b'),
  clockC: dial(1, 22, 'c'),
  gearA: cut('gear', 'c'),
  gearB: cut('gear', 'a'),
  hourglass: cut('hourglass', 'b'),
  pendulum: (i) => [
    rect(-20, -50, 40, 100, { fill: i.a, radius: 4 }),
    path('M-26 -40L0 -56L26 -40Z', { fill: mix(i.a, i.k, 0.3) }),
    circle(0, -22, 15, { fill: i.p }),
    path('M0 -22L0 -32M0 -22L8 -18', { stroke: i.k, width: 3, cap: 'round' }),
    rect(-13, 0, 26, 42, { fill: i.k }),
    line(0, 0, 5, 28, { stroke: i.c, width: 3 }),
    circle(5, 30, 7, { fill: i.c }),
  ],
  book: (i) => [
    path(
      'M-48 -24C-30 -34 -12 -30 0 -20C12 -30 30 -34 48 -24L48 30C30 22 12 24 0 34C-12 24 -30 22 -48 30Z',
      { fill: i.a },
    ),
    path(
      'M-42 -26C-26 -34 -10 -30 0 -22C10 -30 26 -34 42 -26L42 22C26 16 10 18 0 26C-10 18 -26 16 -42 22Z',
      { fill: i.p },
    ),
    path(
      'M0 -22L0 26M-34 -18C-24 -22 -14 -20 -8 -15M-34 -7C-24 -11 -14 -9 -8 -4M-34 4C-24 0 -14 2 -8 7M34 -18C24 -22 14 -20 8 -15M34 -7C24 -11 14 -9 8 -4M34 4C24 0 14 2 8 7',
      { stroke: i.k, width: 2.4, cap: 'round' },
    ),
  ],
  shelf: (i) => [
    rect(-46, -50, 92, 100, { fill: mix(i.c, i.k, 0.3) }),
    ...[-42, -10, 22].flatMap((y, n) => [
      rect(-40, y, 80, 26, { fill: mix(i.k, i.c, 0.2) }),
      ...Array.from({ length: 8 }, (_, k) =>
        rect(-38 + k * 9.6, y + ((k * 7 + n * 5) % 4) * 2, 8, 26 - ((k * 7 + n * 5) % 4) * 2, {
          fill: [i.a, i.b, i.p, i.c][(k + n * 3) % 4]!,
        }),
      ),
    ]),
  ],
  pen: (i) => [
    path('M34 -50C6 -40 -14 -10 -20 20L-10 26C10 14 34 -14 40 -46Z', { fill: i.b }),
    path('M34 -46C10 -20 -8 6 -18 26', { stroke: i.p, width: 3 }),
    path('M-20 20L-10 26L-30 48Z', { fill: i.k }),
  ],
  letter: (i) => [
    rect(-46, -30, 92, 60, { fill: i.p }),
    path('M-46 -30L0 8L46 -30M-46 30L-12 -2M46 30L12 -2', { stroke: i.k, width: 3 }),
    circle(0, 6, 12, { fill: i.a }),
    charm('star', 0, 6, 14, { fill: i.p }),
  ],
  ladder: (i) => [
    path('M-20 -50L-13 -50L-17 50L-24 50ZM20 -50L13 -50L17 50L24 50Z', { fill: i.c }),
    ...[-38, -20, -2, 16, 34].map((y) => rect(-18, y, 36, 6, { fill: i.c })),
  ],
  lamp: cut('candle', 'b'),
  tent: (i) => [
    path('M0 -40L48 0L40 46L-40 46L-48 0Z', { fill: i.p }),
    path(
      'M0 -40L-48 0L-40 46L-24 46L-28 2ZM0 -40L-10 4L-8 46L8 46L10 4ZM0 -40L48 0L40 46L24 46L28 2Z',
      { fill: i.a },
    ),
    path('M-48 0Q-38 10 -28 2Q-19 12 -10 4Q0 14 10 4Q19 12 28 2Q38 10 48 0L0 -40Z', { fill: i.b }),
    path('M0 -40L0 -52L16 -46L0 -42', { stroke: i.k, width: 2.5, fill: i.c, join: 'round' }),
    path('M-8 46C-8 28 8 28 8 46Z', { fill: i.k }),
  ],
  balloon: (i) => [
    path('M0 22C-10 34 10 38 0 50', { stroke: i.p, width: 3 }),
    path(
      'M0 20C-22 8 -30 -10 -30 -22C-30 -40 -16 -50 0 -50C16 -50 30 -40 30 -22C30 -10 22 8 0 20Z',
      { fill: i.a },
    ),
    path('M0 18L-6 26L6 26Z', { fill: i.a }),
    path('M-18 -26C-18 -36 -10 -40 -4 -41', { stroke: i.p, width: 5, cap: 'round' }),
  ],
  wheel: (i) => [
    path('M-4 0L-26 50M4 0L26 50', { stroke: i.p, width: 6 }),
    circle(0, -4, 40, { stroke: i.b, width: 5 }),
    circle(0, -4, 28, { stroke: i.b, width: 3 }),
    ...Array.from({ length: 8 }, (_, n) => {
      const [x, y] = at(8, n, 40);
      return line(0, -4, x, y - 4, { stroke: i.b, width: 3 });
    }),
    ...Array.from({ length: 8 }, (_, n) => {
      const [x, y] = at(8, n, 40);
      return circle(x, y - 4, 7, { fill: [i.a, i.c, i.p][n % 3]! });
    }),
  ],
  ticket: (i) => [
    path('M-48 -24L48 -24L48 -8A8 8 0 0 0 48 8L48 24L-48 24L-48 8A8 8 0 0 0 -48 -8Z', {
      fill: i.c,
    }),
    rect(-34, -16, 68, 32, { stroke: i.k, width: 2.5 }),
    charm('star', 0, 0, 24, { fill: i.a }),
    line(-24, -10, -24, 10, { stroke: i.k, width: 2, dash: [3, 3] }),
    line(24, -10, 24, 10, { stroke: i.k, width: 2, dash: [3, 3] }),
  ],
  starball: (i) => [
    circle(0, 0, 44, { fill: i.b }),
    path(polygon(star(0, 2, 36, 5, 0.46)), { fill: i.c }),
    circle(0, 0, 40, { stroke: i.p, width: 4 }),
  ],
  key: cut('key', 'c'),
  hand: cut('hand', 'p'),
  skull: cut('skull', 'p'),
  rose: cut('rose', 'a'),
  moth: cut('moth', 'c'),
  spider: cut('spider', 'k'),
  tower: cut('tower', 'b'),
  gate: cut('gate', 'k'),
  bell: cut('bell', 'c'),
  butterfly: (i) => [
    charm('butterfly', 0, 0, 98, { fill: i.b }),
    charm('butterfly', 0, 0, 60, { fill: i.c }),
    circle(-24, -20, 5, { fill: i.k }),
    circle(24, -20, 5, { fill: i.k }),
  ],
  crown: cut('crown', 'c'),
  /* ---- 2026-12-23 加的一批（使用者「魔女結界增加更多可選擇的元素」） ---- */
  icecream: (i) => [
    path('M-20 4L20 4L0 50Z', { fill: i.c }),
    path('M-14 8L6 38M14 8L-6 38M-2 4L12 22M2 4L-12 22', { stroke: mix(i.c, i.k, 0.4), width: 2 }),
    circle(-13, -6, 16, { fill: i.a }),
    circle(13, -6, 16, { fill: i.p }),
    circle(0, -26, 17, { fill: i.b }),
    circle(4, -45, 5, { fill: i.a }),
    path('M-12 -32C-8 -38 -2 -38 2 -36', { stroke: i.p, width: 3, cap: 'round' }),
  ],
  pudding: (i) => [
    path('M-24 -22L24 -22L38 30L-38 30Z', { fill: i.c }),
    path('M-24 -22L24 -22L29 -4C22 6 18 -4 10 2C2 12 -4 -4 -12 2C-20 8 -24 -2 -29 -4Z', {
      fill: mix(i.a, i.k, 0.35),
    }),
    path('M-48 30L48 30L36 42L-36 42Z', { fill: i.p }),
    circle(0, -30, 9, { fill: i.a }),
    path('M2 -38C4 -46 10 -48 14 -48', { stroke: i.b, width: 3, cap: 'round' }),
  ],
  macaron: (i) => [
    path('M-42 -4C-42 -34 42 -34 42 -4Z', { fill: i.a }),
    path('M-42 14C-42 40 42 40 42 14Z', { fill: i.a }),
    path(
      'M-44 -4Q-36 -10 -29 -4Q-22 -10 -15 -4Q-7 -10 0 -4Q7 -10 15 -4Q22 -10 29 -4Q36 -10 44 -4L44 3L-44 3Z',
      {
        fill: mix(i.a, i.p, 0.4),
      },
    ),
    rect(-40, 2, 80, 8, { fill: i.p }),
    path(
      'M-44 16Q-36 8 -29 16Q-22 8 -15 16Q-7 8 0 16Q7 8 15 16Q22 8 29 16Q36 8 44 16L44 10L-44 10Z',
      {
        fill: mix(i.a, i.p, 0.4),
      },
    ),
    path('M-26 -14C-18 -22 -8 -24 0 -24', { stroke: i.p, width: 4, cap: 'round' }),
  ],
  candyJar: (i) => [
    path('M-32 -26C-42 -16 -42 40 -30 46L30 46C42 40 42 -16 32 -26Z', {
      fill: mix(i.p, i.b, 0.25),
    }),
    ...[
      [-20, 34, 'a'],
      [0, 36, 'c'],
      [20, 33, 'b'],
      [-24, 16, 'c'],
      [-6, 18, 'a'],
      [13, 16, 'p'],
      [28, 14, 'a'],
      [-14, 0, 'b'],
      [6, 0, 'c'],
      [22, -2, 'a'],
    ].map(([x, y, t]) => circle(x as number, y as number, 9, { fill: i[t as keyof Ink] })),
    rect(-32, -42, 64, 16, { fill: i.a, radius: 4 }),
    circle(0, -46, 5, { fill: i.a }),
    path('M-31 -8L-31 26', { stroke: i.p, width: 5, cap: 'round' }),
  ],
  cherry: (i) => [
    path('M-20 20C-18 -10 0 -34 22 -46M22 22C22 -6 22 -26 22 -46', {
      stroke: i.b,
      width: 4,
      cap: 'round',
    }),
    path('M22 -44C4 -50 -18 -44 -26 -30C-8 -26 10 -30 22 -44Z', { fill: i.b }),
    circle(-20, 28, 19, { fill: i.a }),
    circle(23, 30, 18, { fill: i.a }),
    circle(-26, 22, 5, { fill: i.p }),
    circle(17, 24, 5, { fill: i.p }),
  ],
  gingerbread: (i) => [
    path(
      'M0 -48C16 -48 22 -34 16 -22L40 -18C48 -14 46 -2 38 -2L18 -2L28 40C28 50 14 52 10 44L0 22L-10 44C-14 52 -28 50 -28 40L-18 -2L-38 -2C-46 -2 -48 -14 -40 -18L-16 -22C-22 -34 -16 -48 0 -48Z',
      {
        fill: i.c,
      },
    ),
    circle(-6, -36, 2.6, { fill: i.k }),
    circle(6, -36, 2.6, { fill: i.k }),
    path('M-7 -28Q0 -22 7 -28', { stroke: i.k, width: 2.4, cap: 'round' }),
    circle(0, -10, 3.4, { fill: i.a }),
    circle(0, 2, 3.4, { fill: i.a }),
    path('M-40 -14L-34 -6M40 -14L34 -6M-26 38L-14 36M26 38L14 36', {
      stroke: i.p,
      width: 3.4,
      cap: 'round',
    }),
  ],
  fork: (i) => [
    path(
      'M-30 -48L-26 -48L-26 -28L-22 -28L-22 -48L-18 -48L-18 -28L-14 -28L-14 -48L-10 -48L-10 -20C-10 -14 -15 -12 -16 -8L-15 48L-25 48L-24 -8C-25 -12 -30 -14 -30 -20Z',
      {
        fill: mix(i.p, i.k, 0.2),
      },
    ),
    path('M20 -48C36 -48 38 -14 24 -8L25 48L15 48L16 -8C4 -14 6 -48 20 -48Z', {
      fill: mix(i.p, i.k, 0.2),
    }),
  ],
  spotlight: (i) => [
    path('M-14 -12L-50 50L46 50L14 -12Z', { fill: mix(i.c, i.p, 0.5), opacity: 0.75 }),
    line(0, -50, 0, -38, { stroke: i.k, width: 5 }),
    path('M-14 -40L14 -40L20 -10L-20 -10Z', { fill: i.k }),
    path('M-20 -10L20 -10L18 -2L-18 -2Z', { fill: i.a }),
  ],
  violin: (i) => [
    path('M0 -4C14 -8 20 4 14 12C24 18 24 42 0 46C-24 42 -24 18 -14 12C-20 4 -14 -8 0 -4Z', {
      fill: i.a,
    }),
    rect(-4, -40, 8, 52, { fill: i.k }),
    path('M-7 -40C-7 -52 7 -52 7 -40Z', { fill: i.c }),
    path('M-10 22C-13 26 -9 30 -11 34M10 22C13 26 9 30 11 34M-6 26L6 26', {
      stroke: i.k,
      width: 2.6,
      cap: 'round',
    }),
    path('M-1.5 -38L-1.5 38M1.5 -38L1.5 38', { stroke: i.p, width: 1 }),
    line(38, -46, 26, 44, { stroke: i.c, width: 3, cap: 'round' }),
  ],
  puppet: (i) => [
    path('M-34 -48L34 -48M0 -54L0 -42M-30 -48L-30 2M30 -48L30 2M0 -48L0 -30', {
      stroke: i.k,
      width: 2.6,
    }),
    circle(0, -18, 13, { fill: i.p }),
    path('M-14 -20C-12 -36 12 -36 14 -20Z', { fill: i.a }),
    path('M-12 -4L12 -4L18 22L-18 22Z', { fill: i.b }),
    path('M-12 -2L-30 4M12 -2L30 4M-8 22L-14 46M8 22L16 46', {
      stroke: i.p,
      width: 6,
      cap: 'round',
    }),
    circle(-4, -18, 1.8, { fill: i.k }),
    circle(5, -18, 1.8, { fill: i.k }),
    path('M-3 -11L4 -11M0 -11L0 -6', { stroke: i.k, width: 1.6 }),
    circle(0, 4, 2.4, { fill: i.c }),
    circle(0, 13, 2.4, { fill: i.c }),
  ],
  balletShoes: (i) => [
    path(
      'M-30 -46C-10 -30 -34 -12 -20 4M30 -46C10 -30 34 -12 20 4M-36 -30C-12 -26 -12 -10 -28 2M36 -30C12 -26 12 -10 28 2',
      {
        stroke: i.b,
        width: 4,
        cap: 'round',
      },
    ),
    path('M-34 0C-26 8 -16 8 -8 2C-2 20 -6 40 -16 48C-26 44 -38 22 -34 0Z', { fill: i.a }),
    path('M34 0C26 8 16 8 8 2C2 20 6 40 16 48C26 44 38 22 34 0Z', { fill: i.a }),
    path(
      'M-30 6C-24 12 -17 12 -11 8L-13 20C-19 24 -26 20 -30 6ZM30 6C24 12 17 12 11 8L13 20C19 24 26 20 30 6Z',
      {
        fill: mix(i.a, i.p, 0.6),
      },
    ),
  ],
  drum: (i) => [
    path('M-36 -14L36 -14L34 40C20 50 -20 50 -34 40Z', { fill: i.a }),
    path('M-36 -8L-22 44L-8 -4L6 48L20 -4L32 42', { stroke: i.p, width: 3, join: 'round' }),
    path('M-38 -14C-38 -26 38 -26 38 -14C38 -2 -38 -2 -38 -14Z', { fill: i.p }),
    path('M-35 36C-18 46 18 46 35 36L34 43C18 52 -18 52 -34 43Z', { fill: i.c }),
    line(-34, -48, -6, -16, { stroke: i.b, width: 5, cap: 'round' }),
    line(34, -48, 8, -14, { stroke: i.b, width: 5, cap: 'round' }),
  ],
  musicNote: (i) => [
    path('M-20 30L-20 -36L30 -48L30 18', { stroke: i.k, width: 6, join: 'round' }),
    path('M-20 -36L30 -48L30 -32L-20 -20Z', { fill: i.k }),
    path(
      'M-44 34C-44 22 -18 18 -17 30C-18 44 -44 46 -44 34ZM6 22C6 10 32 6 33 18C32 32 6 34 6 22Z',
      { fill: i.a },
    ),
  ],
  sunflower: (i) => [
    path('M0 4C2 24 -2 36 0 50', { stroke: i.b, width: 6 }),
    path('M0 38C14 36 26 28 32 16C16 14 4 24 0 38ZM0 44C-14 42 -26 36 -32 24C-16 20 -4 30 0 44Z', {
      fill: i.b,
    }),
    ...Array.from({ length: 12 }, (_, n) => {
      const [x, y] = at(12, n, 24);
      return circle(x, y - 14, 9, { fill: i.c });
    }),
    circle(0, -14, 18, { fill: mix(i.a, i.k, 0.45) }),
    path('M-12 -14L12 -14M0 -26L0 -2M-8 -22L8 -6M8 -22L-8 -6', { stroke: i.c, width: 1.6 }),
  ],
  dandelion: (i) => [
    path('M-4 0C0 20 2 34 0 50', { stroke: i.b, width: 4 }),
    ...Array.from({ length: 14 }, (_, n) => {
      const [x, y] = at(14, n, 30);
      return line(-4, -10, x - 4, y - 10, { stroke: i.p, width: 2 });
    }),
    ...Array.from({ length: 14 }, (_, n) => {
      const [x, y] = at(14, n, 32);
      return circle(x - 4, y - 10, 4, { fill: i.p });
    }),
    circle(-4, -10, 7, { fill: i.c }),
    path('M36 -34L44 -44M44 -44L38 -48M44 -44L50 -40', { stroke: i.p, width: 2.4, cap: 'round' }),
  ],
  cactus: (i) => [
    path('M-12 22L-12 -30C-12 -48 12 -48 12 -30L12 22Z', { fill: i.b }),
    path('M-12 6C-34 6 -34 -4 -34 -18M12 -2C32 -2 32 -12 32 -26', {
      stroke: i.b,
      width: 13,
      cap: 'round',
    }),
    path('M-4 -34L-4 18M4 -34L4 18', { stroke: mix(i.b, i.p, 0.5), width: 2, dash: [3, 5] }),
    path('M-22 20L22 20L16 48L-16 48Z', { fill: i.a }),
    rect(-26, 16, 52, 9, { fill: mix(i.a, i.k, 0.25) }),
    circle(0, -44, 7, { fill: i.c }),
  ],
  wateringCan: (i) => [
    path('M-10 -14L28 -14L32 38L-14 38Z', { fill: i.b }),
    path('M-12 14L-36 -12M-46 -8L-28 -26', { stroke: i.b, width: 8, cap: 'round' }),
    path('M30 -4C54 -8 52 34 32 28', { stroke: i.b, width: 6 }),
    path('M-8 -14C-6 -34 24 -34 26 -14', { stroke: i.b, width: 6 }),
    charm('flower', 10, 14, 24, { fill: i.a }),
    ...[-48, -42, -36].map((x, n) =>
      path(`M${x} ${4 + n * 3}l-3 12`, { stroke: i.p, width: 3, cap: 'round' }),
    ),
  ],
  snail: (i) => [
    path('M-44 40C-20 42 20 44 34 38C46 32 44 6 38 -4C30 -8 26 0 28 12C18 26 -20 28 -46 34Z', {
      fill: i.p,
    }),
    path('M36 -2L32 -20M40 -2L46 -18', { stroke: i.p, width: 4, cap: 'round' }),
    circle(32, -22, 4, { fill: i.k }),
    circle(47, -20, 4, { fill: i.k }),
    circle(-6, 4, 30, { fill: i.a }),
    path('M-6 4C-2 -4 8 2 4 10C-2 20 -20 14 -20 0C-18 -18 8 -22 18 -6', {
      stroke: i.c,
      width: 5,
      cap: 'round',
    }),
  ],
  birdhouse: (i) => [
    rect(-4, 26, 8, 24, { fill: mix(i.c, i.k, 0.4) }),
    path('M-26 -14L26 -14L26 28L-26 28Z', { fill: i.c }),
    path('M0 -48L40 -12L34 -6L0 -34L-34 -6L-40 -12Z', { fill: i.a }),
    circle(0, 2, 11, { fill: i.k }),
    line(0, 18, 0, 26, { stroke: i.k, width: 4, cap: 'round' }),
  ],
  pocketWatch: (i) => [
    path('M0 -34C-20 -60 -44 -40 -48 -22', { stroke: i.c, width: 4, dash: [5, 4] }),
    circle(0, -34, 7, { stroke: i.c, width: 4 }),
    circle(0, 10, 38, { fill: i.c }),
    circle(0, 10, 31, { fill: i.p }),
    ...Array.from({ length: 12 }, (_, n) => {
      const [x, y] = at(12, n, 25);
      return circle(x, y + 10, n % 3 ? 1.5 : 3, { fill: i.k });
    }),
    path('M0 10L0 -10M0 10L14 18', { stroke: i.k, width: 4, cap: 'round' }),
    circle(0, 10, 3.5, { fill: i.a }),
  ],
  cuckoo: (i) => [
    path('M0 -48L42 -14L32 -14L32 26L-32 26L-32 -14L-42 -14Z', { fill: i.a }),
    path('M-42 -14L0 -48L42 -14', { stroke: i.b, width: 6, cap: 'round', join: 'round' }),
    circle(0, 8, 14, { fill: i.p }),
    path('M0 8L0 -2M0 8L7 12', { stroke: i.k, width: 2.6, cap: 'round' }),
    path('M-8 -14C-8 -28 8 -28 8 -14Z', { fill: i.k }),
    path('M-2 -16C4 -24 14 -20 14 -16L22 -14L12 -10Z', { fill: i.c }),
    path('M-14 26L-14 44M12 26L12 38', { stroke: i.k, width: 2 }),
    path('M-18 40L-10 40L-12 50L-16 50ZM8 36L16 36L14 46L10 46Z', { fill: i.c }),
  ],
  weathervane: (i) => [
    line(0, -8, 0, 50, { stroke: i.k, width: 4 }),
    path('M-46 4L46 4M46 4L36 -4M46 4L36 12M-46 -4L-34 4L-46 12', {
      stroke: i.k,
      width: 4,
      cap: 'round',
    }),
    charm('moon', 0, -24, 48, { fill: i.a }),
    text('N', -22, 24, 13, { anchor: 'middle', fill: i.c, weight: 700, family: 'Georgia, serif' }),
    text('S', 22, 24, 13, { anchor: 'middle', fill: i.c, weight: 700, family: 'Georgia, serif' }),
  ],
  inkpot: (i) => [
    path('M-12 -8L12 -8L12 4C34 8 38 24 36 44L-36 44C-38 24 -34 8 -12 4Z', { fill: i.b }),
    rect(-17, -16, 34, 10, { fill: i.k, radius: 3 }),
    path('M-26 24C-10 18 10 30 27 22L28 38L-27 38Z', { fill: i.k }),
    path('M4 -14C10 -30 24 -44 44 -50C40 -34 28 -20 10 -14Z', { fill: i.p }),
    path('M6 -12L36 -42', { stroke: i.k, width: 2 }),
  ],
  globe: (i) => [
    path('M-20 48L20 48L12 40L-12 40Z', { fill: i.c }),
    line(0, 32, 0, 44, { stroke: i.c, width: 6 }),
    path('M-22 -38C-52 -14 -34 34 4 36C24 36 38 24 42 8', { stroke: i.c, width: 5, cap: 'round' }),
    circle(2, -6, 32, { fill: i.b }),
    path(
      'M-20 -20C-10 -34 2 -30 4 -22C8 -12 -4 -14 -6 -4C-8 6 -22 0 -20 -20ZM12 -10C26 -14 32 -4 26 8C18 18 8 12 12 2Z',
      {
        fill: i.c,
      },
    ),
  ],
  magnifier: (i) => [
    line(12, 14, 40, 44, { stroke: i.a, width: 12, cap: 'round' }),
    circle(-8, -8, 34, { fill: i.c }),
    circle(-8, -8, 26, { fill: mix(i.p, i.b, 0.25) }),
    path('M-26 -8C-18 -20 2 -20 10 -8C2 4 -18 4 -26 -8Z', { fill: i.p }),
    circle(-8, -8, 7, { fill: i.k }),
    path('M-24 -20C-20 -26 -14 -28 -8 -28', { stroke: i.p, width: 4, cap: 'round' }),
  ],
  owl: (i) => [
    path(
      'M-32 -44L-20 -34C-8 -40 8 -40 20 -34L32 -44C36 -20 36 10 28 30C16 44 -16 44 -28 30C-36 10 -36 -20 -32 -44Z',
      {
        fill: i.b,
      },
    ),
    path('M-16 6C-10 0 10 0 16 6C18 22 10 36 0 38C-10 36 -18 22 -16 6Z', { fill: i.c }),
    circle(-13, -16, 12, { fill: i.p }),
    circle(13, -16, 12, { fill: i.p }),
    circle(-12, -15, 5.5, { fill: i.k }),
    circle(12, -15, 5.5, { fill: i.k }),
    path('M-5 -8L5 -8L0 2Z', { fill: i.a }),
    path('M-10 40L-10 48M-4 40L-4 48M4 40L4 48M10 40L10 48', {
      stroke: i.a,
      width: 3,
      cap: 'round',
    }),
    path('M-8 14L-4 18L0 14L4 18L8 14M-8 24L-4 28L0 24L4 28L8 24', {
      stroke: i.k,
      width: 2,
      join: 'round',
    }),
  ],
  scroll: (i) => [
    path('M-30 -36L30 -36L30 36L-30 36Z', { fill: i.p }),
    rect(-40, -44, 80, 13, { fill: i.a, radius: 6 }),
    rect(-40, 32, 80, 13, { fill: i.a, radius: 6 }),
    path('M-20 -20L20 -20M-20 -9L14 -9M-20 2L20 2', { stroke: i.k, width: 3, cap: 'round' }),
    charm('star', 0, 18, 18, { fill: i.a }),
  ],
  typewriter: (i) => [
    rect(-22, -48, 44, 34, { fill: i.p }),
    path('M-14 -38L14 -38M-14 -30L8 -30', { stroke: i.k, width: 2.4 }),
    rect(-44, -16, 88, 9, { fill: i.k, radius: 4 }),
    path('M-34 -8L34 -8L44 40L-44 40Z', { fill: i.a }),
    ...[2, 14, 26].flatMap((y, r) =>
      Array.from({ length: 6 }, (_, n) =>
        circle(-26 + n * 10.4 + (r - 1) * 1.4, y + 2, 3.8, { fill: i.p }),
      ),
    ),
  ],
  horse: (i) => [
    line(4, -50, 4, 50, { stroke: i.c, width: 5 }),
    path(
      'M-46 -14C-40 -34 -28 -40 -20 -38L-16 -46L-12 -36C2 -26 8 -8 24 -10C38 -12 46 0 42 16C40 8 36 6 32 8C32 16 26 20 34 34L24 38L16 20C4 24 -6 24 -12 20L-28 36L-34 30L-20 12C-24 0 -22 -8 -26 -14C-32 -14 -38 -8 -44 -8Z',
      {
        fill: i.p,
      },
    ),
    path('M-12 -36C-4 -30 0 -20 6 -14L-6 -8C-10 -18 -14 -26 -16 -32Z', { fill: i.a }),
    path('M-6 -10L16 -10C16 6 -4 8 -6 -10Z', { fill: i.b }),
    circle(-28, -26, 2.8, { fill: i.k }),
  ],
  popcorn: (i) => [
    path('M-30 -14L30 -14L22 48L-22 48Z', { fill: i.p }),
    path('M-30 -14L-18 -14L-14 48L-22 48ZM-6 -14L6 -14L4 48L-4 48ZM18 -14L30 -14L22 48L14 48Z', {
      fill: i.a,
    }),
    ...[
      [-22, -20],
      [-8, -26],
      [8, -24],
      [22, -20],
      [-14, -36],
      [2, -40],
      [16, -35],
    ].map(([x, y], n) => circle(x!, y!, 10, { fill: n % 3 ? mix(i.c, i.p, 0.7) : i.c })),
  ],
  jackBox: (i) => [
    path('M-32 10L32 10L32 50L-32 50Z', { fill: i.b }),
    charm('star', 0, 30, 28, { fill: i.c }),
    path('M-32 10L-44 -10L20 -10L32 10Z', { fill: mix(i.b, i.k, 0.35) }),
    path('M-4 8L8 2L-8 -4L8 -10L-6 -16', { stroke: i.k, width: 4, join: 'round' }),
    circle(0, -26, 14, { fill: i.p }),
    path('M-14 -30C-20 -48 -2 -46 0 -38C2 -46 20 -48 14 -30Z', { fill: i.a }),
    circle(-16, -46, 4, { fill: i.c }),
    circle(16, -46, 4, { fill: i.c }),
    path('M-7 -30L-3 -26M-3 -30L-7 -26M3 -30L7 -26M7 -30L3 -26', { stroke: i.k, width: 2 }),
    circle(0, -23, 3.4, { fill: i.a }),
    path('M-7 -18Q0 -12 7 -18', { stroke: i.k, width: 2.2, cap: 'round' }),
  ],
  firework: (i) => [
    ...Array.from({ length: 12 }, (_, n) => {
      const [x0, y0] = at(12, n, 14);
      const [x1, y1] = at(12, n, n % 2 ? 34 : 46);
      return line(x0, y0, x1, y1, { stroke: n % 2 ? i.c : i.a, width: 5, cap: 'round' });
    }),
    ...Array.from({ length: 6 }, (_, n) => {
      const [x, y] = at(6, n, 44, Math.PI / 12);
      return circle(x, y, 3.6, { fill: i.p });
    }),
    circle(0, 0, 7, { fill: i.p }),
  ],
  jellyfish: (i) => [
    ...[-22, -8, 8, 22].map((x, n) =>
      path(`M${x} 2C${x - 10} 16 ${x + 10} 26 ${x} ${40 + (n % 2) * 9}`, {
        stroke: n % 2 ? i.b : i.a,
        width: 4,
        cap: 'round',
      }),
    ),
    path(
      'M-38 4C-40 -58 40 -58 38 4Q30 12 25 4Q19 12 13 4Q6 12 0 4Q-6 12 -13 4Q-19 12 -25 4Q-30 12 -38 4Z',
      { fill: i.a },
    ),
    path('M-26 -10C-26 -26 -18 -34 -8 -37', { stroke: i.p, width: 4, cap: 'round' }),
    circle(-10, -10, 3, { fill: i.k }),
    circle(10, -10, 3, { fill: i.k }),
  ],
  shell: (i) => [
    path(
      'M0 42C-34 34 -52 4 -44 -14C-38 -26 -30 -24 -28 -28C-20 -46 -10 -36 0 -44C10 -36 20 -46 28 -28C30 -24 38 -26 44 -14C52 4 34 34 0 42Z',
      {
        fill: i.a,
      },
    ),
    path('M0 38L0 -34M-4 36L-22 -28M4 36L22 -28M-8 34L-38 -10M8 34L38 -10', {
      stroke: i.p,
      width: 3,
    }),
    path('M-14 34L14 34L10 48L-10 48Z', { fill: mix(i.a, i.k, 0.3) }),
  ],
  coral: (i) => [
    path(
      'M0 50L0 8M0 28C-22 24 -26 6 -26 -10M-26 6C-40 4 -42 -8 -42 -20M0 16C20 12 24 -6 22 -24M22 -6C36 -8 40 -20 40 -32M0 10C-4 -10 4 -26 -4 -44',
      {
        stroke: i.a,
        width: 9,
        cap: 'round',
      },
    ),
    ...[
      [-26, -14],
      [-42, -24],
      [22, -28],
      [40, -36],
      [-4, -46],
    ].map(([x, y]) => circle(x!, y!, 5, { fill: i.p })),
  ],
  bubbles: (i) => [
    ...[
      [-14, 12, 28],
      [22, -20, 20],
      [-22, -34, 12],
      [30, 24, 10],
    ].flatMap(([x, y, q]) => [
      circle(x!, y!, q!, { fill: mix(i.p, i.b, 0.3) }),
      circle(x!, y!, q!, { stroke: i.b, width: 3 }),
      circle(x! - q! * 0.35, y! - q! * 0.35, q! * 0.2, { fill: i.p }),
    ]),
  ],
  anglerfish: (i) => [
    path('M-10 -22C-14 -44 -38 -48 -42 -34', { stroke: i.k, width: 3 }),
    circle(-42, -28, 8, { fill: i.c }),
    path('M34 2L50 -16L46 6L50 26Z', { fill: i.b }),
    path('M-44 4C-34 -28 26 -32 38 4C28 40 -20 44 -36 26L-14 16Z', { fill: i.b }),
    path('M-44 4L-34 12L-34 4L-24 14L-24 6L-14 16L-22 18L-24 26L-28 18L-32 26Z', { fill: i.p }),
    circle(-10, -8, 7, { fill: i.p }),
    circle(-11, -8, 3, { fill: i.k }),
    path('M10 4C20 0 22 12 12 14', { stroke: i.k, width: 3 }),
  ],
  bottle: (i) => [
    path(
      'M-9 -34L9 -34L9 -18C22 -12 24 0 24 12L24 40C24 48 -24 48 -24 40L-24 12C-24 0 -22 -12 -9 -18Z',
      {
        fill: mix(i.b, i.p, 0.45),
      },
    ),
    rect(-8, -48, 16, 16, { fill: i.c, radius: 3 }),
    path('M-14 8L12 2L16 30L-10 36Z', { fill: i.p }),
    path('M-8 14L8 10M-6 22L10 18', { stroke: i.k, width: 2.4 }),
    path('M-18 8L-18 34', { stroke: i.p, width: 3, cap: 'round' }),
  ],
  syringe: (i) => [
    {
      type: 'group',
      x: 0,
      y: 0,
      rotate: 45,
      items: [
        rect(-13, -26, 26, 48, { fill: i.p, radius: 3 }),
        rect(-13, -4, 26, 26, { fill: i.a }),
        path('M-13 -14L-4 -14M-13 -4L-2 -4M-13 6L-4 6', { stroke: i.k, width: 2.4 }),
        rect(-3, -48, 6, 24, { fill: i.b }),
        rect(-14, -52, 28, 6, { fill: i.b, radius: 2 }),
        rect(-18, -29, 36, 6, { fill: i.b, radius: 2 }),
        rect(-6, 22, 12, 8, { fill: i.b }),
        line(0, 30, 0, 54, { stroke: i.k, width: 2.6 }),
      ],
    },
  ],
  pills: (i) => [
    {
      type: 'group',
      x: -10,
      y: -12,
      rotate: -35,
      items: [
        path('M-34 -13L0 -13L0 13L-34 13C-50 13 -50 -13 -34 -13Z', { fill: i.a }),
        path('M34 -13L0 -13L0 13L34 13C50 13 50 -13 34 -13Z', { fill: i.p }),
        path('M-34 -6L-8 -6', { stroke: i.p, width: 3, cap: 'round' }),
      ],
    },
    circle(24, 28, 17, { fill: i.b }),
    line(14, 28, 34, 28, { stroke: i.p, width: 3 }),
    circle(-26, 34, 11, { fill: i.c }),
  ],
  hospitalBed: (i) => [
    path('M-46 -28L-46 38M46 -12L46 38', { stroke: i.k, width: 5, cap: 'round' }),
    rect(-46, 10, 92, 9, { fill: i.k }),
    path('M-44 -6C-44 -16 -18 -16 -18 -6L-18 10L-44 10Z', { fill: i.p }),
    path('M-18 -4C4 -12 30 -8 44 0L44 12L-18 12Z', { fill: i.b }),
    path('M-18 -4L-10 12M-4 -8L4 12', { stroke: i.p, width: 3 }),
    circle(-46, 42, 5, { fill: i.a }),
    circle(46, 42, 5, { fill: i.a }),
  ],
  drip: (i) => [
    path('M20 -48L20 44M4 46L36 46M20 -46L-14 -46', { stroke: i.k, width: 4, cap: 'round' }),
    path('M-28 -42L0 -42L0 -14C0 -4 -28 -4 -28 -14Z', { fill: i.p }),
    path('M-28 -28L0 -28L0 -14C0 -4 -28 -4 -28 -14Z', { fill: i.a }),
    path('M-14 -6C-14 16 -30 20 -24 36C-20 46 -8 44 -4 36', {
      stroke: i.a,
      width: 3,
      cap: 'round',
    }),
    path('M-14 -39L-14 -30M-18.5 -34.5L-9.5 -34.5', { stroke: i.a, width: 3 }),
  ],
  tooth: (i) => [
    path(
      'M-34 -34C-20 -48 -8 -34 0 -34C8 -34 20 -48 34 -34C46 -14 30 4 28 22C26 40 16 52 10 34C6 18 -6 18 -10 34C-16 52 -26 40 -28 22C-30 4 -46 -14 -34 -34Z',
      {
        fill: i.p,
      },
    ),
    path('M-28 -26C-24 -34 -18 -34 -12 -32', { stroke: i.b, width: 3, cap: 'round' }),
    circle(-10, -8, 3, { fill: i.k }),
    circle(10, -8, 3, { fill: i.k }),
    path('M-8 4Q0 10 8 4', { stroke: i.k, width: 3, cap: 'round' }),
  ],
  mummyDoll: (i) => [
    path('M-20 -34L-26 -48L-10 -42ZM20 -34L26 -48L10 -42Z', { fill: i.p }),
    circle(0, -22, 23, { fill: i.p }),
    path('M-16 0L16 0L22 36L-22 36Z', { fill: i.p }),
    path('M-16 4L-38 18M16 4L38 18M-10 36L-12 48M10 36L12 48', {
      stroke: i.p,
      width: 10,
      cap: 'round',
    }),
    path('M-22 -30L20 -36M-23 -20L10 -26M-20 -8L22 -16M-18 12L18 8M-20 24L20 18M-21 33L20 29', {
      stroke: i.b,
      width: 2.6,
    }),
    circle(-9, -20, 5, { fill: i.k }),
    path('M6 -24L14 -16M14 -24L6 -16', { stroke: i.a, width: 3.4, cap: 'round' }),
    path('M4 10C0 4 -8 8 -4 14L4 22L12 14C16 8 8 4 4 10Z', { fill: i.a }),
  ],
  thermometer: (i) => [
    path('M-9 -40C-9 -52 9 -52 9 -40L9 16C24 24 20 48 0 48C-20 48 -24 24 -9 16Z', { fill: i.p }),
    circle(0, 32, 11, { fill: i.a }),
    line(0, 32, 0, -16, { stroke: i.a, width: 6, cap: 'round' }),
    path('M12 -36L22 -36M12 -24L18 -24M12 -12L22 -12M12 0L18 0', { stroke: i.k, width: 3 }),
  ],
  desk: (i) => [
    path('M-46 -10L46 -10L46 0L-46 0Z', { fill: i.c }),
    path('M-40 0L40 0L40 14L-40 14Z', { fill: mix(i.c, i.k, 0.3) }),
    path('M-38 14L-38 50M38 14L38 50M-38 40L38 40', { stroke: i.b, width: 5, cap: 'round' }),
    path(
      'M-4 -10L-4 -34M-4 -26C-14 -28 -16 -38 -12 -42C-6 -38 -4 -32 -4 -26M-4 -22C6 -24 8 -32 6 -38C0 -34 -4 -30 -4 -22',
      {
        stroke: i.b,
        width: 2.4,
      },
    ),
    circle(-4, -40, 7, { fill: i.a }),
    path('M-12 -18L4 -18L2 -10L-10 -10Z', { fill: i.p }),
  ],
  blackboard: (i) => [
    rect(-48, -38, 96, 66, { fill: i.c, radius: 3 }),
    rect(-42, -32, 84, 54, { fill: mix(i.b, i.k, 0.6) }),
    path('M-32 -18C-26 -26 -18 -12 -12 -20M-32 -4L-8 -4M-32 8L-14 8', {
      stroke: i.p,
      width: 3,
      cap: 'round',
    }),
    charm('heart', 18, -8, 28, { stroke: i.a, width: 8 }),
    path('M2 10L36 -22', { stroke: i.p, width: 3, cap: 'round' }),
    path('M-36 28L-42 50M36 28L42 50', { stroke: i.c, width: 5 }),
  ],
  pencil: (i) => [
    {
      type: 'group',
      x: 0,
      y: 0,
      rotate: 35,
      items: [
        rect(-10, -30, 20, 58, { fill: i.c }),
        rect(-3.5, -30, 7, 58, { fill: mix(i.c, i.p, 0.45) }),
        path('M-10 28L10 28L0 52Z', { fill: i.p }),
        path('M-4 42L4 42L0 52Z', { fill: i.k }),
        rect(-10, -38, 20, 9, { fill: i.b }),
        path('M-10 -38L10 -38L10 -44C10 -52 -10 -52 -10 -44Z', { fill: i.a }),
      ],
    },
  ],
  backpack: (i) => [
    path('M-14 -38C-14 -52 14 -52 14 -38', { stroke: i.k, width: 5 }),
    path('M-32 -14C-32 -48 32 -48 32 -14L34 46L-34 46Z', { fill: i.a }),
    path('M-32 -16C-20 -2 20 -2 32 -16L32 -8C20 8 -20 8 -32 -8Z', { fill: mix(i.a, i.k, 0.3) }),
    rect(-20, 14, 40, 24, { fill: mix(i.a, i.p, 0.3), radius: 5 }),
    rect(-5, -4, 10, 14, { fill: i.c, radius: 2 }),
    path('M20 14L26 26', { stroke: i.k, width: 2 }),
    charm('star', 28, 32, 18, { fill: i.c }),
  ],
  paperPlane: (i) => [
    path('M-48 -4L48 -40L12 40L-4 12Z', { fill: i.p }),
    path('M48 -40L-4 12L-14 38L-16 6Z', { fill: mix(i.p, i.k, 0.25) }),
    path('M-46 24C-38 30 -30 26 -26 34', { stroke: i.b, width: 3, dash: [4, 5], cap: 'round' }),
  ],
  crane: (i) => [
    path('M-4 14L-48 -10L-22 22Z', { fill: mix(i.a, i.p, 0.35) }),
    path('M4 14L48 -30L42 -34L50 -38L32 -34L8 0Z', { fill: mix(i.a, i.p, 0.35) }),
    path('M-14 -48L18 12L-10 20Z', { fill: i.a }),
    path('M14 -40L22 14L-6 18Z', { fill: mix(i.a, i.k, 0.22) }),
    path('M-22 22L0 8L24 18L2 36Z', { fill: i.a }),
  ],
  planet: (i) => [
    circle(0, 0, 28, { fill: i.a }),
    path('M-27 -8C-10 0 12 -2 26 -10M-26 8C-8 16 12 14 26 6', {
      stroke: mix(i.a, i.p, 0.4),
      width: 5,
    }),
    path('M-26 -10C-52 6 -54 20 -36 20C-10 20 48 -8 48 -20C48 -28 34 -24 24 -18', {
      stroke: i.c,
      width: 6,
      cap: 'round',
    }),
    circle(-10, -14, 4, { fill: i.p }),
  ],
  rocket: (i) => [
    path('M-8 30L0 50L8 30Z', { fill: i.c }),
    path('M-14 10L-32 34L-12 30ZM14 10L32 34L12 30Z', { fill: i.b }),
    path('M0 -50C18 -34 20 6 12 32L-12 32C-20 6 -18 -34 0 -50Z', { fill: i.p }),
    path('M0 -50C8 -43 13 -33 15 -22L-15 -22C-13 -33 -8 -43 0 -50Z', { fill: i.a }),
    circle(0, -4, 9, { fill: i.b }),
    circle(0, -4, 5, { fill: i.k }),
  ],
  ufo: (i) => [
    path('M-16 12L-34 50L34 50L16 12Z', { fill: mix(i.c, i.p, 0.4), opacity: 0.7 }),
    path('M-20 -10C-20 -40 20 -40 20 -10Z', { fill: mix(i.p, i.b, 0.3) }),
    circle(0, -18, 7, { fill: i.b }),
    path('M-48 2C-48 -14 48 -14 48 2C48 18 -48 18 -48 2Z', { fill: i.a }),
    ...[-30, -10, 10, 30].map((x) => circle(x, 4, 4, { fill: i.c })),
  ],
  moonFace: (i) => [
    path(
      'M14 -46C-30 -46 -46 -14 -40 12C-34 40 -4 52 22 40C-2 34 -14 18 -12 8L-22 0L-10 -6C-10 -26 0 -40 14 -46Z',
      {
        fill: i.c,
      },
    ),
    path('M-28 -12C-24 -16 -20 -16 -17 -12', { stroke: i.k, width: 3, cap: 'round' }),
    path('M-22 16C-18 20 -14 20 -11 17', { stroke: i.k, width: 3, cap: 'round' }),
    charm('star', 28, -4, 26, { fill: i.p }),
    line(28, -50, 28, -16, { stroke: i.k, width: 1.8 }),
  ],
  sunFace: (i) => [
    path(polygon(star(0, 0, 49, 12, 0.7)), { fill: i.c }),
    circle(0, 0, 29, { fill: mix(i.c, i.p, 0.45) }),
    path('M-14 -6C-10 -11 -6 -11 -3 -6M3 -6C6 -11 10 -11 14 -6M-9 10C-4 15 4 15 9 10', {
      stroke: i.k,
      width: 3,
      cap: 'round',
    }),
    circle(-16, 5, 4, { fill: i.a }),
    circle(16, 5, 4, { fill: i.a }),
  ],
  cloudRain: (i) => [
    path(
      'M-34 10C-50 8 -48 -14 -30 -14C-28 -38 4 -42 12 -22C28 -32 46 -16 38 -2C46 6 38 12 30 10Z',
      { fill: i.p },
    ),
    path('M-24 20L-28 32M-6 20L-10 32M12 20L8 32M30 20L26 32M-16 36L-20 48M4 36L0 48M22 36L18 48', {
      stroke: i.b,
      width: 4,
      cap: 'round',
    }),
  ],
  mouth: (i) => [
    path('M-48 -4C-30 -30 -12 -24 0 -16C12 -24 30 -30 48 -4C30 34 -30 34 -48 -4Z', { fill: i.a }),
    path('M-38 -3C-20 -12 20 -12 38 -3C22 20 -22 20 -38 -3Z', { fill: i.k }),
    path('M-34 -4L-28 5L-21 -8L-14 6L-7 -9L0 6L7 -9L14 6L21 -8L28 5L34 -4C20 -12 -20 -12 -34 -4Z', {
      fill: i.p,
    }),
  ],
  brokenHeart: (i) => [
    path('M0 44C-34 18 -50 -2 -46 -22C-40 -44 -10 -44 0 -22L-8 -8L6 4L-6 18Z', { fill: i.a }),
    path('M4 44C36 18 50 -2 46 -22C40 -44 14 -44 5 -24L-2 -9L12 4L1 18Z', {
      fill: mix(i.a, i.k, 0.25),
    }),
    path('M-34 -20C-32 -28 -26 -31 -20 -31', { stroke: i.p, width: 4, cap: 'round' }),
    path('M-22 -4L-14 2M-26 4L-18 10', { stroke: i.p, width: 2.6, cap: 'round' }),
  ],
  umbrella: (i) => [
    path('M0 -40L0 36C0 48 16 48 16 38', { stroke: i.k, width: 4, cap: 'round' }),
    path(
      'M-46 4C-44 -30 -20 -42 0 -42C20 -42 44 -30 46 4Q38 -6 31 4Q23 -6 15 4Q8 -6 0 4Q-8 -6 -15 4Q-23 -6 -31 4Q-38 -6 -46 4Z',
      {
        fill: i.a,
      },
    ),
    path('M0 -42C-14 -30 -16 -12 -15 4Q-8 -6 0 4Q8 -6 15 4C16 -12 14 -30 0 -42Z', { fill: i.p }),
    line(0, -50, 0, -40, { stroke: i.k, width: 4, cap: 'round' }),
  ],
  telephone: (i) => [
    path('M-28 -8L28 -8L40 40L-40 40Z', { fill: i.a }),
    circle(0, 16, 17, { fill: i.p }),
    ...Array.from({ length: 9 }, (_, n) => {
      const [x, y] = at(10, n, 11.5);
      return circle(x, y + 16, 2.4, { fill: i.k });
    }),
    path(
      'M-46 -14C-46 -42 46 -42 46 -14L30 -10C28 -22 24 -24 18 -24L-18 -24C-24 -24 -28 -22 -30 -10Z',
      { fill: i.k },
    ),
    path('M38 36C52 40 46 50 34 48', { stroke: i.k, width: 3 }),
  ],
  spool: (i) => [
    rect(-26, -40, 52, 11, { fill: i.c, radius: 3 }),
    rect(-26, 24, 52, 11, { fill: i.c, radius: 3 }),
    rect(-18, -29, 36, 53, { fill: i.a }),
    path('M-18 -20L18 -26M-18 -10L18 -16M-18 0L18 -6M-18 10L18 4M-18 20L18 14', {
      stroke: mix(i.a, i.p, 0.45),
      width: 2.4,
    }),
    path('M18 18C40 22 26 42 44 46', { stroke: i.a, width: 2.6 }),
    line(46, -46, 34, 30, { stroke: i.k, width: 3, cap: 'round' }),
  ],
  safetyPin: (i) => [
    path('M-36 20C-50 20 -50 2 -36 2L30 2', { stroke: i.k, width: 4, cap: 'round' }),
    path('M-36 20L-10 20L34 -16', { stroke: i.k, width: 4, cap: 'round' }),
    circle(-39, 11, 5, { stroke: i.k, width: 3 }),
    path('M26 -26C46 -30 52 6 34 10L24 8L30 -4Z', { fill: i.c }),
    charm('drop', 4, 32, 18, { fill: i.a }),
  ],
  cat: (i) => [
    path('M20 40C46 40 48 10 36 0', { stroke: i.k, width: 7, cap: 'round' }),
    path('M-28 46C-34 20 -26 6 -16 0L14 0C26 10 30 28 26 46Z', { fill: i.k }),
    path('M-30 -44L-14 -34L6 -34L22 -44C24 -20 18 2 -4 2C-26 2 -32 -20 -30 -44Z', { fill: i.k }),
    circle(-13, -17, 6, { fill: i.c }),
    circle(6, -17, 6, { fill: i.c }),
    path('M-13 -22L-13 -12M6 -22L6 -12', { stroke: i.k, width: 2.4 }),
    path('M-6 -9L-1 -9L-3.5 -6Z', { fill: i.a }),
    path('M-18 4L10 4', { stroke: i.a, width: 5, cap: 'round' }),
    circle(-4, 9, 4, { fill: i.c }),
  ],
  rabbit: (i) => [
    path('M-16 -14C-28 -50 -14 -56 -4 -18ZM16 -14C28 -50 14 -56 4 -18Z', { fill: i.p }),
    path('M-14 -20C-20 -42 -12 -44 -7 -20ZM14 -20C20 -42 12 -44 7 -20Z', { fill: i.a }),
    circle(0, -4, 19, { fill: i.p }),
    path('M-18 46C-22 24 -14 12 0 12C14 12 22 24 18 46Z', { fill: i.b }),
    circle(-7, -6, 3, { fill: i.k }),
    circle(7, -6, 3, { fill: i.k }),
    path('M-3 2L3 2L0 5ZM0 5L0 9', { fill: i.a, stroke: i.a, width: 1.4 }),
    path('M0 16L-12 10L-12 24ZM0 16L12 10L12 24Z', { fill: i.a }),
    circle(22, 32, 11, { fill: i.c }),
    path('M22 32L22 25M22 32L27 34', { stroke: i.k, width: 2, cap: 'round' }),
  ],
  door: (i) => [
    path('M-30 50L-30 -20C-30 -56 30 -56 30 -20L30 50Z', { fill: i.c }),
    path('M-22 50L-22 -18C-22 -44 22 -44 22 -18L22 50Z', { fill: i.k }),
    path('M-22 50L-22 -18C-22 -32 -10 -39 0 -38L6 42Z', { fill: i.a }),
    path('M-16 -16L-3 -18L-1 8L-16 12Z', { stroke: i.p, width: 2.4 }),
    circle(-1, 18, 3.4, { fill: i.c }),
    circle(14, -4, 3, { fill: i.p }),
    circle(14, 6, 2, { fill: i.p }),
  ],
  window: (i) => [
    path('M-32 44L-32 -14C-32 -54 32 -54 32 -14L32 44Z', { fill: i.c }),
    path('M-24 36L-24 -14C-24 -44 24 -44 24 -14L24 36Z', { fill: i.b }),
    path('M0 -40L0 36M-24 -10L24 -10M-24 14L24 14', { stroke: i.c, width: 5 }),
    circle(12, -22, 7, { fill: i.p }),
    rect(-38, 40, 76, 9, { fill: mix(i.c, i.k, 0.25) }),
  ],
  mirror: (i) => [
    path('M-10 30L10 30L16 50L-16 50Z', { fill: i.c }),
    path(
      'M0 -50C30 -50 36 -26 32 -6C28 20 14 34 0 34C-14 34 -28 20 -32 -6C-36 -26 -30 -50 0 -50Z',
      { fill: i.c },
    ),
    path(
      'M0 -42C22 -42 28 -24 25 -7C21 14 11 26 0 26C-11 26 -21 14 -25 -7C-28 -24 -22 -42 0 -42Z',
      { fill: mix(i.p, i.b, 0.35) },
    ),
    path('M-8 -42L4 -14L-6 -4L10 25', { stroke: i.k, width: 2.6, join: 'round' }),
    path('M4 -14L25 -16M-6 -4L-24 2', { stroke: i.k, width: 2 }),
    circle(0, -48, 6, { fill: i.a }),
  ],
  stairs: (i) => [
    path('M-48 48L-48 30L-24 30L-24 10L0 10L0 -10L24 -10L24 -30L48 -30L48 48Z', { fill: i.b }),
    path('M-48 30L-24 30M-24 10L0 10M0 -10L24 -10M24 -30L48 -30', { stroke: i.p, width: 6 }),
    path('M-46 12L-46 0M-22 -8L-22 -20M2 -28L2 -40M26 -48L26 -36M-46 0L26 -48', {
      stroke: i.k,
      width: 3,
    }),
  ],
  lampPost: (i) => [
    line(0, 46, 0, -18, { stroke: i.k, width: 5 }),
    path('M-14 50L14 50L8 42L-8 42Z', { fill: i.k }),
    path('M-14 -40L14 -40L9 -16L-9 -16Z', { fill: i.c }),
    path('M-18 -40L0 -52L18 -40Z', { fill: i.k }),
    path('M-12 -8L12 -8', { stroke: i.k, width: 4, cap: 'round' }),
    path('M-32 -30L-22 -30M32 -30L22 -30M-28 -44L-20 -40M28 -44L20 -40', {
      stroke: i.c,
      width: 3,
      cap: 'round',
    }),
  ],
  train: (i) => [
    path('M-44 -6L10 -6L10 28L-44 28Z', { fill: i.a }),
    path('M8 -34L44 -34L44 28L8 28Z', { fill: i.b }),
    rect(16, -24, 20, 18, { fill: i.p }),
    path('M4 -42L48 -42L48 -34L4 -34Z', { fill: i.k }),
    path('M-36 -6L-38 -26L-22 -26L-24 -6Z', { fill: i.k }),
    path('M-34 -34C-42 -40 -34 -50 -26 -46C-22 -54 -8 -50 -10 -42', {
      stroke: i.p,
      width: 4,
      cap: 'round',
    }),
    ...[-32, -10, 14, 36].flatMap((x) => [
      circle(x, 34, 11, { fill: i.k }),
      circle(x, 34, 5, { fill: i.c }),
    ]),
  ],
  threadBird: (i) => [
    path('M-40 6C-30 -30 10 -34 22 -12L44 -16L26 0C24 24 -6 34 -40 6Z', { fill: i.b }),
    path('M-12 -8C4 -14 12 0 4 12C-6 14 -14 6 -12 -8Z', { fill: i.c }),
    circle(12, -12, 3.4, { fill: i.k }),
    path('M-40 6L-50 22L-28 14Z', { fill: i.a }),
    path('M-8 22L-10 38M2 22L2 38M-16 38L-6 38M-4 38L8 38', {
      stroke: i.k,
      width: 2.6,
      cap: 'round',
    }),
  ],
  wingedShoe: (i) => [
    path('M-20 -30L4 -30C4 -10 12 4 30 8C44 12 46 24 44 32L-22 32Z', { fill: i.a }),
    path('M-22 32L44 32L44 40L-22 40Z', { fill: i.k }),
    path('M4 -14L14 -18M8 -4L18 -10', { stroke: i.p, width: 3, cap: 'round' }),
    path('M-14 -4C-30 -4 -46 -18 -48 -38C-38 -32 -26 -30 -14 -20Z', { fill: i.p }),
    path('M-18 -10C-28 -12 -36 -20 -40 -28', { stroke: i.b, width: 2.4 }),
  ],
  fish: cut('fish', 'b'),
  octopus: cut('octopus', 'a'),
  anchor: cut('anchor', 'k'),
  ship: cut('ship', 'c'),
  raven: cut('raven', 'k'),
  snake: cut('snake', 'b'),
  tree: cut('tree', 'b'),
  feather: cut('feather', 'p'),
  sword: cut('sword', 'c'),
  scales: cut('scales', 'c'),
  chalice: cut('chalice', 'c'),
  comet: cut('comet', 'c'),
  lightning: cut('lightning', 'c'),
  flame: cut('flame', 'a'),
} satisfies Record<string, Draw>;
/** 剪紙的種類 */
export type PropId = keyof typeof PROPS;
export const PROP_IDS = Object.keys(PROPS) as PropId[];
export const propShapes = (id: PropId, ink: Ink): Shape[] => PROPS[id](ink);
