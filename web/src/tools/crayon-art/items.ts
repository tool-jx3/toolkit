/** 小物：站著擺、也可以讓角色拿在手上。每個畫在中心 (0, 0)、高約 200 的範圍；a 主色、b 配色 */
import {
  area,
  at,
  blob,
  both,
  box,
  dark,
  ell,
  group,
  heart,
  line,
  type Mark,
  pale,
  patch,
  poly,
  starPts,
  sym,
  WHITE,
} from './marks';

interface ItemSpec {
  name: string;
  a: string;
  b: string;
  draw: (a: string, b: string) => Mark[];
  /** 拿在手上時的大小與位移（預設 0.5 倍、放在胸前） */
  held?: { scale?: number; y?: number; rotate?: number; side?: boolean; x?: number };
}
const GOLD = '#f2c561';
const WOOD = '#c98d5e';
const STEEL = '#cfd8e3';
const LEAF = '#8fbf7f';
const FLAME = '#f59a4a';

const flower = (petal: string, core: string, r = 30, n = 5): Mark[] => [
  ...Array.from({ length: n }, (_, i) => {
    const a = (i * 360) / n;
    return group([area(ell(0, -r * 0.72, r * 0.5, r * 0.6), petal, { w: 0.7, shade: 0.4 })], {
      rotate: a,
    });
  }),
  area(ell(0, 0, r * 0.36), core, { w: 0.6, flat: true, shade: 0.4 }),
];
const leaf = (len: number, c: string): Mark[] => [
  area(
    blob([
      [0, 0],
      [len * 0.35, -len * 0.26],
      [len, 0],
      [len * 0.35, len * 0.26],
    ]),
    c,
    { w: 0.7, shade: 0.4 },
  ),
  line(`M${len * 0.15} 0L${len * 0.75} 0`, 0.45),
];
const fire = (k = 1): Mark[] => [
  group(
    [
      area(
        blob([
          [0, -44],
          [18, -14],
          [20, 10],
          [0, 26],
          [-20, 10],
          [-14, -12],
        ]),
        FLAME,
        { w: 0.7, shade: 0.5 },
      ),
      patch(
        blob([
          [0, -14],
          [9, 6],
          [0, 18],
          [-9, 6],
        ]),
        '#ffe9a6',
      ),
    ],
    { scale: k },
  ),
];
const tie = (c: string, k = 1): Mark[] => [
  group(
    [
      area('M0 0C-20 -34 -60 -40 -66 -16C-70 4 -66 26 -54 30C-34 34 -14 18 0 0Z', c, { w: 0.8 }),
      area('M0 0C20 -34 60 -40 66 -16C70 4 66 26 54 30C34 34 14 18 0 0Z', c, { w: 0.8 }),
      line('M-20 -4L-42 -8M20 -4L42 -8', 0.5),
      area(ell(0, 0, 14, 16), c, { w: 0.8, flat: true }),
    ],
    { scale: k },
  ),
];

export { fire, flower, leaf, tie };

