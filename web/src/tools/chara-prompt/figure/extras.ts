/** 配件：頭上、臉上、脖子、手、腰、背著與拿著的（規格 3.5）。`z` 是疊在哪一層。純資料。 */
import type { Shape } from '@/core/vector';
import { circle, line, mix, num, path, rect } from '@/core/vector/kit';
import {
  armOf,
  armT,
  at,
  band,
  cloth,
  dark,
  fillOnly,
  fold,
  half,
  INK,
  light,
  oval,
  type Pen,
  pair,
  ribbon,
  seam,
  Y,
} from './body';
import { button, fur } from './sew';

export const EXTRA_GROUPS = ['head', 'face', 'neck', 'hand', 'waist', 'carry'] as const;
export type ExtraGroup = (typeof EXTRA_GROUPS)[number];
/** inner＝外套下面；outer＝外套上面；face＝瀏海下面；head＝頭髮上面；hand＝袖子上面；back＝身體後面（背面時在最上面） */
export type Z = 'inner' | 'outer' | 'face' | 'head' | 'hand' | 'back';
export interface Extra {
  id: string;
  group: ExtraGroup;
  zh: string;
  en: string;
  c: string;
  c2: string;
  z: Z;
  draw: (k: Pen) => Shape[];
}
const GOLD = '#d3a84a';
const x =
  (group: ExtraGroup, z: Z) =>
  (
    id: string,
    zh: string,
    en: string,
    c: string,
    c2: string,
    draw: (k: Pen) => Shape[],
  ): Extra => ({ id, group, zh, en, c, c2, z, draw });

