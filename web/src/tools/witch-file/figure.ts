/**
 * 魔女的造型：身體、手、頭、裝飾分開畫再疊。中心線 x=0，頭頂約 −400、地面 y=400；左右約 ±400。
 * 頭與裝飾用共用的剪紙（core/vector/papercuts）。
 */
import { num, type Shape } from '@/core/vector';
import { charm, frill } from '@/core/vector/charms';
import {
  alpha,
  circle,
  createRandom,
  linear,
  mix,
  type Pt,
  path,
  polygon,
  type Random,
  rect,
  smooth,
  star,
} from '@/core/vector/kit';
import { type Ink, type PropId, propShapes } from '@/core/vector/papercuts';
import type { ArmsId, BodyId, Figure, HeadId } from './model';

const TAU = Math.PI * 2;
type C = Ink & { d: string };

/** 由粗到細的一條（樹枝、觸手、手臂） */
function limb(pts: readonly Pt[], from: number, to: number): string {
  const n = pts.length;
  const side = (s: number) =>
    pts.map((p, i): Pt => {
      const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(n - 1, i + 1)]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = ((from + (to - from) * (i / (n - 1))) / 2) * s;
      return [p[0] - ((b[1] - a[1]) / len) * w, p[1] + ((b[0] - a[0]) / len) * w];
    });
  return smooth([...side(1), ...side(-1).reverse()], true);
}
const prop = (id: PropId, x: number, y: number, size: number, c: Ink, rotate = 0): Shape => ({
  type: 'group',
  x,
  y,
  rotate,
  scale: size / 100,
  items: propShapes(id, c),
});
const mirrored = (items: readonly Shape[]): Shape => ({ type: 'group', mirror: true, items });
/** 只畫在外形裡面 */
const inside = (clip: string, items: readonly Shape[]): Shape => ({ type: 'group', clip, items });

/** 上半身：領子、胸口的蝴蝶結 */
const bodice = (c: C): Shape[] => [
  path('M-15 -190L15 -190L18 -140L-18 -140Z', { fill: c.p }),
  path(
    'M-20 -150C-52 -146 -70 -128 -66 -100C-58 -50 -40 -20 -34 22L34 22C40 -20 58 -50 66 -100C70 -128 52 -146 20 -150Z',
    { fill: c.a },
  ),
  path('M-10 -150L10 -150L7 22L-7 22Z', { fill: c.b }),
  ...[-112, -84, -56, -28, 0].map((y) => circle(0, y, 5, { fill: c.k })),
  path(
    `M-40 -150L40 -150${frill(
      [
        [40, -150],
        [-40, -150],
      ],
      7,
      26,
    ).replace(/^M[^A-Za-z]*/, '')}Z`,
    { fill: c.p },
  ),
];
const stripes = (
  n: number,
  w: number,
  y1: number,
  y2: number,
  top: number,
  fill: string,
): Shape[] =>
  Array.from({ length: n }, (_, i): Shape => {
    const at = (k: number) => ((k / n) * 2 - 1) * w;
    return path(
      polygon([
        [at(i + 0.28) * top, y1],
        [at(i + 0.72) * top, y1],
        [at(i + 0.72), y2],
        [at(i + 0.28), y2],
      ]),
      { fill },
    );
  });

