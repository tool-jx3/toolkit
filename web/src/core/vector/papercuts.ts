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
} satisfies Record<string, Draw>;
/** 剪紙的種類 */
export type PropId = keyof typeof PROPS;
export const PROP_IDS = Object.keys(PROPS) as PropId[];
export const propShapes = (id: PropId, ink: Ink): Shape[] => PROPS[id](ink);