/* ---------- 頭上 ---------- */
const hat = x('head', 'head');
const brim = (y: number, w: number, h: number): string => oval(0, y, w, h);
const HATS: Extra[] = [
  hat('fedora', '紳士帽', 'fedora hat', '#5a4a3f', '#2f2622', (k) => [
    cloth(`M-92 26C-70 10 70 10 92 26C80 44 -80 44 -92 26Z`, k.c),
    cloth('M-49 26C-52 -14 -44 -42 -26 -44Q0 -34 26 -44C44 -42 52 -14 49 26Q0 40 -49 26Z', k.c),
    cloth('M-50 12Q0 27 50 12L49 27Q0 41 -49 27Z', k.c2),
    fold('M0 -36V-14', k.c, 0.6),
  ]),
  hat('tophat', '高禮帽', 'top hat', '#2a282e', '#7c2f38', (k) => [
    cloth(brim(24, 78, 13), k.c),
    cloth('M-46 22L-52 -78Q0 -90 52 -78L46 22Q0 35 -46 22Z', k.c),
    cloth('M-47 4Q0 17 47 4L46 22Q0 35 -46 22Z', k.c2),
  ]),
  hat('flatcap', '報童帽', 'newsboy flat cap', '#7d6a50', '#6a5941', (k) => [
    cloth('M-60 32C-72 -6 -36 -26 2 -26C44 -26 72 -4 58 32Q0 14 -60 32Z', k.c),
    ...(k.rear ? [] : [cloth('M-46 26Q0 10 46 26Q40 46 0 44Q-40 46 -46 26Z', k.c2)]),
    fold('M2 -26Q-8 0 -12 18M2 -26Q18 0 22 18', k.c),
    circle(2, -26, 4, { fill: k.c2, stroke: INK, width: 1.6 }),
  ]),
  hat('beret', '貝雷帽', 'beret', '#8e3038', '#8e3038', (k) => [
    cloth('M-50 26C-84 8 -50 -36 8 -34C60 -32 76 -4 50 26Q0 10 -50 26Z', k.c),
    fold('M-46 20Q0 4 46 20', k.c, 0.6),
    seam('M8 -34l3 -10', INK, 5),
  ]),
  hat('cap', '棒球帽', 'baseball cap', '#33507c', '#ffffff', (k) => [
    cloth('M-51 30C-56 -16 -30 -28 0 -28C30 -28 56 -16 51 30Q0 14 -51 30Z', k.c),
    fold('M0 -28V18M-22 -24Q-34 -2 -34 22M22 -24Q34 -2 34 22', k.c, 0.5),
    ...(k.rear
      ? [cloth('M-18 24Q0 -2 18 24Q0 18 -18 24Z', dark(k.c, 0.5))]
      : [
          cloth('M-48 24Q0 6 48 24Q56 44 34 44Q0 34 -34 44Q-56 44 -48 24Z', dark(k.c, 0.12)),
          fillOnly('M-9 -12H9V4H-9Z', k.c2),
        ]),
  ]),
  hat('beanie', '毛線帽', 'knit beanie', '#c0683f', '#a65532', (k) => [
    cloth('M-52 34C-58 -22 -30 -36 0 -36C30 -36 58 -22 52 34Q0 22 -52 34Z', k.c),
    fold('M-30 -26V16M-15 -34V14M0 -36V14M15 -34V14M30 -26V16', k.c, 0.5),
    cloth('M-55 14Q0 0 55 14V38Q0 26 -55 38Z', k.c2),
    ...fur([0, -40], 11, 11, k.c2),
  ]),
  hat('bucket', '漁夫帽', 'bucket hat', '#b9ac8c', '#b9ac8c', (k) => [
    cloth('M-46 14L-40 -28Q0 -38 40 -28L46 14L68 40Q0 24 -68 40Z', k.c),
    fold('M-46 14Q0 2 46 14M-58 28Q0 12 58 28', k.c, 0.6),
  ]),
  hat('straw', '草帽', 'straw hat', '#e2c583', '#8c3b3b', (k) => [
    cloth(brim(22, 98, 17), k.c),
    cloth('M-47 20C-50 -22 -28 -36 0 -36C28 -36 50 -22 47 20Q0 33 -47 20Z', k.c),
    cloth('M-48 4Q0 17 48 4L47 20Q0 33 -47 20Z', k.c2),
    fold('M-82 24Q0 42 82 24M-40 -14Q0 -4 40 -14', k.c, 0.5),
  ]),
  hat('witch', '巫師帽', 'wide-brimmed pointed wizard hat', '#35304f', GOLD, (k) => [
    cloth('M-112 32C-70 6 70 6 112 32C76 50 -76 50 -112 32Z', k.c),
    cloth(
      'M-50 24C-42 -30 -22 -80 10 -110C28 -126 58 -122 66 -104C44 -108 34 -92 38 -62C44 -30 50 0 50 24Q0 40 -50 24Z',
      k.c,
    ),
    cloth('M-49 6Q0 22 49 6L50 24Q0 40 -50 24Z', k.c2),
    fold('M-6 -72Q12 -66 30 -76M-26 -34Q6 -24 36 -40', k.c, 0.5),
  ]),
  hat('military-cap', '軍帽', 'peaked military cap', '#3a4450', GOLD, (k) => [
    cloth('M-66 2C-60 -34 60 -34 66 2Q40 20 48 26H-48Q-40 20 -66 2Z', k.c),
    cloth('M-49 12Q0 2 49 12V28Q0 18 -49 28Z', dark(k.c, 0.3)),
    ...(k.rear
      ? []
      : [
          cloth('M-44 26Q0 14 44 26Q34 42 0 41Q-34 42 -44 26Z', '#24232a'),
          circle(0, -4, 7, { fill: k.c2, stroke: INK, width: 1.6 }),
          seam('M-44 24Q0 13 44 24', k.c2, 2.6),
        ]),
  ]),
  hat('nurse-cap', '護士帽', 'vintage nurse cap', '#ffffff', '#c94a4f', (k) => [
    cloth('M-40 8L-46 -24Q0 -40 46 -24L40 8Q0 -6 -40 8Z', k.c),
    ...(k.rear ? [] : [fillOnly('M-4 -28H4V-22H10V-14H4V-8H-4V-14H-10V-22H-4Z', k.c2)]),
  ]),
  hat('hardhat', '工地安全帽', 'construction hard hat', '#f0c03a', '#f0c03a', (k) => [
    cloth('M-56 26C-60 -22 -30 -38 0 -38C30 -38 60 -22 56 26Q0 10 -56 26Z', k.c),
    cloth('M-9 -39Q0 -43 9 -39V14H-9Z', light(k.c, 0.2)),
    cloth('M-64 26Q0 6 64 26Q58 36 48 34Q0 20 -48 34Q-58 36 -64 26Z', k.c),
  ]),
  hat('knight-helm', '鋼盔', 'open-faced steel helmet', '#aeb6c2', GOLD, (k) => [
    cloth(
      k.rear
        ? 'M-54 118C-64 10 -36 -22 0 -22C36 -22 64 10 54 118Q0 136 -54 118Z'
        : 'M-54 118C-64 10 -36 -22 0 -22C36 -22 64 10 54 118L38 124C44 88 44 60 34 44Q0 30 -34 44C-44 60 -44 88 -38 124Z',
      k.c,
    ),
    ...(k.rear ? [] : [cloth('M-5 34H5L4 84L0 92L-4 84Z', k.c)]),
    cloth('M-6 -23Q0 -26 6 -23V36H-6Z', k.c2),
  ]),
  hat('crown', '皇冠', 'crown', GOLD, '#b8323c', (k) => [
    cloth('M-40 14L-48 -26L-24 -8L0 -38L24 -8L48 -26L40 14Q0 24 -40 14Z', k.c),
    circle(0, 4, 6, { fill: k.c2, stroke: INK, width: 1.6 }),
    ...pair([
      circle(24, 4, 4, { fill: k.c2, stroke: INK, width: 1.4 }),
      circle(48, -28, 4, { fill: k.c, stroke: INK, width: 1.4 }),
    ]),
  ]),
  hat('tiara', '頭冠', 'delicate tiara', '#dfe5ee', '#6fb1d8', (k) =>
    k.rear
      ? []
      : [
          seam('M-42 32Q0 8 42 32', INK, 6),
          seam('M-42 32Q0 8 42 32', k.c, 3),
          cloth('M-20 20Q-12 2 0 -6Q12 2 20 20Q0 12 -20 20Z', k.c),
          circle(0, 10, 4.4, { fill: k.c2, stroke: INK, width: 1.4 }),
        ],
  ),
  hat('circlet', '額飾', 'thin forehead circlet with a gem', GOLD, '#5fb3a3', (k) => [
    seam(k.rear ? 'M-51 58Q0 70 51 58' : 'M-47 52Q0 64 47 52', k.c, 3.4),
    ...(k.rear ? [] : [cloth('M0 52L6 61L0 72L-6 61Z', k.c2)]),
  ]),
  hat('flower-crown', '花冠', 'flower crown', '#e79aa5', '#f3dc8c', (k) => [
    seam('M-50 38Q0 6 50 38', '#5f8a55', 7),
    ...[
      [-44, 34],
      [-24, 19],
      [0, 13],
      [24, 19],
      [44, 34],
    ].flatMap(([a, b], i) => [
      ...fur([a!, b!], 7, 7, i % 2 ? k.c2 : k.c),
      circle(a!, b!, 3, { fill: '#fff6d8' }),
    ]),
  ]),
  hat('hairpin', '髮夾', 'simple hair clip', '#e0b04a', '#e0b04a', (k) =>
    k.rear
      ? []
      : [cloth('M24 40L44 52L41 58L21 46Z', k.c), cloth('M27 30L46 42L43 48L24 36Z', k.c)],
  ),
  hat('flower-pin', '花朵髮飾', 'large flower hair ornament', '#d8606e', '#f3dc8c', (k) => {
    const s = k.rear ? -1 : 1;
    return [
      ...[0, 72, 144, 216, 288].map((r) =>
        at(44 * s, 26, [cloth('M0 0C-14 -8 -12 -24 0 -25C12 -24 14 -8 0 0Z', k.c)], { rotate: r }),
      ),
      circle(44 * s, 26, 5, { fill: k.c2, stroke: INK, width: 1.5 }),
    ];
  }),
  hat('ribbon', '蝴蝶結髮飾', 'big hair ribbon', '#c4404c', '#c4404c', (k) => [
    ...pair([
      cloth('M3 -12C18 -44 56 -46 58 -20C60 6 22 8 3 -8Z', k.c),
      fold('M10 -14Q30 -22 46 -20', k.c),
    ]),
    cloth(oval(0, -11, 8, 9), dark(k.c, 0.12)),
  ]),
  hat('headband', '髮箍', 'headband', '#2c2a31', '#2c2a31', (k) => [
    seam(k.rear ? 'M-54 44Q0 -34 54 44' : 'M-52 44Q-40 -4 0 -7Q40 -4 52 44', INK, 13),
    seam(k.rear ? 'M-54 44Q0 -34 54 44' : 'M-52 44Q-40 -4 0 -7Q40 -4 52 44', k.c, 8.5),
  ]),
  hat('maid-band', '女僕頭飾', 'frilled maid headdress', '#ffffff', '#ffffff', (k) => {
    let d = 'M-46 26Q-36 -10 0 -13Q36 -10 46 26';
    for (const [a, b] of [
      [54, 8],
      [46, -12],
      [28, -28],
      [0, -34],
      [-28, -28],
      [-46, -12],
      [-54, 8],
    ])
      d += `Q${a! * 1.12} ${b! - 8} ${a} ${b}`;
    return [cloth(`${d}Z`, k.c), seam('M-46 22Q-36 -9 0 -12Q36 -9 46 22', '#2c2a31', 3)];
  }),
  hat('hachimaki', '額帶', 'headband tied around the forehead', '#c23b3b', '#ffffff', (k) =>
    k.rear
      ? [
          cloth('M-52 52Q0 66 52 52V66Q0 80 -52 66Z', k.c),
          cloth('M0 62L18 120L6 124L-4 70ZM0 62L-16 112L-6 118L4 70Z', k.c),
        ]
      : [cloth('M-49 44Q0 58 49 44V58Q0 72 -49 58Z', k.c)],
  ),
  hat('bandana', '頭巾', 'bandana tied over the hair', '#a63d3d', '#f3e9d6', (k) => [
    cloth('M-52 44C-60 -10 -32 -20 0 -20C32 -20 60 -10 52 44Q0 26 -52 44Z', k.c),
    ...[
      [-30, 6],
      [-8, -6],
      [16, 2],
      [36, 16],
      [-16, 18],
      [4, 16],
    ].map(([a, b]) => circle(a!, b!, 3, { fill: k.c2 })),
    ...(k.rear ? [cloth('M0 38L20 84L6 88L-4 46ZM0 38L-20 84L-6 88L4 46Z', k.c)] : []),
  ]),
  hat('headphones', '耳罩式耳機', 'over-ear headphones', '#34333b', '#e2574c', (k) => [
    seam('M-54 74C-62 -26 62 -26 54 74', INK, 11),
    seam('M-54 74C-62 -26 62 -26 54 74', k.c, 6.5),
    ...pair([cloth('M44 66Q66 60 68 84Q66 108 44 104Z', k.c), cloth(oval(62, 85, 6, 13), k.c2)]),
  ]),
  hat('goggles-up', '頭上的護目鏡', 'goggles pushed up on the head', '#7a5534', '#8fc8d8', (k) => [
    seam('M-52 38Q0 18 52 38', '#3a2a20', 9),
    ...(k.rear
      ? []
      : pair([
          circle(20, 22, 16, { fill: k.c2, stroke: INK, width: 8 }),
          circle(20, 22, 16, { fill: k.c2, stroke: k.c, width: 4.4 }),
          path('M12 20Q16 12 24 12', { stroke: '#ffffff', width: 3, cap: 'round' }),
        ])),
  ]),
  hat('veil', '頭紗', 'long sheer veil', '#ffffff', '#f2d6dc', (k) => [
    {
      type: 'group',
      opacity: k.rear ? 0.86 : 0.7,
      items: k.rear
        ? [
            cloth(
              'M-54 40C-56 -20 56 -20 54 40C84 160 116 320 120 470Q0 510 -120 470C-116 320 -84 160 -54 40Z',
              k.c,
            ),
            fold('M-30 60Q-54 260 -60 476M0 50V488M30 60Q54 260 60 476', k.c, 0.4),
          ]
        : pair([
            cloth(
              'M20 -14C48 -10 58 20 58 60C84 160 112 320 118 470L86 478C88 300 66 160 50 70Q46 20 20 -14Z',
              k.c,
            ),
          ]),
    },
    seam('M-48 20Q0 -22 48 20', k.c2, 7),
  ]),
  hat('nun-veil', '修女頭巾', "nun's veil with a white band", '#25242b', '#ffffff', (k) =>
    k.rear
      ? [
          cloth(
            'M-58 50C-62 -26 62 -26 58 50C66 130 92 200 94 268Q0 296 -94 268C-92 200 -66 130 -58 50Z',
            k.c,
          ),
          fold('M-30 60Q-46 170 -50 276M0 50V282M30 60Q46 170 50 276', k.c, 0.5),
        ]
      : [
          cloth(
            'M-58 50C-62 -26 62 -26 58 50C66 130 84 190 88 236L52 226C56 160 50 100 45 62Q0 32 -45 62C-50 100 -56 160 -52 226L-88 236C-84 190 -66 130 -58 50Z',
            k.c,
          ),
          cloth('M-48 58C-46 24 46 24 48 58L44 74Q36 46 0 44Q-36 46 -44 74Z', k.c2),
        ],
  ),
  hat('hood-up', '戴起來的兜帽', 'hood pulled up over the head', '#4d5a45', '#4d5a45', (k) => [
    cloth(
      k.rear
        ? 'M-62 60C-70 -26 -24 -32 0 -46C24 -32 70 -26 62 60C68 130 72 160 60 198Q0 220 -60 198C-72 160 -68 130 -62 60Z'
        : 'M-62 60C-70 -26 -24 -32 0 -46C24 -32 70 -26 62 60C68 130 74 160 60 200L30 196C54 160 50 110 48 72C44 14 -44 14 -48 72C-50 110 -54 160 -30 196L-60 200C-74 160 -68 130 -62 60Z',
      k.c,
    ),
    fold(k.rear ? 'M0 -44V206' : 'M-56 70C-52 4 52 4 56 70', k.c, 0.5),
  ]),
];

