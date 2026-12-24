/**
 * 魔法少女的頭：臉、眼睛、瀏海、五種髮型。
 * 臉與瀏海用頭自己的座標畫（臉的中心 (0, 0)、臉寬約 184、下巴 y＝108），再縮成 0.54 倍放到 (0, -216)；
 * 後面的長髮直接用身體的座標。
 */
import { type CharmId, charm } from '../charms';
import type { Shape } from '../index';
import { num } from '../index';
import { circle, linear, mix, type Pt, path } from '../kit';
import {
  both,
  cel,
  GOLD,
  group,
  ribbon,
  SKIN,
  SKIN_INK,
  SKIN_SHADE,
  streamer,
  stroke,
  type Tone,
  tone,
  tress,
  WHITE,
} from './kit';

export const HAIRS = ['twin', 'long', 'bob', 'pony', 'curl'] as const;
export type HairId = (typeof HAIRS)[number];
export const MOODS = ['smile', 'cheer', 'wink', 'brave', 'cool', 'calm'] as const;
export type Mood = (typeof MOODS)[number];

export const HEAD_AT = { x: 0, y: -216, scale: 0.54 } as const;
const onHead = (items: readonly Shape[]): Shape => group(items, HEAD_AT);

export interface HeadLook {
  hair: HairId;
  hairColor: string;
  main: string;
  sub: string;
  charm: CharmId;
}
export interface HeadShapes {
  /** 垂在背後的（雙馬尾、長髮…） */
  tails: Shape[];
  /** 後腦杓：臉的旁邊不透光 */
  nape: Shape[];
  face: Shape[];
  bangs: Shape[];
  /** 綁頭髮的蝴蝶結、象徵的髮飾 */
  ties: Shape[];
  pin: Shape[];
}

/* ---------- 臉 ---------- */

const FACE =
  'M-93 -34C-96 12 -88 42 -69 65C-48 90 -20 105 0 109C20 105 48 90 69 65C88 42 96 12 93 -34C92 -118 -92 -118 -93 -34Z';

