/**
 * 魔法少女的頭髮（2026-12-25 重畫）：一整團一起描邊，裡面只有細的髮絲線，看起來是一束頭髮而不是好幾條麵。
 * 每一束是一條中線加上寬度（開頭細、中間飽滿、尾巴尖）；瀏海也是從髮旋散開的一束一束。
 * 瀏海、鬢髮用頭的座標（臉的中心 (0, 0)、下巴 y＝109），垂在背後的用身體的座標。
 */
import type { Gradient, Shape } from '../index';
import { num } from '../index';
import { linear, mix, type Pt, path } from '../kit';
import { band, bandSide, group, SKIN, type Tone } from './kit';
import { mirrorTail, type TailSpec, tailShapes } from './tail';

export const HAIRS = ['twin', 'long', 'bob', 'pony', 'curl'] as const;
export type HairId = (typeof HAIRS)[number];

export const HEAD_AT = { x: 0, y: -216, scale: 0.54 } as const;
export const onHead = (items: readonly Shape[]): Shape => group(items, HEAD_AT);

/* ---------- 顏色 ---------- */

/** 陰影往紫色偏一點；直接加黑會變得髒髒的 */
function shift(hex: string, turn: number, sat: number, light: number): string {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const c = hi - lo;
  const l = (hi + lo) / 2;
  let h = 270;
  if (c > 0.02)
    h = 60 * (hi === r ? ((g - b) / c + 6) % 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4);
  const s = c ? c / (1 - Math.abs(2 * l - 1)) : 0;
  const away = ((290 - h + 540) % 360) - 180;
  h = (h + Math.sign(away) * Math.min(Math.abs(away), turn) + 360) % 360;
  /* 白髮、黑髮的陰影也帶一點紫 */
  const s2 = Math.min(1, Math.max(s * sat, 0.16));
  const l2 = l * light;
  const k = (m: number): string => {
    const x = (m + h / 30) % 12;
    const v = l2 - s2 * Math.min(l2, 1 - l2) * Math.max(-1, Math.min(x - 3, 9 - x, 1));
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${k(0)}${k(8)}${k(4)}`;
}
export interface HairTone extends Tone {
  /** 最裡面、照不到光的地方 */
  deep: string;
  /** 瀏海由上到下的漸層（頭的座標） */
  crown: Gradient;
  /** 垂下來的頭髮由上到下的漸層（身體的座標） */
  flow: Gradient;
}
export function hairTone(color: string, main: string): HairTone {
  const tip = mix(mix(color, '#ffffff', 0.24), main, 0.14);
  return {
    base: color,
    shade: shift(color, 9, 0.8, 0.9),
    deep: shift(color, 14, 0.56, 0.72),
    light: mix(color, '#ffffff', 0.55),
    ink: shift(color, 18, 0.55, 0.5),
    flow: linear(0, -250, 0, 80, [0, color], [0.5, color], [1, tip]),
    crown: linear(
      0,
      -170,
      0,
      110,
      [0, shift(color, 5, 0.92, 0.95)],
      [0.5, color],
      /* 髮尾透一點皮膚的顏色，看起來比較輕 */
      [1, mix(color, SKIN, 0.15)],
    ),
  };
}

/* ---------- 一團頭髮 ---------- */

interface Lock {
  pts: readonly Pt[];
  /** 最寬的地方的半寬 */
  w: number;
  /** 最寬的地方在哪裡 0～1 */
  at?: number;
  /** 開頭有多寬（最寬的幾分之幾） */
  a?: number;
  /** 後面的（暗的） */
  back?: boolean;
  /** 陰影在哪一邊 */
  side?: 1 | -1;
  /** 亮的地方在哪裡 0～1（不給＝沒有） */
  gloss?: number;
}
const wide =
  ({ w, a = 0.45, at = 0.42 }: Lock) =>
  (t: number): number =>
    t < at
      ? w * (a + (1 - a) * Math.sin((t / at) * (Math.PI / 2)))
      : w * (1 - ((t - at) / (1 - at)) ** 1.9);

/** 一起描外框、再一束一束上色。extra 是一起描邊的其他形狀（頭頂的圓） */
function mass(
  locks: readonly Lock[],
  t: HairTone,
  o: { ink?: number; fill?: Gradient; extra?: string; inside?: readonly Shape[] } = {},
): Shape[] {
  const ink = o.ink ?? 1.5;
  const fill = o.fill ?? t.flow;
  const list = locks.map((l) => ({ l, f: wide(l), d: band(l.pts, wide(l), 4) }));
  return [
    path(list.map((v) => v.d).join('') + (o.extra ?? ''), {
      stroke: t.ink,
      width: ink * 2,
      join: 'round',
    }),
    ...(o.extra ? [path(o.extra, { fill }), group(o.inside ?? [], { clip: o.extra })] : []),
    ...list.flatMap(({ l, f, d }): Shape[] => {
      const s = l.side ?? 1;
      const fade = (from: number, to: number) => (v: number) =>
        Math.max(0, Math.min(1, (v - from) / 0.2, (to - v) / 0.12 + 0.12));
      const on = fade(0.06, 1);
      return [
        path(d, { fill: l.back ? t.shade : fill }),
        /* 一邊的陰影：中段最寬，頭尾收起來 */
        path(
          bandSide(l.pts, (v) => f(v), 0.42 * s, 1.01 * s, 4),
          { fill: l.back ? t.deep : t.shade, opacity: l.back ? 0.55 : 0.85 },
        ),
        /* 分開髮束的細線，寬度會變 */
        path(
          bandSide(l.pts, (v) => f(v) * 0.985 + ink * 0.42 * on(v), s, s * 1, 4),
          { stroke: t.ink, width: ink * 0.5, opacity: 0.6, join: 'round' },
        ),
        ...(l.gloss === undefined
          ? []
          : [
              path(
                bandSide(
                  l.pts,
                  (v) => f(v) * Math.max(0, 1 - ((v - l.gloss!) / 0.13) ** 2),
                  -0.66 * s,
                  0.12 * s,
                  6,
                ),
                { fill: t.light, opacity: 0.78 },
              ),
            ]),
      ];
    }),
  ];
}
const flip = (l: Lock): Lock => ({
  ...l,
  pts: l.pts.map(([x, y]): Pt => [-x, y]),
  side: (-(l.side ?? 1) || 1) as 1 | -1,
});
const pair = (l: readonly Lock[]): Lock[] => l.flatMap((v) => [flip(v), v]);

/* ---------- 瀏海 ---------- */

/** 瀏海的一撮：髮尾、右邊的縫（最後一撮的縫是鬢角）、線往上畫多長 0～1 */
type Tuft = readonly [tipX: number, tipY: number, gapX: number, gapY: number, rise?: number];
interface Fringe {
  /** 髮旋（分線的上端） */
  part: Pt;
  list: readonly Tuft[];
}
const FRINGE: Record<HairId, Fringe> = {
  /* 中間一大撮、旁邊夾細的 */
  twin: {
    part: [10, -150],
    list: [
      [-102, 74, -86, -26, 0.5],
      [-80, 26, -62, -40, 0.3],
      [-40, 14, -26, -58, 0.62],
      [6, 26, 26, -52, 0.5],
      [40, 4, 46, -34, 0.16],
      [70, 22, 82, -28, 0.58],
      [102, 74, 118, 24],
    ],
  },
  /* 齊瀏海：直的，尾巴只尖一點 */
  long: {
    part: [0, -150],
    list: [
      [-104, 70, -88, -20, 0.5],
      [-72, 14, -56, -32, 0.6],
      [-34, 10, -22, -24, 0.24],
      [-6, 14, 8, -36, 0.62],
      [30, 10, 40, -22, 0.2],
      [58, 13, 66, -30, 0.55],
      [80, 18, 90, -18, 0.4],
      [104, 70, 118, 24],
    ],
  },
  /* 從左邊分，往畫面右邊梳 */
  bob: {
    part: [-48, -146],
    list: [
      [-104, 66, -90, -20, 0.5],
      [-84, 22, -64, -48, 0.8],
      [-16, 12, -22, -50, 0.42],
      [38, 20, 18, -54, 0.62],
      [66, 10, 58, -36, 0.25],
      [98, 40, 90, -26, 0.6],
      [107, 66, 118, 24],
    ],
  },
  /* 尖尖的、長短差比較多 */
  pony: {
    part: [18, -152],
    list: [
      [-102, 64, -86, -34, 0.5],
      [-82, 14, -64, -52, 0.4],
      [-34, 24, -12, -60, 0.6],
      [6, 4, 14, -40, 0.2],
      [30, 22, 48, -52, 0.6],
      [80, 12, 90, -26, 0.45],
      [102, 64, 118, 24],
    ],
  },
  /* 中分，露出一點額頭 */
  curl: {
    part: [0, -150],
    list: [
      [-104, 74, -93, -16, 0.5],
      [-80, 28, -66, -30, 0.35],
      [-40, 0, 2, -78, 0.9],
      [42, 0, 66, -30, 0.35],
      [80, 28, 93, -16, 0.5],
      [104, 74, 118, 24],
    ],
  },
};
/** 臉旁邊垂下來的鬢髮（右邊的） */
const CHEEK: Record<HairId, readonly Lock[]> = {
  twin: [
    {
      pts: [
        [92, -66],
        [114, -10],
        [104, 58],
        [116, 132],
      ],
      w: 12,
      back: true,
    },
    {
      pts: [
        [90, -70],
        [107, -10],
        [97, 50],
        [86, 112],
      ],
      w: 15,
    },
  ],
  long: [
    {
      pts: [
        [92, -66],
        [116, 0],
        [110, 90],
        [120, 190],
      ],
      w: 14,
      back: true,
    },
    {
      pts: [
        [90, -70],
        [108, 0],
        [103, 80],
        [94, 164],
      ],
      w: 17,
      at: 0.5,
    },
  ],
  bob: [
    {
      pts: [
        [90, -76],
        [124, -10],
        [118, 56],
        [82, 108],
      ],
      w: 21,
      at: 0.55,
    },
  ],
  pony: [
    {
      pts: [
        [92, -66],
        [110, -14],
        [102, 40],
        [116, 96],
      ],
      w: 12,
      back: true,
    },
    {
      pts: [
        [90, -70],
        [106, -14],
        [98, 34],
        [84, 86],
      ],
      w: 14,
    },
  ],
  curl: [
    {
      pts: [
        [90, -72],
        [118, -20],
        [104, 34],
        [90, 72],
        [104, 104],
        [122, 96],
        [116, 82],
      ],
      w: 14,
      at: 0.4,
    },
  ],
};
/** 翹起來的幾根 */
const STRAY: Record<HairId, readonly Lock[]> = {
  twin: [
    {
      pts: [
        [-4, -158],
        [-14, -190],
        [14, -206],
        [40, -192],
      ],
      w: 6,
    },
  ],
  long: [],
  bob: [
    {
      pts: [
        [-36, -156],
        [-40, -190],
        [-10, -202],
        [6, -184],
      ],
      w: 6,
    },
  ],
  pony: [
    {
      pts: [
        [-30, -156],
        [-54, -182],
        [-88, -176],
      ],
      w: 6,
    },
  ],
  curl: [],
};
/** 一撮一撮的髮尾：從 from 往右接 */
function tufts(from: Pt, list: readonly Tuft[]): string {
  let [x, y] = from;
  let d = '';
  for (const [tx, ty, gx, gy] of list) {
    /* 往哪邊倒，那一邊就凹進去；另一邊鼓起來 */
    const lean = Math.max(-1, Math.min(1, (tx - (x + gx) / 2) / 14));
    const [a, b] = [0.12 - lean * 0.1, 0.12 + lean * 0.1];
    const w = gx - x;
    d += `C${num(x - w * a)} ${num(y + (ty - y) * 0.52)} ${num(tx - w * (0.2 + lean * 0.12))} ${num(ty - (ty - y) * 0.2)} ${num(tx)} ${num(ty)}`;
    d += `C${num(tx + w * (0.2 - lean * 0.12))} ${num(ty - (ty - gy) * 0.2)} ${num(gx + w * b)} ${num(gy + (ty - gy) * 0.48)} ${num(gx)} ${num(gy)}`;
    [x, y] = [gx, gy];
  }
  return d;
}
/** 頭頂比臉高、比臉寬一點，不是正圓；接上瀏海的髮尾 */
const crown = (from: Pt, list: readonly Tuft[]): string =>
  `M118 24C140 -56 116 -140 58 -162C26 -175 -20 -174 -52 -163C-114 -140 -140 -56 ${num(from[0])} ${num(from[1])}${tufts(from, list)}Z`;
/** 從縫往髮旋走的線：照著頭的圓弧，畫到 k 為止 */
function toWhorl([gx, gy]: Pt, [px, py]: Pt, k: number): Pt[] {
  const c: Pt = [gx + (gx - px) * 0.16, py + (gy - py) * 0.42];
  return [0, 0.34, 0.67, 1].map((i): Pt => {
    const t = i * k;
    const f = (a: number, b: number, e: number) =>
      a * (1 - t) ** 2 + 2 * b * t * (1 - t) + e * t ** 2;
    return [f(gx, c[0], px), f(gy, c[1], py)];
  });
}
/** 髮絲的尾端與半寬 */
const FLOW = [
  [-100, -34, 3.4],
  [-70, -66, 2.4],
  [-30, -74, 3],
  [22, -70, 2.2],
  [58, -66, 3.2],
  [92, -44, 2.4],
] as const;
/** 頭頂一圈的亮光：上緣順著頭的圓弧，下緣是長短不一的尖角 */
const GLOW = [
  'M-99 -58C-90 -92 -52 -119 0 -120C52 -119 90 -92 99 -58C94 -70 88 -79 81 -85L79 -72L70 -92C66 -95 62 -97 57 -99L53 -76L45 -103C40 -104 34 -105 28 -106L22 -88L15 -107C8 -108 0 -108 -8 -107L-14 -78L-23 -106C-29 -105 -34 -104 -40 -102L-47 -86L-54 -98C-59 -96 -63 -94 -67 -91L-74 -70L-80 -84C-87 -78 -94 -70 -99 -58Z',
  'M-34 -72C-32 -80 -30 -84 -28 -88C-27 -82 -28 -76 -34 -72ZM62 -66C62 -74 62 -80 61 -86C66 -80 66 -72 62 -66ZM4 -80C5 -86 5 -90 5 -95C9 -90 8 -84 4 -80Z',
] as const;
/** 髮旋散開的線、縫旁邊的陰影、頭頂一圈的亮光（裁在頭髮裡） */
function crownInside(part: Pt, list: readonly Tuft[], t: HairTone): Shape[] {
  const gaps = list.slice(0, -1).map(([, , gx, gy, k = 0.4]) => ({
    k,
    pts: toWhorl([gx, gy + 18], part, k),
    s: (gx >= part[0] ? -1 : 1) as 1 | -1,
  }));
  return [
    /* 光從左上來：右邊一大片、左邊一點點 */
    path(
      'M66 -170C96 -100 90 -30 70 80L60 260H190V-170ZM-150 60C-108 10 -120 -70 -86 -130L-170 -140Z',
      {
        fill: t.shade,
        opacity: 0.8,
      },
    ),
    ...gaps.map(({ pts, s, k }) =>
      path(
        bandSide(pts, (v) => (9 + k * 12) * Math.min(1, v / 0.1) * (1 - v) ** 1.3, 0, -s, 4),
        { fill: t.shade, opacity: 0.9 },
      ),
    ),
    /* 從髮旋散下來的髮絲 */
    ...FLOW.map(([x, y, w]) => {
      const [px, py] = part;
      const c: Pt[] = [
        [px + (x - px) * 0.12, py + 4],
        [px + (x - px) * 0.62, py + (y - py) * 0.3],
        [x, y],
      ];
      return path(
        band(c, (v) => w * Math.sin(Math.PI * v) ** 0.8, 5),
        { fill: t.shade, opacity: 0.75 },
      );
    }),
    ...GLOW.map((d) => path(d, { fill: t.light, opacity: 0.55 })),
    ...gaps.map(({ pts }) =>
      path(
        band(pts, (v) => 1.5 * (1 - v) ** 0.7, 4),
        { fill: t.ink, opacity: 0.85 },
      ),
    ),
  ];
}
export function bangs(h: HairId, t: HairTone): Shape[] {
  const { part, list } = FRINGE[h];
  const d = crown([-118, 24], list);
  return [
    ...mass(pair(CHEEK[h]), t, { ink: 2.7, fill: t.crown }),
    ...mass(STRAY[h], t, {
      ink: 2.7,
      fill: t.crown,
      extra: d,
      inside: crownInside(part, list, t),
    }),
  ];
}

/* ---------- 垂在背後的頭髮 ---------- */

/** 右邊的馬尾；g：風往右吹，右邊飄得比較開 */
const TWIN = (g: number): TailSpec => ({
  pts: [
    [60, -262],
    [86, -278],
    [109, -242],
    [109, -192],
    [98 + g * 2, -140],
    [98 + g * 6, -98],
    [124 + g * 10, -66],
  ],
  w: 28,
  root: 0.24,
  at: 0.4,
  taper: 1.4,
  gloss: 0.34,
  flicks: [
    { u: [0.35, 1.7], t: [0.26, 0.68], w: 0.32 },
    { u: [-0.3, -1.55], t: [0.36, 0.8], w: 0.34 },
    { u: [-0.35, -0.7], t: [0.46, 1], w: 0.3, back: true },
    { u: [0.25, 1.45], t: [0.48, 0.9], w: 0.3 },
  ],
  strands: [
    [-0.42, 0.06, 0.6],
    [0.12, 0.04, 0.82],
    [0.55, 0.1, 0.5],
  ],
});
/** 披在背後的長髮（右半邊）：往外鼓一點，髮尾往裡收 */
const LONG: TailSpec = {
  pts: [
    [18, -270],
    [42, -232],
    [52, -170],
    [56, -100],
    [60, -40],
    [48, 26],
  ],
  w: 36,
  root: 0.7,
  at: 0.55,
  taper: 2.2,
  gloss: 0.3,
  flicks: [
    { u: [0.4, 1.3], t: [0.4, 0.84], w: 0.3 },
    { u: [0.1, 0.8], t: [0.5, 0.95], w: 0.32 },
    { u: [-0.4, -0.9], t: [0.45, 0.93], w: 0.34 },
  ],
  strands: [
    [0.55, 0.12, 0.6],
    [0.1, 0.1, 0.8],
    [-0.4, 0.15, 0.7],
  ],
};
/** 短髮（右半邊）：往外蓬、髮尾往下巴收 */
const BOB: TailSpec = {
  pts: [
    [22, -290],
    [52, -258],
    [60, -206],
    [48, -160],
    [22, -126],
  ],
  w: 27,
  root: 0.6,
  at: 0.5,
  taper: 2,
  flicks: [
    { u: [0.3, 1.25], t: [0.35, 0.84], w: 0.3 },
    { u: [0, 0.7], t: [0.5, 0.95], w: 0.3 },
  ],
  strands: [
    [0.45, 0.2, 0.66],
    [0, 0.2, 0.8],
  ],
};
const PONY: TailSpec = {
  pts: [
    [28, -291],
    [56, -310],
    [87, -290],
    [100, -242],
    [90, -182],
    [86, -134],
    [112, -88],
  ],
  w: 29,
  root: 0.24,
  at: 0.42,
  taper: 1.4,
  gloss: 0.36,
  flicks: [
    { u: [0.35, 1.7], t: [0.26, 0.68], w: 0.32 },
    { u: [-0.3, -1.55], t: [0.36, 0.8], w: 0.34 },
    { u: [-0.35, -0.7], t: [0.46, 1], w: 0.3, back: true },
    { u: [0.25, 1.45], t: [0.48, 0.9], w: 0.3 },
  ],
  strands: [
    [-0.42, 0.06, 0.6],
    [0.12, 0.04, 0.82],
    [0.55, 0.1, 0.5],
  ],
};
/** 大波浪：左右擺著往下、尾巴往外勾 */
const CURL: TailSpec = {
  pts: [
    [60, -258],
    [88, -270],
    [110, -236],
    [96, -196],
    [98, -160],
    [116, -128],
    [104, -94],
    [84, -76],
    [96, -58],
  ],
  w: 24,
  root: 0.3,
  at: 0.36,
  taper: 1.9,
  gloss: 0.26,
  flicks: [
    { u: [0.3, 1.5], t: [0.24, 0.62], w: 0.34 },
    { u: [-0.2, -1.4], t: [0.36, 0.76], w: 0.36 },
    { u: [0.2, 1.5], t: [0.5, 0.92], w: 0.32 },
  ],
  strands: [
    [-0.4, 0.06, 0.55],
    [0.15, 0.04, 0.8],
  ],
};
function tailSpecs(h: HairId): TailSpec[] {
  switch (h) {
    case 'twin':
      return [mirrorTail(TWIN(0)), TWIN(1)];
    case 'long':
      return [mirrorTail(LONG), LONG];
    case 'bob':
      return [mirrorTail(BOB), BOB];
    case 'pony':
      return [PONY];
    case 'curl':
      return [mirrorTail(CURL), CURL];
  }
}
export const tails = (h: HairId, t: HairTone): Shape[] =>
  tailSpecs(h).flatMap((s) => tailShapes(s, t));

export function nape(h: HairId, t: HairTone): Shape[] {
  const low = h === 'bob' ? 96 : h === 'long' ? 120 : 66;
  return [
    onHead([
      path(
        `M0 -150C-110 -150 -126 -50 -110 ${low - 20}C-90 ${low + 10} -40 ${low + 16} 0 ${low + 14}C40 ${low + 16} 90 ${low + 10} 110 ${low - 20}C126 -50 110 -150 0 -150Z`,
        { fill: t.deep, stroke: t.ink, width: 4, join: 'round' },
      ),
    ]),
  ];
}

/* ---------- 從後面看 ---------- */

/** 後腦杓（頭的座標）：頭頂和正面一樣，下緣往脖子收 */
const SKULL =
  'M118 24C140 -56 116 -140 58 -162C26 -175 -20 -174 -52 -163C-114 -140 -140 -56 -118 24C-104 62 -68 84 -34 90L-24 106L-12 93L2 110L14 93L28 104L36 90C70 84 104 62 118 24Z';
/** 綁起來的：從中間往兩邊的髮飾梳 */
const COMBED: readonly (readonly Pt[])[] = [
  [
    [0, 92],
    [2, 0],
    [0, -90],
  ],
  [
    [44, 82],
    [70, 26],
    [92, -26],
  ],
  [
    [22, 60],
    [52, -10],
    [86, -52],
  ],
  [
    [20, -20],
    [48, -58],
    [82, -78],
  ],
];
/** 馬尾：全部往右上的髮飾梳 */
const SWEPT: readonly (readonly Pt[])[] = [
  [
    [60, 74],
    [84, 0],
    [74, -90],
  ],
  [
    [16, 88],
    [48, 0],
    [60, -92],
  ],
  [
    [-36, 82],
    [2, 0],
    [44, -98],
  ],
  [
    [-88, 44],
    [-48, -30],
    [20, -108],
  ],
];
const sheen = (t: HairTone, clip: string): Shape =>
  onHead([group([...GLOW.map((d) => path(d, { fill: t.light, opacity: 0.55 }))], { clip })]);
/** 放下來的，從後面看（身體的座標）：頭頂到髮尾是一整片，髮尾一撮一撮 */
interface Drape {
  /** 右邊的輪廓：從髮尾往上到頭頂 */
  edge: string;
  from: Pt;
  list: readonly Tuft[];
}
const DRAPE: Record<'long' | 'bob', Drape> = {
  long: {
    edge: 'M72 -60C78 -96 66 -128 64 -166C66 -190 72 -204 70 -240C68 -290 38 -312 0 -312C-38 -312 -68 -290 -70 -240C-72 -204 -66 -190 -64 -166C-66 -128 -78 -96 -72 -60',
    from: [-72, -60],
    list: [
      [-76, -8, -60, -34, 0.42],
      [-54, 20, -34, -26, 0.8],
      [-24, 28, -16, 2, 0.3],
      [6, 40, 20, -28, 0.86],
      [32, 26, 40, -2, 0.36],
      [58, 14, 62, -36, 0.7],
      [78, -12, 72, -60],
    ],
  },
  bob: {
    edge: 'M74 -176C80 -196 78 -216 74 -240C68 -290 38 -312 0 -312C-38 -312 -68 -290 -74 -240C-78 -216 -80 -196 -74 -176',
    from: [-74, -176],
    list: [
      [-66, -138, -50, -162, 0.5],
      [-36, -124, -24, -154, 0.72],
      [-14, -122, -8, -140, 0.3],
      [16, -118, 26, -158, 0.76],
      [38, -126, 48, -162, 0.45],
      [68, -138, 74, -176],
    ],
  },
};
function drape(h: 'long' | 'bob', t: HairTone): Shape[] {
  const { edge, from, list } = DRAPE[h];
  const d = `${edge}${tufts(from, list)}Z`;
  const gaps = list.slice(0, -1).map(([, , gx, gy, k = 0.5]) => ({
    pts: toWhorl([gx, gy + 6], [4, -300], k),
    s: (gx >= 0 ? -1 : 1) as 1 | -1,
  }));
  return mass([], t, {
    extra: d,
    inside: [
      path('M46 -320C62 -250 42 -170 46 -90L36 50H120V-320Z', { fill: t.shade, opacity: 0.8 }),
      ...gaps.map(({ pts, s }) =>
        path(
          bandSide(pts, (v) => 9 * Math.min(1, v / 0.1) * (1 - v) ** 1.2, 0, -s, 5),
          { fill: t.shade, opacity: 0.9 },
        ),
      ),
      ...gaps.map(({ pts }) =>
        path(
          band(pts, (v) => 0.8 * (1 - v) ** 0.7, 5),
          { fill: t.ink, opacity: 0.85 },
        ),
      ),
    ],
  });
}
/** 從後面看的頭髮：綁起來的看得到脖子，放下來的蓋到背上；aside＝長髮撥到前面，露出背 */
export function rearHair(h: HairId, t: HairTone, aside: boolean): Shape[] {
  if (h === 'bob' || (h === 'long' && !aside)) return [...drape(h, t), sheen(t, SKULL)];
  const lines =
    h === 'pony'
      ? SWEPT
      : COMBED.flatMap((v, i) => (i ? [v, v.map(([x, y]): Pt => [-x, y])] : [v]));
  return [
    ...(h === 'long'
      ? mass(
          pair([
            {
              pts: [
                [40, -240],
                [74, -190],
                [66, -110],
                [80, -40],
                [64, 22],
              ],
              w: 17,
              gloss: 0.4,
            },
          ]),
          t,
        )
      : tails(h, t)),
    onHead(
      mass([], t, {
        ink: 2.7,
        fill: t.crown,
        extra: SKULL,
        inside: [
          path('M66 -170C96 -100 90 -30 40 120H190V-170Z', { fill: t.shade, opacity: 0.7 }),
          ...lines.map((v) =>
            path(
              band(v, (k) => 2 * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.1)), 6),
              { fill: t.ink, opacity: 0.7 },
            ),
          ),
        ],
      }),
    ),
    sheen(t, SKULL),
  ];
}
