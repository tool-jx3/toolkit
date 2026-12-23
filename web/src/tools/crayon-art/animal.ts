/** 角色：身體、耳朵、尾巴、花紋、頭髮、衣服、帽子、表情，一層一層疊起來。座標以身體中央為 (0, 0)，高約 340 */
import { drawItem, fire, flower, ITEM_IDS, type ItemId, itemSpec, leaf, tie } from './items';
import {
  area,
  at,
  blob,
  both,
  box,
  dark,
  ell,
  flap,
  group,
  heart,
  line,
  type Mark,
  mix,
  type Pt,
  pale,
  patch,
  poly,
  starPts,
  sym,
  WHITE,
} from './marks';

export interface Look {
  body: BodyId;
  ears: EarId;
  tail: TailId;
  back: BackId;
  pattern: PatternId;
  hair: HairId;
  eyes: EyeId;
  mouth: MouthId;
  nose: NoseId;
  blush: BlushId;
  hat: HatId;
  neck: NeckId;
  wear: WearId;
  hands: HandId;
  hold: ItemId | 'none';
  /** 身體 */
  main: string;
  /** 花紋、肚子、耳尖 */
  second: string;
  /** 耳朵裡面與腮紅 */
  pink: string;
  hairColor: string;
  hatColor: string;
  neckColor: string;
  wearColor: string;
  holdColor: string;
}

/* ---------- 身體 ---------- */

interface Body {
  name: string;
  d: string;
  /** 頭頂的 y、頭的半寬（帽子、頭髮照這個縮放） */
  top: number;
  hw: number;
  /** 臉的中心與大小 */
  face: readonly [y: number, scale: number];
  /** 圍巾的高度與半寬 */
  neck: readonly [y: number, half: number];
  /** 耳朵的根部 */
  ear: readonly [x: number, y: number, tilt: number];
  tail: readonly [x: number, y: number];
  hand: readonly [x: number, y: number];
  feet: readonly [x: number, y: number] | null;
}
export const BODIES = {
  bean: {
    name: '豆豆',
    d: sym([
      [0, -150],
      [68, -140],
      [116, -96],
      [128, -36],
      [120, 14],
      [128, 62],
      [146, 112],
      [128, 158],
      [68, 172],
      [0, 174],
    ]),
    top: -150,
    hw: 126,
    face: [-42, 1],
    neck: [30, 116],
    ear: [74, -120, 14],
    tail: [118, 118],
    hand: [44, 74],
    feet: [66, 168],
  },
  snow: {
    name: '兩節',
    d: sym([
      [0, -168],
      [70, -152],
      [112, -100],
      [112, -42],
      [82, 14],
      [98, 48],
      [136, 104],
      [126, 158],
      [68, 180],
      [0, 182],
    ]),
    top: -168,
    hw: 114,
    face: [-70, 0.94],
    neck: [16, 86],
    ear: [68, -138, 15],
    tail: [118, 122],
    hand: [46, 72],
    feet: [66, 176],
  },
  round: {
    name: '圓球',
    d: sym([
      [0, -128],
      [84, -112],
      [142, -50],
      [156, 26],
      [134, 104],
      [76, 150],
      [0, 158],
    ]),
    top: -128,
    hw: 138,
    face: [-6, 1.06],
    neck: [76, 138],
    ear: [86, -96, 20],
    tail: [142, 82],
    hand: [58, 92],
    feet: [60, 152],
  },
  egg: {
    name: '蛋形',
    d: sym([
      [0, -166],
      [62, -146],
      [106, -80],
      [128, 0],
      [136, 84],
      [112, 148],
      [56, 174],
      [0, 176],
    ]),
    top: -166,
    hw: 104,
    face: [-46, 0.94],
    neck: [30, 124],
    ear: [56, -138, 12],
    tail: [128, 116],
    hand: [50, 78],
    feet: [60, 170],
  },
  tall: {
    name: '長長的',
    d: sym([
      [0, -206],
      [58, -196],
      [94, -150],
      [98, -92],
      [90, -20],
      [92, 70],
      [106, 134],
      [88, 178],
      [44, 188],
      [0, 188],
    ]),
    top: -206,
    hw: 96,
    face: [-112, 0.8],
    neck: [-44, 92],
    ear: [56, -178, 13],
    tail: [96, 140],
    hand: [36, 14],
    feet: [50, 184],
  },
  loaf: {
    name: '趴著',
    d: sym([
      [0, -66],
      [96, -60],
      [168, -14],
      [190, 66],
      [172, 128],
      [100, 146],
      [0, 148],
    ]),
    top: -66,
    hw: 142,
    face: [34, 1],
    neck: [106, 178],
    ear: [98, -48, 20],
    tail: [170, 66],
    hand: [70, 126],
    feet: null,
  },
  flat: {
    name: '攤平',
    d: sym([
      [0, 8],
      [104, 14],
      [184, 60],
      [208, 116],
      [164, 148],
      [0, 152],
    ]),
    top: 8,
    hw: 146,
    face: [82, 0.9],
    neck: [130, 196],
    ear: [104, 26, 26],
    tail: [190, 100],
    hand: [86, 138],
    feet: null,
  },
  drop: {
    name: '史萊姆',
    d: sym([
      [0, -160],
      [22, -120],
      [74, -64],
      [132, 6],
      [158, 84],
      [132, 144],
      [60, 158],
      [0, 160],
    ]),
    top: -128,
    hw: 92,
    face: [36, 1.02],
    neck: [92, 152],
    ear: [62, -60, 26],
    tail: [150, 100],
    hand: [64, 108],
    feet: null,
  },
  ghost: {
    name: '幽靈',
    d: 'M0 -158C82 -158 124 -100 126 -30C128 40 134 92 146 136C150 168 116 172 98 150C80 176 48 180 32 154C16 178 -16 178 -32 154C-48 180 -80 176 -98 150C-116 172 -150 168 -146 136C-134 92 -128 40 -126 -30C-124 -100 -82 -158 0 -158Z',
    top: -158,
    hw: 122,
    face: [-44, 1],
    neck: [30, 122],
    ear: [74, -122, 15],
    tail: [130, 110],
    hand: [70, 48],
    feet: null,
  },
  mochi: {
    name: '麻糬',
    d: sym([
      [0, -74],
      [92, -66],
      [150, -14],
      [164, 58],
      [140, 118],
      [72, 142],
      [0, 146],
    ]),
    top: -74,
    hw: 130,
    face: [26, 1.04],
    neck: [94, 158],
    ear: [84, -56, 18],
    tail: [150, 72],
    hand: [66, 104],
    feet: [66, 138],
  },
} satisfies Record<string, Body>;
export type BodyId = keyof typeof BODIES;

/* ---------- 耳朵與頭上長的 ---------- */

/** 右邊的一隻，根部在 (0, 0)，往上長 */
type Ear = readonly [
  name: string,
  draw: (k: Look) => Mark[],
  opt?: { single?: boolean; under?: boolean; straight?: boolean; over?: boolean },
];
const inner = (d: string, c: string) => patch(d, c, { soft: 3, alpha: 0.85 });
export const EARS = {
  none: ['沒有', () => []],
  cat: [
    '貓',
    (k) =>
      flap('M-40 14C-38 -30 -24 -64 -6 -80C18 -64 40 -30 46 22', k.main, [
        inner('M-20 12C-18 -20 -10 -42 -2 -54C14 -40 24 -14 28 20Z', k.pink),
      ]),
  ],
  catFold: [
    '摺耳貓',
    (k) => [
      ...flap('M-36 10C-28 -18 -4 -34 20 -30C40 -20 46 0 44 22', k.main),
      line('M-24 -4C-6 4 22 8 42 6', 0.7),
    ],
  ],
  rabbit: [
    '兔子',
    (k) =>
      flap('M-32 12C-48 -60 -38 -136 -6 -142C30 -138 38 -60 34 18', k.main, [
        inner('M-16 4C-26 -60 -18 -112 -4 -118C16 -112 20 -50 18 8Z', k.pink),
      ]),
  ],
  rabbitBend: [
    '兔子（一邊垂下）',
    (k) =>
      flap(
        'M-32 12C-44 -50 -34 -110 -2 -114C44 -118 92 -90 84 -58C70 -42 44 -62 24 -66C26 -40 32 -10 34 18',
        k.main,
        [inner('M-14 4C-22 -48 -16 -86 0 -92C10 -90 12 -50 16 6Z', k.pink)],
      ),
  ],
  lop: [
    '垂耳兔',
    (k) => [
      area(
        blob([
          [-20, 4],
          [16, -14],
          [52, 16],
          [66, 84],
          [54, 134],
          [28, 132],
          [16, 80],
          [2, 34],
        ]),
        k.main,
        {
          inside: [
            inner(
              blob([
                [30, 40],
                [48, 60],
                [50, 110],
                [36, 112],
                [26, 70],
              ]),
              k.pink,
            ),
          ],
        },
      ),
    ],
    { over: true, straight: true },
  ],
  bear: [
    '熊',
    (k) =>
      flap('M-40 14C-52 -44 50 -60 46 20', k.main, [
        inner('M-20 10C-26 -24 28 -34 26 16Z', k.pink),
      ]),
  ],
  mouse: [
    '老鼠',
    (k) => [area(ell(16, -34, 54, 52), k.main, { inside: [inner(ell(16, -30, 34, 32), k.pink)] })],
    { under: true },
  ],
  fox: [
    '狐狸',
    (k) =>
      flap('M-42 14C-46 -44 -30 -84 -2 -108C28 -82 46 -36 48 24', k.main, [
        patch('M-60 -60C-20 -70 30 -66 70 -54L40 -130L-40 -130Z', k.second),
        inner('M-20 12C-20 -22 -10 -44 0 -58C14 -40 24 -12 28 20Z', pale(k.pink, 0.3)),
      ]),
  ],
  dog: [
    '狗（垂耳）',
    (k) => [
      area(
        blob([
          [-24, 2],
          [14, -16],
          [48, 10],
          [62, 62],
          [44, 96],
          [18, 80],
          [4, 40],
        ]),
        k.second,
      ),
    ],
    { over: true, straight: true },
  ],
  shiba: [
    '柴犬',
    (k) =>
      flap('M-34 12C-36 -28 -22 -56 -2 -68C22 -54 38 -24 42 20', k.main, [
        inner('M-14 10C-14 -14 -8 -30 0 -40C10 -30 20 -8 24 16Z', WHITE),
      ]),
  ],
  sheep: [
    '綿羊（捲角）',
    (k) => [
      area(
        blob([
          [14, 20],
          [48, 14],
          [76, 30],
          [62, 48],
          [28, 44],
        ]),
        k.main,
      ),
      area(
        'M-10 6C-20 -44 48 -56 58 -14C64 22 18 32 14 6C12 -10 34 -14 36 -2C28 -4 26 6 34 8C46 2 40 -26 22 -20C6 -14 10 14 4 18Z',
        k.second,
      ),
    ],
  ],
  cow: [
    '牛',
    (k) => [
      ...flap('M-22 8C-34 -34 -14 -58 6 -62C0 -40 8 -14 14 10', k.second),
      area(
        blob([
          [18, 18],
          [52, -4],
          [88, 6],
          [78, 32],
          [40, 42],
        ]),
        k.main,
        {
          inside: [
            inner(
              blob([
                [34, 20],
                [56, 8],
                [74, 14],
                [66, 26],
                [44, 32],
              ]),
              k.pink,
            ),
          ],
        },
      ),
    ],
  ],
  deer: [
    '鹿角',
    (k) => [
      line(
        'M-6 6C-10 -40 6 -62 4 -112M-4 -34C16 -40 34 -54 36 -84M0 -66C-18 -72 -26 -84 -26 -100',
        1.7,
        dark(k.second, 0.36),
      ),
      area(
        blob([
          [14, 22],
          [46, -6],
          [86, -2],
          [78, 26],
          [40, 42],
        ]),
        k.main,
        {
          inside: [
            inner(
              blob([
                [34, 18],
                [54, 4],
                [74, 8],
                [64, 22],
                [44, 30],
              ]),
              k.pink,
            ),
          ],
        },
      ),
    ],
  ],
  dragon: [
    '龍角',
    (k) => [
      ...flap('M-26 10C-28 -36 -6 -72 28 -92C26 -58 22 -20 18 12', k.second, [
        line('M-24 -14L20 -20M-14 -40L22 -46', 0.5),
      ]),
      area(
        poly([
          [34, 18],
          [82, -8],
          [70, 20],
          [90, 34],
          [56, 44],
        ]),
        k.main,
        { w: 0.9 },
      ),
    ],
  ],
  devil: ['小惡魔角', (k) => flap('M-22 10C-30 -26 -20 -56 14 -74C10 -52 18 -22 20 14', k.second)],
  oni: [
    '鬼角',
    (k) =>
      flap('M-24 8C-18 -28 -8 -56 0 -74C10 -56 20 -28 26 12', k.second, [
        line('M-18 -14L20 -14M-12 -36L12 -36', 0.5),
      ]),
  ],
  unicorn: [
    '獨角',
    (k) =>
      flap('M-26 14C-20 -30 -8 -74 0 -104C10 -74 20 -30 26 14', k.second, [
        line('M-26 -4L20 -20M-18 -32L14 -46M-10 -60L8 -70', 0.6),
      ]),
    { single: true, straight: true },
  ],
  elf: [
    '精靈耳',
    (k) => [
      area('M-4 40C30 20 74 6 112 2C100 40 66 74 14 82Z', k.main, {
        inside: [inner('M24 48C50 36 74 24 92 16C80 40 56 58 28 64Z', k.pink)],
      }),
    ],
    { under: true, straight: true },
  ],
  axolotl: [
    '六角恐龍',
    (k) => [
      ...[-34, 0, 34].map((r) =>
        group(
          [
            area(
              blob([
                [0, -12],
                [40, -18],
                [82, 0],
                [40, 18],
                [0, 12],
              ]),
              k.second,
              { w: 0.9, inside: [line('M10 0L64 0', 0.5)] },
            ),
          ],
          { x: 26, y: 50, rotate: r - 14 },
        ),
      ),
    ],
    { under: true, straight: true },
  ],
  bird: [
    '羽冠',
    (k) => [
      ...[-34, 0, 34].map((r) =>
        group(
          [
            area(
              blob([
                [-12, 8],
                [-14, -34],
                [0, -62],
                [14, -34],
                [12, 8],
              ]),
              k.second,
              { w: 0.9 },
            ),
          ],
          { rotate: r, y: 6 },
        ),
      ),
    ],
    { single: true, under: true, straight: true },
  ],
  antenna: [
    '觸角',
    (k) => [
      line('M-14 8C-18 -40 -4 -74 26 -90', 1),
      area(ell(32, -94, 15), k.second, { w: 0.8, flat: true }),
    ],
  ],
  sprout: [
    '嫩芽',
    () => [
      line('M0 12C2 -10 0 -24 0 -36', 1.1, '#6f9a5f'),
      group(leaf(62, '#9cc987'), { y: -34, rotate: -30 }),
      group(leaf(54, '#9cc987'), { y: -34, rotate: -152 }),
    ],
    { single: true, straight: true },
  ],
  flowerTop: [
    '頭上開花',
    (k) => [line('M0 12L0 -30', 1.1, '#6f9a5f'), at(0, -52, flower(k.second, '#fbd36b', 40))],
    { single: true, straight: true },
  ],
  flame: ['火焰', () => [at(0, -34, fire(1.7))], { single: true, straight: true }],
} satisfies Record<string, Ear>;
export type EarId = keyof typeof EARS;

