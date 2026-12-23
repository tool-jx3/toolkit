/** 可愛相框的圖案：每個都畫在 100 × 100、中心 (0, 0)，四個顏色由配色決定。純資料。 */
import type { Shape } from '@/core/vector';
import { bow, type CharmId, charmPath, twinklePath } from '@/core/vector/charms';
import { circle, line, mix, num, type Pt, path, polygon, smooth, star } from '@/core/vector/kit';

export interface Colors {
  /** 主色：愛心、蝴蝶結、線 */
  main: string;
  /** 配色：花瓣、蕾絲、珍珠 */
  sub: string;
  /** 點綴：花心、寶石、小圓點 */
  accent: string;
  /** 葉子 */
  leaf: string;
}
export const deep = (c: string, t = 0.32): string => mix(c, '#43182f', t);
export const pale = (c: string, t = 0.55): string => mix(c, '#ffffff', t);

const turn = (a: number, [x, y]: Pt): Pt => {
  const r = (a * Math.PI) / 180;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
};
const group = (items: readonly Shape[], x = 0, y = 0, scale = 1, rotate = 0): Shape => ({
  type: 'group',
  x,
  y,
  scale,
  rotate,
  items,
});
const around = (n: number, draw: (i: number) => readonly Shape[], from = 0): Shape[] =>
  Array.from({ length: n }, (_, i) => group(draw(i), 0, 0, 1, from + (360 * i) / n));

/** 一片葉子：由 (0, 0) 往右長 len */
export const leaf = (len: number, color: string): Shape[] => {
  const w = len * 0.3;
  return [
    path(
      `M0 0C${num(len * 0.25)} ${num(-w)} ${num(len * 0.7)} ${num(-w)} ${num(len)} 0C${num(len * 0.7)} ${num(w)} ${num(len * 0.25)} ${num(w)} 0 0Z`,
      { fill: color },
    ),
    line(len * 0.12, 0, len * 0.8, 0, {
      stroke: pale(color, 0.45),
      width: Math.max(1, len * 0.04),
      cap: 'round',
    }),
  ];
};
/** 珍珠 */
export const pearl = (x: number, y: number, r: number, color: string): Shape[] => [
  circle(x, y, r, { fill: mix(color, '#8d7488', 0.3) }),
  circle(x - r * 0.08, y - r * 0.1, r * 0.86, { fill: color }),
  circle(x - r * 0.32, y - r * 0.36, r * 0.26, { fill: '#ffffff', opacity: 0.95 }),
];
const shine = (d: string, width = 5): Shape =>
  path(d, { stroke: '#ffffff', width, cap: 'round', opacity: 0.75 });

/** 單色的象徵加一點反光 */
const plain =
  (id: CharmId, glint?: string) =>
  (c: Colors): Shape[] => [
    path(charmPath(id), { fill: c.main, join: 'round' }),
    ...(glint ? [shine(glint)] : []),
  ];

