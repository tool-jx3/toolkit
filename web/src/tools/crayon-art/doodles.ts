/** 散在四周的小塗鴉：單色、平塗，沒有外框。中心 (0, 0)、半徑約 50 */
import { blob, curve, ell, group, heart, line, type Mark, patch, poly, starPts } from './marks';

type Doodle = readonly [name: string, draw: (c: string) => Mark[]];
const spokes = (n: number, r0: number, r1: number, turn = -90): string =>
  Array.from({ length: n }, (_, i) => {
    const t = ((turn + (i * 360) / n) * Math.PI) / 180;
    const p = (r: number) => `${Math.round(Math.cos(t) * r)} ${Math.round(Math.sin(t) * r)}`;
    return `M${p(r0)}L${p(r1)}`;
  }).join('');
const round = (r: number) => ell(0, 0, r);
/** 放在 (x, y)、縮小成 scale 倍 */
const at = (x: number, y: number, items: readonly Mark[], scale = 1): Mark =>
  group(items, { x, y, scale });

export const DOODLES = {
  star: [
    '星星',
    (c) => [patch(poly(starPts(50, 5, 0.5)), c), line(`${poly(starPts(44, 5, 0.5))}`, 1.1, c)],
  ],
  starLine: ['空心星星', (c) => [line(poly(starPts(46, 5, 0.52)), 1.1, c)]],
  twinkle: [
    '閃光',
    (c) => [
      patch('M0 -52C6 -12 12 -6 52 0C12 6 6 12 0 52C-6 12 -12 6 -52 0C-12 -6 -6 -12 0 -52Z', c),
    ],
  ],
  twinkles: [
    '三個閃光',
    (c) => [
      at(
        -8,
        8,
        [patch('M0 -52C6 -12 12 -6 52 0C12 6 6 12 0 52C-6 12 -12 6 -52 0C-12 -6 -6 -12 0 -52Z', c)],
        0.74,
      ),
      at(
        34,
        -32,
        [patch('M0 -52C6 -12 12 -6 52 0C12 6 6 12 0 52C-6 12 -12 6 -52 0C-12 -6 -6 -12 0 -52Z', c)],
        0.36,
      ),
      at(-40, -34, [patch(round(7), c)]),
    ],
  ],
  snow: [
    '雪花',
    (c) => [
      line(spokes(6, 0, 44), 1, c),
      ...Array.from({ length: 6 }, (_, i) => {
        const t = ((i * 60 - 90) * Math.PI) / 180;
        return patch(ell(Math.cos(t) * 47, Math.sin(t) * 47, 7), c);
      }),
    ],
  ],
  snowFine: [
    '細雪花',
    (c) => [
      line(`${spokes(6, 0, 50)}`, 0.8, c),
      ...Array.from({ length: 6 }, (_, i) =>
        group([line('M-13 -40L0 -28L13 -40', 0.75, c)], { rotate: i * 60 }),
      ),
    ],
  ],
  dot: ['圓點', (c) => [patch(round(24), c)]],
  dots: [
    '小圓點',
    (c) => [patch(ell(-26, 12, 12), c), patch(ell(12, -24, 9), c), patch(ell(28, 22, 7), c)],
  ],
  ring: ['圓圈', (c) => [line(round(30), 1.1, c)]],
  heart: ['愛心', (c) => [patch(heart(44), c)]],
  heartLine: ['空心愛心', (c) => [line(heart(42), 1.1, c)]],
  hearts: [
    '兩顆愛心',
    (c) => [at(-14, 10, [patch(heart(34), c)]), at(32, -26, [patch(heart(18), c)])],
  ],
  bolt: [
    '閃電',
    (c) => [
      patch(
        poly([
          [18, -52],
          [-30, 6],
          [-4, 8],
          [-18, 52],
          [32, -12],
          [6, -12],
        ]),
        c,
      ),
    ],
  ],
  note: [
    '音符',
    (c) => [patch(ell(-14, 34, 18, 14), c), line('M2 34L2 -44C12 -26 34 -28 30 -4', 1.1, c)],
  ],
  notes: [
    '連音',
    (c) => [
      patch(ell(-28, 34, 16, 12), c),
      patch(ell(26, 24, 16, 12), c),
      line('M-14 34L-14 -36L40 -46L40 24', 1.1, c),
      line('M-14 -24L40 -34', 1.3, c),
    ],
  ],
  flower: [
    '小花',
    (c) =>
      Array.from({ length: 5 }, (_, i) =>
        group([patch(ell(0, -27, 16, 20), c)], { rotate: i * 72 }),
      ),
  ],
  sakura: ['花瓣', (c) => [patch('M0 46C-44 14 -34 -38 -8 -48L0 -34L8 -48C34 -38 44 14 0 46Z', c)]],
  clover: [
    '幸運草',
    (c) => [
      ...[0, 90, 180, 270].map((r) => group([patch(heart(21, 0, -23), c)], { rotate: r + 45 })),
      line('M0 6C4 26 14 40 26 50', 0.9, c),
    ],
  ],
  leaf: [
    '葉子',
    (c) => [
      patch(
        blob([
          [-40, 34],
          [-30, -14],
          [40, -40],
          [22, 26],
        ]),
        c,
      ),
      line('M-52 48L-36 30', 0.9, c),
    ],
  ],
  moon: [
    '月亮',
    (c) => [
      patch(
        'M12 -48C-34 -48 -58 -8 -42 26C-26 56 18 58 42 28C8 34 -18 12 -14 -14C-12 -30 0 -42 12 -48Z',
        c,
      ),
    ],
  ],
  cloud: [
    '雲',
    (c) => [
      patch(
        'M-38 26C-62 24 -58 -8 -36 -6C-34 -32 0 -36 10 -16C30 -28 48 -12 42 4C62 6 58 28 40 28Z',
        c,
      ),
    ],
  ],
  drop: [
    '水滴',
    (c) => [patch('M0 -50C10 -20 32 0 30 20C28 52 -28 52 -30 20C-32 0 -10 -20 0 -50Z', c)],
  ],
  sweat: [
    '冒汗',
    (c) => [
      group([patch('M0 -30C6 -12 18 0 18 12C16 30 -16 30 -18 12C-18 0 -6 -12 0 -30Z', c)], {
        x: -22,
        y: 6,
        rotate: -24,
      }),
      group([patch('M0 -30C6 -12 18 0 18 12C16 30 -16 30 -18 12C-18 0 -6 -12 0 -30Z', c)], {
        x: 22,
        y: -14,
        rotate: 24,
        scale: 0.8,
      }),
    ],
  ],
  anger: [
    '生氣',
    (c) => [
      line(
        'M-14 -42C-10 -18 -18 -10 -42 -14M14 -42C10 -18 18 -10 42 -14M-14 42C-10 18 -18 10 -42 14M14 42C10 18 18 10 42 14',
        1.3,
        c,
      ),
    ],
  ],
  bang: [
    '驚嘆號',
    (c) => [patch('M-12 -50C-4 -56 6 -56 14 -50L7 14L-6 14Z', c), patch(ell(0, 36, 10), c)],
  ],
  ask: [
    '問號',
    (c) => [line('M-24 -24C-22 -56 28 -54 26 -22C24 0 0 -2 0 18', 1.5, c), patch(ell(0, 40, 9), c)],
  ],
  zzz: [
    '想睡',
    (c) => [
      line('M-46 16L-14 16L-46 48L-12 48', 1, c),
      line('M-6 -14L18 -14L-6 12L20 12', 0.9, c),
      line('M22 -46L40 -46L22 -26L42 -26', 0.8, c),
    ],
  ],
  spark: ['放射線', (c) => [line(spokes(8, 24, 48, -90), 1.1, c)]],
  lines: ['注意線', (c) => [line('M-34 20L-14 -34M4 14L10 -44M42 26L36 -26', 1.2, c)]],
  spiral: [
    '漩渦',
    (c) => [
      line(
        'M2 2C12 -8 22 6 10 16C-10 30 -32 8 -20 -14C-4 -42 42 -30 42 6C42 42 -2 56 -28 42',
        1.1,
        c,
      ),
    ],
  ],
  wave: [
    '波浪線',
    (c) => [line('M-50 6C-40 -14 -28 -14 -18 6C-8 24 4 24 14 6C24 -14 36 -14 48 6', 1.2, c)],
  ],
  cross: ['叉叉', (c) => [line('M-24 -24L24 24M24 -24L-24 24', 1.3, c)]],
  plus: ['加號', (c) => [line('M0 -28L0 28M-28 0L28 0', 1.3, c)]],
  triangle: [
    '三角',
    (c) => [
      line(
        poly([
          [0, -34],
          [36, 28],
          [-36, 28],
        ]),
        1.1,
        c,
      ),
    ],
  ],
  d20: [
    '骰子',
    (c) => [
      line(
        poly([
          [0, -50],
          [43, -25],
          [43, 25],
          [0, 50],
          [-43, 25],
          [-43, -25],
        ]),
        1,
        c,
      ),
      line(
        `${poly([
          [0, -26],
          [25, 17],
          [-25, 17],
        ])}M0 -50L0 -26M43 -25L0 -26L-43 -25M43 -25L25 17L43 25M-43 -25L-25 17L-43 25M25 17L0 50L-25 17`,
        0.7,
        c,
      ),
    ],
  ],
  crown: ['王冠', (c) => [patch('M-40 32L-48 -24L-20 0L0 -38L20 0L48 -24L40 32Z', c)]],
  paw: [
    '腳印',
    (c) => [
      patch(
        blob([
          [0, -4],
          [24, 14],
          [26, 38],
          [0, 34],
          [-26, 38],
          [-24, 14],
        ]),
        c,
      ),
      ...[
        [-34, -4],
        [-14, -28],
        [14, -28],
        [34, -4],
      ].map(([x, y]) => patch(ell(x!, y!, 10, 13), c)),
    ],
  ],
  bubble: [
    '空白對話框',
    (c) => [
      patch('M-46 -8C-46 -46 46 -46 46 -8C46 20 14 28 -6 26L-24 46L-24 22C-38 16 -46 6 -46 -8Z', c),
    ],
  ],
  arrow: ['箭頭', (c) => [line('M-46 20C-20 -20 14 -26 40 -12M20 -32L42 -10L14 6', 1.2, c)]],
  candy: [
    '糖果',
    (c) => [
      patch(ell(0, 0, 22), c),
      patch(
        poly([
          [18, 0],
          [50, -20],
          [46, 20],
        ]),
        c,
      ),
      patch(
        poly([
          [-18, 0],
          [-50, 20],
          [-46, -20],
        ]),
        c,
      ),
    ],
  ],
  bat: [
    '蝙蝠',
    (c) => [
      patch(
        'M-54 -14C-34 -28 -18 -22 -10 -10L-8 -26L0 -18L8 -26L10 -10C18 -22 34 -28 54 -14C42 -8 38 4 38 14C28 6 18 8 12 18C8 12 4 14 0 26C-4 14 -8 12 -12 18C-18 8 -28 6 -38 14C-38 4 -42 -8 -54 -14Z',
        c,
      ),
    ],
  ],
  confetti: [
    '紙片',
    (c) => [
      group([patch('M-9 -5L9 -5L9 5L-9 5Z', c)], { x: -30, y: -20, rotate: 30 }),
      group([patch('M-9 -5L9 -5L9 5L-9 5Z', c)], { x: 24, y: -30, rotate: -20 }),
      group([patch('M-9 -5L9 -5L9 5L-9 5Z', c)], { x: 32, y: 24, rotate: 50 }),
      group([patch('M-9 -5L9 -5L9 5L-9 5Z', c)], { x: -20, y: 28, rotate: -40 }),
      patch(ell(0, 0, 6), c),
    ],
  ],
  scribble: [
    '亂畫一團',
    (c) => [
      line(
        curve([
          [-44, 8],
          [-30, -30],
          [-14, 26],
          [2, -34],
          [14, 28],
          [28, -26],
          [44, 10],
        ]),
        1.1,
        c,
      ),
    ],
  ],
} satisfies Record<string, Doodle>;
export type DoodleId = keyof typeof DOODLES;
export const DOODLE_IDS = Object.keys(DOODLES) as DoodleId[];
export const drawDoodle = (id: DoodleId, color: string): Mark[] => DOODLES[id][1](color);