/* ---------- 尾巴（根部 (0, 0)，往右上長） ---------- */

type Part = readonly [name: string, draw: (k: Look) => Mark[]];
const tube = (pts: readonly Pt[], w: number, c: string, inside: readonly Mark[] = []): Mark => {
  /* 沿著中線往兩邊展開成一條 */
  const side = (s: 1 | -1) =>
    pts.map(([x, y], i) => {
      const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [x - ((b[1] - a[1]) / l) * w * s, y + ((b[0] - a[0]) / l) * w * s] as const;
    });
  const e = pts[pts.length - 1]!;
  const q = pts[pts.length - 2]!;
  const l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1;
  const tip = [e[0] + ((e[0] - q[0]) / l) * w, e[1] + ((e[1] - q[1]) / l) * w] as const;
  return area(blob([...side(1), tip, ...side(-1).reverse()]), c, { inside });
};
export const TAILS = {
  none: ['沒有', () => []],
  cat: [
    '貓',
    (k) => [
      tube(
        [
          [-20, 30],
          [40, 26],
          [74, -10],
          [62, -56],
          [82, -92],
        ],
        15,
        k.main,
        [patch(box(20, -140, 120, 74, 0), k.second)],
      ),
    ],
  ],
  catCurl: [
    '捲起來',
    (k) => [
      tube(
        [
          [-20, 24],
          [44, 22],
          [82, -10],
          [74, -52],
          [40, -50],
          [42, -24],
        ],
        14,
        k.main,
      ),
    ],
  ],
  fox: [
    '狐狸',
    (k) => [
      area(
        blob([
          [-20, 34],
          [40, 40],
          [96, 4],
          [106, -58],
          [76, -112],
          [48, -76],
          [16, -46],
          [-10, 0],
        ]),
        k.main,
        {
          inside: [
            patch(
              blob([
                [30, -74],
                [60, -58],
                [84, -66],
                [120, -50],
                [130, -140],
                [40, -140],
              ]),
              k.second,
            ),
          ],
        },
      ),
    ],
  ],
  puff: [
    '毛球',
    (k) => [
      area(
        blob([
          [14, -30],
          [44, -34],
          [66, -14],
          [68, 14],
          [46, 34],
          [14, 32],
          [-6, 8],
        ]),
        k.second,
      ),
    ],
  ],
  dog: [
    '柴犬捲尾',
    (k) => [
      area(
        'M-20 24C-6 -40 66 -56 74 -6C78 36 26 40 28 6C30 -14 52 -12 50 2C44 0 40 8 46 12C62 2 50 -28 28 -16C10 -4 16 28 22 40Z',
        k.main,
      ),
    ],
  ],
  squirrel: [
    '松鼠',
    (k) => [
      area(
        blob([
          [-24, 44],
          [36, 46],
          [86, 14],
          [98, -46],
          [78, -104],
          [30, -110],
          [18, -76],
          [44, -60],
          [36, -20],
          [0, 0],
        ]),
        k.main,
        {
          inside: [
            line('M14 26C56 8 70 -30 62 -70', 0.6),
            line('M56 -88C46 -92 36 -88 34 -80', 0.6),
          ],
        },
      ),
    ],
  ],
  mouse: ['細長', (k) => [line('M-10 24C50 40 70 0 60 -30C54 -56 80 -70 92 -56', 1.7, k.pink)]],
  dragon: [
    '龍',
    (k) => [
      tube(
        [
          [-30, 30],
          [30, 40],
          [80, 14],
          [96, -40],
        ],
        20,
        k.main,
      ),
      area(
        poly([
          [96, -96],
          [122, -48],
          [96, -52],
          [70, -40],
        ]),
        k.second,
        { w: 0.9 },
      ),
      ...[
        [34, 14, -10],
        [66, -2, -40],
      ].map(([x, y, r]) =>
        group(
          [
            area(
              poly([
                [-10, 4],
                [0, -18],
                [10, 4],
              ]),
              k.second,
              { w: 0.7, flat: true },
            ),
          ],
          { x, y, rotate: r },
        ),
      ),
    ],
  ],
  devil: [
    '小惡魔',
    (k) => [
      line('M-10 24C50 36 62 -4 54 -34C50 -54 66 -66 80 -64', 1.7),
      group([area(heart(24), k.second, { w: 0.9 })], { x: 92, y: -74, rotate: -120 }),
    ],
  ],
  fish: [
    '魚',
    (k) => [
      area(
        'M-20 -10L24 0C40 -40 74 -60 100 -56C86 -28 84 -8 88 6C96 26 96 46 104 66C72 64 42 48 24 20L-20 26Z',
        k.main,
        { inside: [line('M44 -10L78 -34M46 6L74 6M44 22L80 44', 0.5)] },
      ),
    ],
  ],
  bird: [
    '鳥',
    (k) => [
      area(
        blob([
          [-14, -10],
          [40, -30],
          [90, -46],
          [84, -22],
          [104, -16],
          [84, 4],
          [92, 18],
          [30, 28],
          [-14, 26],
        ]),
        k.main,
      ),
    ],
  ],
  leaf: ['葉子', () => [group(leaf(96, '#9cc987'), { x: 6, y: 0, rotate: -34 })]],
} satisfies Record<string, Part>;
export type TailId = keyof typeof TAILS;

/* ---------- 背後 ---------- */

export const BACKS = {
  none: ['沒有', () => []],
  angel: [
    '天使翅膀',
    () =>
      both([
        area(
          'M84 40C96 -20 140 -62 196 -58C202 -36 192 -20 180 -12C188 4 178 22 162 26C164 42 146 54 128 50C118 64 96 62 84 40Z',
          WHITE,
        ),
        line('M120 14C136 -4 152 -14 176 -14M116 34C130 26 142 24 160 26', 0.6),
      ]),
  ],
  bat: [
    '蝙蝠翅膀',
    (k) =>
      both([
        area(
          'M84 30C96 -30 142 -70 204 -74C194 -46 200 -18 208 6C184 -2 170 6 164 28C150 12 134 16 126 40C114 28 98 32 84 44Z',
          dark(k.second, 0.3),
        ),
        line('M100 20C126 -20 160 -52 198 -70M126 -2L162 24M150 -34L204 2', 0.5),
      ]),
  ],
  fairy: [
    '妖精翅膀',
    (k) =>
      both([
        area(
          blob([
            [90, 20],
            [128, -56],
            [186, -78],
            [204, -40],
            [164, 10],
            [104, 34],
          ]),
          mix(k.second, '#ffffff', 0.45),
          { w: 0.8 },
        ),
        area(
          blob([
            [92, 36],
            [150, 28],
            [178, 62],
            [152, 92],
            [108, 70],
          ]),
          mix(k.second, '#ffffff', 0.45),
          { w: 0.8 },
        ),
      ]),
  ],
  shell: [
    '龜殼',
    () => [
      area(
        sym([
          [0, -72],
          [96, -46],
          [170, 30],
          [178, 120],
          [120, 172],
          [0, 180],
        ]),
        '#9dbb84',
        { inside: [line('M-190 60L-128 40M190 60L128 40M-190 120L-128 116M190 120L128 116', 0.7)] },
      ),
    ],
  ],
  bag: [
    '背包',
    (k) => [
      area(
        sym([
          [0, -30],
          [120, -24],
          [166, 24],
          [172, 130],
          [140, 166],
          [0, 172],
        ]),
        dark(k.wearColor, 0.12),
      ),
    ],
  ],
  capeBack: [
    '披風',
    (k) => [
      area(
        'M-110 -4C-150 40 -186 120 -196 178C-140 168 -80 186 0 182C80 186 140 168 196 178C186 120 150 40 110 -4Z',
        k.wearColor,
      ),
    ],
  ],
  aura: [
    '光芒',
    () => [
      line(
        Array.from({ length: 18 }, (_, i) => {
          const t = (i * 20 * Math.PI) / 180;
          return `M${Math.round(Math.cos(t) * 214)} ${Math.round(Math.sin(t) * 220)}L${Math.round(Math.cos(t) * 246)} ${Math.round(Math.sin(t) * 252)}`;
        }).join(''),
        1.1,
        '#fbd36b',
      ),
    ],
  ],
} satisfies Record<string, Part>;
export type BackId = keyof typeof BACKS;