/* ---------- 臉上 ---------- */
const mask = x('face', 'face');
const lens = (k: Pen, d: string, tint: string, o: number): Shape[] =>
  k.rear
    ? []
    : [
        ...pair([fillOnly(d, tint, o), path(d, { stroke: k.c, width: 3.4 })]),
        seam('M-10 86Q0 81 10 86', k.c, 3),
        ...pair([seam('M34 84L47 82', k.c, 3)]),
      ];
const FACES: Extra[] = [
  mask('round-glasses', '圓框眼鏡', 'round glasses', '#4a3a30', '#ffffff', (k) =>
    lens(k, oval(22, 88, 14, 14), '#dff0f7', 0.35),
  ),
  mask('square-glasses', '方框眼鏡', 'square-framed glasses', '#29272d', '#ffffff', (k) =>
    lens(k, 'M9 78H36V94Q34 101 22 101Q10 101 9 94Z', '#dff0f7', 0.35),
  ),
  mask('half-glasses', '半框眼鏡', 'half-rim glasses', '#5d6470', '#ffffff', (k) =>
    k.rear
      ? []
      : [
          ...pair([
            fillOnly('M9 79H36V92Q34 99 22 99Q10 99 9 92Z', '#dff0f7', 0.35),
            seam('M8 80H37L47 82', k.c, 4),
          ]),
          seam('M-9 81H9', k.c, 3),
        ],
  ),
  mask('sunglasses', '太陽眼鏡', 'sunglasses', '#232228', '#232228', (k) =>
    lens(k, 'M8 78H38Q38 100 24 101Q10 101 8 78Z', '#232228', 0.92),
  ),
  mask('monocle', '單片眼鏡', 'monocle on a chain', GOLD, '#ffffff', (k) =>
    k.rear
      ? []
      : [
          fillOnly(oval(22, 88, 14, 14), '#dff0f7', 0.4),
          path(oval(22, 88, 14, 14), { stroke: k.c, width: 3.6 }),
          path('M35 94Q50 130 40 190', { stroke: k.c, width: 2 }),
        ],
  ),
  mask('eyepatch', '眼罩', 'eyepatch', '#29272d', '#29272d', (k) => [
    seam(k.rear ? 'M-50 52L50 92' : 'M-47 96L46 50', k.c, 4),
    ...(k.rear ? [] : [cloth('M-36 76Q-21 70 -7 80Q-8 104 -22 104Q-37 102 -36 76Z', k.c)]),
  ]),
  mask('medical-patch', '醫療眼罩', 'medical eyepatch', '#fbfbfa', '#fbfbfa', (k) => [
    seam(k.rear ? 'M-50 58L50 86' : 'M-47 96L-34 84M-10 78L46 56', '#d9dcdf', 3),
    ...(k.rear ? [] : [cloth('M-37 78Q-21 70 -7 78V98Q-21 106 -37 98Z', k.c)]),
  ]),
  mask('face-mask', '口罩', 'face mask', '#e9f0f3', '#e9f0f3', (k) => [
    ...(k.rear
      ? []
      : [
          cloth('M-34 100Q0 88 34 100Q38 124 14 137Q0 142 -14 137Q-38 124 -34 100Z', k.c),
          fold('M-28 110Q0 104 28 110M-26 120Q0 116 26 120', k.c, 0.5),
        ]),
    ...pair([seam('M34 102L47 92', '#c9d2d6', 2.4)]),
  ]),
  mask('gas-mask', '防毒面具', 'gas mask', '#4a4d48', '#9fb7a8', (k) =>
    k.rear
      ? [seam('M-50 60H50M-48 96H48', k.c, 8)]
      : [
          cloth('M-46 66C-40 54 40 54 46 66C50 100 38 128 20 136H-20C-38 128 -50 100 -46 66Z', k.c),
          ...pair([
            circle(21, 84, 13, { fill: k.c2, stroke: INK, width: 3 }),
            cloth(oval(30, 122, 13, 12), dark(k.c, 0.25)),
          ]),
          cloth(oval(0, 122, 14, 15), dark(k.c, 0.15)),
          fold('M-8 118H8M-8 125H8', k.c, 0.8),
        ],
  ),
  mask('half-mask', '半臉面具', 'half-face masquerade mask', '#f6f2ea', GOLD, (k) =>
    k.rear
      ? []
      : [
          cloth(
            'M-47 66Q-22 58 0 74Q22 58 47 66Q48 96 30 104Q10 108 0 92Q-10 108 -30 104Q-48 96 -47 66ZM-34 86Q-21 74 -9 88Q-21 98 -34 86ZM34 86Q21 74 9 88Q21 98 34 86Z',
            k.c,
          ),
          seam('M-42 70Q-22 63 0 79Q22 63 42 70', k.c2, 3),
        ],
  ),
  mask(
    'fox-mask',
    '掛在側面的狐狸面具',
    'fox mask worn on the side of the head',
    '#ffffff',
    '#c4404c',
    (k) => [
      at(
        k.rear ? -46 : 46,
        40,
        [
          cloth('M-22 -22L-12 -44L0 -26L12 -44L22 -22Q26 14 0 30Q-26 14 -22 -22Z', k.c),
          fillOnly('M-14 -4Q-8 -10 -3 -1ZM14 -4Q8 -10 3 -1Z', INK),
          fillOnly('M-3 14H3L0 20Z', k.c2),
          seam('M-16 10l6 3M16 10l-6 3M0 -22V-12', k.c2, 2.4),
        ],
        { rotate: k.rear ? -14 : 14 },
      ),
    ],
  ),
  mask('scar', '臉上的疤', 'scar across the face', '#b0635a', '#b0635a', (k) =>
    k.rear ? [] : [seam('M-34 66L-18 118', k.c, 3), seam('M-35 82l11 -3M-31 96l11 -3', k.c, 2)],
  ),
  mask('bandage', '臉上的 OK 繃', 'adhesive bandage on the cheek', '#e6b98d', '#f6dfc4', (k) =>
    k.rear
      ? []
      : [
          at(30, 108, [cloth('M-11 -4H11V4H-11Z', k.c), fillOnly('M-4 -3.4H4V3.4H-4Z', k.c2)], {
            rotate: -24,
          }),
        ],
  ),
  mask(
    'head-bandage',
    '頭上的繃帶',
    'bandages wrapped around the head',
    '#f4efe4',
    '#f4efe4',
    (k) => [
      cloth(
        k.rear ? 'M-51 36Q0 56 51 30V56Q0 80 -51 60Z' : 'M-48 34Q0 50 48 28V52Q0 70 -48 56Z',
        k.c,
      ),
      fold(k.rear ? 'M-50 46Q0 68 51 42' : 'M-47 45Q0 60 48 38', k.c, 0.6),
    ],
  ),
  mask('freckles', '雀斑', 'freckles', '#b5714f', '#b5714f', (k) =>
    k.rear
      ? []
      : pair(
          [22, 28, 34, 25, 31].map((a, i) => circle(a, 100 + (i % 3) * 4.4, 1.5, { fill: k.c })),
        ),
  ),
  mask('mole', '淚痣', 'beauty mark under the eye', '#4a332e', '#4a332e', (k) =>
    k.rear ? [] : [circle(31, 101, 2.1, { fill: k.c })],
  ),
  mask('face-paint', '臉上的紋路', 'tribal face markings', '#b23a3f', '#b23a3f', (k) =>
    k.rear
      ? []
      : pair([
          cloth('M26 100L42 96L40 102L27 105ZM25 109L39 107L36 113L25 113Z', k.c, { width: 1.2 }),
        ]),
  ),
  mask('stubble', '鬍渣', 'light stubble', '#5a4a42', '#5a4a42', (k) =>
    k.rear
      ? []
      : [
          fillOnly(
            'M-39 100C-34 122 -16 135 0 137C16 135 34 122 39 100C30 112 18 113 0 112C-18 113 -30 112 -39 100Z',
            k.c,
            0.25,
          ),
        ],
  ),
  mask('mustache', '八字鬍', 'mustache', '#4b382c', '#4b382c', (k) =>
    k.rear
      ? []
      : pair([cloth('M0 112C8 108 18 112 25 107C23 118 10 121 0 116Z', k.c, { width: 1.8 })]),
  ),
  mask('goatee', '山羊鬍', 'goatee and mustache', '#4b382c', '#4b382c', (k) =>
    k.rear
      ? []
      : [
          ...pair([cloth('M0 112C8 109 15 112 18 116C12 119 5 119 0 116Z', k.c, { width: 1.8 })]),
          cloth('M-10 128Q0 124 10 128Q8 146 0 154Q-8 146 -10 128Z', k.c),
        ],
  ),
  mask('beard', '大鬍子', 'full thick beard', '#6e4a33', '#6e4a33', (k) =>
    k.rear
      ? []
      : [
          cloth(
            'M-47 82C-52 130 -34 174 0 196C34 174 52 130 47 82C42 104 30 110 14 109Q0 104 -14 109C-30 110 -42 104 -47 82ZM-10 121Q0 115 10 121Q0 128 -10 121Z',
            k.c,
          ),
          fold('M-24 126Q-20 150 -8 172M24 126Q20 150 8 172M0 138V182', k.c),
        ],
  ),
];

