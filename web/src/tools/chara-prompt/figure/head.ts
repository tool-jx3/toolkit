/** 頭髮與種族特徵（規格 3.4）。臉的中心 x＝0，頭頂 y＝0、下巴 y＝139；臉在 face.ts、髮束的畫法在 locks.ts。純資料。 */
import type { Shape } from '@/core/vector';
import { circle, mix, num, type Pt, path } from '@/core/vector/kit';
import {
  at,
  cloth,
  dark,
  type Frame,
  fillOnly,
  fold,
  INK,
  light,
  mirror,
  oval,
  pair,
  seam,
} from './body';
import { skinShade } from './cel';
import {
  behind,
  braid,
  CAP,
  type Clump,
  type End,
  fall,
  flow,
  glow,
  hem,
  hl,
  pull,
  type Strand,
  shine,
  skull,
  strandInk,
  tail,
  tousle,
} from './locks';
import { fur } from './sew';

export { EYES, type EyeId, MOODS, type MoodId } from './face';

const p2 = (x: number, y: number) => `${num(x)} ${num(y)}`;

/* ---------- 頭髮 ---------- */

export const BANGS = [
  'none',
  'full',
  'airy',
  'side',
  'curtain',
  'middle',
  'choppy',
  'oneeye',
  'swept',
  'spiky',
] as const;
export type BangId = (typeof BANGS)[number];

export type Draw = (h: Strand) => Shape[];
export interface Hair {
  id: string;
  zh: string;
  en: string;
  group: 'short' | 'medium' | 'long' | 'tied' | 'special';
  /** 披在背後的頭髮：長度、寬、髮尾。有它就不用寫 back、rear，側面也照它畫 */
  loose?: readonly [len: number, wide: number, end: End];
  /** 正面：身體後面 */
  back?: Draw;
  /** 正面：頭上面（丸子、髮髻） */
  crown?: Draw;
  /** 兩側垂到哪裡：耳上、耳朵、下巴、胸口 */
  side?: 'none' | 'burn' | 'chin' | 'chest' | 'hime';
  /** 背面 */
  rear?: Draw;
  /** 不蓋瀏海（平頭、油頭） */
  bare?: boolean;
  /** 正面不要一般的髮頂（側面也跟著） */
  noCap?: boolean;
}
export const tie = (x: number, y: number, c = '#c9544d', r = 8): Shape =>
  cloth(oval(x, y, r, r * 0.72), c);
export const bun = (h: Strand, x: number, y: number, r: number): Shape[] => [
  cloth(oval(x, y, r, r * 0.92), h.c),
  hl(
    h,
    `M${p2(x - r * 0.6, y + r * 0.2)}Q${p2(x - r * 0.1, y - r * 0.75)} ${p2(x + r * 0.62, y - r * 0.1)}M${p2(x - r * 0.3, y + r * 0.5)}Q${p2(x + r * 0.3, y - r * 0.05)} ${p2(x + r * 0.55, y + r * 0.4)}`,
  ),
];
const both = (f: (s: 1 | -1) => Shape[]): Shape[] => {
  const r = f(1);
  return [mirror(r), ...r];
};
/** 蓬亂短髮的外框：從左邊繞過頭頂到右邊，髮尾往外翹，大小不一 */
const TIPS: readonly (readonly [number, number])[] = [
  [190, 64],
  [171, 61],
  [153, 68],
  [133, 62],
  [114, 71],
  [94, 63],
  [74, 71],
  [53, 63],
  [33, 69],
  [14, 61],
  [-8, 65],
];
export const TOUSLED = tousle(TIPS, 55);
export const TOUSLED_BACK = tousle([...TIPS].reverse(), 55);