/* ---------- 花紋（畫在身體裡；f 是臉的中心） ---------- */

type Pattern = readonly [name: string, draw: (k: Look, b: Body) => Mark[]];
export const PATTERNS = {
  none: ['沒有', () => []],
  belly: [
    '白肚子',
    (k, b) => [patch(ell(0, b.face[0] + 164, b.neck[1] * 0.72, 92), k.second, { soft: 3 })],
  ],
  muzzle: [
    '嘴邊一圈',
    (k, b) => [
      patch(ell(0, b.face[0] + 34 * b.face[1], 62 * b.face[1], 42 * b.face[1]), k.second, {
        soft: 3,
      }),
      patch(ell(0, b.face[0] + 168, b.neck[1] * 0.6, 76), k.second, { soft: 3 }),
    ],
  ],
  mask: [
    '愛心臉',
    (k, b) => [
      patch(heart(104 * b.face[1], 0, b.face[0] + 8), k.second, { soft: 2 }),
      patch(ell(0, b.face[0] + 190, b.neck[1] * 0.74, 96), k.second, { soft: 2 }),
    ],
  ],
  shiba: [
    '柴犬',
    (k, b) => [
      patch(
        blob([
          [0, b.face[0] + 22],
          [58, b.face[0] + 2],
          [150, b.face[0] + 10],
          [170, 230],
          [-170, 230],
          [-150, b.face[0] + 10],
          [-58, b.face[0] + 2],
        ]),
        k.second,
        { soft: 3 },
      ),
      patch(ell(-40, b.face[0] - 36, 13, 8), k.second),
      patch(ell(40, b.face[0] - 36, 13, 8), k.second),
    ],
  ],
  hood: [
    '頭上一片',
    (k, b) => [
      patch(
        `M-260 ${b.top - 60}L260 ${b.top - 60}L260 ${b.face[0] + 30}C110 ${b.face[0] - 50} 30 ${b.face[0] - 70} 0 ${b.face[0] - 14}C-30 ${b.face[0] - 70} -110 ${b.face[0] - 50} -260 ${b.face[0] + 30}Z`,
        k.second,
      ),
    ],
  ],
  penguin: [
    '企鵝',
    (k, b) => [
      patch(ell(-44, b.face[0] + 8, 58, 62), k.second),
      patch(ell(44, b.face[0] + 8, 58, 62), k.second),
      patch(ell(0, b.face[0] + 156, b.neck[1] * 0.8, 116), k.second),
    ],
  ],
  panda: [
    '熊貓',
    (k, b) => [
      group([patch(ell(0, 0, 25, 32), k.second)], {
        x: 47 * b.face[1],
        y: b.face[0] + 4,
        rotate: -24,
      }),
      group([patch(ell(0, 0, 25, 32), k.second)], {
        x: -47 * b.face[1],
        y: b.face[0] + 4,
        rotate: 24,
      }),
      patch(
        `M-260 ${b.neck[0]}C-80 ${b.neck[0] + 34} 80 ${b.neck[0] + 34} 260 ${b.neck[0]}L260 ${b.neck[0] + 74}C80 ${b.neck[0] + 100} -80 ${b.neck[0] + 100} -260 ${b.neck[0] + 74}Z`,
        k.second,
      ),
    ],
  ],
  calico: [
    '三花',
    (k, b) => [
      patch(
        blob([
          [-150, b.top - 30],
          [-20, b.top - 30],
          [-22, b.face[0] - 34],
          [-60, b.face[0] - 8],
          [-160, b.face[0] + 4],
        ]),
        k.second,
      ),
      patch(
        blob([
          [34, b.top - 30],
          [170, b.top - 20],
          [160, b.face[0] - 22],
          [84, b.face[0] - 26],
          [44, b.face[0] - 46],
        ]),
        '#7a5a52',
      ),
      patch(
        blob([
          [70, 70],
          [170, 60],
          [180, 150],
          [100, 146],
        ]),
        k.second,
      ),
      patch(
        blob([
          [-180, 100],
          [-90, 110],
          [-84, 170],
          [-180, 190],
        ]),
        '#7a5a52',
      ),
    ],
  ],
  spots: [
    '斑點',
    (k, b) =>
      [
        [-96, -30, 24, 20],
        [100, -46, 20, 17],
        [-30, -84, 20, 15],
        [46, -92, 14, 11],
        [-104, 116, 28, 22],
        [94, 104, 32, 26],
        [24, 150, 24, 18],
        [-34, 98, 17, 14],
      ].map(([x, y, rx, ry]) =>
        patch(
          ell((x! * b.neck[1]) / 118, b.top + 150 + y! * (b.top > -100 ? 0.6 : 1), rx!, ry!),
          k.second,
        ),
      ),
  ],
  stripes: [
    '虎斑',
    (k, b) => [
      line(
        `M-26 ${b.top - 4}L-20 ${b.top + 34}M0 ${b.top - 4}L0 ${b.top + 42}M26 ${b.top - 4}L20 ${b.top + 34}`,
        1.5,
        k.second,
      ),
      ...both([
        line(
          `M190 ${b.face[0] + 40}L${b.hw - 26} ${b.face[0] + 46}M190 ${b.face[0] + 64}L${b.hw - 22} ${b.face[0] + 64}M200 ${b.neck[0] + 44}L${b.neck[1] - 24} ${b.neck[0] + 54}M200 ${b.neck[0] + 72}L${b.neck[1] - 20} ${b.neck[0] + 82}M200 ${b.neck[0] + 100}L${b.neck[1] - 8} ${b.neck[0] + 108}`,
          1.4,
          k.second,
        ),
      ]),
    ],
  ],
  bee: [
    '蜜蜂',
    (k, b) =>
      [0, 1, 2].map((i) => {
        const y = b.neck[0] + 6 + i * 50;
        return patch(
          `M-260 ${y}C-80 ${y + 24} 80 ${y + 24} 260 ${y}L260 ${y + 24}C80 ${y + 48} -80 ${y + 48} -260 ${y + 24}Z`,
          k.second,
        );
      }),
  ],
  dip: [
    '下半不同色',
    (k, b) => [
      patch(
        `M-260 ${b.neck[0] + 40}C-120 ${b.neck[0] + 10} -60 ${b.neck[0] + 70} 0 ${b.neck[0] + 40}C60 ${b.neck[0] + 10} 120 ${b.neck[0] + 70} 260 ${b.neck[0] + 40}L260 260L-260 260Z`,
        k.second,
        { soft: 10 },
      ),
    ],
  ],
  fade: [
    '漸層',
    (k, b) => [
      patch(`M-260 ${b.neck[0] + 60}L260 ${b.neck[0] + 60}L260 300L-260 300Z`, k.second, {
        soft: 46,
      }),
    ],
  ],
  stars: [
    '星空',
    (k, b) =>
      [
        [-84, -90, 11],
        [70, -100, 9],
        [-104, 60, 12],
        [96, 40, 10],
        [-50, 130, 13],
        [40, 112, 10],
        [100, 140, 9],
        [0, -122, 7],
        [-10, 74, 7],
      ].map(([x, y, r]) =>
        patch(poly(starPts(r! * 1.3, 4, 0.4, x!, Math.max(b.top + 22, y!))), k.second),
      ),
  ],
  jelly: [
    '果凍',
    (_k, b) => [
      patch(
        blob([
          [-b.hw * 0.62, b.face[0] - 34],
          [-b.hw * 0.36, b.face[0] - 62],
          [-b.hw * 0.24, b.face[0] - 54],
          [-b.hw * 0.52, b.face[0] - 18],
        ]),
        WHITE,
        { alpha: 0.85 },
      ),
      patch(ell(-b.hw * 0.7, b.face[0] - 6, 7, 9), WHITE, { alpha: 0.85 }),
    ],
  ],
  wool: [
    '捲毛',
    (k, b) => [
      line(
        [
          [-70, 60],
          [0, 48],
          [70, 62],
          [-100, 104],
          [-34, 100],
          [36, 98],
          [100, 106],
          [-66, 144],
          [4, 142],
          [72, 146],
        ]
          .map(
            ([x, y]) =>
              `M${x! - 16} ${b.neck[0] + y! - 26}C${x! - 18} ${b.neck[0] + y! - 4} ${x! + 18} ${b.neck[0] + y! - 4} ${x! + 14} ${b.neck[0] + y! - 28}`,
          )
          .join(''),
        0.7,
        dark(k.main, 0.32),
      ),
    ],
  ],
} satisfies Record<string, Pattern>;
export type PatternId = keyof typeof PATTERNS;

/* ---------- 臉（兩眼之間是 (0, 0)） ---------- */