/* ---------- 脖子、胸前 ---------- */
const neck = x('neck', 'inner');
const scarf = x('neck', 'outer');
const NECKS: Extra[] = [
  neck('tie', '領帶', 'necktie', '#8c2f38', '#d3a84a', (k) =>
    k.rear
      ? []
      : [
          cloth('M-8 186H8L6 200L16 316L0 338L-16 316L-6 200Z', k.c),
          cloth('M-9 184H9L6 201H-6Z', dark(k.c, 0.12)),
          ...(k.c2 === k.c ? [] : [seam('M-12 262L9 244M-14 296L12 274M-9 230L6 218', k.c2, 3.4)]),
        ],
  ),
  neck('bowtie', '領結', 'bow tie', '#2a282e', '#2a282e', (k) =>
    k.rear
      ? []
      : [
          ...pair([cloth('M2 190L26 178V206L2 195Z', k.c)]),
          cloth('M-5 186H5V199H-5Z', dark(k.c, 0.1)),
        ],
  ),
  neck('neck-ribbon', '領口蝴蝶結', 'ribbon tied at the collar', '#b8353f', '#b8353f', (k) =>
    k.rear
      ? []
      : [
          ...pair([
            cloth('M3 196C16 180 38 180 38 196C38 212 16 212 3 202Z', k.c),
            cloth('M2 200L18 250L7 254L-2 206Z', k.c),
          ]),
          cloth(oval(0, 199, 6, 7), dark(k.c, 0.12)),
        ],
  ),
  neck('sailor-scarf', '水手領巾', 'sailor neckerchief', '#c23b3b', '#c23b3b', (k) =>
    k.rear
      ? []
      : [
          ...pair([
            cloth('M2 240C16 230 34 238 34 252C30 266 12 262 2 252Z', k.c),
            cloth('M2 248L24 306L6 304L-3 256Z', k.c),
          ]),
          cloth('M-7 240H7V256H-7Z', dark(k.c, 0.12)),
        ],
  ),
  neck('cravat', '領巾', 'silk cravat', '#efe6d6', '#efe6d6', (k) =>
    k.rear
      ? []
      : [
          cloth('M-24 172Q0 186 24 172L28 190Q12 204 22 240Q0 252 -22 240Q-12 204 -28 190Z', k.c),
          fold('M-10 196Q-14 220 -10 242M8 196Q12 220 8 242', k.c),
        ],
  ),
  scarf('scarf', '圍巾', 'long knitted scarf', '#b5533f', '#e9d8b8', (k) =>
    k.rear
      ? [
          cloth('M-48 158Q0 144 48 158L52 192Q0 210 -52 192Z', k.c),
          fold('M-46 176Q0 192 48 174', k.c),
        ]
      : [
          cloth('M14 186L46 190L52 356L22 360Z', k.c),
          seam('M23 336L52 332M22 322L51 318', k.c2, 6),
          path('M24 360v14M31 360v14M38 359v14M45 358v14', { stroke: INK, width: 2.4 }),
          cloth('M-48 156Q0 176 48 156L52 188Q0 222 -52 188Z', k.c),
          fold('M-46 174Q0 200 48 170', k.c),
        ],
  ),
  scarf('muffler', '厚圍脖', 'chunky neck warmer', '#8d9aa8', '#8d9aa8', (k) => [
    cloth('M-44 142Q0 160 44 142C56 160 54 184 46 196Q0 216 -46 196C-54 184 -56 160 -44 142Z', k.c),
    fold('M-46 160Q0 180 46 160M-48 178Q0 200 48 178', k.c),
  ]),
  scarf(
    'red-cape-scarf',
    '飄動的長圍巾',
    'long scarf trailing behind in the wind',
    '#b8353f',
    '#b8353f',
    (k) => [
      cloth(
        k.rear
          ? 'M10 190C60 230 60 330 110 420L74 440C40 360 20 280 -14 200Z'
          : 'M40 176C80 190 90 260 150 330L122 356C80 300 60 240 30 204Z',
        k.c,
      ),
      cloth('M-46 154Q0 172 46 154L50 186Q0 216 -50 186Z', k.c),
      fold('M-44 172Q0 196 46 170', k.c),
    ],
  ),
  neck('choker', '頸環', 'choker', '#29272d', '#d3a84a', (k) => [
    seam(`M${-k.f.neck - 1} 158Q0 166 ${k.f.neck + 1} 158`, k.c, 7),
    ...(k.rear ? [] : [circle(0, 167, 4, { fill: k.c2, stroke: INK, width: 1.3 })]),
  ]),
  scarf('pendant', '項鍊', 'pendant necklace', GOLD, '#4c8fb5', (k) =>
    k.rear
      ? []
      : [
          path(`M${-k.f.neck - 4} 178Q0 262 ${k.f.neck + 4} 178`, { stroke: k.c, width: 2.4 }),
          cloth('M0 214L8 226L0 242L-8 226Z', k.c2),
        ],
  ),
  scarf('cross', '十字架項鍊', 'cross necklace', '#cfd4dc', '#cfd4dc', (k) =>
    k.rear
      ? []
      : [
          path(`M${-k.f.neck - 4} 178Q0 286 ${k.f.neck + 4} 178`, { stroke: k.c, width: 2.4 }),
          cloth('M-3.5 230H3.5V240H12V247H3.5V266H-3.5V247H-12V240H-3.5Z', k.c),
        ],
  ),
  scarf('beads', '長珠鍊', 'long string of pearls', '#f4efe6', '#f4efe6', (k) =>
    k.rear
      ? []
      : Array.from({ length: 27 }, (_, i) => {
          const t = i / 26;
          const a = (t - 0.5) * 2;
          return circle(
            a * (k.f.neck + 9) * (1 + 0.55 * Math.sin(t * Math.PI)),
            178 + 150 * Math.sin(t * Math.PI) ** 0.75,
            3.7,
            { fill: k.c, stroke: INK, width: 1 },
          );
        }),
  ),
  scarf('stethoscope', '聽診器', 'stethoscope around the neck', '#3b4650', '#c4cad2', (k) =>
    k.rear
      ? [seam('M-34 182Q0 160 34 182', k.c, 6)]
      : [
          seam('M-30 176C-40 220 -34 262 -14 280M30 176C38 220 38 250 34 300', k.c, 5.5),
          circle(34, 306, 9, { fill: k.c2, stroke: INK, width: 2 }),
          seam('M-14 280l-6 10M-14 280l9 8', k.c2, 4),
        ],
  ),
  scarf('id-badge', '識別證', 'lanyard with an ID badge', '#3b6fae', '#ffffff', (k) =>
    k.rear
      ? []
      : [
          seam(`M${-k.f.neck - 6} 178L0 300L${k.f.neck + 6} 178`, k.c, 4.5),
          cloth('M-16 298H16V342H-16Z', k.c2),
          rect(-9, 306, 18, 16, { fill: '#b9c8d8' }),
          fillOnly('M-9 328H9V331H-9ZM-9 334H4V337H-9Z', '#8e939c'),
        ],
  ),
  scarf('stole', '聖帶', 'embroidered religious stole', '#6b3f86', GOLD, (k) =>
    k.rear
      ? [cloth('M-44 178Q0 160 44 178L40 196Q0 184 -40 196Z', k.c)]
      : pair([
          cloth(`M${k.f.neck + 4} 170L${k.f.neck + 26} 182L48 560L22 562Z`, k.c),
          seam('M24 536H48', k.c2, 5),
          seam('M35 488V520M26 502H44', k.c2, 4),
        ]),
  ),
];