const BODY: Record<BodyId, (c: C, r: Random) => Shape[]> = {
  gown: (c) => {
    const skirt = 'M-34 12C-70 120 -190 210 -285 372Q0 440 285 372C190 210 70 120 34 12Z';
    const over =
      'M-34 12C-66 90 -130 150 -196 236Q-120 226 -92 272Q-40 236 0 286Q40 236 92 272Q120 226 196 236C130 150 66 90 34 12Z';
    return [
      path(
        frill(
          [
            [-292, 372],
            [292, 372],
          ],
          13,
          44,
        ),
        { fill: c.p },
      ),
      path(skirt, { fill: c.a }),
      inside(skirt, [
        ...stripes(9, 300, 10, 440, 0.12, mix(c.a, c.k, 0.35)),
        path('M-300 330Q0 398 300 330', { stroke: c.c, width: 9 }),
        path('M-300 312Q0 380 300 312', { stroke: c.c, width: 3 }),
      ]),
      path(over, { fill: c.b }),
      inside(
        over,
        Array.from({ length: 35 }, (_, i) =>
          charm(
            'heart',
            ((i % 7) - 3) * 58 + (Math.floor(i / 7) % 2 ? 29 : 0),
            50 + Math.floor(i / 7) * 50,
            22,
            {
              fill: mix(c.b, c.a, 0.45),
            },
          ),
        ),
      ),
      path('M-196 236Q-120 226 -92 272Q-40 236 0 286Q40 236 92 272Q120 226 196 236', {
        stroke: c.p,
        width: 7,
        cap: 'round',
      }),
    ];
  },
  crinoline: (c, r) => {
    const hoop = (y: number, w: number): string =>
      `M${-w} ${y}C${-w} ${y + w * 0.24} ${w} ${y + w * 0.24} ${w} ${y}`;
    const rows: [number, number][] = [
      [70, 92],
      [150, 160],
      [235, 214],
      [320, 250],
      [380, 262],
    ];
    return [
      path('M-34 12C-110 60 -240 200 -262 380Q0 430 262 380C240 200 110 60 34 12Z', {
        fill: alpha(c.b, 0.42),
      }),
      ...(['key', 'moth', 'letter', 'eye', 'bell', 'button'] as const).map((id, i) => {
        const x = -170 + i * 68;
        const y = 190 + r.range(0, 120) + Math.abs(x) * 0.18;
        return {
          type: 'group' as const,
          items: [
            path(`M${num(x * 0.35)} 40L${num(x)} ${num(y - 26)}`, { stroke: c.k, width: 2 }),
            prop(id, x, y, 66, c, r.signed() * 20),
          ],
        };
      }),
      ...[-1, -0.62, -0.22, 0.22, 0.62, 1].map((k) =>
        path(`M${34 * k} 12C${110 * k} 60 ${240 * k} 200 ${262 * k} ${380 + (1 - k * k) * 45}`, {
          stroke: c.a,
          width: 8,
        }),
      ),
      ...rows.map(([y, w]) => path(hoop(y, w), { stroke: c.a, width: 8 })),
      path(
        frill(
          [
            [-88, 40],
            [88, 40],
          ],
          8,
          34,
        ),
        { fill: c.p },
      ),
      path('M-34 10C-60 20 -80 30 -92 44L92 44C80 30 60 20 34 10Z', { fill: c.a }),
      ...[-262, 262].map((x) => circle(x, 386, 13, { fill: c.c })),
    ];
  },
  roots: (c, r) => {
    const feet = [-250, -160, -70, 40, 130, 235];
    return [
      ...feet.map((x, i) => {
        const y = 392 - (i % 2) * 14;
        return path(
          limb(
            [
              [x * 0.1, 0],
              [x * 0.24, 140],
              [x * 0.5 + r.signed() * 26, 262],
              [x * 0.92, 350],
              [x * 1.25, y],
            ],
            74,
            7,
          ),
          { fill: i % 2 ? c.a : mix(c.a, c.k, 0.3) },
        );
      }),
      path('M-34 10C-52 90 -76 170 -112 250C-40 222 40 222 112 250C76 170 52 90 34 10Z', {
        fill: c.a,
      }),
      path('M-12 40C-22 100 -34 160 -58 214M14 50C20 110 34 150 52 208M0 80C-4 120 2 160 -6 204', {
        stroke: mix(c.a, c.k, 0.45),
        width: 6,
        cap: 'round',
      }),
      prop('eye', 4, 142, 74, c, -8),
      ...[
        [-60, 226, 62],
        [66, 236, 54],
        [-146, 330, 50],
        [168, 336, 58],
      ].map(([x, y, s], i) => prop(i % 2 ? 'mushroom' : 'rose', x!, y!, s!, c, i * 9 - 12)),
    ];
  },
  cake: (c) => {
    const tier = (
      y: number,
      w: number,
      h: number,
      fill: string,
      ice: string,
      n: number,
    ): Shape[] => {
      let drip = `M${-w} ${y}L${w} ${y}`;
      const step = (w * 2) / n;
      for (let i = 0; i < n; i++) {
        const [x, deep] = [w - i * step, 24 + ((i * 37) % 34)];
        drip += `L${num(x)} ${num(y + deep)}Q${num(x - step / 2)} ${num(y + deep + step * 0.62)} ${num(x - step * 0.92)} ${num(y + deep)}Q${num(x - step)} ${num(y + 12)} ${num(x - step)} ${num(y + 16)}`;
      }
      return [
        rect(-w, y, w * 2, h, { fill, radius: 14 }),
        path(`M${-w + 16} ${y + h - 20}L${w - 16} ${y + h - 20}`, {
          stroke: c.c,
          width: 13,
          dash: [0.1, 25],
          cap: 'round',
        }),
        path(`${drip}Z`, { fill: ice }),
      ];
    };
    return [
      path('M-300 392L300 392L270 416L-270 416Z', { fill: c.k }),
      ...tier(266, 246, 126, c.a, c.p, 9),
      ...tier(136, 172, 134, c.b, c.a, 7),
      ...tier(10, 106, 130, c.a, c.p, 5),
      ...[-204, 204].map((x) => prop('candy', x, 238, 62, c, x > 0 ? 20 : -20)),
      ...[-138, 138].map((x) => circle(x, 118, 18, { fill: c.c })),
      prop('eye', 0, 214, 70, c),
      prop('eye', -120, 342, 54, c, -8),
      prop('eye', 120, 342, 54, c, 8),
    ];
  },
  cabinet: (c) => [
    path('M-150 392L150 392L170 416L-170 416Z', { fill: c.k }),
    path('M-112 20L112 20L124 392L-124 392Z', { fill: c.a }),
    path('M-150 26L-60 -8L0 -26L60 -8L150 26L138 48L-138 48Z', { fill: mix(c.a, c.k, 0.4) }),
    path('M-78 76L78 76L84 352L-84 352Z', { fill: c.k }),
    path('M-66 90L66 90L71 338L-71 338Z', { fill: mix(c.k, c.b, 0.28) }),
    path('M0 90L22 262', { stroke: c.c, width: 7 }),
    circle(24, 276, 34, { fill: c.c }),
    circle(24, 276, 22, { fill: mix(c.c, c.p, 0.4) }),
    path('M-42 90L-42 190M42 90L42 150', { stroke: c.b, width: 4, dash: [7, 5] }),
    rect(-54, 188, 24, 56, { fill: c.b, radius: 6 }),
    rect(32, 148, 22, 50, { fill: c.b, radius: 6 }),
    ...[-100, 100].flatMap((x) =>
      [84, 150, 216, 282, 348].map((y) => charm('star', x, y, 22, { fill: c.c })),
    ),
    path(
      limb(
        [
          [-150, 40],
          [-186, 90],
          [-176, 150],
          [-196, 190],
        ],
        22,
        4,
      ),
      { fill: mix(c.a, c.k, 0.4) },
    ),
    path(
      limb(
        [
          [150, 40],
          [186, 90],
          [176, 150],
          [196, 190],
        ],
        22,
        4,
      ),
      { fill: mix(c.a, c.k, 0.4) },
    ),
  ],
  jelly: (c, r) => {
    const bell =
      'M-190 96C-200 -20 -110 -96 0 -96C110 -96 200 -20 190 96Q150 132 118 100Q82 142 40 104Q0 146 -40 104Q-82 142 -118 100Q-150 132 -190 96Z';
    return [
      ...Array.from({ length: 9 }, (_, i) => {
        const x = -150 + i * 37.5;
        const s = r.signed() * 40;
        return path(
          limb(
            [
              [x, 80],
              [x * 1.1 + s, 170],
              [x * 0.95 - s, 262],
              [x * 1.25 + s, 340 + r.range(-20, 50)],
            ],
            i % 2 ? 20 : 12,
            3,
          ),
          { fill: [c.a, c.b, c.c][i % 3]!, opacity: 0.9 },
        );
      }),
      path(
        limb(
          [
            [-20, 80],
            [-60, 170],
            [10, 250],
            [-40, 330],
            [0, 400],
          ],
          62,
          14,
        ),
        { fill: c.p, opacity: 0.9 },
      ),
      path(
        limb(
          [
            [30, 80],
            [70, 180],
            [10, 270],
            [60, 370],
          ],
          50,
          10,
        ),
        { fill: c.b, opacity: 0.9 },
      ),
      path(bell, { fill: linear(0, -96, 0, 130, [0, c.a], [1, mix(c.a, c.b, 0.65)]) }),
      inside(bell, [
        ...[-0.75, -0.4, 0, 0.4, 0.75].map((k) =>
          path(`M0 -96C${k * 130} -80 ${k * 230} 10 ${k * 220} 130`, {
            stroke: mix(c.a, c.k, 0.3),
            width: 5,
          }),
        ),
        ...[-108, -40, 40, 108].map((x, i) =>
          circle(x, 30 + (i % 3 ? -14 : 12), 22, { fill: c.c, opacity: 0.85 }),
        ),
        path('M-160 40C-160 -30 -110 -72 -50 -80', {
          stroke: c.p,
          width: 12,
          cap: 'round',
          opacity: 0.7,
        }),
      ]),
    ];
  },
  spool: (c) => [
    path('M-190 346L190 346L214 404L-214 404Z', { fill: mix(c.a, c.k, 0.35) }),
    rect(-222, 396, 444, 20, { fill: c.k, radius: 8 }),
    path('M-120 70C-172 150 -172 270 -150 350L150 350C172 270 172 150 120 70Z', { fill: c.b }),
    inside(
      'M-120 70C-172 150 -172 270 -150 350L150 350C172 270 172 150 120 70Z',
      Array.from({ length: 17 }, (_, i) =>
        path(`M-190 ${74 + i * 18}Q0 ${108 + i * 18} 190 ${66 + i * 18}`, {
          stroke: i % 4 === 3 ? c.c : mix(c.b, c.k, 0.3),
          width: i % 4 === 3 ? 7 : 4,
        }),
      ),
    ),
    path('M-140 40L140 40L160 78L-160 78Z', { fill: mix(c.a, c.k, 0.35) }),
    path('M-40 8L40 8L62 44L-62 44Z', { fill: c.a }),
    path('M148 330C250 300 300 350 262 380C230 404 214 350 280 340C330 334 360 372 352 404', {
      stroke: c.c,
      width: 7,
      cap: 'round',
    }),
    prop('button', -78, 214, 84, c, 14),
    prop('button', 72, 262, 62, c, -20),
    prop('eye', 24, 164, 80, c),
  ],
};
/** 畫右手邊的一隻，左邊鏡射；t：0 或 1，兩邊姿勢不同 */
const ARM: Record<Exclude<ArmsId, 'wings'>, (c: C, t: number) => Shape[]> = {
  branches: (c, t) => {
    const up = t ? -60 : 0;
    const main: Pt[] = [
      [54, -104],
      [130, -92],
      [204, -140 + up * 0.4],
      [262, -214 + up],
      [330, -270 + up],
    ];
    const twig = (a: Pt, b: Pt, e: Pt, w: number) => path(limb([a, b, e], w, 3), { fill: c.k });
    return [
      path(limb(main, 34, 5), { fill: c.k }),
      twig([204, -140 + up * 0.4], [262, -128 + up * 0.5], [322, -154 + up * 0.6], 15),
      twig([244, -190 + up], [240, -250 + up], [264, -308 + up], 12),
      twig([150, -98], [186, -60], [238, -44], 13),
      twig([296, -242 + up], [336, -228 + up], [372, -240 + up], 8),
      ...[
        [322, -156 + up * 0.6],
        [264, -310 + up],
        [238, -44],
        [372, -240 + up],
        [330, -272 + up],
      ].map(([x, y], i) =>
        charm(
          i % 2 ? 'drop' : 'flower',
          x!,
          y!,
          i % 2 ? 26 : 36,
          { fill: i % 2 ? c.c : c.b },
          i * 40,
        ),
      ),
    ];
  },
  ribbons: (c, t) => {
    const k = t ? 1 : -1;
    const wave = (dy: number, w: number, fill: string) =>
      path(
        limb(
          [
            [50, -110],
            [130, -150 + dy],
            [200, -90 + dy * 0.6 + k * 16],
            [272, -150 + dy * 1.2],
            [340, -90 + dy * 1.4],
            [372, -20 + dy * 1.5],
          ],
          w,
          w * 0.42,
        ),
        { fill },
      );
    return [
      wave(64, 26, c.c),
      wave(18, 34, c.b),
      wave(-42, 40, c.a),
      path('M360 -86L394 -92L386 -58L402 -34L366 -40Z', { fill: c.a }),
    ];
  },
  scissors: (c, t) => {
    const y = t ? -210 : -20;
    return [
      path(
        limb(
          [
            [54, -104],
            [130, t ? -80 : -110],
            [200, t ? -110 : -90],
            [250, y + (t ? 40 : -20)],
          ],
          30,
          14,
        ),
        { fill: c.a },
      ),
      prop('scissors', t ? 296 : 286, t ? -262 : 56, 210, c, t ? 34 : 150),
    ];
  },
  gloves: (c, t) => {
    const end: Pt = t ? [276, -236] : [290, -10];
    return [
      path(limb([[54, -104], [150, t ? -60 : -112], [222, t ? -120 : -84], end], 38, 26), {
        fill: c.a,
      }),
      path(
        limb(
          [[222, t ? -120 : -84], [(222 + end[0]) / 2 + 6, (end[1] - (t ? 120 : 84)) / 2], end],
          40,
          34,
        ),
        { fill: c.p },
      ),
      circle(230, t ? -128 : -78, 22, { fill: c.c }),
      prop('hand', t ? 296 : 326, t ? -290 : 34, 128, c, t ? 14 : 118),
    ];
  },
  needles: (c, t) => {
    const end: Pt = t ? [300, -190] : [306, 26];
    const mid: Pt = t ? [190, -60] : [180, -130];
    return [
      path(polygon([[52, -112], [mid[0], mid[1] - 7], end, [mid[0], mid[1] + 9], [52, -92]]), {
        fill: c.a,
      }),
      circle(mid[0], mid[1], 16, { fill: c.c }),
      ...[-26, 0, 26].map(
        (a): Shape => ({
          type: 'group',
          x: end[0],
          y: end[1],
          rotate: (t ? -40 : 30) + a,
          items: [
            path('M-20 0L150 -3L166 0L150 3Z', { fill: mix(c.p, c.k, 0.3) }),
            circle(-16, 0, 9, { fill: c.a }),
          ],
        }),
      ),
      path(
        `M${end[0]} ${end[1]}C${end[0] + 60} ${end[1] + 90} ${end[0] - 120} ${end[1] + 120} ${end[0] - 50} ${end[1] + 210}`,
        { stroke: c.c, width: 5, cap: 'round' },
      ),
    ];
  },
};
const wings = (c: C): Shape[] => {
  const one: Shape[] = [
    path('M40 -70C120 -40 260 -20 300 60C320 130 230 190 150 150C90 120 60 40 40 -70Z', {
      fill: c.b,
    }),
    path('M40 -100C120 -260 300 -360 384 -320C420 -220 360 -60 230 -10C140 14 70 -30 40 -100Z', {
      fill: c.a,
    }),
    path('M70 -108C160 -230 280 -300 356 -292C372 -210 310 -90 214 -46C150 -26 100 -52 70 -108Z', {
      fill: mix(c.a, c.b, 0.5),
    }),
    path(
      'M60 -104C160 -170 260 -240 372 -308M60 -96C160 -130 270 -150 366 -180M60 -86C130 -80 220 -70 286 -50M52 -60C120 0 190 60 280 100',
      { stroke: c.k, width: 4, cap: 'round' },
    ),
    circle(276, -196, 40, { fill: c.p }),
    circle(276, -196, 27, { fill: c.c }),
    circle(276, -196, 13, { fill: c.k }),
    circle(216, 84, 24, { fill: c.p }),
    circle(216, 84, 13, { fill: c.k }),
  ];
  return [...one, mirrored(one)];
};
const HEAD: Record<HeadId, (c: C) => Shape[]> = {
  tulip: (c) => [prop('tulip', 0, -258, 250, c)],
  candles: (c) => [
    path('M-120 -196L120 -196L92 -164L-92 -164Z', { fill: c.c }),
    path('M-40 -166L40 -166L18 -132L-18 -132Z', { fill: mix(c.c, c.k, 0.3) }),
    ...[
      [-84, 70],
      [-42, 104],
      [0, 142],
      [42, 92],
      [84, 60],
    ].flatMap(([x, h]): Shape[] => [
      rect(x! - 15, -196 - h!, 30, h!, { fill: c.p, radius: 4 }),
      path(`M${x! - 15} ${-190 - h!}l8 26l7 -14l7 22l8 -34Z`, { fill: mix(c.p, c.k, 0.14) }),
      {
        type: 'group',
        x: x!,
        y: -196 - h! - 26,
        items: [
          path('M0 -34C18 -8 14 12 0 14C-14 12 -18 -8 0 -34Z', { fill: c.a }),
          path('M0 -14C9 0 7 11 0 12C-7 11 -9 0 0 -14Z', { fill: c.c }),
        ],
      },
    ]),
  ],
  eye: (c) => [
    prop('eye', 0, -258, 250, c),
    ...[-70, 0, 70].map((x) =>
      path(
        `M${x} ${-196 + Math.abs(x) * -0.16}C${x + 8} -178 ${x + 4} -168 ${x} -166C${x - 4} -168 ${x - 8} -178 ${x} ${-196 + Math.abs(x) * -0.16}Z`,
        { fill: c.b },
      ),
    ),
  ],
  cage: (c) => [prop('cage', 0, -266, 236, c)],
  teacup: (c) => [prop('teacup', 6, -244, 240, c), prop('eye', 0, -262, 74, c)],
  moon: (c) => [
    path(
      'M48 -386C-40 -400 -124 -334 -118 -246C-112 -164 -20 -118 66 -156C6 -168 -30 -214 -24 -272C-20 -326 8 -360 48 -386Z',
      { fill: c.c },
    ),
    circle(-66, -268, 9, { fill: c.k }),
    path('M-54 -206C-40 -196 -26 -196 -16 -204', { stroke: c.k, width: 6, cap: 'round' }),
    charm('star', 54, -270, 66, { fill: c.p }, 12),
    path('M54 -386L54 -300', { stroke: c.k, width: 3, dash: [5, 6] }),
  ],
  mask: (c) => [
    path('M-86 -330C-140 -280 -150 -200 -120 -130M86 -330C140 -280 150 -200 120 -130', {
      stroke: c.b,
      width: 26,
      cap: 'round',
    }),
    prop('mask', 0, -254, 236, c),
    prop('crown', 0, -376, 104, c),
  ],
  clock: (c) => [
    prop('clockA', 0, -262, 214, c),
    ...[-62, 62].map((x) => prop('bell', x, -380, 66, c, x / 3)),
  ],
  book: (c) => [prop('book', 0, -252, 270, c), prop('eye', 0, -326, 88, c)],
  skull: (c) => [
    prop('skull', 0, -258, 226, c),
    prop('rose', -78, -338, 92, c),
    prop('rose', 84, -330, 70, { ...c, a: c.b }),
  ],
  rose: (c) => [
    prop('rose', 0, -262, 236, c),
    path(
      smooth(
        Array.from(
          { length: 26 },
          (_, i): Pt => [Math.cos(i * 0.72) * i * 3.2, -262 + Math.sin(i * 0.72) * i * 3.2],
        ),
      ),
      { stroke: mix(c.a, c.k, 0.5), width: 7, cap: 'round' },
    ),
  ],
  mirror: (c) => [
    path('M-12 -180L12 -180L16 -128L-16 -128Z', { fill: c.c }),
    path(polygon(star(0, -276, 118, 16, 0.9)), { fill: c.c }),
    circle(0, -276, 90, { fill: linear(-90, -366, 90, -186, [0, mix(c.b, c.p, 0.7)], [1, c.b]) }),
    path('M-56 -258L20 -334M-30 -222L56 -308', {
      stroke: c.p,
      width: 12,
      cap: 'round',
      opacity: 0.8,
    }),
    charm('star', 0, -384, 50, { fill: c.a }),
  ],
};
/** 後面的光環：一圈刺、一圈小東西 */
function halo(f: Figure, c: C, r: Random): Shape[] {
  const [cy, R] = [-130, 330];
  if (f.deco === 'none') return [];
  const n = 11;
  return [
    circle(0, cy, R - 46, { stroke: c.c, width: 4, opacity: 0.8 }),
    circle(0, cy, R - 60, { stroke: c.c, width: 2, dash: [3, 12], cap: 'round', opacity: 0.8 }),
    ...Array.from({ length: n }, (_, i): Shape => {
      const a = Math.PI + (Math.PI * i) / (n - 1);
      const [x, y] = [Math.cos(a) * R, cy + Math.sin(a) * R * 0.86];
      const size = i % 2 ? 44 : 66;
      return f.deco === 'star'
        ? charm('star', x, y, size, { fill: i % 2 ? c.b : c.c }, r.signed() * 20)
        : prop(
            f.deco as PropId,
            x,
            y,
            size,
            i % 2 ? { ...c, a: c.b, b: c.a } : c,
            (a * 180) / Math.PI + 90 + r.signed() * 12,
          );
    }),
  ];
}
/** 整個塗成一個顏色（剪影） */
export const flat = (items: readonly Shape[], color: string): Shape[] =>
  items.map((s): Shape => {
    if (s.type === 'group') return { ...s, items: flat(s.items, color) };
    if (s.type === 'image') return s;
    return { ...s, ...(s.fill ? { fill: color } : {}), ...(s.stroke ? { stroke: color } : {}) };
  });