const EX = 46;
const eye = (draw: (x: number) => Mark[]): Mark[] => [...draw(-EX), ...draw(EX)];
const DOT = '#5b332b';
const ink = (d: string, w = 0.85): Mark => line(d, w, DOT);
type Eyes = readonly [name: string, draw: () => Mark[]];
const happy = (x: number) => ink(`M${x - 15} 5C${x - 10} -12 ${x + 10} -12 ${x + 15} 5`);
const asleep = (x: number) => ink(`M${x - 15} -3C${x - 10} 11 ${x + 10} 11 ${x + 15} -3`);
const bead = (x: number, r = 9) => patch(ell(x, 0, r, r * 1.12), DOT);
export const EYES = {
  dot: ['豆豆眼', () => eye((x) => [bead(x)])],
  tiny: ['小小的', () => eye((x) => [bead(x, 6)])],
  shine: [
    '亮晶晶',
    () =>
      eye((x) => [
        bead(x, 13),
        patch(ell(x - 4, -5, 4.6), WHITE),
        patch(ell(x + 4, 5, 2.4), WHITE),
      ]),
  ],
  tall: ['直的', () => eye((x) => [patch(ell(x, 0, 8, 15), DOT), patch(ell(x - 2, -6, 3), WHITE)])],
  happy: ['笑', () => eye((x) => [happy(x)])],
  sleep: ['睡著', () => eye((x) => [asleep(x)])],
  lash: [
    '睫毛',
    () =>
      eye((x) => [
        asleep(x),
        ink(
          `M${x + Math.sign(x) * 13} 1L${x + Math.sign(x) * 21} 5M${x + Math.sign(x) * 5} 7L${x + Math.sign(x) * 9} 14`,
          0.6,
        ),
      ]),
  ],
  wink: ['眨眼', () => [bead(-EX), happy(EX)]],
  squeeze: [
    '用力閉',
    () =>
      eye((x) => [
        ink(`M${x + Math.sign(x) * 12} -11L${x - Math.sign(x) * 11} 0L${x + Math.sign(x) * 12} 10`),
      ]),
  ],
  sleepy: [
    '想睡',
    () =>
      eye((x) => [
        patch(`M${x - 11} 0L${x + 11} 0C${x + 10} 14 ${x - 10} 14 ${x - 11} 0Z`, DOT),
        ink(`M${x - 15} -1L${x + 15} -1`, 0.75),
      ]),
  ],
  angry: [
    '生氣',
    () => eye((x) => [bead(x), ink(`M${x - Math.sign(x) * 14} -13L${x + Math.sign(x) * 14} -23`)]),
  ],
  sad: [
    '難過',
    () =>
      eye((x) => [bead(x), ink(`M${x - Math.sign(x) * 13} -25L${x + Math.sign(x) * 14} -16`, 0.7)]),
  ],
  cry: [
    '哭',
    () =>
      eye((x) => [
        asleep(x),
        area(
          blob([
            [x + Math.sign(x) * 5, 10],
            [x + Math.sign(x) * 14, 26],
            [x + Math.sign(x) * 5, 35],
            [x - Math.sign(x) * 4, 26],
          ]),
          '#a8d3ec',
          { w: 0.45, flat: true, shade: 0.3 },
        ),
      ]),
  ],
  teary: [
    '淚汪汪',
    () =>
      eye((x) => [
        bead(x, 14),
        patch(ell(x - 4, -5, 5), WHITE),
        patch(
          `M${x - 11} 6C${x - 4} 3 ${x + 4} 3 ${x + 11} 6C${x + 8} 15 ${x - 8} 15 ${x - 11} 6Z`,
          '#a8d3ec',
        ),
      ]),
  ],
  surprise: [
    '驚訝',
    () => eye((x) => [area(ell(x, 0, 14), WHITE, { w: 0.6, flat: true, shade: 0 }), bead(x, 5)]),
  ],
  love: ['愛心', () => eye((x) => [patch(heart(15, x, 0), '#e4635f')])],
  star: ['星星', () => eye((x) => [patch(poly(starPts(17, 5, 0.5, x, 0)), '#f0aa3c')])],
  dizzy: [
    '暈',
    () =>
      eye((x) => [
        ink(
          `M${x} 0C${x + 6} -5 ${x + 9} 6 ${x} 7C${x - 12} 6 ${x - 9} -13 ${x + 3} -12C${x + 17} -10 ${x + 17} 12 ${x + 2} 15`,
          0.6,
        ),
      ]),
  ],
  cross: [
    '倒下',
    () => eye((x) => [ink(`M${x - 10} -10L${x + 10} 10M${x + 10} -10L${x - 10} 10`)]),
  ],
  glare: ['無言', () => eye((x) => [ink(`M${x - 15} 0L${x + 15} 0`)])],
  oneeye: [
    '獨眼',
    () => [
      area(ell(0, -4, 31), WHITE, { w: 0.8, flat: true, shade: 0.2 }),
      patch(ell(0, -2, 16), DOT),
      patch(ell(-5, -8, 5), WHITE),
    ],
  ],
} satisfies Record<string, Eyes>;
export type EyeId = keyof typeof EYES;

const TONGUE = '#ef8f86';
const open = (d: string, tongue?: string): Mark =>
  area(d, '#9c4a43', {
    w: 0.62,
    flat: true,
    shade: 0,
    inside: tongue ? [patch(tongue, TONGUE)] : [],
  });
export const MOUTHS = {
  none: ['沒有', () => []],
  w: ['貓嘴', () => [ink('M-16 18C-14 28 -2 28 0 18C2 28 14 28 16 18', 0.7)]],
  smile: ['微笑', () => [ink('M-12 19C-7 29 7 29 12 19', 0.7)]],
  open: [
    '張嘴笑',
    () => [open('M-14 18C-8 22 8 22 14 18C14 40 -14 40 -14 18Z', ell(0, 37, 10, 8))],
  ],
  catOpen: [
    '貓嘴張開',
    () => [
      open('M-9 23C-8 42 8 42 9 23C5 26 -5 26 -9 23Z', ell(0, 40, 7, 6)),
      ink('M-18 17C-16 27 -3 27 0 18C3 27 16 27 18 17', 0.65),
    ],
  ],
  big: ['大笑', () => [open('M-24 16C-8 20 8 20 24 16C26 52 -26 52 -24 16Z', ell(0, 48, 17, 13))]],
  flat: ['一直線', () => [ink('M-11 23L11 23', 0.7)]],
  frown: ['嘴角往下', () => [ink('M-12 28C-7 18 7 18 12 28', 0.7)]],
  o: ['小圓嘴', () => [open(ell(0, 27, 7, 8))]],
  wave: [
    '波浪',
    () => [ink('M-20 24C-15 16 -11 16 -7 23C-3 30 2 30 6 23C10 16 15 17 19 24', 0.65)],
  ],
  fang: [
    '小虎牙',
    () => [
      ink('M-15 20C-8 27 8 27 15 20', 0.7),
      area(
        poly([
          [5, 24],
          [14, 21],
          [10, 33],
        ]),
        WHITE,
        { w: 0.4, flat: true, shade: 0 },
      ),
    ],
  ],
  tongue: [
    '吐舌頭',
    () => [
      area('M-2 24C-3 42 15 42 13 21Z', TONGUE, { w: 0.55, flat: true, shade: 0.2 }),
      ink('M-15 19C-8 28 8 28 15 19', 0.7),
    ],
  ],
  triangle: [
    '三角',
    () => [
      open(
        poly([
          [0, 17],
          [12, 34],
          [-12, 34],
        ]),
      ),
    ],
  ],
  pout: ['嘟嘴', () => [ink('M-6 18C8 17 8 26 -2 26C9 26 9 36 -6 35', 0.65)]],
  teeth: [
    '咬牙',
    () => [
      area(box(-19, 18, 38, 17, 7), WHITE, { w: 0.6, flat: true, shade: 0 }),
      ink('M-7 19L-7 34M6 19L6 34M-18 26L18 26', 0.35),
    ],
  ],
  drool: [
    '流口水',
    () => [
      ink('M-12 19C-7 29 7 29 12 19', 0.7),
      area(
        blob([
          [13, 22],
          [19, 34],
          [13, 41],
          [7, 34],
        ]),
        '#a8d3ec',
        { w: 0.4, flat: true, shade: 0.2 },
      ),
    ],
  ],
} satisfies Record<string, Eyes>;
export type MouthId = keyof typeof MOUTHS;

export const NOSES = {
  none: ['沒有', () => []],
  dot: ['小圓點', () => [patch(ell(0, 9, 6, 4.6), DOT)]],
  pink: [
    '粉紅小鼻',
    (k) => [
      patch(
        blob([
          [-7, 6],
          [7, 6],
          [0, 14],
        ]),
        dark(k.pink, 0.2),
      ),
    ],
  ],
  whisker: [
    '鬍鬚',
    (k) => [
      patch(
        blob([
          [-7, 6],
          [7, 6],
          [0, 14],
        ]),
        dark(k.pink, 0.2),
      ),
      ...both([ink('M78 10L112 4M78 22L112 26', 0.5)]),
    ],
  ],
  bear: [
    '熊的口鼻',
    (k) => [
      area(ell(0, 20, 33, 24), pale(k.second, 0.25), { w: 0.6, shade: 0.4 }),
      patch(ell(0, 9, 10, 7), DOT),
    ],
  ],
  beak: [
    '鳥嘴',
    () => [
      area('M-17 12C-6 2 6 2 17 12C8 26 -8 26 -17 12Z', '#f3ab4f', { w: 0.65, flat: true }),
      ink('M-15 13C-5 17 5 17 15 13', 0.45),
    ],
  ],
  duck: [
    '鴨嘴',
    () => [
      area('M-28 14C-20 0 20 0 28 14C32 30 -32 30 -28 14Z', '#f3ab4f', { w: 0.7, flat: true }),
      ink('M-24 17C-8 22 8 22 24 17', 0.45),
    ],
  ],
  pig: [
    '豬鼻',
    (k) => [
      area(ell(0, 14, 24, 17), dark(k.pink, 0.04), { w: 0.7, shade: 0.5 }),
      patch(ell(-8, 14, 3.6, 6), DOT),
      patch(ell(8, 14, 3.6, 6), DOT),
    ],
  ],
  snout: ['龍的鼻孔', () => [patch(ell(-9, 8, 3), DOT), patch(ell(9, 8, 3), DOT)]],
  carrot: [
    '紅蘿蔔',
    () => [
      area(
        blob([
          [-8, 4],
          [36, 14],
          [-6, 20],
        ]),
        '#f2a05c',
        { w: 0.6, flat: true },
      ),
    ],
  ],
} satisfies Record<string, Part>;
export type NoseId = keyof typeof NOSES;
/** 這些鼻子已經把嘴畫進去或佔了位置：嘴往下挪幾單位；null 是不畫嘴 */
const MOUTH_DROP: Partial<Record<NoseId, number | null>> = {
  bear: 0,
  beak: null,
  duck: null,
  pig: 18,
  carrot: 6,
};

export const BLUSHES = {
  none: ['沒有', () => []],
  round: [
    '圓圓一團',
    (k) => [-84, 84].map((x): Mark => ({ t: 'blush', x, y: 26, r: 23, fill: k.pink })),
  ],
  small: [
    '小小的',
    (k) => [-80, 80].map((x): Mark => ({ t: 'blush', x, y: 24, r: 14, fill: k.pink })),
  ],
  lines: [
    '斜線',
    (k) =>
      [-84, 84].map((x) =>
        line(
          `M${x - 14} 32L${x - 6} 16M${x} 32L${x + 8} 16M${x + 14} 32L${x + 22} 16`,
          0.7,
          k.pink,
        ),
      ),
  ],
  heart: ['愛心', (k) => [-84, 84].map((x) => patch(heart(16, x, 26), k.pink))],
  deep: [
    '很紅',
    (k) => [
      patch(ell(0, 18, 112, 24), k.pink, { alpha: 0.5, soft: 7 }),
      line('M-92 30L-84 12M-76 30L-68 12M68 30L76 12M84 30L92 12', 0.6, dark(k.pink, 0.12)),
    ],
  ],
} satisfies Record<string, Part>;
export type BlushId = keyof typeof BLUSHES;

/* ---------- 頭髮（頭頂 (0, 0)、頭半寬 126 的座標；front 蓋在臉上、back 在身體後面） ---------- */