function sakura(c: Colors): Shape[] {
  const petal = 'M0 -6C-24 -18 -22 -44 -7 -48L0 -41L7 -48C22 -44 24 -18 0 -6Z';
  return [
    ...around(5, () => [
      path(petal, { fill: c.sub, stroke: mix(c.sub, c.main, 0.55), width: 1.6, join: 'round' }),
      path('M0 -10L0 -26', { stroke: mix(c.sub, c.main, 0.75), width: 2, cap: 'round' }),
      circle(0, -28, 2, { fill: c.accent }),
    ]),
    circle(0, 0, 7, { fill: c.accent }),
  ];
}
function daisy(c: Colors): Shape[] {
  return [
    ...around(10, () => [
      path('M0 -8C-11 -20 -10 -46 0 -48C10 -46 11 -20 0 -8Z', {
        fill: c.sub,
        stroke: mix(c.sub, c.main, 0.4),
        width: 1.4,
      }),
    ]),
    circle(0, 0, 14, { fill: c.accent }),
    circle(-3, -4, 5, { fill: pale(c.accent) }),
  ];
}
function rose(c: Colors): Shape[] {
  /** 一圈花瓣：n 片，半徑 r */
  const ring = (n: number, r: number, from: number, fill: string): Shape[] =>
    around(
      n,
      () => [
        path(
          `M0 0C${num(-r * 0.95)} ${num(-r * 0.2)} ${num(-r * 0.75)} ${num(-r * 1.02)} 0 ${num(-r)}C${num(r * 0.75)} ${num(-r * 1.02)} ${num(r * 0.95)} ${num(-r * 0.2)} 0 0Z`,
          { fill, stroke: deep(c.main, 0.26), width: 1.8 },
        ),
      ],
      from,
    );
  const swirl = Array.from({ length: 22 }, (_, i) => turn(i * 34, [1.5 + i * 0.62, 0]));
  return [
    ...[-34, 98, 212].map((a) => group(leaf(52, c.leaf), 0, 0, 1, a)),
    ...ring(5, 42, 0, c.main),
    ...ring(5, 32, 36, mix(c.main, '#ffffff', 0.16)),
    ...ring(3, 22, 10, mix(c.main, '#ffffff', 0.3)),
    circle(0, 0, 14, { fill: mix(c.main, '#ffffff', 0.12) }),
    path(smooth(swirl), { stroke: deep(c.main, 0.4), width: 2.4, cap: 'round' }),
  ];
}
function gem(c: Colors): Shape[] {
  const top: Pt[] = [
    [-28, -34],
    [28, -34],
    [48, -10],
    [0, 46],
    [-48, -10],
  ];
  const cut = (pts: Pt[], fill: string) => path(polygon(pts), { fill });
  return [
    cut(top, c.accent),
    cut(
      [
        [-28, -34],
        [-16, -10],
        [-48, -10],
      ],
      pale(c.accent, 0.35),
    ),
    cut(
      [
        [-28, -34],
        [0, -34],
        [-16, -10],
      ],
      pale(c.accent, 0.7),
    ),
    cut(
      [
        [0, -34],
        [16, -10],
        [-16, -10],
      ],
      pale(c.accent, 0.45),
    ),
    cut(
      [
        [28, -34],
        [48, -10],
        [16, -10],
      ],
      deep(c.accent, 0.12),
    ),
    cut(
      [
        [-48, -10],
        [-16, -10],
        [0, 46],
      ],
      pale(c.accent, 0.25),
    ),
    cut(
      [
        [16, -10],
        [48, -10],
        [0, 46],
      ],
      deep(c.accent, 0.2),
    ),
    path(polygon(top), { stroke: deep(c.accent, 0.42), width: 3, join: 'round' }),
  ];
}
function strawberry(c: Colors): Shape[] {
  const seeds: Pt[] = [
    [-20, -8],
    [0, -12],
    [20, -8],
    [-11, 8],
    [11, 8],
    [0, 24],
  ];
  return [
    path('M0 48C-22 40 -44 8 -38 -14C-32 -32 -10 -30 0 -24C10 -30 32 -32 38 -14C44 8 22 40 0 48Z', {
      fill: c.main,
      stroke: deep(c.main, 0.3),
      width: 2,
    }),
    ...seeds.map(([x, y]) =>
      path(`M${x} ${y - 4}q3 4 0 8q-3 -4 0 -8Z`, { fill: pale(c.accent, 0.5) }),
    ),
    ...[-160, -125, -90, -55, -20].map((a) => group(leaf(27, c.leaf), 0, -24, 1, a)),
    shine('M-29 -8Q-31 2 -26 12'),
  ];
}
function cherry(c: Colors): Shape[] {
  return [
    path('M-20 16C-16 -14 0 -34 20 -44C20 -20 22 -4 24 10', {
      stroke: c.leaf,
      width: 4,
      cap: 'round',
    }),
    group(leaf(34, c.leaf), 18, -42, 1, -170),
    circle(-22, 26, 20, { fill: c.main }),
    circle(25, 22, 20, { fill: deep(c.main, 0.14) }),
    shine('M-33 22Q-31 14 -25 13'),
    shine('M14 18Q16 10 22 9'),
  ];
}
function paw(c: Colors): Shape[] {
  return [
    path('M0 -4C20 -4 36 14 34 30C32 44 14 40 0 40C-14 40 -32 44 -34 30C-36 14 -20 -4 0 -4Z', {
      fill: c.main,
    }),
    ...(
      [
        [-36, -6, -22],
        [-14, -28, -8],
        [14, -28, 8],
        [36, -6, 22],
      ] as const
    ).map(([x, y, a]) =>
      group(
        [path('M0 -15C9 -15 11 14 0 14C-11 14 -9 -15 0 -15Z', { fill: c.main })],
        x,
        y,
        1.05,
        a,
      ),
    ),
  ];
}
function cat(c: Colors): Shape[] {
  const ink = deep(c.main, 0.72);
  return [
    path(
      'M-40 -44C-42 -20 -46 -8 -44 8C-42 30 -20 40 0 40C20 40 42 30 44 8C46 -8 42 -20 40 -44L18 -28C8 -31 -8 -31 -18 -28Z',
      { fill: c.sub, stroke: deep(c.main, 0.3), width: 3, join: 'round' },
    ),
    path('M-34 -32L-33 -16L-24 -24ZM34 -32L33 -16L24 -24Z', { fill: c.main }),
    circle(-18, 2, 4.6, { fill: ink }),
    circle(18, 2, 4.6, { fill: ink }),
    path('M-7 13Q-3.5 18 0 13Q3.5 18 7 13', { stroke: ink, width: 2.6, cap: 'round' }),
    circle(-29, 13, 6, { fill: c.main, opacity: 0.6 }),
    circle(29, 13, 6, { fill: c.main, opacity: 0.6 }),
  ];
}
function bunny(c: Colors): Shape[] {
  const ink = deep(c.main, 0.72);
  const edge = { fill: c.sub, stroke: deep(c.main, 0.3), width: 3 };
  const ear = (x: number, a: number) =>
    group(
      [
        path('M0 14C-13 8 -13 -36 0 -38C13 -36 13 8 0 14Z', edge),
        path('M0 4C-6 0 -6 -26 0 -28C6 -26 6 0 0 4Z', { fill: c.main, opacity: 0.75 }),
      ],
      x,
      -10,
      1,
      a,
    );
  return [
    ear(-15, -10),
    ear(15, 10),
    path(
      'M0 -14C24 -14 38 2 38 18C38 36 20 46 0 46C-20 46 -38 36 -38 18C-38 2 -24 -14 0 -14Z',
      edge,
    ),
    circle(-15, 14, 4.2, { fill: ink }),
    circle(15, 14, 4.2, { fill: ink }),
    path('M-6 23Q-3 27 0 23Q3 27 6 23', { stroke: ink, width: 2.4, cap: 'round' }),
    circle(-25, 23, 5.4, { fill: c.main, opacity: 0.6 }),
    circle(25, 23, 5.4, { fill: c.main, opacity: 0.6 }),
  ];
}
function cross(c: Colors): Shape[] {
  const d = 'M-7 -48L7 -48L5 -20L34 -22L34 -8L5 -10L8 48L-8 48L-5 -10L-34 -8L-34 -22L-5 -20Z';
  return [
    path(d, { fill: c.main, stroke: deep(c.main, 0.4), width: 3, join: 'round' }),
    circle(0, -15, 8, { fill: c.accent }),
    circle(-2, -18, 2.6, { fill: '#ffffff', opacity: 0.8 }),
  ];
}
function candy(c: Colors): Shape[] {
  const wrap = 'M22 0C32 -20 44 -22 48 -18C45 -8 45 8 48 18C44 22 32 20 22 0Z';
  return [
    path(wrap, { fill: c.sub, stroke: deep(c.main, 0.2), width: 2 }),
    group([path(wrap, { fill: c.sub, stroke: deep(c.main, 0.2), width: 2 })], 0, 0, 1, 180),
    circle(0, 0, 26, { fill: c.main }),
    path('M-12 -23Q4 0 -12 23M6 -25Q22 0 6 25', { stroke: c.sub, width: 6 }),
    shine('M-19 -8Q-16 -15 -10 -18', 4),
  ];
}
function cloud(c: Colors): Shape[] {
  return [
    path('M-30 24C-52 24 -52 -4 -30 -6C-28 -30 4 -36 12 -16C26 -26 42 -12 36 0C54 4 50 24 34 24Z', {
      fill: c.sub,
      stroke: mix(c.sub, c.main, 0.6),
      width: 3,
      join: 'round',
    }),
    circle(-24, 12, 5, { fill: c.main, opacity: 0.6 }),
    circle(22, 12, 5, { fill: c.main, opacity: 0.6 }),
  ];
}
function butterfly(c: Colors): Shape[] {
  const wing = (flip: boolean): Shape => ({
    type: 'group',
    mirror: flip,
    items: [
      path('M2 -4C10 -44 46 -50 48 -28C49 -10 26 0 2 2Z', { fill: c.main }),
      path('M2 2C32 2 40 22 30 36C18 48 6 26 2 6Z', { fill: mix(c.main, c.sub, 0.45) }),
      path('M9 -9C16 -30 34 -38 39 -27C39 -16 24 -8 9 -5Z', { fill: pale(c.main), opacity: 0.8 }),
      circle(25, 26, 5, { fill: pale(c.main), opacity: 0.8 }),
    ],
  });
  const ink = deep(c.main, 0.55);
  return [
    wing(false),
    wing(true),
    path('M-2 -10Q0 -14 2 -10L2 26Q0 32 -2 26Z', { fill: ink }),
    path('M-1 -11C-3 -24 -9 -32 -15 -34M1 -11C3 -24 9 -32 15 -34', {
      stroke: ink,
      width: 2,
      cap: 'round',
    }),
  ];
}
function wing(c: Colors): Shape[] {
  const edge = mix(c.sub, c.main, 0.6);
  const feather = (x: number, y: number, len: number, a: number): Shape =>
    group(
      [
        path(
          `M0 0C${num(len * 0.2)} -13 ${num(len * 0.8)} -15 ${len} -3C${num(len * 0.85)} 9 ${num(len * 0.3)} 11 0 0Z`,
          { fill: c.sub, stroke: edge, width: 2.4, join: 'round' },
        ),
      ],
      x,
      y,
      1,
      a,
    );
  return [
    feather(-40, 26, 86, -52),
    feather(-40, 28, 84, -36),
    feather(-40, 30, 76, -20),
    feather(-39, 32, 62, -4),
    feather(-38, 33, 46, 12),
    feather(-42, 26, 44, -58),
    feather(-42, 28, 40, -34),
    feather(-42, 30, 34, -10),
  ];
}
function crown(c: Colors): Shape[] {
  return [
    path('M-40 30L-46 -20L-22 2L0 -36L22 2L46 -20L40 30Z', {
      fill: c.accent,
      stroke: deep(c.accent, 0.4),
      width: 3,
      join: 'round',
    }),
    path('M-39 20L39 20', { stroke: deep(c.accent, 0.3), width: 3 }),
    circle(-46, -23, 5, { fill: c.main }),
    circle(46, -23, 5, { fill: c.main }),
    circle(0, -39, 6, { fill: c.main }),
    group([path(charmPath('heart'), { fill: c.main })], 0, 7, 0.2),
  ];
}
const HEART = charmPath('heart');
function clover(c: Colors): Shape[] {
  return [
    path('M0 0C6 18 14 32 28 44', { stroke: deep(c.leaf, 0.2), width: 6, cap: 'round' }),
    ...around(4, () => [
      group([path(HEART, { fill: c.leaf })], 0, -24, 0.46),
      path('M0 -6L0 -24', { stroke: pale(c.leaf), width: 2.4, cap: 'round' }),
    ]),
  ];
}