const HAIR: Hair[] = [
  {
    id: 'crop',
    zh: '清爽短髮',
    en: 'short neat hair',
    group: 'short',
    side: 'burn',
    rear: (h) => skull(h, 122, 53, true),
  },
  {
    id: 'textured',
    zh: '蓬亂短髮',
    en: 'messy textured short hair',
    group: 'short',
    side: 'burn',
    rear: (h) => [
      cloth(
        `${TOUSLED_BACK}L-50 74${hem(
          [-50, 74],
          [
            [-44, 112, -34, 102],
            [-30, 126, -18, 112],
            [-8, 132, 4, 114],
            [16, 129, 26, 110],
            [38, 118, 50, 74],
          ],
        )}Z`,
        h.c,
      ),
      hl(
        h,
        flow(
          [
            [-34, 102],
            [-18, 112],
            [4, 114],
            [26, 110],
            [-52, 40],
            [52, 36],
            [30, -4],
            [-26, -6],
          ],
          [4, 22],
          0.56,
        ),
      ),
      shine(h.c),
    ],
  },
  {
    id: 'undercut',
    zh: '兩側推短',
    en: 'undercut with short shaved sides',
    group: 'short',
    side: 'none',
    crown: (h) => [
      ...pair([fillOnly('M38 34C49 42 52 60 48 88L43 80Q43 58 33 44Z', mix(h.c, '#d9b9a0', 0.45))]),
      cloth(
        `M-45 50C-60 8 -34 -20 4 -22C44 -22 62 6 46 50${hem(
          [46, 50],
          [
            [38, 58, 31, 40],
            [20, 52, 8, 35],
            [-8, 50, -20, 37],
            [-34, 58, -45, 50],
          ],
        )}Z`,
        h.c,
      ),
      hl(h, 'M31 40Q36 16 18 -8M8 35Q18 12 4 -10M-20 37Q-12 12 -10 -8M-36 44Q-36 18 -22 2'),
      shine(h.c, 0.92),
    ],
    bare: true,
    noCap: true,
    rear: (h) => [
      cloth(
        'M-49 74C-56 10 -30 -6 0 -6C30 -6 56 10 49 74C48 98 38 112 26 118Q0 124 -26 118C-38 112 -48 98 -49 74Z',
        mix(h.c, '#d9b9a0', 0.4),
      ),
      cloth(
        `M-48 50C-60 4 -30 -20 0 -20C30 -20 60 4 48 50${hem(
          [48, 50],
          [
            [36, 70, 26, 56],
            [12, 74, 0, 58],
            [-14, 72, -26, 55],
            [-38, 68, -48, 50],
          ],
        )}Z`,
        h.c,
      ),
      hl(h, 'M26 56Q28 24 10 2M0 58Q4 26 2 2M-26 55Q-28 24 -8 2'),
      shine(h.c),
    ],
  },
  {
    id: 'slick',
    zh: '油頭',
    en: 'slicked-back hair',
    group: 'short',
    side: 'burn',
    bare: true,
    noCap: true,
    crown: (h) => [
      cloth(
        'M-49 78C-60 8 -36 -19 2 -19C40 -19 60 8 49 78C49 58 42 42 29 34C17 27 -12 27 -26 34C-41 42 -48 58 -49 78Z',
        h.c,
      ),
      hl(
        h,
        'M-32 38Q-36 10 -14 -10M-20 32Q-20 6 -2 -12M-6 29.5Q-3 6 10 -12M8 29.5Q14 8 24 -8M22 32Q30 14 35 2M-44 56Q-48 28 -36 10M44 56Q50 32 44 14',
      ),
      shine(h.c),
    ],
    rear: (h) => [
      ...skull(h, 122, 53, true),
      hl(h, 'M0 0V60M-14 2Q-20 34 -16 70M14 2Q20 34 16 70M-28 10Q-36 40 -30 74M28 10Q36 40 30 74'),
    ],
  },
  {
    id: 'sidepart',
    zh: '旁分紳士頭',
    en: 'classic side-parted short hair',
    group: 'short',
    side: 'burn',
    bare: true,
    noCap: true,
    crown: (h) => [
      cloth(
        'M-50 78C-61 10 -36 -19 4 -19C42 -18 61 10 50 78C49 62 46 52 40 46C32 52 20 53 8 48C-6 43 -15 35 -20 25C-27 38 -46 48 -50 78Z',
        h.c,
      ),
      hl(
        h,
        'M-20 25Q-18 4 -8 -12M-19 24Q-4 8 22 6M-14 32Q10 20 38 26M-4 41Q18 34 45 44M-26 34Q-40 26 -46 34M-30 38Q-43 40 -47 52',
      ),
      shine(h.c),
    ],
    rear: (h) => [...skull(h, 122, 53, true), hl(h, 'M-22 -4Q8 20 12 60M-26 0Q-42 30 -38 66')],
  },
  {
    id: 'buzz',
    zh: '平頭',
    en: 'buzz cut',
    group: 'short',
    side: 'none',
    bare: true,
    noCap: true,
    crown: (h) => [
      cloth(
        'M-46 68C-52 8 -30 -6 0 -6C30 -6 52 8 46 68C44 46 32 36 0 36C-32 36 -44 46 -46 68Z',
        mix(h.c, '#d9b9a0', 0.3),
      ),
    ],
    rear: (h) => [
      cloth(
        'M-48 74C-54 8 -30 -6 0 -6C30 -6 54 8 48 74C47 98 38 110 26 114Q0 120 -26 114C-38 110 -47 98 -48 74Z',
        mix(h.c, '#d9b9a0', 0.3),
      ),
    ],
  },
  {
    id: 'bald',
    zh: '光頭',
    en: 'bald head',
    group: 'short',
    side: 'none',
    bare: true,
    noCap: true,
    rear: () => [],
  },
  {
    id: 'pixie',
    zh: '精靈短髮',
    en: 'pixie cut',
    group: 'short',
    side: 'burn',
    rear: (h) => skull(h, 118, 55, true),
  },
  {
    id: 'mohawk',
    zh: '龐克頭',
    en: 'spiky mohawk',
    group: 'short',
    side: 'none',
    bare: true,
    noCap: true,
    crown: (h) => [
      cloth(
        'M-44 62C-48 14 -30 -2 0 -2C30 -2 48 14 44 62C40 44 28 36 0 36C-28 36 -40 44 -44 62Z',
        mix(h.c, '#d9b9a0', 0.62),
      ),
      cloth(
        'M-15 40L-22 -4L-14 -12L-13 -40L-4 -26L2 -56L8 -28L17 -40L16 -10L23 -2L15 40Q0 32 -15 40Z',
        h.c,
      ),
    ],
    rear: (h) => [
      cloth(
        'M-48 74C-54 8 -30 -6 0 -6C30 -6 54 8 48 74C47 98 38 110 26 114Q0 120 -26 114C-38 110 -47 98 -48 74Z',
        mix(h.c, '#d9b9a0', 0.62),
      ),
      cloth(
        'M-14 122L-20 60L-20 0L-13 -40L-4 -26L2 -56L8 -28L17 -40L20 0L20 60L14 122L0 136Z',
        h.c,
      ),
    ],
  },
  {
    id: 'bob',
    zh: '鮑伯頭',
    en: 'chin-length bob',
    group: 'short',
    side: 'chin',
    loose: [140, 62, 'blunt'],
  },
  {
    id: 'finger',
    zh: '手推波紋短髮（1920 年代）',
    en: '1920s finger-wave bob',
    group: 'short',
    side: 'none',
    bare: true,
    noCap: true,
    back: (h) => [
      cloth(
        'M-46 70V112Q-40 124 -28 118Q-16 127 0 120Q16 127 28 118Q40 124 46 112V70Z',
        behind(h).c,
      ),
    ],
    crown: (h) => [
      cloth(
        'M-34 116C-52 116 -62 104 -57 91C-64 82 -62 70 -56 62C-61 14 -38 -16 3 -16C40 -16 61 14 56 62C62 70 64 82 57 91C62 104 52 116 34 116C44 110 47 101 43 92C50 83 49 74 45 67C47 56 41 49 32 47C20 45 14 53 2 50C-11 47 -15 33 -25 23C-30 37 -42 42 -45 56C-50 64 -50 74 -45 84C-41 95 -45 109 -34 116Z',
        h.c,
      ),
      /* 波紋：一道深、一道亮 */
      fillOnly(
        'M-23 20C-8 24 -4 36 10 36C24 36 32 26 47 34C34 34 28 45 12 43C-6 41 -10 30 -23 20ZM-20 8C-4 6 0 18 14 18C28 18 34 6 49 16C36 14 30 26 15 25C-2 24 -8 12 -20 8Z',
        strandInk(h.c),
        0.32,
      ),
      fillOnly(
        'M-18 14C-3 13 1 26 14 27C28 27 35 17 49 24C36 23 29 33 13 32C-3 31 -6 20 -18 14ZM-10 -4C4 -4 6 6 18 7C30 7 34 -1 42 3C34 4 30 13 18 12C4 11 0 1 -10 -4Z',
        glow(h.c),
        0.6,
      ),
      hl(
        h,
        'M-25 23Q-22 4 -8 -12M-30 30Q-44 32 -50 48M-33 20Q-47 22 -52 38M54 64Q49 74 54 88M-54 66Q-49 76 -54 90',
      ),
    ],
    rear: (h) => [
      cloth(
        'M2 -16C40 -16 61 14 57 60C63 70 65 82 58 91C64 104 54 118 40 116C32 126 18 126 10 118C2 126 -10 126 -16 118C-26 126 -40 124 -44 114C-58 114 -64 102 -58 90C-65 82 -63 70 -57 60C-61 14 -38 -16 2 -16Z',
        h.c,
      ),
      fillOnly(
        'M-55 28C-36 20 -20 38 0 30C20 22 36 38 56 28C36 46 20 32 0 40C-20 48 -36 30 -55 28ZM-59 60C-36 52 -20 70 0 62C20 54 36 70 59 60C36 78 20 64 0 72C-20 80 -36 62 -59 60ZM-59 92C-36 84 -20 102 0 94C20 86 36 102 59 92C36 110 20 96 0 104C-20 112 -36 94 -59 92Z',
        strandInk(h.c),
        0.32,
      ),
      fillOnly(
        'M-54 20C-36 12 -20 30 0 22C20 14 36 30 55 20C36 34 20 22 0 29C-20 36 -36 20 -54 20ZM-59 52C-36 44 -20 62 0 54C20 46 36 62 59 52C36 66 20 54 0 61C-20 68 -36 52 -59 52Z',
        glow(h.c),
        0.5,
      ),
    ],
  },
  {
    id: 'wolf',
    zh: '狼尾頭',
    en: 'wolf cut with layered ends',
    group: 'medium',
    side: 'chin',
    loose: [186, 60, 'layer'],
    rear: (h) => [
      ...fall(h, 186, 60, 'layer'),
      cloth(
        `M-54 58C-58 12 -37 -14 0 -14C37 -14 58 12 54 58L55 84${hem(
          [55, 84],
          [
            [62, 112, 42, 100],
            [32, 124, 20, 106],
            [6, 130, -6, 108],
            [-20, 126, -30, 104],
            [-46, 120, -55, 84],
          ],
        )}Z`,
        h.c,
      ),
      hl(
        h,
        flow([
          [42, 100],
          [20, 106],
          [-6, 108],
          [-30, 104],
        ]),
      ),
      shine(h.c, 1.05),
    ],
  },
  {
    id: 'shoulder',
    zh: '及肩直髮',
    en: 'shoulder-length straight hair',
    group: 'medium',
    side: 'chin',
    loose: [206, 62, 'straight'],
  },
  {
    id: 'shoulder-wavy',
    zh: '及肩捲髮',
    en: 'shoulder-length wavy hair',
    group: 'medium',
    side: 'chin',
    loose: [206, 68, 'wavy'],
  },
  {
    id: 'man-long',
    zh: '隨興中長髮',
    en: 'tousled chin-length hair tucked behind the ears',
    group: 'medium',
    side: 'burn',
    loose: [172, 56, 'layer'],
  },
  {
    id: 'afro',
    zh: '爆炸頭',
    en: 'big afro hair',
    group: 'medium',
    side: 'none',
    bare: true,
    noCap: true,
    back: (h) => fur([0, 44], 82, 76, h.c),
    crown: (h) => [
      cloth(
        'M-47 70C-52 46 -40 34 -28 38Q-14 26 0 34Q14 26 28 38C40 34 52 46 47 70L64 40L40 -20L-40 -20L-64 40Z',
        h.c,
        { stroke: h.c },
      ),
    ],
    rear: (h) => fur([0, 46], 84, 80, h.c),
  },
  {
    id: 'dreads',
    zh: '髒辮',
    en: 'dreadlocks',
    group: 'medium',
    side: 'none',
    back: (h) =>
      [-56, -44, -30, 30, 44, 56].flatMap((x, i) => [
        seam(`M${x * 0.8} 60Q${x * 1.15} 130 ${x} ${200 + (i % 3) * 12}`, INK, 15),
        seam(`M${x * 0.8} 60Q${x * 1.15} 130 ${x} ${200 + (i % 3) * 12}`, h.c, 10),
      ]),
    rear: (h) => [
      ...skull(h, 120),
      ...[-54, -40, -26, -12, 2, 16, 30, 44, 56].flatMap((x, i) => [
        seam(`M${x * 0.7} 40Q${x * 1.05} 120 ${x} ${206 + (i % 3) * 14}`, INK, 15),
        seam(`M${x * 0.7} 40Q${x * 1.05} 120 ${x} ${206 + (i % 3) * 14}`, h.c, 10),
      ]),
    ],
  },
  {
    id: 'long',
    zh: '長直髮',
    en: 'long straight hair',
    group: 'long',
    side: 'chest',
    loose: [336, 72, 'straight'],
  },
  {
    id: 'long-wavy',
    zh: '長捲髮',
    en: 'long wavy hair',
    group: 'long',
    side: 'chest',
    loose: [330, 82, 'wavy'],
  },
  {
    id: 'long-curly',
    zh: '蓬鬆長鬈髮',
    en: 'voluminous long curly hair',
    group: 'long',
    side: 'chest',
    loose: [310, 96, 'curly'],
  },
  {
    id: 'hime',
    zh: '公主切',
    en: 'long straight hime-cut hair',
    group: 'long',
    side: 'hime',
    loose: [370, 70, 'blunt'],
  },
  {
    id: 'very-long',
    zh: '超長髮',
    en: 'extremely long flowing hair past the waist',
    group: 'long',
    side: 'chest',
    loose: [590, 100, 'point'],
  },
  {
    id: 'half-up',
    zh: '半頭公主頭',
    en: 'half-up half-down hair',
    group: 'long',
    side: 'chest',
    loose: [320, 72, 'wavy'],
    rear: (h) => [
      ...fall(h, 320, 72, 'wavy'),
      cloth(
        'M-54 62C-58 12 -37 -14 0 -14C37 -14 58 12 54 62Q26 84 7 78C16 104 18 138 8 164Q6 176 0 184Q-8 172 -9 160C-18 134 -15 104 -7 78Q-26 84 -54 62Z',
        light(h.c, 0.05),
      ),
      hl(
        h,
        'M50 58Q30 40 6 74M-50 58Q-30 40 -6 74M34 66Q24 30 2 70M-34 66Q-24 30 -2 70M2 84Q4 124 0 160',
      ),
      shine(h.c, 1.05),
      tie(0, 78),
    ],
  },
  {
    id: 'ponytail',
    zh: '高馬尾',
    en: 'high ponytail',
    group: 'tied',
    side: 'chin',
    back: (h) => tail(h, 20, 10, 230, 27, 56),
    rear: (h) => [
      ...skull(h),
      pull(h, 0, 20),
      ...tail(h, 2, 12, 270, 32, 4),
      tie(0, 18, '#c9544d', 11),
    ],
  },
  {
    id: 'low-pony',
    zh: '低馬尾',
    en: 'low ponytail',
    group: 'tied',
    side: 'chin',
    back: (h) => tail(behind(h), 16, 140, 160, 18, 26),
    rear: (h) => [...skull(h), pull(h, 0, 122), ...tail(h, 1, 126, 190, 24, 3), tie(0, 126)],
  },
  {
    id: 'side-pony',
    zh: '側馬尾',
    en: 'side ponytail',
    group: 'tied',
    side: 'chin',
    back: (h) => tail(h, 44, 34, 210, 25, 32, 1),
    crown: () => [tie(50, 36, '#c9544d', 9)],
    rear: (h) => [
      ...tail(h, -44, 34, 210, 25, -34, 1),
      ...skull(h),
      pull(h, -46, 36),
      tie(-50, 36, '#c9544d', 9),
    ],
  },
  {
    id: 'twintails',
    zh: '雙馬尾',
    en: 'twin tails',
    group: 'tied',
    side: 'chin',
    back: (h) => both(() => tail(h, 44, 28, 280, 27, 40)),
    crown: () => pair([tie(50, 30, '#c9544d', 9)]),
    rear: (h) => [
      ...both(() => tail(h, 44, 28, 280, 27, 40)),
      ...skull(h),
      seam('M0 -6V130', dark(h.c, 0.4), 2.4),
      hl(h, 'M4 100Q30 70 46 36M-4 100Q-30 70 -46 36M4 40Q24 24 46 30M-4 40Q-24 24 -46 30'),
      ...pair([tie(50, 30, '#c9544d', 9)]),
    ],
  },
  {
    id: 'drills',
    zh: '捲捲雙馬尾',
    en: 'curly drill twin tails',
    group: 'tied',
    side: 'chin',
    back: (h) => both(() => tail(h, 44, 28, 240, 25, 38, 2)),
    crown: () => pair([tie(50, 30, '#c9544d', 9)]),
    rear: (h) => [
      ...both(() => tail(h, 44, 28, 240, 25, 38, 2)),
      ...skull(h),
      seam('M0 -6V130', dark(h.c, 0.4), 2.4),
      ...pair([tie(50, 30, '#c9544d', 9)]),
    ],
  },
  {
    id: 'low-twin',
    zh: '低雙馬尾',
    en: 'low twin tails',
    group: 'tied',
    side: 'chin',
    back: (h) => both(() => tail(behind(h), 38, 126, 190, 19, 22)),
    rear: (h) => [
      ...both(() => tail(h, 38, 122, 200, 20, 20)),
      ...skull(h),
      seam('M0 -6V136', dark(h.c, 0.4), 2.4),
      ...pair([tie(38, 122)]),
    ],
  },
  {
    id: 'braids',
    zh: '雙麻花辮',
    en: 'twin braids',
    group: 'tied',
    side: 'none',
    back: () => [],
    crown: undefined,
    rear: (h) => [
      ...both(() =>
        braid(
          h,
          [
            [36, 120],
            [48, 180],
            [46, 300],
          ],
          19,
        ),
      ),
      ...skull(h),
      seam('M0 -6V136', dark(h.c, 0.4), 2.4),
    ],
  },
  {
    id: 'braid',
    zh: '單條麻花辮',
    en: 'single long braid',
    group: 'tied',
    side: 'chin',
    rear: (h) => [
      ...skull(h),
      pull(h, 0, 116),
      ...braid(
        h,
        [
          [0, 126],
          [3, 200],
          [0, 330],
        ],
        25,
      ),
    ],
  },
  {
    id: 'side-braid',
    zh: '側邊麻花辮',
    en: 'loose side braid over the shoulder',
    group: 'tied',
    side: 'chin',
    rear: (h) => [...skull(h), pull(h, -36, 118)],
  },
  {
    id: 'bun',
    zh: '丸子頭',
    en: 'high top-knot bun',
    group: 'tied',
    side: 'chin',
    back: (h) => bun(h, 0, -20, 30),
    rear: (h) => [...skull(h), pull(h, 0, 4), ...bun(h, 0, -14, 31)],
  },
  {
    id: 'low-bun',
    zh: '低髮髻',
    en: 'elegant low chignon bun',
    group: 'tied',
    side: 'none',
    back: (h) => bun(behind(h), 0, 132, 34),
    rear: (h) => [...skull(h), pull(h, 0, 112), ...bun(h, 0, 122, 30)],
  },
  {
    id: 'double-bun',
    zh: '雙丸子頭',
    en: 'double buns (odango)',
    group: 'tied',
    side: 'chin',
    back: (h) => both(() => bun(h, 42, -4, 24)),
    rear: (h) => [
      ...both(() => bun(h, 42, -4, 25)),
      ...skull(h),
      seam('M0 -6V130', dark(h.c, 0.4), 2.4),
      hl(h, 'M4 110Q30 70 38 14M-4 110Q-30 70 -38 14'),
    ],
  },
  {
    id: 'crown-braid',
    zh: '盤髮辮',
    en: 'braided crown updo',
    group: 'tied',
    side: 'none',
    bare: false,
    crown: (h) =>
      braid(
        h,
        [
          [-46, 34],
          [-34, 8],
          [-14, -5],
          [14, -5],
          [34, 8],
          [46, 34],
        ],
        18,
        h.c,
      ),
    rear: (h) => [
      ...skull(h),
      pull(h, 0, 60),
      ...braid(
        h,
        [
          [-48, 80],
          [-30, 102],
          [0, 110],
          [30, 102],
          [48, 80],
        ],
        20,
        h.c,
      ),
    ],
  },
  {
    id: 'topknot',
    zh: '束髮（古裝男子）',
    en: 'long hair with a topknot, ancient Chinese style',
    group: 'tied',
    side: 'chest',
    loose: [310, 64, 'straight'],
    back: (h) => [...fall(behind(h), 310, 64, 'straight'), ...bun(h, 0, -20, 18)],
    crown: () => [cloth('M-14 -14H14L10 -26H-10Z', '#d3a84a'), seam('M-24 -20H24', '#d3a84a', 4)],
    bare: true,
    rear: (h) => [
      ...fall(h, 310, 64, 'straight'),
      pull(h, 0, 0),
      ...bun(h, 0, -18, 19),
      cloth('M-14 -12H14L10 -24H-10Z', '#d3a84a'),
    ],
  },
  {
    id: 'updo-ancient',
    zh: '古裝高髻',
    en: 'ornate ancient Chinese updo with looped buns',
    group: 'special',
    side: 'chest',
    loose: [300, 62, 'straight'],
    back: (h) => [
      ...fall(behind(h), 300, 62, 'straight'),
      ...both(() => [
        cloth('M6 -6C4 -58 44 -66 46 -34C47 -12 26 -2 16 4Z', h.c),
        cloth(oval(28, -34, 9, 11), '#ffffff', { fill: undefined }),
      ]),
    ],
    bare: false,
    rear: (h) => [
      ...fall(h, 300, 62, 'straight'),
      ...both(() => [
        cloth('M6 -4C4 -58 44 -66 46 -34C47 -10 26 0 16 6Z', h.c),
        hl(h, 'M12 -8C14 -46 36 -50 38 -34'),
      ]),
    ],
  },
  {
    id: 'shimada',
    zh: '日本髮髻',
    en: 'traditional Japanese nihongami updo',
    group: 'special',
    side: 'none',
    bare: true,
    noCap: true,
    back: (h) => bun(h, 0, -22, 36),
    crown: (h) => [
      cloth(
        'M-46 78C-76 66 -72 22 -46 8C-26 -12 26 -12 46 8C72 22 76 66 46 78C48 54 32 32 0 32C-32 32 -48 54 -46 78Z',
        h.c,
      ),
      hl(h, 'M-20 30Q-24 4 0 -4M20 30Q24 4 0 -4M-44 66Q-62 50 -46 24M44 66Q62 50 46 24'),
    ],
    rear: (h) => [
      cloth(
        'M-50 90C-76 70 -72 20 -46 6C-26 -12 26 -12 46 6C72 20 76 70 50 90C44 124 24 138 0 138C-24 138 -44 124 -50 90Z',
        h.c,
      ),
      ...bun(h, 0, -6, 38),
      cloth('M-26 24H26V34H-26Z', '#c0433f'),
    ],
  },
];
/** 正面：身體後面的頭髮 */
export const hairBack = (hair: Hair, h: Strand): Shape[] =>
  hair.back?.(h) ?? (hair.loose ? fall(behind(h), ...hair.loose) : []);