type Hair = readonly [name: string, front: (c: string) => Mark[], back?: (c: string) => Mark[]];
/** 頭頂到兩側、下緣是瀏海 */
const cap = (bangs: string, c: string, side = 118, inside: readonly Mark[] = []): Mark =>
  area(`M-134 ${side}C-152 10 -92 -26 0 -26C92 -26 152 10 134 ${side}${bangs}Z`, c, { inside });
const shineOn = (c: string): Mark => line('M-74 28C-52 10 -20 6 4 6', 0.9, pale(c, 0.55));
const LONG = (c: string, y: number) =>
  area(
    `M-130 60C-164 ${y * 0.6} -168 ${y - 40} -150 ${y}C-90 ${y + 26} 90 ${y + 26} 150 ${y}C168 ${y - 40} 164 ${y * 0.6} 130 60C130 -40 -130 -40 -130 60Z`,
    c,
  );
const FULL =
  'C112 92 108 76 104 62C84 78 66 76 52 58C40 78 14 80 0 60C-14 80 -40 78 -52 58C-66 76 -84 78 -104 62C-108 76 -112 92 -134 118';
export const HAIRS = {
  none: ['沒有', () => []],
  short: ['短髮', (c) => [cap(FULL, c, 118, [shineOn(c)])]],
  bob: [
    '妹妹頭',
    (c) => [
      cap('C108 104 112 80 108 64C70 74 -70 74 -108 64C-112 80 -108 104 -134 118', c, 118, [
        shineOn(c),
      ]),
      ...both([
        area('M106 60C96 100 98 140 108 170C132 172 150 158 150 130C150 100 146 80 132 56Z', c),
      ]),
    ],
    (c) => [LONG(c, 156)],
  ],
  long: ['長髮', (c) => [cap(FULL, c, 118, [shineOn(c)])], (c) => [LONG(c, 262)]],
  hime: [
    '公主切',
    (c) => [
      cap('L104 118L104 58L-104 58L-104 118', c, 128, [shineOn(c)]),
      ...both([area('M102 56L102 168L138 172C152 130 150 90 134 54Z', c)]),
    ],
    (c) => [LONG(c, 276)],
  ],
  part: [
    '中分',
    (c) => [cap('C120 80 92 30 0 6C-92 30 -120 80 -134 118', c, 130, [shineOn(c)])],
    (c) => [LONG(c, 200)],
  ],
  side: [
    '旁分',
    (c) => [
      cap(
        'C118 96 110 72 96 58C40 58 -10 40 -40 8C-46 50 -84 78 -110 84C-114 96 -118 108 -134 118',
        c,
        118,
        [line('M-10 -4C10 -12 40 -12 64 -2', 0.9, pale(c, 0.55))],
      ),
    ],
  ],
  twin: [
    '雙馬尾',
    (c) => [
      cap(FULL, c, 104, [shineOn(c)]),
      ...both([
        area(
          blob([
            [124, 40],
            [176, 30],
            [212, 86],
            [206, 168],
            [176, 206],
            [164, 150],
            [150, 92],
          ]),
          c,
        ),
        area(ell(132, 48, 14), '#ea7d74', { w: 0.8, flat: true }),
      ]),
    ],
  ],
  buns: [
    '丸子頭',
    (c) => [
      ...both([
        area(ell(92, -14, 42, 40), c, { inside: [line('M74 -10C80 -30 104 -32 110 -14', 0.6)] }),
      ]),
      cap(FULL, c, 110, [shineOn(c)]),
    ],
  ],
  pony: [
    '馬尾',
    (c) => [cap(FULL, c, 110, [shineOn(c)])],
    (c) => [
      area(
        blob([
          [60, -20],
          [140, -40],
          [206, 20],
          [212, 110],
          [178, 176],
          [168, 110],
          [130, 50],
        ]),
        c,
      ),
    ],
  ],
  spiky: [
    '刺刺的',
    (c) => [
      area(
        'M-134 112C-150 80 -152 60 -146 40L-172 34L-136 6L-150 -26L-98 -18L-90 -62L-44 -30L-12 -76L22 -32L74 -62L82 -18L136 -34L126 4L170 26L144 42C150 64 148 84 134 112L112 62L90 84L62 52L36 82L4 50L-28 82L-56 54L-88 84L-108 60Z',
        c,
      ),
    ],
  ],
  curly: [
    '捲髮',
    (c) => [
      area(
        blob([
          [-136, 104],
          [-160, 66],
          [-140, 26],
          [-116, -8],
          [-72, -22],
          [-36, -44],
          [6, -32],
          [48, -44],
          [84, -18],
          [124, -6],
          [144, 30],
          [160, 68],
          [138, 104],
          [110, 72],
          [82, 78],
          [58, 56],
          [28, 70],
          [-4, 52],
          [-34, 70],
          [-64, 54],
          [-92, 76],
          [-114, 70],
        ]),
        c,
        {
          inside: [
            line(
              'M-90 14C-84 -4 -58 0 -62 18M-20 -4C-12 -20 14 -14 8 4M56 6C64 -10 90 -4 84 14',
              0.6,
            ),
          ],
        },
      ),
    ],
    (c) => [
      area(
        blob([
          [-130, 40],
          [-176, 84],
          [-164, 134],
          [-172, 176],
          [-120, 196],
          [-40, 206],
          [40, 206],
          [120, 196],
          [172, 176],
          [164, 134],
          [176, 84],
          [130, 40],
        ]),
        c,
      ),
    ],
  ],
  ahoge: [
    '呆毛短髮',
    (c) => [
      line('M0 -20C-6 -60 20 -76 44 -58C26 -58 14 -44 12 -20', 1.4, dark(c, 0.12)),
      cap(FULL, c, 118, [shineOn(c)]),
    ],
  ],
  braid: [
    '麻花辮',
    (c) => [
      cap(FULL, c, 112, [shineOn(c)]),
      ...both([
        area(ell(138, 118, 24, 22), c, { w: 0.9 }),
        area(ell(144, 154, 22, 21), c, { w: 0.9 }),
        area(ell(144, 188, 19, 18), c, { w: 0.9 }),
        area(
          poly([
            [134, 208],
            [154, 208],
            [160, 236],
            [144, 230],
            [130, 236],
          ]),
          c,
          { w: 0.9, flat: true },
        ),
        area(ell(144, 206, 12, 7), '#ea7d74', { w: 0.6, flat: true }),
      ]),
    ],
  ],
} satisfies Record<string, Hair>;
export type HairId = keyof typeof HAIRS;

/* ---------- 帽子與頭飾（頭頂 (0, 0)、頭半寬 126 的座標） ---------- */

const brim = (y: number, rx: number, c: string) =>
  area(
    blob([
      [-rx, y + 12],
      [-rx * 0.6, y - 6],
      [0, y - 12],
      [rx * 0.6, y - 6],
      [rx, y + 12],
      [rx * 0.6, y + 22],
      [0, y + 26],
      [-rx * 0.6, y + 22],
    ]),
    c,
  );