function eye(s: 1 | -1, mood: Mood, iris: string): Shape[] {
  const at = { x: s * 45, y: 20 };
  const ink = mix(iris, '#2a1030', 0.72);
  const closed = mood === 'wink' && s === 1;
  const lid = mood === 'cool' ? 9 : mood === 'calm' ? 4 : 0;
  /* 形狀畫的是右邊的，左邊相反；高光兩眼同一邊，所以分開放 */
  if (closed)
    return [
      group(
        [
          path('M-26 2C-14 18 14 20 29 0C33 -3 38 -4 41 -3C30 24 -10 32 -27 8Z', {
            fill: ink,
            stroke: ink,
            width: 2,
            join: 'round',
          }),
          stroke('M27 8L38 12M20 14L28 21', ink, 3),
        ],
        at,
      ),
    ];
  const white =
    'M-23 4C-21 -20 -6 -28 6 -28C19 -28 27 -13 27 4C26 21 15 30 2 30C-12 30 -22 20 -23 4Z';
  const ball =
    'M-16 2C-16 -20 -8 -31 2 -31C13 -31 20 -20 20 2C20 20 13 30 2 30C-9 30 -16 20 -16 2Z';
  const dx = s * 2;
  return [
    group(
      [
        path(white, { fill: WHITE }),
        group(
          [
            path(ball, {
              fill: linear(
                0,
                -30,
                0,
                30,
                [0, mix(iris, '#1c0f36', 0.68)],
                [0.42, mix(iris, '#2a1440', 0.2)],
                [1, mix(iris, '#ffffff', 0.48)],
              ),
              stroke: mix(iris, '#1c0f36', 0.6),
              width: 2.4,
            }),
            path('M-5 2C-5 -8 9 -8 9 2C9 12 -5 12 -5 2Z', { fill: mix(iris, '#170a2c', 0.8) }),
            path('M-12 16C-4 24 8 24 16 16C14 27 8 30 2 30C-4 30 -10 27 -12 16Z', {
              fill: mix(iris, '#ffffff', 0.72),
              opacity: 0.85,
            }),
            /* 上眼皮的影子 */
            path(`M-30 -34H36V${-14 + lid}C22 ${-24 + lid} -10 ${-24 + lid} -30 ${-6 + lid}Z`, {
              fill: mix(iris, '#2a1440', 0.6),
              opacity: 0.5,
            }),
          ],
          { clip: white },
        ),
        path(
          `M-26 ${5 + lid}C-23 ${-20 + lid} -7 ${-32 + lid} 8 ${-32 + lid}C20 ${-32 + lid} 28 ${-22 + lid} 32 ${-9 + lid}L41 ${-13 + lid}C38 -1 33 5 27 9C25 ${-6 + lid} 17 ${-20 + lid} 6 ${-21 + lid}C-7 ${-22 + lid} -18 ${-11 + lid} -26 ${5 + lid}Z`,
          { fill: ink, stroke: ink, width: 1.6, join: 'round' },
        ),
        stroke('M31 -2L40 -2', ink, 3),
        stroke('M-8 31C4 34 17 30 24 17', ink, 2.4, 0.75),
        stroke(
          `M-14 ${-39 + lid * 0.5}C-2 ${-47 + lid * 0.5} 16 ${-46 + lid * 0.5} 27 ${-35 + lid * 0.5}`,
          SKIN_INK,
          2.4,
          0.75,
        ),
      ],
      { ...at, mirror: s < 0 },
    ),
    group(
      [
        path('M-12 -10C-12 -19 0 -21 1 -12C2 -4 -11 -1 -12 -10Z', { fill: '#ffffff' }),
        circle(9, 12, 3.6, { fill: '#ffffff' }),
        circle(-6, 18, 2, { fill: '#ffffff', opacity: 0.9 }),
      ],
      { x: at.x + dx, y: at.y + lid * 0.8 },
    ),
  ];
}
const BROW: Record<Mood, string> = {
  smile: 'M22 -44C34 -56 56 -57 70 -47C56 -51 36 -50 22 -44Z',
  cheer: 'M22 -52C36 -66 58 -66 72 -53C57 -59 37 -59 22 -52Z',
  wink: 'M22 -48C36 -60 57 -60 71 -49C56 -54 37 -54 22 -48Z',
  brave: 'M17 -31C34 -47 56 -57 75 -56C57 -51 36 -42 19 -26Z',
  cool: 'M20 -37C34 -47 56 -51 73 -47C56 -46 36 -41 21 -32Z',
  calm: 'M22 -42C34 -51 55 -52 71 -43C56 -47 36 -47 23 -37Z',
};
function mouth(mood: Mood): Shape[] {
  const red = '#c4525f';
  const open = (d: string, tongue: string): Shape[] => [
    path(d, { fill: '#8c3046' }),
    group([path(tongue, { fill: '#f08f94' })], { clip: d }),
    path(d, { stroke: '#7a2a3e', width: 2.6, join: 'round' }),
  ];
  switch (mood) {
    case 'cheer':
      return open(
        'M-17 71C-8 75 8 75 17 71C18 88 8 96 0 96C-8 96 -18 88 -17 71Z',
        'M-14 92C-8 82 8 82 14 92V104H-14Z',
      );
    case 'wink':
      return open(
        'M-14 73C-6 77 8 76 16 70C17 84 9 92 1 92C-7 92 -14 85 -14 73Z',
        'M-10 90C-4 81 8 81 13 88V100H-10Z',
      );
    case 'brave':
      return open(
        'M-11 77C-3 74 8 73 15 74C15 82 8 86 2 86C-4 86 -10 83 -11 77Z',
        'M-8 88C-2 81 8 81 12 86V96H-8Z',
      );
    case 'cool':
      return [stroke('M-9 80C-3 81 5 80 12 76', red, 3.4)];
    case 'calm':
      return [stroke('M-9 77C-4 83 5 83 10 77', red, 3.4)];
    default:
      return [stroke('M-14 75C-8 85 8 85 14 75', red, 3.6), stroke('M-5 89H5', SKIN_SHADE, 3)];
  }
}
function face(iris: string, brow: string, mood: Mood, shadow: Tone): Shape[] {
  return [
    path(FACE, { fill: SKIN }),
    group(
      [
        /* 瀏海落在臉上的影子、下巴的影子 */
        path('M-100 -130H100V-16C70 -34 40 -24 14 -34C-20 -20 -60 -36 -100 -12Z', {
          fill: mix(SKIN_SHADE, shadow.base, 0.12),
          opacity: 0.75,
        }),
        path('M-100 -20C-88 20 -84 50 -62 72L-100 90ZM100 -20C88 20 84 50 62 72L100 90Z', {
          fill: SKIN_SHADE,
          opacity: 0.45,
        }),
        circle(-60, 56, 19, { fill: '#ff9a9a', opacity: 0.42 }),
        circle(60, 56, 19, { fill: '#ff9a9a', opacity: 0.42 }),
      ],
      { clip: FACE },
    ),
    stroke('M-66 53L-70 60M-57 53L-61 60M61 53L57 60M70 53L66 60', '#f07f86', 2.6, 0.8),
    path(FACE, { stroke: SKIN_INK, width: 3.4, join: 'round' }),
    stroke('M-1 55L2 59', SKIN_INK, 3, 0.85),
    ...mouth(mood),
    ...eye(-1, mood, iris),
    ...eye(1, mood, iris),
    ...both([path(BROW[mood], { fill: brow, stroke: brow, width: 2, join: 'round' })]),
  ];
}