export const ITEMS = {
  /* 跑團 */
  d20: {
    name: '二十面骰',
    a: '#f29a94',
    b: '#fff3d6',
    draw: (a, b) => [
      area(
        poly([
          [0, -96],
          [84, -48],
          [84, 48],
          [0, 96],
          [-84, 48],
          [-84, -48],
        ]),
        a,
        {
          inside: [
            patch(
              poly([
                [0, -52],
                [50, 34],
                [-50, 34],
              ]),
              pale(a, 0.35),
            ),
            patch(
              poly([
                [-84, 48],
                [0, 96],
                [84, 48],
                [50, 34],
                [-50, 34],
              ]),
              dark(a, 0.14),
            ),
          ],
        },
      ),
      line(
        poly([
          [0, -52],
          [50, 34],
          [-50, 34],
        ]),
        0.7,
      ),
      line(
        'M0 -96L0 -52M84 -48L0 -52L-84 -48M84 -48L50 34L84 48M-84 -48L-50 34L-84 48M50 34L0 96L-50 34',
        0.6,
      ),
      line(
        'M-22 -4C-20 -18 -4 -18 -5 -6C-6 4 -20 12 -23 20L-3 20M13 -14C2 -14 2 20 13 20C25 20 25 -14 13 -14Z',
        0.7,
        b,
      ),
    ],
  },
  d6: {
    name: '六面骰',
    a: '#fff7ea',
    b: '#e2705f',
    draw: (a, b) => [
      area(box(-78, -78, 156, 156, 34), a),
      patch(ell(0, 0, 20), b),
      ...[
        [-42, -42],
        [42, -42],
        [-42, 42],
        [42, 42],
      ].map(([x, y]) => patch(ell(x!, y!, 14), dark(b, 0.5))),
    ],
  },
  book: {
    name: '魔法書',
    a: '#8f7cc0',
    b: GOLD,
    draw: (a, b) => [
      area(box(-66, -84, 144, 176, 12), WHITE, { shade: 0.4 }),
      line('M-50 80L70 80M-50 86L68 88', 0.4),
      area(box(-74, -92, 142, 168, 14), a, {
        inside: [patch(box(-74, -92, 24, 170, 4), dark(a, 0.3))],
      }),
      area(poly(starPts(38, 5, 0.5, 10, -8)), b, { w: 0.7, flat: true }),
    ],
  },
  openBook: {
    name: '攤開的書',
    a: '#c97a62',
    b: '#fff8ea',
    draw: (a, b) => [
      area(
        'M-104 -48L-96 62C-60 52 -20 54 0 70C20 54 60 52 96 62L104 -48C70 -58 26 -56 0 -38C-26 -56 -70 -58 -104 -48Z',
        a,
      ),
      ...both([
        area('M0 -44C26 -64 66 -66 92 -58L86 44C56 38 20 42 0 56Z', b, { shade: 0.5 }),
        line('M20 -30L72 -36M20 -10L72 -16M20 10L70 4', 0.4, '#b99c86'),
      ]),
    ],
  },
  scroll: {
    name: '卷軸',
    a: '#f3dfb4',
    b: '#d5685a',
    draw: (a, b) => [
      area(box(-56, -76, 112, 150, 4), a),
      line('M-34 -40L34 -40M-34 -18L30 -18M-34 4L34 4', 0.45, '#a9835c'),
      area(box(-72, -96, 144, 32, 16), a),
      area(box(-72, 62, 144, 32, 16), a),
      area(ell(22, 34, 17), b, { w: 0.6, flat: true }),
    ],
  },
  map: {
    name: '藏寶圖',
    a: '#f0d9a4',
    b: '#d5604f',
    draw: (a, b) => [
      area('M-96 -56L-34 -76L34 -56L96 -76L96 56L34 76L-34 56L-96 76Z', a),
      line('M-34 -74L-34 54M34 -56L34 74', 0.5),
      line('M-70 34L-56 22M-46 12L-30 6M-18 0L0 -6M10 -14L24 -24', 0.6, '#9b6a48'),
      line('M44 -44L74 -14M74 -44L44 -14', 0.9, b),
    ],
  },
  sword: {
    name: '劍',
    a: STEEL,
    b: GOLD,
    held: { side: true, scale: 1, y: -62, rotate: 12 },
    draw: (a, b) => [
      area('M-15 40L-15 -76L0 -104L15 -76L15 40Z', a, {
        inside: [patch(box(0, -110, 18, 160, 0), dark(a, 0.18))],
      }),
      area(box(-9, 48, 18, 40, 6), WOOD, { w: 0.8 }),
      area(box(-46, 36, 92, 18, 9), b, { w: 0.9 }),
      area(ell(0, 94, 13), b, { w: 0.8 }),
    ],
  },
  shield: {
    name: '盾牌',
    a: '#7fa8d6',
    b: '#fff3d0',
    draw: (a, b) => [
      area(
        'M0 -96C28 -80 56 -76 82 -78C88 0 70 62 0 98C-70 62 -88 0 -82 -78C-56 -76 -28 -80 0 -96Z',
        b,
      ),
      area(
        'M0 -72C22 -60 42 -56 62 -58C66 4 50 48 0 74C-50 48 -66 4 -62 -58C-42 -56 -22 -60 0 -72Z',
        a,
        { w: 0.7 },
      ),
      area(poly(starPts(30, 5, 0.5, 0, -4)), b, { w: 0.6, flat: true }),
    ],
  },
  staff: {
    name: '法杖',
    a: '#8cc7d8',
    b: WOOD,
    held: { side: true, scale: 1.15, y: -30, rotate: 6 },
    draw: (a, b) => [
      area(box(-8, -40, 16, 144, 8), b, { w: 0.8 }),
      line('M-6 -38C-44 -48 -42 -100 -6 -106M6 -38C44 -48 42 -98 16 -106', 1.7, dark(b, 0.2)),
      area(ell(0, -70, 25), a, { w: 0.8, inside: [patch(ell(-8, -78, 7), WHITE)] }),
    ],
  },
  wand: {
    name: '星星魔杖',
    a: GOLD,
    b: '#f4b3c0',
    held: { side: true, scale: 0.95, y: -52, rotate: 14 },
    draw: (a, b) => [
      area(box(-6, -20, 12, 120, 6), WHITE, { w: 0.8 }),
      at(0, 8, tie(b, 0.62)),
      area(poly(starPts(46, 5, 0.52, 0, -54)), a),
    ],
  },
  bow: {
    name: '弓箭',
    a: WOOD,
    b: '#e58a7d',
    held: { side: true, scale: 0.95, y: 0 },
    draw: (a, b) => [
      line('M-22 -92L-22 92', 0.4, '#b59a88'),
      line('M-22 -94C48 -70 62 -24 34 0C62 24 48 70 -22 94', 1.9, dark(a, 0.12)),
      line('M-40 0L80 0', 0.8, dark(a, 0.3)),
      area(
        poly([
          [98, 0],
          [72, -15],
          [72, 15],
        ]),
        STEEL,
        { w: 0.6, flat: true },
      ),
      area(
        poly([
          [-40, 0],
          [-60, -14],
          [-80, -14],
          [-62, 0],
          [-80, 14],
          [-60, 14],
        ]),
        b,
        { w: 0.6, flat: true },
      ),
    ],
  },
  potion: {
    name: '藥水',
    a: '#b99be0',
    b: '#e9b27a',
    draw: (a, b) => [
      area(box(-20, -98, 40, 30, 8), b, { w: 0.8 }),
      area(
        'M-22 -68L22 -68L22 -36C66 -20 78 20 70 52C62 84 34 94 0 94C-34 94 -62 84 -70 52C-78 20 -66 -20 -22 -36Z',
        '#fbf6f4',
        {
          inside: [
            patch('M-90 6C-50 -10 -20 22 20 8C50 -2 70 4 90 8L90 110L-90 110Z', a),
            patch(ell(-26, 40, 8), WHITE, { alpha: 0.8 }),
            patch(ell(12, 62, 6), WHITE, { alpha: 0.8 }),
            patch(ell(30, 36, 5), WHITE, { alpha: 0.8 }),
          ],
        },
      ),
    ],
  },
  lantern: {
    name: '提燈',
    a: '#ffd97a',
    b: '#7a6a72',
    held: { side: true, scale: 0.62, y: 58 },
    draw: (a, b) => [
      line('M-34 -58C-30 -108 30 -108 34 -58', 0.9),
      area('M-40 -40L-28 -64L28 -64L40 -40Z', b),
      area(box(-46, -40, 92, 104, 12), a, {
        inside: [patch(ell(0, 12, 34, 38), '#fff6cf', { soft: 8 })],
      }),
      at(0, 18, fire(0.72)),
      area(box(-54, 62, 108, 24, 8), b),
    ],
  },
  candle: {
    name: '蠟燭',
    a: '#fff4e2',
    b: '#a99cc4',
    held: { scale: 0.6, y: -6 },
    draw: (a, b) => [
      line('M70 62C108 50 104 90 66 82', 0.9),
      area(ell(0, 72, 78, 22), b),
      area('M-28 -20C-16 -28 16 -28 28 -20L30 66C14 76 -14 76 -30 66Z', a, {
        inside: [patch('M-30 -30L-8 -30L-10 6C-16 14 -22 8 -22 -6Z', WHITE)],
      }),
      line('M0 -24L0 -40', 0.5),
      at(0, -62, fire(0.86)),
    ],
  },
  key: {
    name: '鑰匙',
    a: GOLD,
    b: '#e58a95',
    held: { side: true, scale: 0.84, y: -30, rotate: 14 },
    draw: (a, b) => [
      area('M-9 -18L9 -18L9 98L-9 98Z', a, { w: 0.8 }),
      area('M9 50L36 50L36 66L24 66L24 74L36 74L36 90L9 90Z', a, { w: 0.8 }),
      area(`${heart(48, 0, -52)}`, a),
      area(heart(20, 0, -52), b, { w: 0.6, flat: true }),
    ],
  },
  chest: {
    name: '寶箱',
    a: '#c88a5a',
    b: GOLD,
    draw: (a, b) => [
      area(box(-94, -10, 188, 94, 10), a, {
        inside: [patch(box(-94, 34, 188, 6, 0), dark(a, 0.3))],
      }),
      area('M-94 -10C-98 -84 -60 -88 0 -88C60 -88 98 -84 94 -10Z', a, {
        inside: [patch(box(-94, -48, 188, 6, 0), dark(a, 0.3))],
      }),
      area(box(-74, -88, 20, 172, 2), b, { w: 0.6, flat: true, shade: 0.4 }),
      area(box(54, -88, 20, 172, 2), b, { w: 0.6, flat: true, shade: 0.4 }),
      area(box(-17, -24, 34, 40, 8), b, { w: 0.8, flat: true }),
      line('M0 -8L0 4', 0.9),
    ],
  },
  coins: {
    name: '錢袋',
    a: '#c99d74',
    b: GOLD,
    draw: (a, b) => [
      area('M-26 -46C-46 -80 -34 -92 -14 -82C-4 -94 8 -94 16 -82C36 -92 46 -78 26 -46Z', a),
      area('M-26 -46C-80 -10 -92 60 -58 84C-30 96 30 96 58 84C92 60 80 -10 26 -46Z', a),
      line('M-32 -46L32 -46', 1.2, dark(b, 0.2)),
      area(ell(0, 26, 30), b, { w: 0.7, flat: true }),
      line('M0 10L0 42', 0.7),
    ],
  },
  gem: {
    name: '寶石',
    a: '#8fd0cf',
    b: '#ffffff',
    draw: (a) => [
      area(
        poly([
          [-52, -66],
          [52, -66],
          [92, -18],
          [0, 84],
          [-92, -18],
        ]),
        a,
        {
          inside: [
            patch(
              poly([
                [-52, -66],
                [-34, -18],
                [-92, -18],
              ]),
              pale(a, 0.6),
            ),
            patch(
              poly([
                [34, -18],
                [92, -18],
                [0, 84],
              ]),
              dark(a, 0.16),
            ),
          ],
        },
      ),
      line('M-90 -18L90 -18M-52 -64L-34 -18L0 82L34 -18L52 -64M-34 -18L0 -64L34 -18', 0.55),
    ],
  },
  crystal: {
    name: '水晶球',
    a: '#c7b6ec',
    b: '#a8765a',
    draw: (a, b) => [
      area('M-56 90C-58 66 -38 58 -38 44L38 44C38 58 58 66 56 90Z', b),
      area(ell(0, -18, 76), a, {
        inside: [
          patch(ell(-10, -6, 40, 28), '#f7d3e6', { soft: 10, alpha: 0.8 }),
          patch(ell(-32, -48, 14, 9), WHITE),
          patch(poly(starPts(13, 4, 0.36, 22, -20)), WHITE),
          patch(poly(starPts(8, 4, 0.36, -10, 14)), WHITE),
        ],
      }),
    ],
  },
  hourglass: {
    name: '沙漏',
    a: '#f0c98a',
    b: '#a8765a',
    draw: (a, b) => [
      area(
        'M-48 -72C-48 -30 -10 -14 -10 0C-10 14 -48 30 -48 72L48 72C48 30 10 14 10 0C10 -14 48 -30 48 -72Z',
        '#f7fbfb',
        {
          inside: [
            patch('M-40 -34C0 -24 0 -24 40 -34L10 0L-10 0Z', a),
            patch('M-48 80L-44 52C-14 26 14 26 44 52L48 80Z', a),
            line('M0 0L0 40', 0.4, dark(a, 0.2)),
          ],
        },
      ),
      area(box(-62, -94, 124, 24, 8), b),
      area(box(-62, 70, 124, 24, 8), b),
    ],
  },
  magnifier: {
    name: '放大鏡',
    a: '#cfeaf0',
    b: '#a8765a',
    held: { side: true, scale: 0.8, y: -44, rotate: 0 },
    draw: (a, b) => [
      group([area(box(-11, 56, 22, 60, 10), b, { w: 0.9 })], { x: -16, y: -16, rotate: -45 }),
      area(ell(-16, -18, 66), GOLD),
      area(ell(-16, -18, 50), a, {
        w: 0.7,
        inside: [line('M-50 -26C-46 -46 -32 -56 -18 -58', 1.1, WHITE)],
      }),
    ],
  },
  bomb: {
    name: '炸彈',
    a: '#6d6577',
    b: FLAME,
    draw: (a) => [
      line('M34 -56C44 -84 64 -88 76 -76', 0.9, '#a8765a'),
      at(82, -80, fire(0.5)),
      group([area(box(-19, -80, 38, 30, 6), a)], { rotate: 32 }),
      area(ell(0, 14, 74), a, { inside: [patch(ell(-28, -16, 17, 12), pale(a, 0.6))] }),
    ],
  },
  skull: {
    name: '骷髏頭',
    a: '#fbf3e4',
    b: '#6b4a44',
    draw: (a, b) => [
      area(
        'M-40 40C-84 24 -90 -20 -76 -50C-58 -90 58 -90 76 -50C90 -20 84 24 40 40L38 76C20 86 -20 86 -38 76Z',
        a,
      ),
      patch(ell(-34, -10, 20, 22), b),
      patch(ell(34, -10, 20, 22), b),
      patch(
        poly([
          [0, 14],
          [9, 30],
          [-9, 30],
        ]),
        b,
      ),
      line('M-14 56L-14 78M14 56L14 78', 0.6),
    ],
  },
  tombstone: {
    name: '墓碑',
    a: '#c3c6cc',
    b: LEAF,
    draw: (a, b) => [
      area('M-62 84L-62 -24C-62 -104 62 -104 62 -24L62 84Z', a),
      line('M0 -58L0 -2M-20 -38L20 -38', 1.1, dark(a, 0.4)),
      line('M-30 26L30 26M-22 46L22 46', 0.6, dark(a, 0.3)),
      area(
        'M-92 92C-86 66 -72 78 -64 62C-54 80 -40 62 -30 78C-10 66 10 66 26 78C40 62 54 80 64 62C76 78 88 70 92 92Z',
        b,
        { w: 0.8 },
      ),
    ],
  },
  tentacle: {
    name: '觸手',
    a: '#8fb8a4',
    b: '#e9d3e6',
    draw: (a, b) => [
      area(
        'M-48 92C-40 30 -66 -4 -52 -46C-40 -84 12 -100 40 -72C62 -48 44 -18 20 -26C28 -44 14 -56 2 -46C-18 -30 20 20 48 92Z',
        a,
      ),
      ...[
        [-26, 60, 11],
        [-24, 28, 10],
        [-30, -4, 9],
        [-30, -34, 8],
      ].map(([x, y, r]) => area(ell(x!, y!, r!), b, { w: 0.5, flat: true, shade: 0.3 })),
    ],
  },
  campfire: {
    name: '營火',
    a: FLAME,
    b: WOOD,
    draw: (_a, b) => [
      at(0, -4, fire(2)),
      group([area(box(-84, -13, 168, 26, 12), b)], { y: 66, rotate: 14 }),
      group([area(box(-84, -13, 168, 26, 12), b)], { y: 66, rotate: -14 }),
    ],
  },
  tent: {
    name: '帳篷',
    a: '#f0b27c',
    b: '#fff1d6',
    draw: (a, b) => [
      line('M-8 -92L4 -72', 0.9),
      area(
        poly([
          [0, -80],
          [104, 78],
          [-104, 78],
        ]),
        a,
      ),
      area(
        poly([
          [0, -40],
          [40, 78],
          [-40, 78],
        ]),
        dark(a, 0.5),
        { w: 0.7, flat: true },
      ),
      area('M0 -44L-46 78L-26 78C-14 40 -4 0 0 -44Z', b, { w: 0.7, flat: true }),
      area('M0 -44L46 78L26 78C14 40 4 0 0 -44Z', b, { w: 0.7, flat: true }),
    ],
  },
  /* 日常 */
  heart: { name: '愛心', a: '#f08d8d', b: WHITE, draw: (a) => [area(heart(84), a)] },
  star: { name: '星星', a: '#fbd36b', b: WHITE, draw: (a) => [area(starSoft(92), a)] },
  present: {
    name: '禮物',
    a: '#e8756a',
    b: '#fff3d6',
    draw: (a, b) => [
      area(box(-70, -28, 140, 112, 8), a),
      area(box(-80, -48, 160, 36, 8), a),
      area(box(-14, -48, 28, 132, 2), b, { w: 0.6, flat: true, shade: 0.4 }),
      at(0, -58, tie(b, 0.92)),
    ],
  },
  letter: {
    name: '信',
    a: '#fff6e6',
    b: '#e8756a',
    draw: (a, b) => [
      area(box(-88, -58, 176, 120, 8), a),
      line('M-86 -54L0 16L86 -54M-86 60L-26 -4M86 60L26 -4', 0.7),
      area(heart(17, 0, 14), b, { w: 0.6, flat: true }),
    ],
  },
  cup: {
    name: '馬克杯',
    a: '#8ab6d9',
    b: '#a4694a',
    draw: (a, b) => [
      area('M50 -26C112 -40 112 62 46 56L48 34C84 38 84 -14 54 -4Z', a, { w: 0.9 }),
      area('M-62 -40L-54 70C-40 86 40 86 54 70L62 -40Z', a),
      area(ell(0, -40, 62, 16), b, { w: 0.8, flat: true }),
      line('M-20 -66C-30 -78 -10 -86 -20 -98M16 -66C6 -78 26 -86 16 -98', 0.6, '#fffdf8'),
    ],
  },
  cake: {
    name: '草莓蛋糕',
    a: '#fff4e0',
    b: '#ea6f6a',
    draw: (a, b) => [
      area('M-88 -6L62 -46C82 -40 90 -22 90 -6L90 72L-88 72Z', '#f5d191', {
        inside: [
          patch(box(-90, 24, 190, 16, 0), a),
          patch(box(-90, 30, 190, 5, 0), b, { alpha: 0.7 }),
        ],
      }),
      area(
        'M-88 -6L62 -46C82 -40 90 -22 90 -6L90 6C76 18 66 2 52 8C38 18 26 2 10 8C-6 18 -20 2 -36 8C-54 18 -70 8 -88 10Z',
        a,
        { shade: 0.4 },
      ),
      at(34, -52, strawberry(b, 0.42)),
    ],
  },
  donut: {
    name: '甜甜圈',
    a: '#f3a6b4',
    b: '#e2b077',
    draw: (a, b) => [
      area(ell(0, 6, 86, 78), b),
      area(
        blob([
          [0, -72],
          [54, -58],
          [80, -10],
          [66, 26],
          [44, 20],
          [24, 44],
          [0, 30],
          [-26, 46],
          [-46, 22],
          [-68, 28],
          [-80, -10],
          [-54, -58],
        ]),
        a,
      ),
      area(ell(0, -4, 24, 20), dark(b, 0.35), { w: 0.8, flat: true }),
      line(
        'M-44 -36L-34 -44M-6 -52L6 -48M40 -40L48 -30M-52 0L-46 10M52 0L44 8M-24 22L-14 26',
        0.8,
        WHITE,
      ),
    ],
  },
  onigiri: {
    name: '飯糰',
    a: WHITE,
    b: '#5f6b5c',
    draw: (a, b) => [
      area(
        blob([
          [0, -78],
          [34, -58],
          [78, 26],
          [72, 62],
          [0, 72],
          [-72, 62],
          [-78, 26],
          [-34, -58],
        ]),
        a,
      ),
      area(box(-32, 12, 64, 62, 6), b, { w: 0.8, flat: true }),
    ],
  },
  strawberry: {
    name: '草莓',
    a: '#ea6f6a',
    b: LEAF,
    draw: (a) => strawberry(a, 1),
  },
  carrot: {
    name: '紅蘿蔔',
    a: '#f2a05c',
    b: LEAF,
    held: { scale: 0.62, rotate: 34 },
    draw: (a, b) => [
      group(leaf(48, b), { y: -46, rotate: -90 }),
      group(leaf(46, b), { y: -46, rotate: -128 }),
      group(leaf(46, b), { y: -46, rotate: -52 }),
      area(
        blob([
          [0, -54],
          [34, -44],
          [34, -6],
          [14, 60],
          [0, 94],
          [-14, 60],
          [-34, -6],
          [-34, -44],
        ]),
        a,
      ),
      line('M-32 -14L-12 -14M30 10L12 10M-18 34L-4 34', 0.6),
    ],
  },
  fish: {
    name: '魚',
    a: '#9cc4d8',
    b: '#f6e7c6',
    held: { scale: 0.74, rotate: -14 },
    draw: (a, b) => [
      area('M52 0L98 -38L88 0L98 38Z', a),
      area(
        blob([
          [-92, 4],
          [-54, -36],
          [0, -44],
          [44, -20],
          [64, 0],
          [44, 22],
          [0, 44],
          [-54, 38],
        ]),
        a,
        {
          inside: [patch('M-100 14C-40 30 20 26 70 4L70 60L-100 60Z', b)],
        },
      ),
      patch(ell(-56, -8, 7), '#5b3a34'),
      line('M-28 -26C-16 -8 -16 10 -28 28M4 -14C12 -6 12 6 4 14', 0.55),
    ],
  },
  apple: {
    name: '蘋果',
    a: '#e8756a',
    b: LEAF,
    draw: (a, b) => [
      line('M0 -50C0 -70 8 -84 16 -92', 0.9),
      group(leaf(44, b), { x: 8, y: -72, rotate: -12 }),
      area(
        'M0 -46C40 -72 88 -46 84 6C80 58 44 92 0 76C-44 92 -80 58 -84 6C-88 -46 -40 -72 0 -46Z',
        a,
      ),
    ],
  },
  mushroom: {
    name: '香菇',
    a: '#e47a68',
    b: '#fff6e6',
    draw: (a, b) => [
      area('M-28 4C-20 40 -38 66 -34 84C-14 94 14 94 34 84C38 66 20 40 28 4Z', b),
      area('M-92 16C-96 -60 -46 -88 0 -88C46 -88 96 -60 92 16C60 30 -60 30 -92 16Z', a, {
        inside: [
          patch(ell(-44, -30, 17, 15), b),
          patch(ell(14, -56, 19, 14), b),
          patch(ell(54, -14, 14, 13), b),
          patch(ell(-2, -4, 11, 9), b),
        ],
      }),
    ],
  },
  tulip: {
    name: '鬱金香',
    a: '#f0939c',
    b: LEAF,
    held: { side: true, scale: 0.86, y: -34, rotate: 12 },
    draw: (a, b) => [
      line('M0 -20C4 20 -2 60 0 98', 1.3, dark(b, 0.25)),
      group(leaf(74, b), { y: 80, rotate: -54 }),
      group(leaf(70, b), { y: 80, rotate: -128 }),
      area(
        'M-38 -78C-24 -72 -14 -62 0 -92C14 -62 24 -72 38 -78C46 -30 32 -8 0 -8C-32 -8 -46 -30 -38 -78Z',
        a,
      ),
      line('M-14 -62C-16 -40 -10 -24 0 -14M14 -62C16 -40 10 -24 0 -14', 0.55),
    ],
  },
  daisy: {
    name: '小花',
    a: '#fffaf2',
    b: LEAF,
    held: { side: true, scale: 0.86, y: -34, rotate: 12 },
    draw: (a, b) => [
      line('M0 -20C-6 20 4 60 0 98', 1.2, dark(b, 0.25)),
      group(leaf(52, b), { y: 60, rotate: -40 }),
      at(0, -48, flower(a, '#f6c75d', 50, 7)),
    ],
  },
  bouquet: {
    name: '花束',
    a: '#f0a0ac',
    b: '#fff3dc',
    draw: (a, b) => [
      ...[
        [-46, -46, -30],
        [46, -46, 30],
      ].map(([x, y, r]) => group(leaf(40, LEAF), { x, y, rotate: r! - 90 })),
      at(-34, -44, flower(a, '#fbd36b', 32)),
      at(34, -44, flower('#c9b4e6', '#fbd36b', 32)),
      at(0, -64, flower(WHITE, '#fbd36b', 34)),
      area('M-64 -24C-30 -8 30 -8 64 -24L18 92L-18 92Z', b),
      at(0, 40, tie(a, 0.6)),
    ],
  },
  cactus: {
    name: '仙人掌',
    a: LEAF,
    b: '#d8926b',
    draw: (a, b) => [
      area('M30 -14C40 -10 44 -20 44 -44C46 -64 74 -62 72 -40C70 0 54 14 30 12Z', a),
      area('M-30 0C-40 4 -46 -6 -46 -24C-48 -44 -74 -42 -72 -20C-70 18 -54 26 -30 24Z', a),
      area(
        blob([
          [0, -96],
          [30, -78],
          [36, -20],
          [34, 46],
          [-34, 46],
          [-36, -20],
          [-30, -78],
        ]),
        a,
        {
          inside: [line('M-12 -70L-12 -58M12 -50L12 -38M-12 -28L-12 -16M12 -8L12 4', 0.6, WHITE)],
        },
      ),
      at(0, -92, flower('#f6a5b4', '#fbd36b', 20)),
      area('M-52 36L52 36L42 94L-42 94Z', b),
    ],
  },
  balloon: {
    name: '氣球',
    a: '#f08d8d',
    b: WHITE,
    held: { side: true, scale: 1.2, x: 22, y: -124, rotate: 12 },
    draw: (a) => [
      line('M0 26C-14 50 14 70 0 102', 0.5),
      area(
        blob([
          [0, -98],
          [50, -78],
          [60, -34],
          [34, 6],
          [0, 24],
          [-34, 6],
          [-60, -34],
          [-50, -78],
        ]),
        a,
      ),
      area(
        poly([
          [0, 18],
          [10, 34],
          [-10, 34],
        ]),
        a,
        { w: 0.7, flat: true },
      ),
    ],
  },
  umbrella: {
    name: '雨傘',
    a: '#8ab6d9',
    b: '#a8765a',
    held: { side: true, scale: 1.4, x: 24, y: -84, rotate: 10 },
    draw: (a, b) => [
      line('M0 -90L0 70C0 98 32 98 32 74', 1.2, b),
      area(
        'M-94 -2C-90 -106 90 -106 94 -2C74 -20 48 -20 32 -2C16 -18 -16 -18 -32 -2C-48 -20 -74 -20 -94 -2Z',
        a,
      ),
      line('M0 -80C-26 -60 -34 -30 -32 -6M0 -80C26 -60 34 -30 32 -6', 0.6),
    ],
  },
  camera: {
    name: '相機',
    a: '#8c8594',
    b: '#e9dfd6',
    draw: (a, b) => [
      area(box(-30, -72, 60, 34, 8), a),
      area(box(-90, -52, 180, 120, 18), a, { inside: [patch(box(-90, -52, 180, 34, 0), b)] }),
      area(ell(0, 14, 44), b, { w: 0.9 }),
      area(ell(0, 14, 28), '#6c8aa8', { w: 0.7, inside: [patch(ell(-9, 5, 8), WHITE)] }),
    ],
  },
  onsen: {
    name: '溫泉牌',
    a: '#e8756a',
    b: WOOD,
    draw: (a, b) => [
      area(box(-10, 20, 20, 78, 4), b),
      area(box(-80, -88, 160, 116, 16), WHITE),
      line(
        'M-40 -26C-60 10 60 10 40 -26M-24 -66C-34 -54 -14 -46 -24 -34M0 -70C-10 -56 10 -46 0 -32M24 -66C14 -54 34 -46 24 -34',
        1.1,
        a,
      ),
    ],
  },
  sign: {
    name: '木牌',
    a: '#dba877',
    b: WOOD,
    held: { side: true, scale: 0.84, y: -44, rotate: 6 },
    draw: (a, b) => [
      area(box(-11, 10, 22, 90, 4), b),
      area(box(-92, -82, 184, 104, 12), a, {
        inside: [line('M-80 -50L-20 -50M20 -8L80 -8M-74 0L-50 0', 0.4, dark(a, 0.25))],
      }),
    ],
  },
  /* 節日與季節 */
  tree: {
    name: '聖誕樹',
    a: '#7fb087',
    b: GOLD,
    draw: (a, b) => [
      area(box(-14, 66, 28, 34, 4), WOOD),
      area(
        blob([
          [0, -20],
          [40, 24],
          [84, 66],
          [40, 74],
          [0, 78],
          [-40, 74],
          [-84, 66],
          [-40, 24],
        ]),
        a,
      ),
      area(
        blob([
          [0, -60],
          [32, -20],
          [66, 18],
          [32, 26],
          [0, 30],
          [-32, 26],
          [-66, 18],
          [-32, -20],
        ]),
        a,
      ),
      area(
        blob([
          [0, -92],
          [24, -56],
          [48, -26],
          [24, -18],
          [0, -16],
          [-24, -18],
          [-48, -26],
          [-24, -56],
        ]),
        a,
      ),
      ...[
        [-22, 6, '#ea6f6a'],
        [20, -8, '#fbd36b'],
        [30, 50, '#ea6f6a'],
        [-40, 54, '#8ab6d9'],
        [0, 40, '#fbd36b'],
        [-6, -34, '#f0a0ac'],
      ].map(([x, y, c]) =>
        area(ell(x as number, y as number, 9), c as string, { w: 0.45, flat: true, shade: 0.3 }),
      ),
      area(poly(starPts(24, 5, 0.5, 0, -92)), b, { w: 0.8, flat: true }),
    ],
  },
  cane: {
    name: '拐杖糖',
    a: '#e8756a',
    b: WHITE,
    held: { side: true, scale: 0.86, y: -14, rotate: 10 },
    draw: (a, b) => [
      area(
        'M-8 96C-26 96 -26 84 -26 70L-26 -44C-26 -112 70 -112 70 -44C70 -20 38 -20 38 -44C38 -68 8 -68 8 -44L8 70C8 84 8 96 -8 96Z',
        b,
        {
          inside: [
            line(
              'M-34 78L16 54M-34 40L16 16M-34 2L16 -22M-34 -40L14 -60M-10 -100L20 -62M40 -110L34 -62M80 -70L32 -48',
              1.8,
              a,
            ),
          ],
        },
      ),
    ],
  },
  stocking: {
    name: '聖誕襪',
    a: '#e8756a',
    b: WHITE,
    draw: (a, b) => [
      area('M-32 -50L40 -50L40 30C74 40 96 58 84 80C70 98 10 92 -14 78C-36 64 -32 20 -32 -50Z', a, {
        inside: [patch(ell(80, 74, 34), b), patch(ell(-28, 74, 26), b)],
      }),
      area(box(-44, -90, 96, 44, 18), b),
    ],
  },
  bell: {
    name: '鈴鐺',
    a: GOLD,
    b: '#e8756a',
    draw: (a, b) => [
      area(ell(0, 74, 16), dark(a, 0.3), { w: 0.8, flat: true }),
      area('M-80 62C-54 40 -62 -58 0 -62C62 -58 54 40 80 62C60 76 -60 76 -80 62Z', a),
      at(0, -62, tie(b, 0.86)),
    ],
  },
  pumpkin: {
    name: '南瓜',
    a: '#f0a05a',
    b: '#7f9b62',
    draw: (a, b) => pumpkin(a, b),
  },
  jack: {
    name: '南瓜燈',
    a: '#f0a05a',
    b: '#7f9b62',
    draw: (a, b) => [
      ...pumpkin(a, b),
      patch(
        poly([
          [-36, -14],
          [-20, 10],
          [-52, 10],
        ]),
        '#6b3f34',
      ),
      patch(
        poly([
          [36, -14],
          [52, 10],
          [20, 10],
        ]),
        '#6b3f34',
      ),
      patch('M-46 28C-20 38 20 38 46 28C38 66 -38 66 -46 28Z', '#6b3f34'),
      patch(box(-8, 32, 16, 14, 2), a),
    ],
  },
  moon: {
    name: '月亮',
    a: '#fbdc85',
    b: WHITE,
    draw: (a) => [
      area(
        'M26 -88C-54 -96 -98 -28 -78 32C-58 90 24 106 72 58C10 66 -32 28 -28 -20C-26 -52 -4 -76 26 -88Z',
        a,
      ),
    ],
  },
  sun: {
    name: '太陽',
    a: '#fbc55f',
    b: '#f59a4a',
    draw: (a, b) => [
      line(
        Array.from({ length: 10 }, (_, i) => {
          const t = (i * 36 * Math.PI) / 180;
          const p = (r: number) => `${Math.round(Math.cos(t) * r)} ${Math.round(Math.sin(t) * r)}`;
          return `M${p(70)}L${p(94)}`;
        }).join(''),
        1.3,
        b,
      ),
      area(ell(0, 0, 54), a),
    ],
  },
  cloud: {
    name: '雲',
    a: '#fdfbf8',
    b: WHITE,
    draw: (a) => [
      area(
        'M-70 44C-108 40 -106 -10 -68 -10C-66 -52 -12 -64 8 -32C36 -54 74 -32 66 -2C104 0 104 42 70 44C40 48 -40 48 -70 44Z',
        a,
      ),
    ],
  },
  rainbow: {
    name: '彩虹',
    a: '#f3a29a',
    b: '#fbdc85',
    draw: (a, b) => [
      area('M-98 52C-98 -80 98 -80 98 52L38 52C38 -4 -38 -4 -38 52Z', a, {
        inside: [
          patch('M-78 60C-78 -56 78 -56 78 60L30 60C30 0 -30 0 -30 60Z', b),
          patch('M-58 60C-58 -32 58 -32 58 60L30 60C30 0 -30 0 -30 60Z', '#a9cfe0'),
        ],
      }),
      ...[-68, 68].map((x) =>
        at(x, 56, [
          area('M-34 20C-52 16 -48 -8 -30 -6C-26 -26 4 -28 10 -10C30 -16 44 4 32 20Z', WHITE, {
            w: 0.8,
            shade: 0.5,
          }),
        ]),
      ),
    ],
  },
  sakura: {
    name: '櫻花',
    a: '#f8c3cd',
    b: '#e58a9b',
    draw: (a, b) => [
      ...Array.from({ length: 5 }, (_, i) =>
        group(
          [
            area('M0 -8C-40 -30 -40 -76 -12 -92L0 -78L12 -92C40 -76 40 -30 0 -8Z', a, {
              shade: 0.3,
              inside: [patch(ell(0, -10, 24, 30), b, { alpha: 0.5, soft: 6 })],
            }),
          ],
          { rotate: i * 72 },
        ),
      ),
      line(
        Array.from({ length: 5 }, (_, i) => {
          const t = ((i * 72 - 90) * Math.PI) / 180;
          return `M0 0L${Math.round(Math.cos(t) * 32)} ${Math.round(Math.sin(t) * 32)}`;
        }).join(''),
        0.5,
        dark(b, 0.2),
      ),
    ],
  },
  maple: {
    name: '楓葉',
    a: '#e98a5e',
    b: WHITE,
    draw: (a) => [
      line('M0 50L0 98', 0.9),
      area(
        poly([
          [0, -94],
          [20, -48],
          [50, -62],
          [42, -24],
          [90, -26],
          [66, 6],
          [76, 28],
          [30, 34],
          [20, 58],
          [0, 48],
          [-20, 58],
          [-30, 34],
          [-76, 28],
          [-66, 6],
          [-90, -26],
          [-42, -24],
          [-50, -62],
          [-20, -48],
        ]),
        a,
      ),
      line('M0 48L0 -40M0 34L46 -4M0 34L-46 -4', 0.5),
    ],
  },
  snowman: {
    name: '小雪人',
    a: WHITE,
    b: '#e8756a',
    draw: (a, b) => [
      line('M-52 26L-88 4M52 26L88 4', 0.9),
      area(
        sym([
          [0, -84],
          [36, -70],
          [48, -34],
          [34, 0],
          [58, 34],
          [56, 76],
          [0, 94],
        ]),
        a,
      ),
      patch(ell(-15, -40, 5), '#5b3a34'),
      patch(ell(15, -40, 5), '#5b3a34'),
      area(
        poly([
          [0, -34],
          [26, -26],
          [0, -22],
        ]),
        '#f2a05c',
        { w: 0.5, flat: true },
      ),
      area(
        blob([
          [-38, -8],
          [0, -2],
          [38, -8],
          [40, 10],
          [0, 18],
          [-40, 10],
        ]),
        b,
        { w: 0.8 },
      ),
      patch(ell(0, 40, 5), '#5b3a34'),
      patch(ell(0, 62, 5), '#5b3a34'),
    ],
  },
  dango: {
    name: '糰子',
    a: '#f6b6c0',
    b: '#b7d3a0',
    held: { side: true, scale: 0.8, y: -40, rotate: 14 },
    draw: (a, b) => [
      line('M0 30L0 104', 0.9, WOOD),
      area(ell(0, 32, 32, 30), b),
      area(ell(0, -18, 32, 30), WHITE),
      area(ell(0, -68, 32, 30), a),
    ],
  },
} satisfies Record<string, ItemSpec>;