export const HATS = {
  none: ['沒有', () => []],
  santa: [
    '聖誕帽',
    (k) => [
      area(
        'M-108 38C-104 -30 -60 -84 10 -94C80 -98 134 -52 158 6C128 -8 110 -10 96 0C104 12 108 26 108 38Z',
        k.hatColor,
        { inside: [line('M60 -70C84 -48 96 -26 98 -4', 0.6)] },
      ),
      area(
        blob([
          [-122, 40],
          [-90, 22],
          [-40, 10],
          [0, 8],
          [40, 10],
          [90, 22],
          [122, 40],
          [112, 62],
          [60, 46],
          [0, 40],
          [-60, 46],
          [-112, 62],
        ]),
        WHITE,
      ),
      area(ell(164, 20, 25), WHITE),
    ],
  ],
  knit: [
    '毛線帽',
    (k) => [
      area(ell(0, -84, 28), WHITE),
      area('M-112 42C-116 -30 -70 -70 0 -70C70 -70 116 -30 112 42Z', k.hatColor, {
        inside: [
          line(
            'M-60 -60C-70 -30 -70 0 -66 40M-20 -72C-24 -40 -24 0 -22 40M20 -72C24 -40 24 0 22 40M60 -60C70 -30 70 0 66 40',
            0.5,
          ),
        ],
      }),
      area(box(-122, 22, 244, 42, 18), pale(k.hatColor, 0.4), {
        inside: [
          line(
            'M-90 22L-90 64M-54 22L-54 64M-18 22L-18 64M18 22L18 64M54 22L54 64M90 22L90 64',
            0.5,
          ),
        ],
      }),
    ],
  ],
  beret: [
    '貝雷帽',
    (k) => [
      line('M16 -62L20 -82', 1.2),
      area(
        blob([
          [-130, 24],
          [-120, -24],
          [-50, -62],
          [40, -66],
          [116, -30],
          [138, 20],
          [92, 36],
          [0, 26],
          [-92, 40],
        ]),
        k.hatColor,
      ),
    ],
  ],
  witch: [
    '女巫帽',
    (k) => [
      area(
        'M-84 20C-64 -40 -40 -104 -14 -150C10 -178 60 -176 84 -146C58 -150 46 -142 44 -126C58 -76 74 -30 84 20Z',
        k.hatColor,
        { inside: [line('M44 -128C30 -128 20 -122 14 -114', 0.6)] },
      ),
      brim(16, 176, k.hatColor),
      area('M-84 12C-40 -4 40 -4 84 12L78 -14C40 -28 -40 -28 -78 -14Z', '#f2c561', {
        w: 0.8,
        flat: true,
      }),
    ],
  ],
  wizardStar: [
    '星星尖帽',
    (k) => [
      area(
        'M-104 34C-70 -40 -30 -120 0 -168C30 -120 70 -40 104 34C40 16 -40 16 -104 34Z',
        k.hatColor,
        {
          inside: [
            patch(poly(starPts(17, 5, 0.5, -26, -20)), '#fbe39a'),
            patch(poly(starPts(13, 5, 0.5, 34, 2)), '#fbe39a'),
            patch(poly(starPts(12, 5, 0.5, 8, -74)), '#fbe39a'),
          ],
        },
      ),
      area(ell(0, -168, 20), WHITE, { w: 0.9 }),
    ],
  ],
  crown: [
    '王冠',
    (k) => [
      area('M-66 18L-78 -60L-36 -24L0 -78L36 -24L78 -60L66 18C30 30 -30 30 -66 18Z', '#f2c561', {
        inside: [patch(box(-90, 4, 180, 7, 0), '#d99a3e')],
      }),
      area(ell(0, -10, 10), k.hatColor, { w: 0.6, flat: true }),
      area(ell(-40, -2, 7), '#8ab6d9', { w: 0.5, flat: true }),
      area(ell(40, -2, 7), '#8ab6d9', { w: 0.5, flat: true }),
    ],
  ],
  tiara: [
    '小皇冠',
    (k) => [
      area('M-44 14L-52 -36L-22 -12L0 -50L22 -12L52 -36L44 14Z', '#f2c561'),
      area(heart(9, 0, -8), k.hatColor, { w: 0.5, flat: true }),
    ],
  ],
  straw: [
    '草帽',
    (k) => [
      area('M-82 18C-84 -44 -50 -72 0 -72C50 -72 84 -44 82 18Z', '#f0cf8c', {
        inside: [line('M-70 -30L70 -30M-78 -8L78 -8M-50 -52L50 -52', 0.4)],
      }),
      brim(18, 168, '#f0cf8c'),
      area('M-84 18C-40 4 40 4 84 18L82 -6C40 -20 -40 -20 -82 -6Z', k.hatColor, {
        w: 0.8,
        flat: true,
      }),
    ],
  ],
  top: [
    '大禮帽',
    (k) => [
      area('M-72 20L-80 -92C-40 -108 40 -108 80 -92L72 20Z', k.hatColor),
      brim(16, 132, k.hatColor),
      area('M-73 10C-40 -2 40 -2 73 10L75 -16C40 -28 -40 -28 -75 -16Z', '#e8756a', {
        w: 0.8,
        flat: true,
      }),
    ],
  ],
  detective: [
    '偵探帽',
    (k) => [
      area(
        'M-118 34C-120 -34 -70 -72 0 -74C70 -72 120 -34 118 34C60 18 -60 18 -118 34Z',
        k.hatColor,
        {
          inside: [
            line(
              'M-130 -20L130 -20M-130 6L130 6M-60 -90L-60 50M0 -90L0 50M60 -90L60 50',
              0.6,
              dark(k.hatColor, 0.22),
            ),
          ],
        },
      ),
      area(
        blob([
          [-134, 34],
          [-70, 14],
          [0, 10],
          [70, 14],
          [134, 34],
          [96, 54],
          [0, 40],
          [-96, 54],
        ]),
        dark(k.hatColor, 0.12),
      ),
      at(0, -78, tie(dark(k.hatColor, 0.12), 0.66)),
    ],
  ],
  chef: [
    '廚師帽',
    () => [
      area(
        'M-76 24L-74 -30C-124 -36 -116 -96 -66 -92C-46 -126 46 -126 66 -92C116 -96 124 -36 74 -30L76 24C40 34 -40 34 -76 24Z',
        WHITE,
        {
          inside: [line('M-74 -10C-30 0 30 0 74 -10M-34 -34L-32 -8M0 -34L0 -4M34 -34L32 -8', 0.5)],
        },
      ),
    ],
  ],
  sailor: [
    '水手帽',
    (k) => [
      area('M-108 4C-118 -46 -60 -66 0 -66C60 -66 118 -46 108 4Z', WHITE),
      area('M-96 28C-60 12 60 12 96 28L104 -2C60 -18 -60 -18 -104 -2Z', k.hatColor),
      area(ell(0, 4, 11), '#f2c561', { w: 0.6, flat: true }),
    ],
  ],
  grad: [
    '學士帽',
    (k) => [
      area('M-80 30L-84 -20L84 -20L80 30C40 42 -40 42 -80 30Z', k.hatColor),
      area(
        poly([
          [0, -72],
          [134, -26],
          [0, 18],
          [-134, -26],
        ]),
        k.hatColor,
      ),
      line('M0 -28C50 -30 84 -20 92 10L92 40', 0.8, '#f2c561'),
      area(
        poly([
          [84, 38],
          [100, 38],
          [104, 66],
          [80, 66],
        ]),
        '#f2c561',
        { w: 0.6, flat: true },
      ),
    ],
  ],
  party: [
    '派對帽',
    (k) => [
      area('M-60 22C-40 -40 -16 -98 0 -124C16 -98 40 -40 60 22C24 34 -24 34 -60 22Z', k.hatColor, {
        inside: [line('M-70 -20L40 14M-60 -60L60 -14M-20 -96L40 -66', 1.4, WHITE)],
      }),
      area(ell(0, -128, 20), '#fbd36b', { w: 0.9 }),
    ],
  ],
  nightcap: [
    '睡帽',
    (k) => [
      area(
        'M-114 40C-120 -40 -50 -86 20 -80C100 -72 150 -10 166 62C150 74 138 70 130 60C120 20 116 14 104 12L112 40C60 20 -60 20 -114 40Z',
        k.hatColor,
        {
          inside: [
            patch(poly(starPts(15, 5, 0.5, -50, -20)), WHITE),
            patch(poly(starPts(13, 5, 0.5, 26, -40)), WHITE),
            patch(poly(starPts(12, 5, 0.5, 96, -14)), WHITE),
          ],
        },
      ),
      area(
        blob([
          [-124, 40],
          [-60, 14],
          [0, 8],
          [60, 14],
          [124, 40],
          [114, 62],
          [0, 40],
          [-114, 62],
        ]),
        WHITE,
      ),
      area(ell(150, 82, 21), WHITE),
    ],
  ],
  kerchief: [
    '三角巾',
    (k) => [
      area(
        'M-126 56C-122 -20 -70 -46 0 -46C70 -46 122 -20 126 56C70 20 -70 20 -126 56Z',
        k.hatColor,
        {
          inside: [
            [-80, 0],
            [-30, -20],
            [30, -20],
            [80, 0],
            [0, 10],
            [-56, 24],
            [56, 24],
          ].map(([x, y]) => patch(ell(x!, y!, 7), WHITE)),
        },
      ),
    ],
  ],
  helmet: [
    '頭盔',
    (k) => [
      area(
        'M-128 70C-136 -30 -80 -62 0 -62C80 -62 136 -30 128 70L104 76C104 44 96 26 70 20L-70 20C-96 26 -104 44 -104 76Z',
        '#c4ccd8',
        { inside: [patch(box(-12, -80, 24, 100, 0), '#a9b3c4')] },
      ),
      area(
        blob([
          [-10, -54],
          [-20, -96],
          [14, -130],
          [66, -118],
          [40, -96],
          [14, -84],
          [12, -54],
        ]),
        k.hatColor,
      ),
    ],
  ],
  goggles: [
    '護目鏡',
    (k) => [
      area(box(-130, 8, 260, 22, 8), '#8a6a58', { w: 0.8 }),
      ...both([
        area(ell(42, 14, 36, 32), '#f2c561'),
        area(ell(42, 14, 24, 21), k.hatColor, { w: 0.7, inside: [patch(ell(34, 6, 7), WHITE)] }),
      ]),
    ],
  ],
  phones: [
    '耳機',
    (k) => [
      line('M-124 84C-140 -56 140 -56 124 84', 2.1, k.hatColor),
      ...both([area(ell(130, 92, 25, 34), k.hatColor)]),
    ],
  ],
  flowerCrown: [
    '花圈',
    (k) => [
      line('M-116 52C-80 6 80 6 116 52', 1.3, '#7fa36e'),
      ...[
        [-112, 50, 24],
        [-66, 22, 28],
        [0, 8, 32],
        [66, 22, 28],
        [112, 50, 24],
      ].map(([x, y, r], i) => at(x!, y!, flower(i % 2 ? k.hatColor : WHITE, '#fbd36b', r!))),
    ],
  ],
  flowerPin: [
    '小花髮飾',
    (k) => [
      group(leaf(38, '#9cc987'), { x: 78, y: 36, rotate: 20 }),
      at(74, 20, flower(k.hatColor, '#fbd36b', 34)),
    ],
  ],
  bow: ['大蝴蝶結', (k) => [at(0, -6, tie(k.hatColor, 1.15))]],
  bowSide: ['側邊蝴蝶結', (k) => [group(tie(k.hatColor, 0.8), { x: 76, y: 16, rotate: 24 })]],
  headband: [
    '髮帶',
    (k) => [
      area(
        'M-132 82C-122 6 -60 -8 0 -8C60 -8 122 6 132 82L116 88C104 30 50 16 0 16C-50 16 -104 30 -116 88Z',
        k.hatColor,
      ),
      at(74, 10, tie(k.hatColor, 0.7)),
    ],
  ],
  halo: ['光環', () => [line(ell(0, -56, 62, 15), 1.5, '#f2c561')]],
  leafTop: ['一片葉子', () => [group(leaf(92, '#9cc987'), { x: -44, y: 2, rotate: -8 })]],
  strawberryTop: [
    '草莓帽',
    (k) => [
      area(
        'M-122 56C-134 -26 -66 -72 0 -72C66 -72 134 -26 122 56C60 32 -60 32 -122 56Z',
        k.hatColor,
        {
          inside: [
            line(
              'M-80 -10L-80 0M-40 -30L-40 -20M40 -30L40 -20M80 -10L80 0M-60 24L-60 32M0 4L0 14M60 24L60 32',
              0.9,
              '#ffe9a6',
            ),
          ],
        },
      ),
      area(
        poly([
          [0, -112],
          [14, -84],
          [58, -90],
          [36, -66],
          [62, -44],
          [20, -52],
          [0, -28],
          [-20, -52],
          [-62, -44],
          [-36, -66],
          [-58, -90],
          [-14, -84],
        ]),
        '#8fbf7f',
        { w: 0.9, flat: true },
      ),
    ],
  ],
  mushroomTop: [
    '香菇帽',
    (k) => [
      area(
        'M-164 40C-166 -44 -80 -92 0 -92C80 -92 166 -44 164 40C100 20 -100 20 -164 40Z',
        k.hatColor,
        {
          inside: [
            patch(ell(-80, -22, 25, 20), WHITE),
            patch(ell(8, -52, 27, 19), WHITE),
            patch(ell(92, -10, 20, 17), WHITE),
            patch(ell(20, 8, 13, 9), WHITE),
          ],
        },
      ),
    ],
  ],
  frog: [
    '青蛙帽',
    () => [
      ...both([
        area(ell(66, -44, 30), '#a5cf8f'),
        area(ell(66, -44, 17), WHITE, { w: 0.6, flat: true, shade: 0 }),
        patch(ell(66, -44, 7), DOT),
      ]),
      area(
        'M-134 76C-142 -20 -76 -46 0 -46C76 -46 142 -20 134 76C100 34 60 26 0 26C-60 26 -100 34 -134 76Z',
        '#a5cf8f',
      ),
      ink('M-24 -8C-12 0 12 0 24 -8', 0.7),
    ],
  ],
  bunnyHood: [
    '兔耳髮箍',
    (k) => [
      line('M-126 72C-120 -16 -60 -22 0 -22C60 -22 120 -16 126 72', 1.7, k.hatColor),
      ...both([
        group(
          [
            area('M-20 6C-30 -50 -24 -108 0 -112C26 -108 28 -50 20 6Z', WHITE, {
              inside: [inner('M-9 0C-14 -48 -10 -86 0 -90C12 -86 13 -48 9 0Z', k.hatColor)],
            }),
          ],
          { x: 56, y: -12, rotate: 14 },
        ),
      ]),
    ],
  ],
  chick: [
    '頂著小雞',
    () => [
      area(
        blob([
          [0, -80],
          [36, -64],
          [46, -22],
          [30, 12],
          [-30, 12],
          [-46, -22],
          [-36, -64],
        ]),
        '#fbdc7a',
      ),
      patch(ell(-12, -36, 4.5), DOT),
      patch(ell(12, -36, 4.5), DOT),
      area(
        poly([
          [-7, -30],
          [7, -30],
          [0, -20],
        ]),
        '#f3ab4f',
        { w: 0.45, flat: true },
      ),
      line('M0 -80C-2 -92 8 -96 12 -92', 0.7),
    ],
  ],
} satisfies Record<string, Part>;
export type HatId = keyof typeof HATS;

/* ---------- 脖子（中心 (0, 0)、半寬 116 的座標） ---------- */