/** 背面 */
export const hairRear = (hair: Hair, h: Strand): Shape[] =>
  hair.rear?.(h) ?? (hair.loose ? fall(h, ...hair.loose) : []);
export const HAIRS: readonly Hair[] = HAIR;
export const HAIR_BY_ID: ReadonlyMap<string, Hair> = new Map(HAIR.map((h) => [h.id, h]));
export const HAIR_IDS = HAIR.map((h) => h.id);

/** 瀏海：每一種的下緣（從右邊耳上到左邊耳上），和分岔的地方 */
interface Fringe {
  cut: string;
  /** 髮絲從這裡往髮旋流 */
  to: readonly Pt[];
  root?: Pt;
}
const clumps = (from: Pt, lead: string, list: readonly Clump[], tailTo = 'Z'): Fringe => ({
  cut: `${lead}${hem(from, list)}${tailTo}`,
  to: list.map((c): Pt => [c[2], c[3]]),
});
const FRINGE: Record<BangId, Fringe> = {
  none: {
    cut: 'C51 56 41 38 24 33Q0 28 -24 33C-41 38 -51 56 -52 76Z',
    to: [
      [42, 46],
      [27, 34],
      [10, 30.5],
      [-8, 30.5],
      [-25, 33.5],
      [-41, 45],
    ],
  },
  full: {
    cut: 'C50 66 47 58 45 54Q45 62 43.5 68Q36 71 29 70.5L27 58L24 71.5Q12 73.5 2 73L0 60L-4 73Q-16 72.5 -26 70.5L-29 58L-31 70Q-38 69.5 -43.5 67Q-45 60 -45 54C-47 58 -50 66 -52 76Z',
    to: [
      [45, 54],
      [27, 58],
      [0, 60],
      [-29, 58],
      [-45, 54],
      [14, 70],
      [-15, 70],
    ],
  },
  airy: clumps([44, 54], 'C50 64 46 58 44 54', [
    [42, 78, 33, 46],
    [28, 66, 21, 42],
    [15, 76, 6, 40],
    [-1, 67, -8, 41],
    [-11, 77, -21, 43],
    [-29, 67, -35, 47],
    [-43, 78, -46, 55],
  ]),
  side: clumps([19, 26], 'C51 58 40 38 19 26', [
    [2, 60, -5, 52],
    [-14, 68, -21, 57],
    [-33, 74, -38, 62],
    [-47, 92, -52, 76],
  ]),
  curtain: {
    cut: `C52 88 51 100 46 110Q45 92 38 78Q28 56 4 25Q-20 56 -34 76Q-44 92 -46 110C-51 100 -52 88 -52 76Z`,
    to: [
      [38, 78],
      [24, 53],
      [46, 100],
      [-34, 76],
      [-20, 52],
      [-46, 100],
    ],
    root: [4, 4],
  },
  middle: {
    cut: 'C51 58 36 42 3 22C-30 42 -50 58 -52 76Z',
    to: [
      [44, 52],
      [28, 38],
      [14, 28],
      [-10, 29],
      [-26, 38],
      [-43, 52],
    ],
    root: [3, -4],
  },
  choppy: clumps([45, 56], 'C50 66 47 60 45 56', [
    [45, 88, 36, 52],
    [33, 72, 25, 46],
    [17, 82, 8, 44],
    [3, 69, -4, 43],
    [-9, 81, -18, 46],
    [-27, 70, -32, 50],
    [-43, 88, -46, 57],
  ]),
  oneeye: clumps([26, 30], 'C51 58 42 40 26 30', [
    [2, 104, -10, 90],
    [-20, 118, -28, 98],
    [-40, 114, -52, 76],
  ]),
  swept: clumps([46, 56], 'C51 66 48 60 46 56', [
    [47, 66, 37, 44],
    [37, 62, 24, 38],
    [20, 60, 6, 35],
    [-2, 57, -14, 36],
    [-26, 58, -33, 42],
    [-45, 64, -48, 56],
  ]),
  spiky: clumps([44, 52], 'C52 66 48 58 44 52', [
    [51, 78, 33, 45],
    [32, 70, 18, 42],
    [8, 78, -2, 41],
    [-12, 74, -20, 44],
    [-34, 72, -36, 49],
    [-50, 80, -48, 58],
  ]),
};
/** 兩側垂在臉旁邊的 */
const LOCKS: Record<NonNullable<Hair['side']>, readonly [shape: string, lines: string]> = {
  none: ['', ''],
  burn: ['M42 40C52 48 54.5 70 50 91Q48.5 101 44.5 107Q45 95 43.5 86Q46 68 46 54Z', ''],
  chin: [
    'M42 36C59 48 65 92 58 140Q56 150 50 158Q51 149 49 141Q47 152 40 161Q43 142 42 124Q41 104 43.5 92Q46 72 46 54Z',
    'M46 60Q54 96 49 141M52 66Q60 104 57 136',
  ],
  chest: [
    'M42 36C61 50 68 112 63 186C62 222 58 248 50 270Q51 256 48 246Q45 258 38 266C45 224 45 180 42 140Q40 110 43.5 92Q46 72 46 54Z',
    'M46 60Q56 130 48 246M52 66Q63 140 57 230M44 118Q50 180 45 228',
  ],
  hime: [
    'M42 36C59 46 63 80 61 143Q50 147 38 144Q41 108 43.5 92Q46 72 46 54Z',
    'M46 60Q53 98 50 141M52 66Q59 104 56 141',
  ],
};
/** 正面、臉的上面：髮頂、瀏海、兩側。`under` 是臉：瀏海在額頭上落一圈影子 */
export function hairFront(
  hair: Hair,
  bangs: BangId,
  h: Strand,
  under?: { skin: string; face: string },
): Shape[] {
  if (hair.id === 'bald') return [];
  const out: Shape[] = [];
  const c = h.c;
  const cast = (d: string): Shape[] =>
    under
      ? [
          {
            type: 'group',
            clip: under.face,
            items: [
              { type: 'group', x: 1.5, y: 6.5, items: [fillOnly(d, skinShade(under.skin), 0.9)] },
            ],
          },
        ]
      : [];
  if (hair.crown && hair.noCap) {
    const top = hair.crown(h);
    const big = top.find((v) => v.type === 'path' && v.stroke === INK);
    return [...(big?.type === 'path' ? cast(big.d) : []), ...top];
  }
  const [lock, lines] = LOCKS[hair.side ?? 'none'];
  const b: BangId = hair.bare && bangs !== 'middle' ? 'none' : bangs;
  const f = FRINGE[b];
  /* 蓬亂短髮的外框是翹起來的；其他都是順順的一圈 */
  const cap = hair.id === 'textured' ? `${TOUSLED}L52 76${f.cut}` : CAP + f.cut;
  out.push(...cast(cap));
  if (lock) out.push(...pair([cloth(lock, c), ...(lines ? [hl(h, lines)] : [])]));
  if (hair.id === 'side-braid')
    out.push(
      mirror(
        braid(
          h,
          [
            [48, 100],
            [57, 164],
            [44, 280],
          ],
          21,
        ),
      ),
    );
  if (hair.id === 'braids')
    out.push(
      ...pair([
        cloth('M36 38C53 50 57 88 53 120L43 121Q46 78 31 48Z', c),
        ...braid(
          h,
          [
            [49, 118],
            [58, 180],
            [54, 292],
          ],
          20,
        ),
      ]),
    );
  out.push(cloth(cap, c), hl(h, flow(f.to, f.root)), shine(c));
  if (hair.crown) out.push(...hair.crown(h));
  return out;
}