/* ---------- 瀏海 ---------- */

/** 一撮一撮的髮尾：[尖x, 尖y, 谷x, 谷y, 往哪邊彎] */
type Tuft = readonly [number, number, number, number, number?];
const tufts = (from: Pt, list: readonly Tuft[]): string => {
  let [x, y] = from;
  let d = '';
  for (const [tx, ty, vx, vy, lean = 0] of list) {
    d += `C${num(x + (tx - x) * 0.02 + lean * 0.2)} ${num(y + (ty - y) * 0.42)} ${num(tx + (x - tx) * 0.35 + lean)} ${num(y + (ty - y) * 0.82)} ${num(tx)} ${num(ty)}`;
    d += `C${num(tx + (vx - tx) * 0.5 + lean)} ${num(ty + (vy - ty) * 0.2)} ${num(vx + lean * 0.15)} ${num(ty + (vy - ty) * 0.6)} ${num(vx)} ${num(vy)}`;
    [x, y] = [vx, vy];
  }
  return d;
};
/** 右邊的鬢角 → 頭頂 → 左邊的鬢角，再由左到右接髮尾 */
const cap = (list: readonly Tuft[], wide = 0): string =>
  `M${112 + wide} 34C${130 + wide} -62 104 -158 0 -158C-104 -158 ${-130 - wide} -62 ${-112 - wide} 34${tufts([-112 - wide, 34], list)}Z`;

