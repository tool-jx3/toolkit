/**
 * 側面的配件（規格 3.8）。沒有列在這裡的照預設：帽子直接用正面的樣子（圓的帽子從旁邊看差不多），臉上、脖子、腰的繞著身體轉過去，
 * 掛在旁邊的包包與刀劍整個面向畫面。
 */
import type { Shape } from '@/core/vector';
import { circle, mix } from '@/core/vector/kit';
import { at, cloth, dark, fold, INK, light, oval, type Pen, seam } from '../body';

/** 繞著頭轉過去的帽子 */
export const HAT_WRAP = new Set([
  'knight-helm',
  'tiara',
  'hairpin',
  'bandana',
  'goggles-up',
  'hood-up',
]);
type Draw = (k: Pen) => Shape[];
export const SIDE_HAT: Readonly<Record<string, Draw>> = {
  flatcap: (k) => [
    cloth('M-52 30C-66 2 -36 -26 6 -26C46 -26 70 0 58 34Q6 16 -52 30Z', k.c),
    cloth('M-48 20Q-80 24 -84 38Q-60 44 -34 32Z', k.c2),
    fold('M6 -26Q-8 0 -14 22M6 -26Q24 0 24 24', k.c),
    circle(6, -26, 4, { fill: k.c2, stroke: INK, width: 1.6 }),
  ],
  cap: (k) => [
    cloth('M-50 28C-54 -16 -28 -28 2 -28C36 -28 60 -10 58 40Q4 18 -50 28Z', k.c),
    cloth('M-46 14Q-86 18 -98 36Q-70 36 -42 32Z', dark(k.c, 0.12)),
    fold('M2 -28Q-10 -4 -12 20M2 -28Q26 -6 26 26', k.c, 0.5),
    cloth('M-49 -4Q-42 -14 -34 -16Q-32 -2 -38 6L-50 8Z', k.c2, { width: 1.4 }),
  ],
  'military-cap': (k) => [
    cloth('M-66 -4C-58 -40 54 -30 66 6Q44 22 52 30L-48 26Q-46 12 -66 -4Z', k.c),
    cloth('M-49 12Q0 6 52 16V32Q0 22 -49 28Z', dark(k.c, 0.3)),
    cloth('M-48 24Q-76 30 -80 46Q-58 48 -30 32Z', '#24232a'),
    circle(-52, -8, 5, { fill: k.c2, stroke: INK, width: 1.6 }),
    seam('M-48 24Q-30 26 -6 27', k.c2, 2.6),
  ],
  'nurse-cap': (k) => [cloth('M-34 4L-40 -26Q-4 -36 26 -22L30 8Q0 -4 -34 4Z', k.c)],
  hardhat: (k) => [
    cloth('M-54 26C-58 -22 -30 -38 2 -38C34 -38 62 -22 58 28Q2 12 -54 26Z', k.c),
    cloth('M-54 14Q-78 22 -82 36Q-30 24 60 34V24Q0 10 -54 14Z', k.c),
    fold('M-40 -16Q0 -50 46 -12', k.c, 0.6, 5),
  ],
  headband: (k) => [seam('M-2 82Q-14 20 -6 -10', INK, 13), seam('M-2 82Q-14 20 -6 -10', k.c, 8.5)],
  'maid-band': (k) => [
    cloth('M-2 44Q-26 0 -14 -32Q-4 -42 6 -30Q12 0 8 42Z', k.c),
    seam('M6 42Q-6 0 2 -14', '#2c2a31', 3),
  ],
  headphones: (k) => [
    seam('M4 66Q-10 0 0 -20', INK, 12),
    seam('M4 66Q-10 0 0 -20', k.c, 7.5),
    cloth(oval(4, 86, 20, 24), k.c),
    cloth(oval(4, 86, 11, 14), k.c2),
  ],
  'flower-crown': (k) => [
    seam('M-50 32Q0 4 54 38', '#5f8a55', 7),
    ...[-46, -24, 2, 28, 50].flatMap((x, i) => {
      const y = 18 + Math.abs(x - 2) * 0.32;
      return [cloth(oval(x, y, 10, 9), i % 2 ? k.c2 : k.c), circle(x, y, 3, { fill: '#fff6d8' })];
    }),
  ],
  circlet: (k) => [seam('M-54 54Q0 66 56 60', k.c, 3.4), cloth('M-56 48l5 8l-3 10l-6 -8Z', k.c2)],
  hachimaki: (k) => [
    cloth('M52 60L78 112L66 118L46 70ZM52 60L92 98L84 108L46 70Z', k.c),
    cloth('M-54 46Q0 60 56 56V70Q0 74 -55 60Z', k.c),
  ],
  veil: (k) => [
    {
      type: 'group',
      opacity: 0.78,
      items: [
        cloth(
          'M-12 -13C32 -18 60 10 62 60C78 160 100 320 106 470Q60 492 18 480C-6 320 6 160 -8 70Q-16 20 -12 -13Z',
          k.c,
        ),
        fold('M22 60Q36 260 48 480M42 50Q62 260 80 478', k.c, 0.4),
      ],
    },
    seam('M-10 60Q-20 10 -10 -14', k.c2, 7),
  ],
  'nun-veil': (k) => [
    cloth(
      'M-40 26C-34 -22 60 -34 62 50C68 130 84 200 88 262Q36 286 -24 262C-28 210 -4 160 -12 118C-20 84 -26 60 -40 26Z',
      k.c,
    ),
    fold('M20 40Q40 160 44 274', k.c, 0.5),
    cloth('M-52 52C-52 24 -40 4 -22 0L-10 12C-28 22 -32 42 -28 80L-38 78Q-46 62 -52 52Z', k.c2),
  ],
  ribbon: (k) => [
    cloth('M-10 -12C-24 -44 26 -52 30 -26C32 0 4 6 -8 -6Z', k.c),
    fold('M-4 -14Q10 -30 24 -26', k.c),
    cloth(oval(-10, -10, 7, 8), dark(k.c, 0.12)),
  ],
  'flower-pin': (k) => [
    ...[0, 72, 144, 216, 288].map((r) =>
      at(0, 34, [cloth('M0 0C-14 -8 -12 -24 0 -25C12 -24 14 -8 0 0Z', k.c)], { rotate: r }),
    ),
    circle(0, 34, 5, { fill: k.c2, stroke: INK, width: 1.5 }),
  ],
};
/** 背在後面的東西：身體後面，所以從背的線往右長 */
const slung = (x: number, y: number, rotate: number, items: readonly Shape[]): Shape =>
  at(x, y, items, { rotate });