const RAW = {
  heart: ['愛心', (c) => [path(HEART, { fill: c.main }), shine('M-34 -18Q-32 -30 -22 -32', 6)]],
  heartLine: ['空心愛心', (c) => [path(HEART, { stroke: c.main, width: 8, join: 'round' })]],
  bow: ['蝴蝶結', (c) => [bow(0, -8, 96, c.main, { tails: 50 })]],
  sakura: ['櫻花', sakura],
  daisy: ['雛菊', daisy],
  rose: ['玫瑰', rose],
  gem: ['寶石', gem],
  sparkle: ['閃光', (c) => [path(twinklePath(0, 0, 50, 0.24), { fill: c.accent })]],
  star: [
    '星星',
    (c) => [
      path(polygon(star(0, 3, 44, 5, 0.52)), {
        fill: c.accent,
        stroke: c.accent,
        width: 9,
        join: 'round',
      }),
      shine('M-24 -10L-10 -13'),
    ],
  ],
  butterfly: ['蝴蝶', butterfly],
  wing: ['羽翼', wing],
  crown: ['皇冠', crown],
  strawberry: ['草莓', strawberry],
  cherry: ['櫻桃', cherry],
  candy: ['糖果', candy],
  cat: ['貓咪', cat],
  bunny: ['兔子', bunny],
  paw: ['肉球', paw],
  cloud: ['雲朵', cloud],
  moon: [
    '月亮',
    (c) => [path(charmPath('moon'), { fill: c.accent }), shine('M-31 -8Q-31 10 -22 22')],
  ],
  cross: ['十字架', cross],
  pearl: ['珍珠', (c) => pearl(0, 0, 40, c.sub)],
  snow: ['雪花', (c) => [path(charmPath('snow'), { fill: c.sub })]],
  clover: ['四葉草', clover],
  note: ['音符', plain('note')],
  key: ['鑰匙', (c) => [path(charmPath('key'), { fill: c.accent })]],
} as const satisfies Record<string, readonly [name: string, draw: (c: Colors) => Shape[]]>;

export type MotifId = keyof typeof RAW;
export const MOTIFS = Object.keys(RAW) as MotifId[];
export const motifName = (id: MotifId): string => RAW[id][0];
export const motifShapes = (id: MotifId, c: Colors): Shape[] => RAW[id][1](c);
/** 一個圖案：size 是整個的高 */
export const motif = (
  id: MotifId,
  c: Colors,
  x: number,
  y: number,
  size: number,
  rotate = 0,
  mirror = false,
): Shape => ({ type: 'group', x, y, scale: size / 100, rotate, mirror, items: motifShapes(id, c) });