/* ---------- 手 ---------- */
const hand = x('hand', 'hand');
/** 戴在袖子外面的 */
const wrist = x('hand', 'outer');
const glove = (k: Pen, from: number, fingers: boolean, grow = 2): Shape[] => {
  const a = armOf(k.f);
  const w = (t: number) => a.skin(t) + grow + (from < 0.75 ? (1 - t) * 4 : 0);
  const [hx, hy] = a.at(1);
  return pair([
    ...handShape(hx, hy, k.c, fingers ? 1 : 0.55, grow),
    cloth(ribbon(a, from, 1, w), k.c),
    ...(from < 0.7 ? [] : [seam(`M${hx - 11} ${hy - 14}L${hx + 12} ${hy - 17}`, k.c2, 3)]),
  ]);
};
/** 手掌（右手，垂在身側，手背朝外）：拇指貼著食指那一側，其他手指併攏；`part`＜1 是露指的 */
export function handShape(x0: number, y0: number, fill: string, part = 1, grow = 0): Shape[] {
  /* 照手腕的方向微微往外斜；grow 是手套比手大多少 */
  const p = (x: number, y: number) => {
    const g = x < 0 ? -grow : grow;
    return `${num(x0 + (x + g) * 1.08 + y * 0.1)} ${num(y0 + y * 1.08 + (y > 40 ? grow : 0))}`;
  };
  const thumb = `M${p(-7, 2)}C${p(-13, 8)} ${p(-19, 18)} ${p(-20, 28)}C${p(-21, 35)} ${p(-19, 42)} ${p(-15, 42)}C${p(-11, 42)} ${p(-11, 34)} ${p(-9, 26)}Z`;
  if (part < 1)
    return [
      cloth(
        `M${p(-9, -3)}C${p(-13, 8)} ${p(-15, 20)} ${p(-13, 32)}Q${p(0, 37)} ${p(14, 32)}C${p(16, 20)} ${p(13, 6)} ${p(9, -3)}Z`,
        fill,
      ),
    ];
  return [
    cloth(
      `M${p(-9, -3)}C${p(-13, 8)} ${p(-14, 18)} ${p(-13, 30)}C${p(-13, 42)} ${p(-12, 52)} ${p(-9, 60)}C${p(-7, 65)} ${p(-3, 65)} ${p(-2, 62)}C${p(0, 69)} ${p(5, 68)} ${p(6, 62)}C${p(9, 65)} ${p(12, 61)} ${p(12.5, 55)}C${p(15, 55)} ${p(16, 48)} ${p(16, 40)}C${p(17, 24)} ${p(14, 8)} ${p(9, -3)}Z`,
      fill,
    ),
    cloth(thumb, fill),
    fillOnly(`M${p(-6, 0)}L${p(-10, 8)}L${p(-9.5, 25)}L${p(-3, 26)}L${p(0, 2)}Z`, fill),
    fold(
      `M${p(-3, 40)}L${p(-2, 60)}M${p(5, 40)}L${p(6, 60)}M${p(11, 40)}L${p(12, 53)}`,
      fill,
      0.55,
      1.6,
    ),
  ];
}
const HANDS: Extra[] = [
  hand('gloves', '手套', 'gloves', '#3a3236', '#3a3236', (k) => glove(k, 0.92, true)),
  hand('white-gloves', '禮服手套', 'dress gloves', '#ffffff', '#c9ccd2', (k) =>
    glove(k, 0.92, true),
  ),
  wrist('long-gloves', '長手套', 'elbow-length opera gloves', '#2a282e', '#2a282e', (k) =>
    glove(k, 0.46, true, 1.4),
  ),
  hand('fingerless', '露指手套', 'fingerless gloves', '#4a3a30', '#8d7a5c', (k) =>
    glove(k, 0.88, false),
  ),
  wrist('gauntlets', '鐵手甲', 'steel gauntlets', '#aeb6c2', '#7d8795', (k) => {
    const a = armOf(k.f);
    return [
      ...glove({ ...k }, 0.7, true, 4),
      ...pair([
        cloth(
          ribbon(a, 0.68, 0.94, (t) => a.skin(t) + 13 - (t - 0.68) * 26),
          k.c,
        ),
        fold(
          ribbon(a, 0.8, 0.82, (t) => a.skin(t) + 8),
          k.c,
          0.6,
        ),
      ]),
    ];
  }),
  wrist('bracers', '皮護腕', 'leather bracers', '#7a5234', '#d9c49b', (k) => {
    const a = armOf(k.f);
    const [ax, ay] = a.at(0.72);
    return pair([
      cloth(
        ribbon(a, 0.66, 0.97, (t) => a.skin(t) + 6),
        k.c,
      ),
      seam(
        `M${ax - 6} ${ay}l15 11m0 -11l-13 12M${ax - 1} ${ay + 22}l14 10m0 -10l-12 11`,
        k.c2,
        2.4,
      ),
    ]);
  }),
  wrist(
    'wrist-bandage',
    '手上的繃帶',
    'bandages wrapped around the forearms',
    '#f4efe4',
    '#f4efe4',
    (k) => {
      const a = armOf(k.f);
      return pair([
        cloth(
          ribbon(a, 0.6, 1, (t) => a.skin(t) + 3),
          k.c,
        ),
        fold(
          [0.66, 0.73, 0.8, 0.87, 0.94]
            .map((t) => {
              const [ax, ay] = a.at(t);
              return `M${ax - 13} ${ay + 4}L${ax + 14} ${ay - 6}`;
            })
            .join(''),
          k.c,
          0.6,
        ),
      ]);
    },
  ),
  wrist('watch', '手錶', 'wristwatch', '#5a4030', '#f7f4ea', (k) => {
    const a = armOf(k.f);
    const [ax, ay] = a.at(0.95);
    return [
      cloth(band(a, 0.95, a.skin(0.95) + 4, 9), k.c),
      circle(ax, ay, 7.5, { fill: k.c2, stroke: INK, width: 2.2 }),
      line(ax, ay, ax, ay - 4.5, { stroke: INK, width: 1.4 }),
      line(ax, ay, ax + 3, ay + 1, { stroke: INK, width: 1.4 }),
    ];
  }),
  wrist('bangles', '手環', 'metal bangles', GOLD, GOLD, (k) => {
    const a = armOf(k.f);
    return pair(
      [0.88, 0.92, 0.96].map((t) => cloth(band(a, t, a.skin(t) + 4, 4), k.c, { width: 1.6 })),
    );
  }),
  wrist('prosthetic', '機械手臂', 'mechanical prosthetic arm', '#8b95a3', '#e2743a', (k) => {
    const a = armOf(k.f);
    const [ax, ay] = a.at(0.52);
    const [hx, hy] = a.at(1);
    const s = [
      ...handShape(hx, hy, k.c),
      cloth(
        ribbon(a, 0.1, 0.5, (t) => a.skin(t) + 7, true),
        k.c,
      ),
      cloth(
        ribbon(a, 0.54, 1, (t) => a.skin(t) + 5),
        k.c,
      ),
      circle(ax, ay, 15, { fill: dark(k.c, 0.25), stroke: INK, width: 2.6 }),
      circle(ax, ay, 6, { fill: k.c2, stroke: INK, width: 1.6 }),
      fold(
        ribbon(a, 0.68, 0.7, (t) => a.skin(t) + 5) + ribbon(a, 0.84, 0.86, (t) => a.skin(t) + 5),
        k.c,
        0.7,
      ),
    ];
    return k.rear ? [{ type: 'group', mirror: true, items: s }] : s;
  }),
];