export const FIGURE_BOX = { left: -440, right: 440, top: -450, bottom: 430 };
export function witchFigure(f: Figure): Shape[] {
  const [a, b, cc, k] = f.colors;
  const c: C = { a, b, c: cc, k, p: mix(b, '#ffffff', 0.82), d: mix(a, k, 0.4) };
  const r = createRandom(`figure-${f.seed}`);
  const t = f.seed % 2;
  /* 水母的上半身就是傘，手從傘邊伸出來 */
  const torso = f.body !== 'jelly';
  const arm = f.arms === 'wings' ? [] : ARM[f.arms](c, t);
  const armL = f.arms === 'wings' ? [] : ARM[f.arms](c, 1 - t);
  const lean = Math.sin(f.seed * TAU * 0.137) * 5;
  return [
    ...halo(f, c, r),
    ...(f.arms === 'wings' ? wings(c) : []),
    ...(torso ? [] : [...arm, mirrored(armL)]),
    ...BODY[f.body](c, r),
    ...(torso
      ? [...arm, mirrored(armL), ...bodice(c)]
      : [path('M-18 -170L18 -170L26 -80L-26 -80Z', { fill: c.p })]),
    {
      type: 'group',
      y: -140,
      rotate: lean,
      items: [{ type: 'group', y: 140, items: HEAD[f.head](c) }],
    },
  ];
}