const BANGS: Record<HairId, { d: string; lines: string }> = {
  /* 中間一撮、左右分開 */
  twin: {
    d: cap([
      [-88, 44, -84, -14, -4],
      [-66, 8, -46, -44, -6],
      [-26, -4, -10, -52, -4],
      [8, 4, 22, -50, 6],
      [44, 0, 58, -40, 8],
      [78, 14, 88, -12, 6],
      [94, 46, 112, 34, 6],
    ]),
    lines:
      'M-46 -44C-46 -74 -32 -104 -14 -122M-10 -52C-12 -76 -8 -96 0 -112M22 -50C22 -78 16 -96 10 -114M58 -40C56 -76 42 -104 24 -122M-84 -14C-86 -48 -76 -78 -60 -98',
  },
  /* 齊瀏海 */
  long: {
    d: cap([
      [-104, 52, -92, -4, 0],
      [-74, 0, -66, -22, 0],
      [-46, 0, -38, -26, 0],
      [-18, 2, -10, -28, 0],
      [10, 2, 18, -28, 0],
      [38, 0, 46, -26, 0],
      [66, 0, 74, -22, 0],
      [86, 4, 92, -4, 0],
      [104, 52, 112, 34, 0],
    ]),
    lines:
      'M-66 -22C-66 -62 -52 -98 -32 -122M-38 -26C-38 -62 -28 -92 -16 -112M-10 -28C-10 -58 -6 -80 -2 -98M18 -28C18 -60 12 -82 8 -100M46 -26C44 -62 34 -94 20 -114M74 -22C72 -62 56 -98 36 -122',
  },
  /* 往右邊梳 */
  bob: {
    d: cap(
      [
        [-104, 60, -88, -8, -6],
        [-58, 0, -62, -36, 8],
        [-12, 2, -24, -52, 16],
        [36, 4, 22, -66, 22],
        [80, 6, 66, -40, 16],
        [102, 40, 112, 34, 8],
      ],
      4,
    ),
    lines:
      'M-62 -36C-66 -70 -58 -98 -40 -120M-24 -52C-32 -80 -34 -100 -26 -122M22 -66C6 -88 -8 -104 -18 -126M66 -40C54 -78 28 -106 -2 -128',
  },
  /* 尖尖的、中間一長撮 */
  pony: {
    d: cap([
      [-92, 30, -80, -34, -4],
      [-70, -8, -42, -58, -10],
      [-14, 14, 2, -56, -10],
      [32, -14, 34, -62, 10],
      [68, 0, 72, -36, 12],
      [98, 28, 112, 34, 4],
    ]),
    lines:
      'M-80 -34C-80 -70 -66 -98 -44 -120M-42 -58C-42 -84 -28 -108 -10 -126M2 -56C2 -84 2 -104 0 -124M34 -62C32 -86 24 -108 10 -126M72 -36C68 -74 52 -102 30 -122',
  },
  /* 中分、往兩邊捲 */
  curl: {
    d: cap([
      [-100, 58, -90, -10, -10],
      [-78, 10, -58, -34, -16],
      [-50, -14, -4, -84, -16],
      [48, -12, 56, -36, 18],
      [76, 12, 90, -10, 16],
      [100, 58, 112, 34, 10],
    ]),
    lines:
      'M-4 -84C-6 -104 -6 -120 -2 -138M-58 -34C-56 -72 -38 -104 -16 -124M56 -36C54 -74 36 -106 12 -126M-90 -10C-92 -52 -80 -84 -58 -106M90 -10C92 -52 80 -84 56 -106',
  },
};
/** 臉旁邊垂下來的一束 */
const SIDE: Record<HairId, readonly Pt[]> = {
  twin: [
    [94, -40],
    [106, 20],
    [100, 84],
    [112, 138],
  ],
  long: [
    [96, -40],
    [106, 30],
    [104, 100],
    [100, 176],
  ],
  bob: [
    [96, -40],
    [112, 20],
    [106, 74],
    [84, 116],
  ],
  pony: [
    [94, -40],
    [104, 10],
    [98, 62],
    [108, 112],
  ],
  curl: [
    [94, -40],
    [110, 14],
    [98, 70],
    [116, 116],
  ],
};
function bangs(h: HairId, t: Tone): Shape[] {
  const { d, lines } = BANGS[h];
  return [
    ...both(
      tress(SIDE[h], h === 'long' ? 17 : 15, { ...t, flow: undefined }, { a: 0.7, at: 0.45 }),
    ),
    ...cel(
      d,
      t,
      [
        /* 頭的兩側與髮尾比較暗 */
        path(
          'M-140 60C-120 -20 -124 -80 -76 -140L-150 -160ZM140 60C108 -10 112 -90 50 -150L150 -170Z',
          {
            fill: t.shade,
            opacity: 0.75,
          },
        ),
        path('M-130 40C-90 -26 -50 -38 0 -36C50 -38 90 -26 130 40L130 80H-130Z', {
          fill: t.shade,
          opacity: 0.35,
        }),
        /* 天使光圈：上緣平、下緣鋸齒 */
        path(
          'M-94 -72C-66 -106 -30 -114 0 -114C30 -114 66 -106 94 -72L86 -60L76 -76L66 -62L54 -86L42 -70L28 -96L16 -78L2 -98L-12 -78L-26 -96L-40 -70L-52 -86L-64 -62L-76 -76L-84 -60Z',
          { fill: t.light, opacity: 0.8 },
        ),
      ],
      4,
    ),
    stroke(lines, t.ink, 2.6, 0.7),
  ];
}

/* ---------- 後面的頭髮（身體的座標） ---------- */