const wrap = (h: number, c: string, inside: readonly Mark[] = []) =>
  area(
    blob([
      [-120, -12],
      [-60, 4],
      [0, 9],
      [60, 4],
      [120, -12],
      [126, h * 0.4],
      [116, h - 8],
      [60, h + 6],
      [0, h + 11],
      [-60, h + 6],
      [-116, h - 8],
      [-126, h * 0.4],
    ]),
    c,
    { inside },
  );
export const NECKS = {
  none: ['沒有', () => []],
  scarf: [
    '圍巾',
    (k) => [
      area(
        blob([
          [-96, 16],
          [-58, 22],
          [-54, 60],
          [-62, 100],
          [-104, 96],
          [-108, 50],
        ]),
        k.neckColor,
        { inside: [line('M-112 84L-56 88', 0.6)] },
      ),
      wrap(34, k.neckColor),
    ],
  ],
  stripeScarf: [
    '條紋圍巾',
    (k) => {
      const s = (d: string) => line(d, 1.9, WHITE);
      return [
        area(
          blob([
            [62, 16],
            [100, 14],
            [108, 56],
            [104, 100],
            [62, 104],
            [58, 60],
          ]),
          k.neckColor,
          { inside: [s('M40 50L120 46M40 82L120 78')] },
        ),
        wrap(34, k.neckColor, [
          s('M-90 -20L-84 60M-40 -10L-36 60M10 -10L12 60M60 -10L64 60M104 -20L110 50'),
        ]),
      ];
    },
  ],
  bigScarf: [
    '蓬蓬圍巾',
    (k) => [
      wrap(56, k.neckColor, [line('M-104 14C-40 34 30 34 80 14M-60 44C0 58 70 52 108 34', 0.6)]),
    ],
  ],
  bow: ['蝴蝶結', (k) => [at(0, 16, tie(k.neckColor, 0.8))]],
  longBow: [
    '長緞帶',
    (k) => [
      area('M-6 18C-20 50 -34 70 -44 92L-22 88L-14 98C-4 70 2 48 6 22Z', k.neckColor, { w: 0.8 }),
      area('M6 18C20 50 34 70 44 92L22 88L14 98C4 70 -2 48 -6 22Z', k.neckColor, { w: 0.8 }),
      at(0, 16, tie(k.neckColor, 0.86)),
    ],
  ],
  bell: [
    '鈴鐺項圈',
    (k) => [
      wrap(12, k.neckColor),
      area(ell(0, 26, 19), '#f2c561', { w: 0.8 }),
      ink('M-16 24L16 24M0 26L0 36', 0.5),
    ],
  ],
  bandana: [
    '領巾',
    (k) => [
      area('M-112 -6C-60 14 60 14 112 -6C84 34 40 66 0 84C-40 66 -84 34 -112 -6Z', k.neckColor, {
        inside: [
          [-56, 18],
          [0, 28],
          [56, 18],
          [-24, 48],
          [24, 48],
        ].map(([x, y]) => patch(ell(x!, y!, 6), WHITE)),
      }),
    ],
  ],
  tie: [
    '領帶',
    (k) => [
      area(
        poly([
          [-12, 26],
          [12, 26],
          [20, 84],
          [0, 102],
          [-20, 84],
        ]),
        k.neckColor,
        { w: 0.9 },
      ),
      area(
        poly([
          [-15, 4],
          [15, 4],
          [10, 28],
          [-10, 28],
        ]),
        k.neckColor,
        { w: 0.9, flat: true },
      ),
    ],
  ],
  gem: [
    '寶石項鍊',
    (k) => [
      line('M-100 -6C-50 24 50 24 100 -6', 0.7, '#d9a94c'),
      area(
        poly([
          [-16, 16],
          [16, 16],
          [24, 30],
          [0, 54],
          [-24, 30],
        ]),
        k.neckColor,
        { w: 0.7 },
      ),
    ],
  ],
  ruff: [
    '小丑領',
    (k) => [
      area(
        blob([
          [-134, 4],
          [-110, -14],
          [-70, 2],
          [-36, -4],
          [0, 8],
          [36, -4],
          [70, 2],
          [110, -14],
          [134, 4],
          [112, 36],
          [84, 28],
          [62, 46],
          [30, 36],
          [0, 52],
          [-30, 36],
          [-62, 46],
          [-84, 28],
          [-112, 36],
        ]),
        k.neckColor,
      ),
    ],
  ],
  medal: [
    '獎牌',
    (k) => [
      line('M-60 0L0 52L60 0', 1.7, k.neckColor),
      area(ell(0, 66, 24), '#f2c561', { w: 0.9 }),
      patch(poly(starPts(13, 5, 0.5, 0, 66)), WHITE),
    ],
  ],
} satisfies Record<string, Part>;
export type NeckId = keyof typeof NECKS;

/* ---------- 衣服（inside 畫在身體裡，over 疊在外面；座標同身體，n 是領口的 y） ---------- */

type Wear = readonly [
  name: string,
  inside: (c: string, n: number, w: number) => Mark[],
  over?: (c: string, n: number, w: number) => Mark[],
];
const cover = (c: string, n: number) =>
  patch(
    `M-280 ${n - 14}C-120 ${n + 4} -60 ${n + 12} 0 ${n + 12}C60 ${n + 12} 120 ${n + 4} 280 ${n - 14}L280 320L-280 320Z`,
    c,
  );
const neckline = (n: number, w = 0.8) =>
  line(
    `M-280 ${n - 14}C-120 ${n + 4} -60 ${n + 12} 0 ${n + 12}C60 ${n + 12} 120 ${n + 4} 280 ${n - 14}`,
    w,
  );
const hem = (n: number, w = 0.8) => line(`M-280 ${n}C-100 ${n + 20} 100 ${n + 20} 280 ${n}`, w);
export const WEARS = {
  none: ['沒有', () => []],
  sweater: [
    '毛衣',
    (c, n) => [
      cover(c, n),
      neckline(n),
      patch(
        `M-60 ${n + 4}C-30 ${n + 12} 30 ${n + 12} 60 ${n + 4}L56 ${n + 22}C30 ${n + 30} -30 ${n + 30} -56 ${n + 22}Z`,
        pale(c, 0.35),
      ),
      line(
        `M-280 ${n + 64}L-120 ${n + 76}L-100 ${n + 62}L-80 ${n + 82}L-60 ${n + 66}L-40 ${n + 86}L-20 ${n + 68}L0 ${n + 88}L20 ${n + 68}L40 ${n + 86}L60 ${n + 66}L80 ${n + 82}L100 ${n + 62}L120 ${n + 76}L280 ${n + 64}`,
        1,
        WHITE,
      ),
    ],
  ],
  stripe: [
    '條紋衫',
    (c, n) => [
      cover(WHITE, n),
      ...[24, 56, 88, 120].map((y) =>
        line(`M-280 ${n + y - 16}C-100 ${n + y + 8} 100 ${n + y + 8} 280 ${n + y - 16}`, 1.6, c),
      ),
      neckline(n),
    ],
  ],
  overall: [
    '吊帶褲',
    (c, n) => [
      cover('#fff4e2', n),
      neckline(n),
      patch(
        `M-280 ${n + 66}C-100 ${n + 84} -66 ${n + 80} -58 ${n + 70}L-54 ${n + 30}L54 ${n + 30}L58 ${n + 70}C66 ${n + 80} 100 ${n + 84} 280 ${n + 66}L280 320L-280 320Z`,
        c,
      ),
      line(
        `M-280 ${n + 66}C-100 ${n + 84} -66 ${n + 80} -58 ${n + 70}L-54 ${n + 30}L54 ${n + 30}L58 ${n + 70}C66 ${n + 80} 100 ${n + 84} 280 ${n + 66}M-50 ${n + 32}L-78 ${n - 10}M50 ${n + 32}L78 ${n - 10}`,
        0.75,
      ),
      patch(ell(-44, n + 40, 6), '#f2c561'),
      patch(ell(44, n + 40, 6), '#f2c561'),
      line(`M-24 ${n + 60}L-24 ${n + 86}L24 ${n + 86}L24 ${n + 60}Z`, 0.55),
    ],
  ],
  dress: [
    '洋裝',
    (c, n) => [cover(c, n), neckline(n)],
    (c, n, w) => [
      area(
        `M${-w * 0.86} ${n + 62}C${-w} ${n + 96} ${-w * 1.12} ${n + 122} ${-w * 1.2} ${n + 142}C${-w} ${n + 160} ${-w * 0.8} ${n + 136} ${-w * 0.56} ${n + 152}C${-w * 0.3} ${n + 168} ${-w * 0.2} ${n + 142} 0 ${n + 156}C${w * 0.2} ${n + 142} ${w * 0.3} ${n + 168} ${w * 0.56} ${n + 152}C${w * 0.8} ${n + 136} ${w} ${n + 160} ${w * 1.2} ${n + 142}C${w * 1.12} ${n + 122} ${w} ${n + 96} ${w * 0.86} ${n + 62}C${w * 0.4} ${n + 76} ${-w * 0.4} ${n + 76} ${-w * 0.86} ${n + 62}Z`,
        c,
      ),
      area(
        blob([
          [-34, n + 6],
          [0, n + 14],
          [34, n + 6],
          [44, n + 26],
          [0, n + 34],
          [-44, n + 26],
        ]),
        WHITE,
        { w: 0.7 },
      ),
    ],
  ],
  robe: [
    '法師袍',
    (c, n) => [
      cover(c, n),
      neckline(n),
      line(`M0 ${n + 10}L0 320`, 0.7),
      line(`M-16 ${n + 12}L-20 320M16 ${n + 12}L20 320`, 1, '#f2c561'),
      patch(poly(starPts(13, 5, 0.5, -64, n + 66)), '#fbe39a'),
      patch(poly(starPts(11, 5, 0.5, 62, n + 96)), '#fbe39a'),
      patch(poly(starPts(9, 5, 0.5, 78, n + 48)), '#fbe39a'),
    ],
  ],
  kimono: [
    '和服',
    (c, n) => [
      cover(c, n),
      line(`M-70 ${n - 6}L30 ${n + 74}M70 ${n - 6}L-14 ${n + 54}`, 1.9, WHITE),
      line(`M-84 ${n - 2}L22 ${n + 80}M84 ${n - 2}L0 ${n + 66}`, 0.6),
      patch(
        `M-280 ${n + 62}C-100 ${n + 80} 100 ${n + 80} 280 ${n + 62}L280 ${n + 96}C100 ${n + 114} -100 ${n + 114} -280 ${n + 96}Z`,
        '#f2c561',
      ),
      hem(n + 62, 0.7),
      hem(n + 96, 0.7),
      line(`M0 ${n + 112}L-10 320`, 0.6),
    ],
  ],
  coat: [
    '風衣',
    (c, n) => [
      cover(c, n),
      neckline(n),
      line(`M0 ${n + 40}L0 320M-40 ${n + 8}L0 ${n + 44}L40 ${n + 8}`, 0.75),
      patch(ell(-16, n + 64, 5), DOT),
      patch(ell(-16, n + 92, 5), DOT),
      hem(n + 108, 0.7),
    ],
  ],
  sailor: [
    '水手服',
    (c, n) => [
      cover('#fffaf2', n),
      patch(
        `M-110 ${n - 10}L0 ${n + 60}L110 ${n - 10}L150 ${n + 20}C120 ${n + 60} 60 ${n + 50} 0 ${n + 82}C-60 ${n + 50} -120 ${n + 60} -150 ${n + 20}Z`,
        c,
      ),
      line(
        `M-140 ${n + 22}C-110 ${n + 44} -50 ${n + 40} 0 ${n + 70}C50 ${n + 40} 110 ${n + 44} 140 ${n + 22}`,
        0.5,
        WHITE,
      ),
      line(`M-86 ${n - 4}L0 ${n + 56}L86 ${n - 4}`, 0.7),
    ],
    (_c, n) => [at(0, n + 70, tie('#e8756a', 0.62))],
  ],
  armor: [
    '鎧甲',
    (_c, n) => [
      cover('#c4ccd8', n),
      neckline(n),
      line(`M0 ${n + 12}L0 ${n + 70}`, 0.6),
      hem(n + 66, 0.7),
      hem(n + 98, 0.7),
      patch(ell(-70, n + 40, 5), '#8d97a8'),
      patch(ell(70, n + 40, 5), '#8d97a8'),
    ],
    (c, n) => [area(heart(17, 0, n + 44), c, { w: 0.7, flat: true })],
  ],
  apron: [
    '圍裙',
    (c, n) => [cover(c, n), neckline(n)],
    (_c, n, w) => [
      area(
        `M${-w * 0.42} ${n + 26}L${w * 0.42} ${n + 26}L${w * 0.52} ${n + 62}C${w * 0.76} ${n + 80} ${w * 0.76} ${n + 118} ${w * 0.6} ${n + 134}C${w * 0.3} ${n + 146} ${-w * 0.3} ${n + 146} ${-w * 0.6} ${n + 134}C${-w * 0.76} ${n + 118} ${-w * 0.76} ${n + 80} ${-w * 0.52} ${n + 62}Z`,
        WHITE,
        { inside: [line(`M-24 ${n + 88}L-24 ${n + 112}L24 ${n + 112}L24 ${n + 88}Z`, 0.55)] },
      ),
    ],
  ],
  suit: [
    '西裝',
    (c, n) => [
      cover(c, n),
      patch(
        poly([
          [-40, n - 6],
          [40, n - 6],
          [0, n + 80],
        ]),
        WHITE,
      ),
      line(`M-52 ${n}L0 ${n + 82}L52 ${n}M0 ${n + 82}L0 320`, 0.75),
      patch(ell(12, n + 104, 5), DOT),
    ],
  ],
  vest: [
    '冒險背心',
    (c, n) => [
      cover('#fff4e2', n),
      neckline(n),
      ...both([
        patch(`M34 ${n}L280 ${n - 30}L280 320L46 320Z`, c),
        line(`M34 ${n + 6}L46 320`, 0.75),
        line(`M70 ${n + 76}L104 ${n + 74}L104 ${n + 98}L72 ${n + 100}Z`, 0.55),
      ]),
      patch(`M-280 ${n + 108}L280 ${n + 108}L280 ${n + 124}L-280 ${n + 124}Z`, '#8a6a58'),
    ],
  ],
  polka: [
    '點點衣',
    (c, n) => [
      cover(c, n),
      neckline(n),
      ...[
        [-96, 40],
        [-48, 34],
        [0, 46],
        [48, 34],
        [96, 40],
        [-72, 78],
        [-24, 84],
        [24, 84],
        [72, 78],
        [-100, 116],
        [-50, 120],
        [0, 124],
        [50, 120],
        [100, 116],
      ].map(([x, y]) => patch(ell(x!, n + y!, 8), WHITE)),
    ],
  ],
} satisfies Record<string, Wear>;
export type WearId = keyof typeof WEARS;