/* ---------- 種族 ---------- */

export interface Race {
  id: string;
  zh: string;
  en: string;
  /** 換成這個種族時建議的膚色（不強制） */
  skin?: string;
  ears?: 'human' | 'elf' | 'none' | 'fin';
  /** 頭上（頭髮上面）：耳朵、角、光環 */
  head?: (c: { hair: string; skin: string; rear: boolean }) => Shape[];
  /** 身體後面：尾巴、翅膀（背面時在最上面） */
  back?: (c: { hair: string; skin: string; rear: boolean; f: Frame }) => Shape[];
  face?: (c: { skin: string }) => Shape[];
}
const beast =
  (outer: string, inner: string) =>
  (c: { hair: string; rear: boolean }): Shape[] =>
    pair([cloth(outer, c.hair), ...(c.rear ? [] : [fillOnly(inner, '#eeb3ac', 0.9)])]);
const swish =
  (d: string, w: number, tipD?: string) =>
  (c: { hair: string }): Shape[] => [
    seam(d, INK, w + 5),
    seam(d, c.hair, w),
    ...(tipD ? [cloth(tipD, light(c.hair, 0.65))] : []),
  ];
const feather = (c: string): Shape[] => {
  const q = (x: number, y: number, len: number, a: number): Shape =>
    at(
      x,
      y,
      [
        cloth(
          `M-9 0C-13 ${len * 0.5} -8 ${len * 0.86} 0 ${len}C9 ${len * 0.86} 13 ${len * 0.5} 9 0Z`,
          c,
        ),
      ],
      { rotate: a },
    );
  const row = (n: number, len: number, k: number) =>
    Array.from({ length: n }, (_, i) =>
      q(26 + i * 15 * k, 196 - i * 9 * k + (i > 5 ? (i - 5) * 4 : 0), len - i * 6, -14 - i * 7.5),
    );
  return pair([
    ...row(10, 210, 1),
    ...row(9, 128, 0.98),
    ...row(8, 66, 0.98),
    cloth('M18 206C40 158 96 118 158 110C176 108 178 124 164 128C116 140 70 172 34 218Z', c),
  ]);
};
export const RACES: readonly Race[] = [
  { id: 'human', zh: '人類', en: 'human' },
  { id: 'elf', zh: '精靈', en: 'elf with long pointed ears', ears: 'elf' },
  {
    id: 'dark-elf',
    zh: '黑暗精靈',
    en: 'dark elf with long pointed ears',
    ears: 'elf',
    skin: '#8a7a8e',
  },
  { id: 'dwarf', zh: '矮人', en: 'stout fantasy dwarf' },
  {
    id: 'orc',
    zh: '半獸人',
    en: 'half-orc with small tusks',
    ears: 'elf',
    skin: '#8fa86f',
    face: () => pair([cloth('M8 121L12 109L15 121Z', '#fdf8ea', { width: 1.6 })]),
  },
  {
    id: 'cat',
    zh: '貓耳',
    en: 'catfolk with cat ears and a tail',
    ears: 'none',
    head: beast('M16 2L46 -36L55 26Q40 6 16 2Z', 'M27 0L43 -22L48 13Q38 3 27 0Z'),
    back: swish('M10 440C80 470 120 540 96 620C84 660 110 690 136 676', 15),
  },
  {
    id: 'dog',
    zh: '犬耳',
    en: 'dogfolk with floppy dog ears and a fluffy tail',
    ears: 'none',
    head: beast(
      'M22 -2C46 -16 70 4 72 44C70 62 54 58 48 36Q42 12 22 -2Z',
      'M44 6C58 8 64 28 64 44C58 46 54 34 50 24Z',
    ),
    back: (c) => [
      cloth('M8 436C70 430 110 470 122 530C126 566 96 570 84 540C66 498 40 470 8 462Z', c.hair),
    ],
  },
  {
    id: 'fox',
    zh: '狐耳',
    en: 'fox spirit with fox ears and a big bushy tail',
    ears: 'none',
    head: beast('M14 0L52 -48L57 28Q40 4 14 0Z', 'M28 -4L48 -30L50 14Q40 0 28 -4Z'),
    back: (c) => [
      cloth(
        'M6 436C90 420 176 470 172 570C170 640 130 690 96 706C104 660 92 600 60 540C44 506 24 470 6 462Z',
        c.hair,
      ),
      cloth(
        'M172 584C168 646 130 690 96 706C101 680 99 652 91 624C116 640 150 620 172 584Z',
        light(c.hair, 0.75),
      ),
    ],
  },
  {
    id: 'wolf',
    zh: '狼耳',
    en: 'werewolf-blooded with wolf ears and a shaggy tail',
    ears: 'none',
    head: beast('M16 2L44 -42L58 22L48 18Q36 4 16 2Z', 'M28 -2L43 -26L49 10Q38 0 28 -2Z'),
    back: (c) => [
      cloth(
        'M8 436C60 444 104 480 118 560L128 600L112 592L112 640L94 612L86 632C86 570 60 500 8 464Z',
        c.hair,
      ),
    ],
  },
  {
    id: 'rabbit',
    zh: '兔耳',
    en: 'rabbitfolk with tall rabbit ears',
    ears: 'none',
    head: beast(
      'M10 0C-2 -50 6 -102 24 -106C44 -106 44 -44 34 4Q22 -4 10 0Z',
      'M17 -8C10 -48 15 -88 24 -92C34 -90 34 -44 28 -6Z',
    ),
    back: (c) => (c.rear ? fur([0, 446], 24, 22, light(c.hair, 0.4)) : []),
  },
  {
    id: 'demon',
    zh: '惡魔',
    en: 'demon with curved horns and a spade-tipped tail',
    ears: 'elf',
    head: (c) =>
      pair([
        cloth('M24 4C30 -28 58 -40 76 -66C82 -36 70 -4 42 18Z', '#4a3a44'),
        fold(`M34 -8L52 2M44 -22L62 -12M56 -36L72 -28`, '#4a3a44', c.rear ? 0.5 : 0.8),
      ]),
    back: () => [
      seam('M8 440C90 460 130 540 98 620C80 670 112 706 146 690', INK, 11),
      seam('M8 440C90 460 130 540 98 620C80 670 112 706 146 690', '#8a3340', 6.5),
      cloth('M140 694L148 664L178 676L160 706Z', '#8a3340'),
    ],
  },
  {
    id: 'dragon',
    zh: '龍裔',
    en: 'dragonborn with horns, scales on the cheeks and a thick tail',
    ears: 'fin',
    head: () =>
      pair([
        cloth('M22 2C26 -20 44 -34 80 -40C70 -14 58 6 38 16Z', '#c9b48a'),
        fold('M34 -8L46 2M48 -20L58 -10', '#c9b48a', 0.8),
      ]),
    face: (c) =>
      pair([
        path('M31 104l6 -5l5 6M30 112l6 -5l5 5', {
          stroke: mix(c.skin, '#2f6f5e', 0.7),
          width: 2.4,
        }),
      ]),
    back: () => [
      cloth(
        'M4 430C70 440 140 500 150 610C154 680 196 720 226 716C176 748 110 716 100 640C92 560 56 500 4 474Z',
        '#4c8570',
      ),
      fold('M60 470L78 454M94 510L116 498M112 562L138 558M120 622L146 626', '#4c8570', 0.8),
    ],
  },
  {
    id: 'angel',
    zh: '天使',
    en: 'angel with white feathered wings and a halo',
    back: () => feather('#fbfaf6'),
    head: () => [
      path(oval(0, -30, 42, 11), { stroke: INK, width: 10 }),
      path(oval(0, -30, 42, 11), { stroke: '#f1cf62', width: 6 }),
    ],
  },
  {
    id: 'fallen',
    zh: '墮天使',
    en: 'fallen angel with black feathered wings and a cracked halo',
    back: () => feather('#3a3642'),
    head: () => [
      path(oval(0, -30, 42, 11), { stroke: INK, width: 10, dash: [90, 14] }),
      path(oval(0, -30, 42, 11), { stroke: '#8a7fa0', width: 6, dash: [90, 14] }),
    ],
  },
  {
    id: 'vampire',
    zh: '吸血鬼',
    en: 'vampire with small fangs',
    skin: '#efe6ea',
    ears: 'elf',
    face: () => pair([cloth('M5 121L8 129L10 121Z', '#ffffff', { width: 1.2 })]),
    back: () =>
      pair([
        cloth(
          'M20 214C40 150 110 110 190 104C176 128 176 150 184 176C156 170 140 184 134 212C112 200 92 212 88 238C68 224 40 226 26 250Z',
          '#3b2b3c',
        ),
        fold('M30 214L188 106M34 222L182 174M34 232L132 210', '#3b2b3c', 0.7),
      ]),
  },
  {
    id: 'fairy',
    zh: '妖精',
    en: 'fairy with translucent insect wings',
    ears: 'elf',
    back: () =>
      pair([
        {
          type: 'group',
          opacity: 0.72,
          items: [
            cloth('M14 236C50 130 150 60 206 92C236 140 130 250 22 262Z', '#c8ece6'),
            cloth('M14 260C80 262 150 320 140 376C110 408 40 340 18 280Z', '#d8e2f7'),
            fold(
              'M20 244Q110 170 196 104M20 252Q110 210 176 186M22 272Q80 300 130 368',
              '#7fb8b0',
              0.8,
            ),
          ],
        },
      ]),
  },
  {
    id: 'mermaid',
    zh: '人魚後裔',
    en: 'merfolk descendant with fin-shaped ears and faint scales',
    ears: 'fin',
    face: () => pair([path('M30 104q4 -5 8 0M34 110q4 -5 8 0', { stroke: '#4a9aa8', width: 2 })]),
  },
  {
    id: 'robot',
    zh: '機械人偶',
    en: 'android with visible seams and mechanical joints',
    ears: 'none',
    head: () =>
      pair([
        cloth('M44 70H58V104H44Z', '#c4cad2'),
        circle(52, 87, 4, { fill: '#58d6e0', stroke: INK, width: 1.4 }),
      ]),
  },
  {
    id: 'ghost',
    zh: '幽靈',
    en: 'translucent ghost with a pale glow',
    skin: '#e6ecf4',
    head: (c) => (c.rear ? [] : [cloth('M0 -14L-17 12H17Z', '#ffffff')]),
  },
  {
    id: 'zombie',
    zh: '不死者',
    en: 'undead with stitches on the skin',
    skin: '#b9c2ae',
    face: () => [seam('M-36 74L-20 118M-39 84l9 -4M-35 95l9 -4M-30 107l9 -4', '#5a4a4a', 2.2)],
  },
];
export const RACE_BY_ID: ReadonlyMap<string, Race> = new Map(RACES.map((r) => [r.id, r]));