function strawberry(c: string, k: number): Mark[] {
  return [
    group(
      [
        area(
          blob([
            [0, -56],
            [48, -54],
            [72, -14],
            [44, 50],
            [0, 84],
            [-44, 50],
            [-72, -14],
            [-48, -54],
          ]),
          c,
          {
            inside: [
              line(
                'M-34 -16L-34 -8M0 -24L0 -16M34 -16L34 -8M-18 12L-18 20M18 12L18 20M0 44L0 52',
                0.7 * Math.sqrt(k),
                '#ffe9a6',
              ),
            ],
          },
        ),
        area(
          poly([
            [0, -92],
            [12, -66],
            [44, -76],
            [32, -52],
            [54, -36],
            [20, -42],
            [0, -24],
            [-20, -42],
            [-54, -36],
            [-32, -52],
            [-44, -76],
            [-12, -66],
          ]),
          LEAF,
          { w: 0.8, flat: true },
        ),
      ],
      { scale: k },
    ),
  ];
}
function pumpkin(a: string, b: string): Mark[] {
  return [
    area('M-10 -50C-12 -76 -4 -86 8 -92L22 -82C12 -74 12 -64 14 -50Z', b, { w: 0.9 }),
    area(ell(-50, 14, 44, 60), a),
    area(ell(50, 14, 44, 60), a),
    area(ell(0, 14, 46, 66), a),
  ];
}
function starSoft(r: number): string {
  const p = starPts(r, 5, 0.58);
  const mid = (i: number, j: number, t: number) => {
    const [a, b] = [p[i % 10]!, p[j % 10]!];
    return `${Math.round(a[0] + (b[0] - a[0]) * t)} ${Math.round(a[1] + (b[1] - a[1]) * t)}`;
  };
  let d = `M${mid(0, 9, 0.3)}`;
  for (let i = 0; i < 10; i += 2) {
    d += `Q${Math.round(p[i]![0])} ${Math.round(p[i]![1])} ${mid(i, i + 1, 0.3)}L${mid(i + 1, i, 0.12)}`;
    d += `Q${Math.round(p[i + 1]![0])} ${Math.round(p[i + 1]![1])} ${mid(i + 1, i + 2, 0.12)}L${mid(i + 2, i + 1, 0.3)}`;
  }
  return `${d}Z`;
}

export { starSoft };
export type ItemId = keyof typeof ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const itemSpec = (id: ItemId): ItemSpec => ITEMS[id];
export const drawItem = (id: ItemId, a: string, b: string): Mark[] => itemSpec(id).draw(a, b);