/* ---------- 手（右手的位置是 (0, 0)） ---------- */

export const HANDS = {
  none: ['沒有', () => []],
  front: [
    '縮在胸前',
    (c) =>
      both([
        area('M-24 -12C-26 14 -10 24 4 22C20 20 26 4 22 -14', c, { line: null, shade: 0.3 }),
        { t: 'line', d: 'M-24 -10C-26 14 -10 24 4 22C20 20 26 4 22 -14', w: 0.85 },
      ]),
  ],
  side: [
    '垂在兩側',
    (c) =>
      both([
        area(
          blob([
            [36, -26],
            [58, -12],
            [66, 20],
            [48, 36],
            [34, 16],
          ]),
          c,
          { w: 0.9 },
        ),
      ]),
  ],
  up: [
    '舉高',
    (c) =>
      both([
        area(
          blob([
            [50, 4],
            [66, -46],
            [92, -58],
            [104, -36],
            [86, 14],
          ]),
          c,
          { w: 0.9 },
        ),
      ]),
  ],
  wave: [
    '揮手',
    (c) => [
      area(
        blob([
          [50, 4],
          [66, -46],
          [92, -58],
          [104, -36],
          [86, 14],
        ]),
        c,
        { w: 0.9 },
      ),
      group(
        [
          area(
            blob([
              [36, -26],
              [58, -12],
              [66, 20],
              [48, 36],
              [34, 16],
            ]),
            c,
            { w: 0.9 },
          ),
        ],
        { mirror: true },
      ),
    ],
  ],
  hug: [
    '捧著',
    (c) =>
      both([
        area(
          blob([
            [42, -12],
            [52, 10],
            [34, 24],
            [4, 20],
            [-4, 4],
            [14, -6],
          ]),
          c,
          { w: 0.85 },
        ),
      ]),
  ],
} satisfies Record<string, readonly [string, (c: string) => Mark[]]>;
export type HandId = keyof typeof HANDS;

/* ---------- 組合 ---------- */

const idsOf = <T extends object>(m: T) => Object.keys(m) as (keyof T & string)[];
export const BODY_IDS = idsOf(BODIES);
export const EAR_IDS = idsOf(EARS);
export const TAIL_IDS = idsOf(TAILS);
export const BACK_IDS = idsOf(BACKS);
export const PATTERN_IDS = idsOf(PATTERNS);
export const EYE_IDS = idsOf(EYES);
export const MOUTH_IDS = idsOf(MOUTHS);
export const NOSE_IDS = idsOf(NOSES);
export const BLUSH_IDS = idsOf(BLUSHES);
export const HAIR_IDS = idsOf(HAIRS);
export const HAT_IDS = idsOf(HATS);
export const NECK_IDS = idsOf(NECKS);
export const WEAR_IDS = idsOf(WEARS);
export const HAND_IDS = idsOf(HANDS);
export const HOLD_IDS = ['none', ...ITEM_IDS] as const;

/** 角色 → 一串 Mark */
export function drawAnimal(k: Look): Mark[] {
  const b: Body = BODIES[k.body];
  const [fy, fs] = b.face;
  const head = b.hw / 126;
  const [ny, nw] = b.neck;
  const out: Mark[] = [];
  const onHead = (items: readonly Mark[]) => at(0, b.top, items, { scale: head });

  out.push(at(0, ny - 30, BACKS[k.back][1](k)));
  const hair: Hair = HAIRS[k.hair];
  if (hair[2]) out.push(onHead(hair[2](k.hairColor)));
  out.push(at(b.tail[0], b.tail[1], TAILS[k.tail][1](k)));

  const [ename, draw, opt = {}] = EARS[k.ears] as Ear;
  const [ex0, ey, tilt] = b.ear;
  const ex = opt.over ? ex0 + 26 * head : ex0;
  const ear = ename
    ? opt.single
      ? [at(0, b.top + 4, draw(k), { scale: head })]
      : both([at(ex, ey, draw(k), { rotate: opt.straight ? 0 : tilt, scale: head })])
    : [];
  if (opt.under) out.push(...ear);
  if (b.feet) {
    const [x, y] = b.feet;
    out.push(...both([area(ell(x, y + 9, 35, 20), k.main, { w: 0.85, shade: 0.3 })]));
  }
  const wear: Wear = WEARS[k.wear];
  const n = ny + 6;
  const tone =
    k.wear === 'none' || k.wear === 'overall' || k.wear === 'sailor' ? undefined : k.wearColor;
  out.push(
    area(b.d, k.main, {
      tone,
      inside: [...PATTERNS[k.pattern][1](k, b), ...wear[1](k.wearColor, n, nw)],
    }),
  );
  if (!opt.under && !opt.over) out.push(...ear);
  if (wear[2]) out.push(...wear[2](k.wearColor, n, nw));
  out.push(at(0, ny, NECKS[k.neck][1](k), { scale: nw / 116 }));

  const [hx, hy] = b.hand;
  const sleeve =
    k.wear === 'none'
      ? k.main
      : k.wear === 'armor'
        ? '#c4ccd8'
        : /^(overall|vest|sailor|stripe)$/.test(k.wear)
          ? '#fff4e2'
          : k.wearColor;
  const hands = (id: HandId, only?: 'left' | 'right') => {
    const x = id === 'side' || id === 'up' || id === 'wave' ? nw - 40 : hx;
    const list = HANDS[id][1](sleeve).filter((_, i) => !only || i === (only === 'left' ? 0 : 1));
    return at(
      0,
      hy,
      list.map((m) =>
        m.t === 'group' ? { ...m, items: [group(m.items, { x })] } : group([m], { x }),
      ),
    );
  };
  const spec = k.hold === 'none' ? null : itemSpec(k.hold);
  const h = spec?.held ?? {};
  /** 蓋在臉上面的 */
  const late: Mark[] = [];
  const item = spec && k.hold !== 'none' ? drawItem(k.hold, k.holdColor, spec.b) : [];
  if (spec && h.side) {
    /* 長的東西拿在旁邊，才不會擋到臉 */
    const x = nw * 0.98;
    late.push(
      at(x + (h.x ?? 0), hy + (h.y ?? 0), item, { scale: h.scale ?? 0.8, rotate: h.rotate }),
    );
    if (k.hands !== 'none') {
      const left = k.hands === 'wave' ? 'up' : k.hands === 'hug' ? 'front' : k.hands;
      out.push(hands(left, 'left'));
      late.push(area(ell(x - 4, hy + 2, 19, 17), sleeve, { w: 0.85, shade: 0.4 }));
    }
  } else if (spec) {
    out.push(at(0, hy + 14 + (h.y ?? 0), item, { scale: h.scale ?? 0.66, rotate: h.rotate }));
    if (k.hands !== 'none')
      out.push(
        k.hands === 'front' || k.hands === 'hug'
          ? at(0, 16, [group([hands('hug')])])
          : hands(k.hands),
      );
  } else if (k.hands !== 'none') out.push(hands(k.hands));

  const drop = MOUTH_DROP[k.nose];
  out.push(
    at(
      0,
      fy,
      [
        ...BLUSHES[k.blush][1](k),
        ...NOSES[k.nose][1](k),
        ...(drop === null
          ? []
          : [at(0, drop ?? (k.nose === 'none' ? -3 : 1), MOUTHS[k.mouth][1]())]),
        ...EYES[k.eyes][1](),
      ],
      { scale: fs },
    ),
  );
  if (opt.over) out.push(...ear);
  if (k.hair !== 'none') out.push(onHead(hair[1](k.hairColor)));
  out.push(...late);
  if (k.hat !== 'none') out.push(onHead(HATS[k.hat][1](k)));
  return out;
}