/* ---------- 腰 ---------- */
const waist = x('waist', 'inner');
const waistOut = x('waist', 'outer');
const strap = (k: Pen, y: number, h: number, c: string, grow = 9): Shape => {
  const w = half(k.f, y + 6) + grow;
  return cloth(`M${-w} ${y}Q0 ${y + 9} ${w} ${y}L${w} ${y + h}Q0 ${y + h + 9} ${-w} ${y + h}Z`, c);
};
const buckle = (y: number, c: string): Shape =>
  rect(-10, y, 20, 19, { stroke: c, width: 4, radius: 2 });
const WAISTS: Extra[] = [
  waist('belt', '皮帶', 'leather belt', '#5a3a26', GOLD, (k) => [
    strap(k, 345, 14, k.c, 7),
    ...(k.rear ? [] : [buckle(346, k.c2)]),
  ]),
  waistOut('utility', '工具腰包', 'utility belt with pouches', '#6b4a30', GOLD, (k) => [
    strap(k, 372, 15, k.c, 14),
    ...(k.rear ? [] : [buckle(374, k.c2)]),
    ...pair([
      cloth(`M${half(k.f, 380) - 14} 378h30v36q-15 7 -30 0Z`, light(k.c, 0.1)),
      cloth(`M${half(k.f, 380) - 16} 376h34v14h-34Z`, k.c),
    ]),
  ]),
  waistOut('sash', '腰帶', 'wide cloth sash', '#a63d3d', '#a63d3d', (k) => [
    strap(k, 338, 30, k.c, 9),
    fold(`M${-half(k.f, 350) - 8} 350Q0 360 ${half(k.f, 350) + 8} 350`, k.c),
    ...(k.rear
      ? []
      : [
          cloth('M-34 358L-22 356L-26 476L-46 470ZM-22 358L-12 358L-8 446L-24 450Z', k.c),
          cloth(oval(-23, 358, 10, 11), dark(k.c, 0.1)),
        ]),
  ]),
  waistOut('chain', '褲鏈', 'hanging waist chain', '#c4cad2', '#c4cad2', (k) => [
    path(`M${k.f.hip * 0.3} 366Q${k.f.hip * 1.1} 470 ${k.f.hip + 4} 378`, {
      stroke: INK,
      width: 5,
    }),
    path(`M${k.f.hip * 0.3} 366Q${k.f.hip * 1.1} 470 ${k.f.hip + 4} 378`, {
      stroke: k.c,
      width: 3,
      dash: [6, 2.5],
    }),
  ]),
  waistOut('apron', '圍裙', 'apron', '#efe6d2', '#efe6d2', (k) =>
    k.rear
      ? [
          strap(k, 346, 10, k.c, 9),
          ...pair([
            cloth('M4 350C26 332 44 344 40 354C36 364 18 362 4 356Z', k.c),
            cloth('M2 356L24 430L10 434L-2 360Z', k.c),
          ]),
        ]
      : [
          cloth(
            `M${-k.f.chest * 0.5} 246H${k.f.chest * 0.5}L${half(k.f, 350) + 4} 350L${k.f.hip * 0.95} 640Q0 660 ${-k.f.hip * 0.95} 640L${-half(k.f, 350) - 4} 350Z`,
            k.c,
          ),
          ...pair([
            seam(`M${k.f.chest * 0.46} 248L${k.f.neck + 7} 178`, INK, 8),
            seam(`M${k.f.chest * 0.46} 249L${k.f.neck + 7} 179`, k.c, 4.4),
          ]),
          fold('M-34 440H34V500H-34ZM0 440V500', k.c, 0.6),
        ],
  ),
  waistOut(
    'waist-jacket',
    '綁在腰上的外套',
    'jacket tied around the waist',
    '#7e93ab',
    '#7e93ab',
    (k) =>
      k.rear
        ? [
            cloth(
              `M${-half(k.f, 370) - 9} 362H${half(k.f, 370) + 9}L${k.f.hip + 14} 590Q0 610 ${-k.f.hip - 14} 590Z`,
              k.c,
            ),
            fold('M0 380V596M-34 380L-40 594M34 380L40 594', k.c),
          ]
        : [
            strap(k, 358, 20, k.c, 9),
            cloth('M-6 372L-30 372L-44 520L-22 524ZM6 372L30 372L40 508L18 514Z', k.c),
            cloth('M-16 360H16V384H-16Z', k.c),
          ],
  ),
];