const flip = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [-x, y]);
function tails(h: HairId, t: Tone): Shape[] {
  switch (h) {
    case 'twin': {
      const side = (s: 1 | -1): Shape[] => {
        const f = (pts: readonly Pt[]): readonly Pt[] => (s > 0 ? pts : flip(pts));
        /* 風往右吹：右邊飄得比較開 */
        const g = s > 0 ? 1 : 0;
        return [
          ...tress(
            f([
              [62, -262],
              [124, -266],
              [152, -190],
              [138 + g * 8, -96],
              [176 + g * 14, -14],
              [160 + g * 16, 38],
            ]),
            21,
            t,
            { back: true },
          ),
          ...tress(
            f([
              [62, -258],
              [98, -232],
              [100, -140],
              [86, -50],
              [108 + g * 10, 18],
              [88 + g * 14, 74],
            ]),
            20,
            t,
            { back: true },
          ),
          ...tress(
            f([
              [62, -264],
              [130, -274],
              [168, -206],
              [160, -130],
              [192 + g * 6, -72],
              [182 + g * 8, -34],
            ]),
            14,
            t,
            { shade: s },
          ),
          ...tress(
            f([
              [60, -262],
              [104, -246],
              [112, -156],
              [98, -70],
              [122 + g * 6, 0],
              [106 + g * 14, 54],
            ]),
            20,
            t,
            { shade: s, gloss: true },
          ),
          ...tress(
            f([
              [60, -266],
              [122, -262],
              [142, -174],
              [124, -84],
              [156 + g * 12, -8],
              [134 + g * 18, 44],
            ]),
            24,
            t,
            { shade: s, gloss: true },
          ),
          ...tress(
            f([
              [70, -262],
              [116, -252],
              [127, -170],
              [114, -100],
              [128, -40],
            ]),
            8,
            t,
            { shade: s },
          ),
        ];
      };
      return [...side(-1), ...side(1)];
    }
    case 'long':
      return [
        ...tress(
          [
            [-4, -262],
            [-30, -120],
            [-30, 0],
            [-52, 96],
          ],
          42,
          t,
          { back: true, at: 0.5 },
        ),
        ...tress(
          [
            [4, -262],
            [30, -120],
            [42, 0],
            [72, 92],
          ],
          42,
          t,
          { back: true, at: 0.5 },
        ),
        ...tress(
          [
            [0, -262],
            [0, -120],
            [8, 0],
            [14, 100],
          ],
          36,
          t,
          { back: true, at: 0.5 },
        ),
        ...tress(
          [
            [-36, -262],
            [-72, -170],
            [-68, -60],
            [-104, 26],
            [-92, 78],
          ],
          25,
          t,
          { shade: -1, gloss: true },
        ),
        ...tress(
          [
            [36, -262],
            [74, -170],
            [78, -60],
            [118, 20],
            [112, 74],
          ],
          25,
          t,
          { gloss: true },
        ),
        ...tress(
          [
            [-50, -250],
            [-84, -176],
            [-86, -90],
            [-118, -20],
          ],
          11,
          t,
          { shade: -1 },
        ),
        ...tress(
          [
            [50, -250],
            [88, -180],
            [100, -90],
            [146, -26],
          ],
          12,
          t,
          {},
        ),
      ];
    case 'bob':
      return [
        ...both([
          ...tress(
            [
              [24, -276],
              [70, -236],
              [74, -176],
              [34, -136],
            ],
            26,
            t,
            { back: true, at: 0.5 },
          ),
          ...tress(
            [
              [40, -276],
              [80, -232],
              [80, -176],
              [52, -134],
            ],
            17,
            t,
            { at: 0.5, gloss: true },
          ),
          ...tress(
            [
              [50, -270],
              [90, -222],
              [92, -174],
              [104, -146],
            ],
            9,
            t,
            { at: 0.5 },
          ),
        ]),
      ];
    case 'pony':
      return [
        ...tress(
          [
            [26, -286],
            [98, -308],
            [142, -234],
            [124, -136],
            [160, -56],
            [148, 0],
          ],
          24,
          t,
          { back: true },
        ),
        ...tress(
          [
            [26, -280],
            [82, -280],
            [108, -206],
            [92, -110],
            [124, -20],
            [104, 48],
          ],
          23,
          t,
          { back: true },
        ),
        ...tress(
          [
            [30, -290],
            [118, -322],
            [162, -250],
            [150, -176],
            [188, -120],
            [180, -84],
          ],
          14,
          t,
          {},
        ),
        ...tress(
          [
            [28, -288],
            [98, -302],
            [128, -218],
            [110, -122],
            [146, -40],
            [128, 20],
          ],
          24,
          t,
          { gloss: true },
        ),
        ...tress(
          [
            [36, -290],
            [92, -290],
            [114, -216],
            [100, -140],
            [118, -76],
          ],
          9,
          t,
          { gloss: true },
        ),
      ];
    case 'curl': {
      /* 縱捲：一圈一圈往下、越來越細 */
      const roll = (x: number, y: number, w: number, k: number, back: boolean): Shape[] => {
        const h2 = w * 0.62;
        const d = `M${num(x - w)} ${num(y)}C${num(x - w * 0.9)} ${num(y - h2 * 1.2)} ${num(x + w * 0.9)} ${num(y - h2 * 1.4)} ${num(x + w)} ${num(y - h2 * 0.3)}C${num(x + w * 1.05)} ${num(y + h2 * 0.9)} ${num(x - w * 0.2)} ${num(y + h2 * 2)} ${num(x - w)} ${num(y)}Z`;
        return cel(
          d,
          back ? { ...t, base: t.shade } : t,
          [
            path(
              `M${num(x - w)} ${num(y)}C${num(x - w * 0.2)} ${num(y + h2)} ${num(x + w * 0.7)} ${num(y + h2 * 0.5)} ${num(x + w * 1.1)} ${num(y - h2 * 0.5)}L${num(x + w)} ${num(y + h2 * 2)}H${num(x - w)}Z`,
              {
                fill: back ? t.ink : t.shade,
                opacity: back ? 0.35 : 0.8,
              },
            ),
            ...(k % 2 || back
              ? []
              : [
                  path(
                    `M${num(x - w * 0.5)} ${num(y - h2 * 0.3)}C${num(x - w * 0.2)} ${num(y - h2 * 0.9)} ${num(x + w * 0.4)} ${num(y - h2 * 0.9)} ${num(x + w * 0.6)} ${num(y - h2 * 0.5)}C${num(x + w * 0.2)} ${num(y - h2 * 0.6)} ${num(x - w * 0.2)} ${num(y - h2 * 0.4)} ${num(x - w * 0.5)} ${num(y - h2 * 0.3)}Z`,
                    { fill: t.light, opacity: 0.8 },
                  ),
                ]),
          ],
          2,
        );
      };
      const drill = (
        x0: number,
        y0: number,
        lean: number,
        n: number,
        w0: number,
        back: boolean,
      ): Shape[] =>
        Array.from({ length: n }, (_, i) => n - 1 - i).flatMap((i) =>
          roll(
            x0 + lean * i + Math.sin(i * 0.9) * 3,
            y0 + i * w0 * 0.86 * (1 - i * 0.04),
            w0 * (1 - (i / n) ** 1.6 * 0.72),
            i,
            back,
          ),
        );
      return both([...drill(112, -226, 7, 7, 25, true), ...drill(80, -222, 3.4, 8, 27, false)]);
    }
  }
}
function nape(h: HairId, t: Tone): Shape[] {
  const low = h === 'bob' ? 96 : h === 'twin' || h === 'pony' || h === 'curl' ? 66 : 120;
  return [
    onHead([
      path(
        `M0 -150C-110 -150 -126 -50 -110 ${low - 20}C-90 ${low + 10} -40 ${low + 16} 0 ${low + 14}C40 ${low + 16} 90 ${low + 10} 110 ${low - 20}C126 -50 110 -150 0 -150Z`,
        { fill: mix(t.shade, t.ink, 0.35), stroke: t.ink, width: 4, join: 'round' },
      ),
    ]),
  ];
}
/** 後腦杓的髮尾：綁起來的往脖子收、放下來的一撮一撮 */
const UP: readonly Tuft[] = [
  [-52, 70, -38, 62, 0],
  [-24, 96, -12, 80, 0],
  [2, 100, 14, 80, 0],
  [28, 94, 40, 62, 0],
  [56, 68, 112, 34, 0],
];
const REAR: Record<HairId, readonly Tuft[]> = {
  twin: UP,
  pony: UP,
  curl: UP,
  bob: [
    [-98, 104, -72, 84, 0],
    [-56, 122, -34, 96, 0],
    [-14, 128, 8, 98, 0],
    [30, 124, 52, 92, 0],
    [78, 114, 112, 34, 0],
  ],
  long: [
    [-94, 170, -64, 104, 0],
    [-46, 214, -22, 124, 0],
    [2, 232, 24, 126, 0],
    [48, 212, 66, 104, 0],
    [94, 166, 112, 34, 0],
  ],
};
/** 從後面看的頭髮：綁起來的看得到脖子，放下來的蓋到背上；aside＝長髮撥到前面，露出背 */
export function rearHair(l: HeadLook, aside = false): Shape[] {
  const h = l.hair;
  const t = hairTone(l);
  const back = cap(REAR[h === 'long' && aside ? 'twin' : h]);
  const down: Shape[] =
    h !== 'long'
      ? tails(h, t)
      : aside
        ? both(
            tress(
              [
                [40, -240],
                [72, -190],
                [66, -120],
                [78, -60],
                [66, 0],
              ],
              15,
              t,
              { gloss: true },
            ),
          )
        : [
            ...tails(h, t),
            ...both(
              tress(
                [
                  [22, -250],
                  [44, -150],
                  [40, -20],
                  [58, 88],
                ],
                26,
                t,
                { at: 0.5, gloss: true },
              ),
            ),
            ...tress(
              [
                [0, -250],
                [2, -130],
                [-4, 0],
                [6, 98],
              ],
              27,
              t,
              { at: 0.5, gloss: true },
            ),
          ];
  return [
    ...down,
    onHead([
      ...cel(
        back,
        t,
        [
          path(
            'M60 -170C104 -90 100 20 40 130H160V-170ZM-60 -170C-110 -90 -116 20 -90 130H-160V-170Z',
            {
              fill: t.shade,
              opacity: 0.75,
            },
          ),
          path(
            'M-92 -62C-66 -98 -30 -108 0 -108C30 -108 66 -98 92 -62L82 -46L72 -64L60 -48L48 -74L34 -56L20 -84L6 -62L-8 -84L-22 -60L-36 -78L-50 -50L-62 -66L-74 -46L-82 -62Z',
            { fill: t.light, opacity: 0.8 },
          ),
        ],
        4,
      ),
      stroke(
        'M0 -156C-3 -80 -4 0 0 62M-30 -148C-60 -90 -62 0 -32 56M30 -148C60 -90 62 0 34 56M-62 -130C-98 -76 -98 -10 -70 34M62 -130C98 -76 98 -10 72 34',
        t.ink,
        2.6,
        0.55,
      ),
    ]),
  ];
}
function ties(h: HairId, sub: Tone, jewel: Tone): Shape[] {
  const at = (x: number, y: number, scale: number, rotate: number, long: boolean): Shape =>
    group(
      [
        ...(long
          ? [
              ...streamer(
                [
                  [0, 4],
                  [-14, 34],
                  [-8, 62],
                  [-24, 92],
                ],
                7,
                13,
                sub,
                true,
              ),
              ...streamer(
                [
                  [2, 4],
                  [16, 30],
                  [14, 56],
                  [34, 80],
                ],
                7,
                13,
                sub,
              ),
            ]
          : []),
        ...ribbon(sub, jewel),
      ],
      { x, y, scale, rotate },
    );
  switch (h) {
    case 'twin':
      return [at(-63, -262, 0.52, -26, true), at(64, -262, 0.52, 26, true)];
    case 'curl':
      return [at(-62, -258, 0.46, -28, false), at(62, -258, 0.46, 28, false)];
    case 'pony':
      return [at(30, -290, 0.62, 16, true)];
    case 'bob':
      return [at(52, -266, 0.4, 34, false)];
    default:
      return [at(48, -272, 0.46, 30, true)];
  }
}

/** 髮尾透一點衣服的顏色 */
function hairTone(l: HeadLook): Tone {
  const base = tone(l.hairColor);
  const tip = mix(mix(l.hairColor, '#ffffff', 0.2), l.main, 0.34);
  return { ...base, flow: linear(0, -190, 0, 60, [0, base.base], [1, tip]) };
}
export function headShapes(l: HeadLook, mood: Mood = 'smile'): HeadShapes {
  const hair = hairTone(l);
  const jewel = tone(GOLD);
  return {
    tails: tails(l.hair, hair),
    nape: nape(l.hair, hair),
    face: [onHead(face(l.main, mix(hair.ink, hair.base, 0.3), mood, hair))],
    bangs: [onHead(bangs(l.hair, hair))],
    ties: ties(l.hair, tone(l.sub), jewel),
    pin: [
      charm(l.charm, -44, -270, 27, { fill: GOLD, stroke: jewel.ink, width: 8 }, -16),
      charm(l.charm, -44, -270, 17, { fill: l.main, stroke: WHITE, width: 9 }, -16),
    ],
  };
}