export const SIDE_BACK: Readonly<Record<string, Draw>> = {
  backpack: (k) => [
    cloth('M14 200Q60 184 82 214Q96 290 88 372Q50 388 18 374Z', k.c),
    cloth('M52 292Q104 288 104 312V356Q98 372 54 366Z', light(k.c, 0.1)),
    cloth('M14 200Q60 184 82 214L86 250Q50 262 16 246Z', dark(k.c, 0.1)),
    seam('M20 198Q34 176 48 194', k.c2, 6),
  ],
  bedroll: (k) => [
    cloth('M14 206H76L88 366Q50 382 18 368Z', k.c),
    cloth(oval(52, 186, 30, 28), k.c2),
    fold('M52 186m-14 0a14 13 0 1 1 14 13M52 186m-5 0a5 5 0 1 1 6 5', k.c2, 0.7),
  ],
  'greatsword-back': (k) => [
    slung(52, 300, 12, [
      cloth('M-7 -197H7L6 244L0 263L-6 244Z', k.c),
      cloth('M-12 -207H12V-193H-12Z', k.c2),
      cloth('M-6 -269H6V-205H-6Z', '#3a2a22'),
      circle(0, -275, 9, { fill: k.c2, stroke: INK, width: 2 }),
    ]),
  ],
  'katana-back': (k) => [
    slung(48, 300, 14, [
      cloth('M-6 -160Q10 20 -4 214L-14 212Q-4 20 -18 -160Z', k.c),
      cloth(oval(-12, -162, 11, 5), k.c2),
      cloth('M-19 -240L-7 -241L-6 -166H-18Z', '#7c2f38'),
    ]),
  ],
  quiver: (k) => [
    slung(52, 270, 16, [
      ...[-10, -2, 8].flatMap((a, i) => [
        seam(`M${a} -80V-140`, '#a98a5c', 3),
        cloth(
          `M${a} -156L${a + 7} -146V-126L${a} -134L${a - 7} -126V-146Z`,
          i % 2 ? '#c94a4f' : k.c2,
        ),
      ]),
      cloth('M-17 -92H17L13 96Q0 106 -13 96Z', k.c),
      cloth('M-18 -92H18V-76H-18Z', dark(k.c, 0.2)),
    ]),
  ],
  'staff-back': (k) => [
    slung(50, 300, 10, [
      seam('M0 -230V330', INK, 14),
      seam('M0 -230V330', k.c, 9),
      cloth('M-14 -240C-20 -290 -4 -306 0 -300C12 -306 20 -286 14 -240Q0 -222 -14 -240Z', k.c),
      circle(0, -262, 15, { fill: k.c2, stroke: INK, width: 2.6 }),
    ]),
  ],
  'guitar-case': (k) => [
    slung(56, 330, 6, [
      cloth(
        'M-9 -230H9L12 -70Q24 -40 24 20Q24 104 14 114H-12Q-22 100 -22 20Q-22 -40 -12 -70Z',
        k.c,
      ),
      fold('M0 -224V112', k.c, 0.6),
    ]),
  ],
};
/** 其他要另外畫的（畫在最上面） */
export const SIDE_OVER: Readonly<Record<string, Draw>> = {
  camera: (k) => [
    cloth('M-66 292H-40V332H-66Z', k.c),
    cloth('M-67 290H-39V301H-67Z', k.c2),
    cloth('M-84 304H-66V326H-84Z', mix(k.c, '#6f8fae', 0.3)),
  ],
  'red-cape-scarf': (k) => [
    cloth('M10 178C50 184 80 236 142 290L112 320C76 276 44 236 4 206Z', k.c),
    cloth('M-32 158Q0 172 34 154L36 184Q0 208 -36 188Z', k.c),
    fold('M-32 174Q0 190 34 168', k.c),
  ],
  'id-badge': (k) => [cloth('M-47 298H-36V342H-47Z', k.c2), seam('M-42 298L-14 184', k.c, 4)],
  bowtie: (k) => [
    cloth('M-20 184L-31 176V208L-20 200Z', k.c),
    cloth('M-24 186H-16V199H-24Z', dark(k.c, 0.1)),
  ],
  'neck-ribbon': (k) => [
    cloth('M-20 196C-32 178 -46 184 -42 200C-40 212 -28 210 -20 202Z', k.c),
    cloth('M-24 200L-42 250L-31 253L-18 206Z', k.c),
  ],
  cravat: (k) => [cloth('M-14 172Q-30 178 -32 196Q-44 214 -38 240L-22 236Q-20 200 -10 190Z', k.c)],
};