/* ---------- 背著、帶著 ---------- */
const carry = x('carry', 'outer');
const behind = x('carry', 'back');
const cross = (k: Pen, c: string, w = 9): Shape[] => {
  const s = k.rear ? -1 : 1;
  const d = `M${-s * (k.f.neck + 24)} 183Q${s * 4} 300 ${s * (k.f.hip + 5)} 428`;
  return [seam(d, INK, w + 5), seam(d, c, w)];
};
const blade = (k: Pen, a: number, len: number, hilt: Shape[], sheath: string): Shape =>
  at(
    k.rear ? -6 : 6,
    300,
    [
      cloth(`M-10 ${-len * 0.42}H10L8 ${len * 0.52}L0 ${len * 0.56}L-8 ${len * 0.52}Z`, sheath),
      cloth(`M-9 ${len * 0.46}H9L7 ${len * 0.54}L0 ${len * 0.58}L-7 ${len * 0.54}Z`, GOLD),
      at(0, -len * 0.42, hilt),
    ],
    { rotate: k.rear ? a : -a },
  );
const CARRY: Extra[] = [
  carry('crossbody', '斜背包', 'crossbody bag', '#7a5238', GOLD, (k) => {
    const s = k.rear ? -1 : 1;
    return [
      ...cross(k, k.c),
      at(s * (k.f.hip + 4), 448, [
        cloth('M-32 -26H32V30Q0 40 -32 30Z', k.c),
        cloth('M-34 -28H34V4Q0 18 -34 4Z', light(k.c, 0.1)),
        button(0, 8, k.c2, 4.6),
      ]),
    ];
  }),
  carry('satchel', '帆布郵差包', 'canvas messenger bag', '#8a8560', '#5a4a34', (k) => {
    const s = k.rear ? -1 : 1;
    return [
      ...cross(k, k.c2, 11),
      at(s * (k.f.hip + 8), 466, [
        cloth('M-42 -34H42V40H-42Z', k.c),
        cloth('M-44 -36H44V12H-44Z', light(k.c, 0.08)),
        rect(-24, -4, 8, 26, { fill: k.c2, stroke: INK, width: 1.6 }),
        rect(16, -4, 8, 26, { fill: k.c2, stroke: INK, width: 1.6 }),
      ]),
    ];
  }),
  behind('backpack', '後背包', 'backpack', '#4f6f64', '#d9c49b', (k) =>
    k.rear
      ? [
          cloth('M-58 204Q0 186 58 204L66 372Q0 392 -66 372Z', k.c),
          cloth('M-42 294H42V360Q0 370 -42 360Z', light(k.c, 0.1)),
          cloth('M-54 206Q0 188 54 206V252Q0 268 -54 252Z', dark(k.c, 0.1)),
          seam('M-14 196Q0 178 14 196', k.c2, 6),
        ]
      : [
          cloth(
            `M${-k.f.chest - 10} 210H${k.f.chest + 10}L${k.f.chest + 12} 366H${-k.f.chest - 12}Z`,
            k.c,
          ),
        ],
  ),
  carry(
    'backpack-straps',
    '後背包的背帶',
    'backpack straps over the shoulders',
    '#4f6f64',
    '#d9c49b',
    (k) =>
      k.rear
        ? []
        : pair([
            seam(`M${k.f.neck + 26} 184Q${k.f.chest * 0.76} 250 ${k.f.chest + 1} 306`, INK, 17),
            seam(`M${k.f.neck + 26} 184Q${k.f.chest * 0.76} 250 ${k.f.chest + 1} 306`, k.c, 12),
          ]),
  ),
  behind(
    'bedroll',
    '旅行背囊與睡袋',
    "traveler's pack with a bedroll",
    '#7a6248',
    '#a99a72',
    (k) =>
      k.rear
        ? [
            cloth('M-54 214H54L62 366Q0 382 -62 366Z', k.c),
            fold('M-20 216V372M20 216V372', k.c, 0.8, 5),
            cloth('M-78 172H78V214H-78Z', k.c2),
            cloth(oval(-78, 193, 9, 21), light(k.c2, 0.2)),
            cloth(oval(78, 193, 9, 21), light(k.c2, 0.2)),
          ]
        : [cloth(`M${-k.f.shoulder - 6} 158H${k.f.shoulder + 6}V206H${-k.f.shoulder - 6}Z`, k.c2)],
  ),
  behind(
    'greatsword-back',
    '背後的大劍',
    'greatsword strapped to the back',
    '#5a4030',
    GOLD,
    (k) => [
      blade(
        k,
        34,
        470,
        [
          cloth('M-46 -10H46V4H-46Z', k.c2),
          cloth('M-6 -72H6V-8H-6Z', '#3a2a22'),
          circle(0, -78, 9, { fill: k.c2, stroke: INK, width: 2 }),
        ],
        k.c,
      ),
    ],
  ),
  behind('katana-back', '背後的武士刀', 'katana strapped to the back', '#29272d', GOLD, (k) => [
    blade(
      k,
      40,
      380,
      [
        cloth(oval(0, -2, 17, 6), k.c2),
        cloth('M-6 -78H6V-6H-6Z', '#7c2f38'),
        fold(
          'M-6 -66L6 -54M6 -66L-6 -54M-6 -44L6 -32M6 -44L-6 -32M-6 -22L6 -10M6 -22L-6 -10',
          '#7c2f38',
          0.9,
        ),
      ],
      k.c,
    ),
  ]),
  behind('quiver', '箭筒', 'quiver full of arrows', '#7a5234', '#e9e2d0', (k) => [
    at(
      k.rear ? 24 : -24,
      270,
      [
        ...[-12, -4, 4, 12].flatMap((a, i) => [
          seam(`M${a} -80V-140`, '#a98a5c', 3),
          cloth(
            `M${a} -156L${a + 7} -146V-126L${a} -134L${a - 7} -126V-146Z`,
            i % 2 ? '#c94a4f' : k.c2,
          ),
        ]),
        cloth('M-20 -92H20L15 96Q0 106 -15 96Z', k.c),
        cloth('M-21 -92H21V-76H-21Z', dark(k.c, 0.2)),
      ],
      { rotate: k.rear ? 24 : -24 },
    ),
  ]),
  behind(
    'staff-back',
    '背後的法杖',
    'magic staff strapped to the back',
    '#7a5534',
    '#5fb3d8',
    (k) => [
      at(
        0,
        300,
        [
          seam('M0 -230V330', INK, 14),
          seam('M0 -230V330', k.c, 9),
          cloth('M-26 -240C-34 -290 -8 -306 0 -300C18 -306 36 -286 24 -240Q0 -222 -26 -240Z', k.c),
          circle(0, -262, 17, { fill: k.c2, stroke: INK, width: 2.6 }),
          path('M-7 -266Q-4 -274 4 -273', { stroke: '#ffffff', width: 3.4, cap: 'round' }),
        ],
        { rotate: k.rear ? 28 : -28 },
      ),
    ],
  ),
  behind('guitar-case', '背後的吉他袋', 'guitar case on the back', '#33323a', '#c9544d', (k) => [
    at(
      k.rear ? 8 : -8,
      330,
      [
        cloth(
          'M-15 -230H15L18 -70C46 -62 48 -26 36 -4C62 20 60 112 0 116C-60 112 -62 20 -36 -4C-48 -26 -46 -62 -18 -70Z',
          k.c,
        ),
        ...(k.rear ? [seam('M-24 60H24', k.c2, 6)] : []),
      ],
      { rotate: k.rear ? 12 : -12 },
    ),
  ]),
  carry('sword-hip', '腰間的劍', 'sword sheathed at the hip', '#4a3327', GOLD, (k) => {
    const s = k.rear ? 1 : -1;
    return [
      strap(k, 366, 11, '#4a3327', 13),
      at(
        s * -1 * (k.f.hip + 8),
        398,
        [
          cloth('M-8 0H8L6 250L0 262L-6 250Z', k.c),
          cloth('M-26 -8H26V2H-26Z', k.c2),
          cloth('M-5 -52H5V-8H-5Z', '#3a2a22'),
          circle(0, -56, 7, { fill: k.c2, stroke: INK, width: 1.8 }),
        ],
        { rotate: s * 16 },
      ),
    ];
  }),
  carry('katana-hip', '腰間的武士刀', 'katana at the hip', '#7c2430', GOLD, (k) => {
    const s = k.rear ? -1 : 1;
    return [
      at(
        s * (k.f.hip - 6),
        374,
        [
          cloth('M-7 0C-4 90 6 170 26 238L36 232C18 168 8 90 7 0Z', k.c),
          cloth(oval(0, -2, 15, 5), k.c2),
          cloth('M-5 -66H5V-6H-5Z', '#29272d'),
          fold('M-5 -56L5 -46M5 -56L-5 -46M-5 -36L5 -26M5 -36L-5 -26', '#29272d', 0.9),
        ],
        { rotate: s * -24 },
      ),
    ];
  }),
  carry('holster', '肩掛槍套', 'shoulder holster', '#5a3a26', '#29272d', (k) =>
    k.rear
      ? [seam('M-52 190L48 300M52 190L-48 300', k.c, 9)]
      : [
          ...pair([
            seam(`M${k.f.neck + 22} 184Q${k.f.chest - 6} 226 ${k.f.chest - 1} 272`, INK, 13),
            seam(`M${k.f.neck + 22} 184Q${k.f.chest - 6} 226 ${k.f.chest - 1} 272`, k.c, 8.5),
          ]),
          at(k.f.chest - 2, 292, [
            cloth('M-13 -22H13L9 30H-9Z', k.c),
            cloth('M-9 -38H5L7 -22H-9Z', k.c2),
          ]),
        ],
  ),
  carry('thigh-pouch', '大腿包', 'tactical thigh pouch', '#565b45', '#3e4338', (k) => {
    const s = k.rear ? -1 : 1;
    const lx = k.f.hip * 0.5 + 4;
    return [
      seam(`M${s * (lx - 32 * k.f.leg)} 566H${s * (lx + 34 * k.f.leg)}`, k.c2, 8),
      at(s * (lx + 27 * k.f.leg), 566, [
        cloth('M-19 -32H19V36H-19Z', k.c),
        cloth('M-21 -34H21V-12H-21Z', dark(k.c, 0.12)),
        seam(`M0 -34L${s * -6} -170`, k.c2, 6),
      ]),
    ];
  }),
  carry(
    'camera',
    '掛在胸前的相機',
    'vintage camera hanging from the neck',
    '#33323a',
    '#c4cad2',
    (k) =>
      k.rear
        ? []
        : [
            seam(`M${-k.f.neck - 4} 178L-26 296M${k.f.neck + 4} 178L26 296`, '#5a3a26', 4.5),
            cloth('M-31 290H31V332H-31Z', k.c),
            cloth('M-32 290H32V300H-32Z', k.c2),
            cloth('M-10 282H10V290H-10Z', k.c2),
            circle(0, 314, 14, { fill: mix(k.c, '#6f8fae', 0.4), stroke: INK, width: 5 }),
            circle(-4, 310, 3.6, { fill: '#ffffff' }),
          ],
  ),
  carry(
    'talisman',
    '腰間的符咒與鈴鐺',
    'paper talismans and a small bell at the waist',
    '#f0dfa8',
    '#b8353f',
    (k) =>
      k.rear
        ? []
        : [
            ...[0, 1, 2].map((i) =>
              at(
                k.f.hip * 0.72 + i * 9,
                382,
                [
                  cloth('M-9 0H9V66H-9Z', k.c),
                  seam('M0 9V18M-5 14H5M-4 24L4 33M4 24L-4 33M0 38V56', k.c2, 2.2),
                ],
                { rotate: -i * 9 },
              ),
            ),
            circle(k.f.hip * 0.5, 392, 9, { fill: GOLD, stroke: INK, width: 2 }),
            fold(`M${k.f.hip * 0.5 - 7} 394h14`, GOLD, 0.8),
          ],
  ),
  carry('handbag', '手提包', 'handbag', '#8c3b45', GOLD, (k) => {
    const a = armOf(k.f);
    const [hx, hy] = a.at(1);
    const s = k.rear ? -1 : 1;
    return [
      at(s * (hx + 2), hy + 50, [
        path('M-20 34C-22 -8 22 -8 20 34', { stroke: INK, width: 9 }),
        path('M-20 34C-22 -8 22 -8 20 34', { stroke: k.c, width: 5 }),
        cloth('M-34 32H34L38 86Q0 94 -38 86Z', k.c),
        cloth('M-6 32H6V46H-6Z', k.c2),
      ]),
    ];
  }),
  carry('suitcase', '手提皮箱', 'leather suitcase', '#8a5f38', GOLD, (k) => {
    const a = armOf(k.f);
    const [hx, hy] = a.at(1);
    const s = k.rear ? -1 : 1;
    return [
      at(s * (hx + 4), hy + 48, [
        path('M-16 32V18H16V32', { stroke: INK, width: 9, join: 'round' }),
        path('M-16 32V18H16V32', { stroke: dark(k.c, 0.3), width: 5, join: 'round' }),
        cloth('M-58 30H58V114H-58Z', k.c),
        fold('M-34 30V114M34 30V114', k.c, 0.9, 7),
        rect(-41, 52, 13, 10, { fill: k.c2, stroke: INK, width: 1.6 }),
        rect(28, 52, 13, 10, { fill: k.c2, stroke: INK, width: 1.6 }),
      ]),
    ];
  }),
];

export const EXTRAS: readonly Extra[] = [
  ...HATS,
  ...FACES,
  ...NECKS,
  ...HANDS,
  ...WAISTS,
  ...CARRY,
];
export const EXTRA_BY_ID: ReadonlyMap<string, Extra> = new Map(EXTRAS.map((e) => [e.id, e]));
export const wristT = armT(Y.waist);
