/**
 * 艙壁體（TK Bulkhead）的字形：本站自己設計的科幻、機甲風英文字型（2026-12-23）。
 *
 * 設計規則：1000 格的字身，大寫高 700、小寫高 540；直的筆畫 230、橫的筆畫 170 前後；轉角斜切（橫 1.35：直 1），
 * 橫筆畫的開口端往同一個方向斜切，最後每個角再磨圓。每個字用幾個多邊形相加、相減寫成，build.mjs 產生字型檔。
 */

export type Pt = readonly [number, number];
export type Poly = readonly Pt[];
/** 一個字：寬度（不含兩側留白）、相加的多邊形、相減的多邊形（最後才減） */
export interface Glyph {
  w: number;
  add: readonly Poly[];
  cut?: readonly Poly[];
  /** 減完之後再加、再減（圈裡還有東西的字） */
  over?: readonly Poly[];
  overCut?: readonly Poly[];
  /** 兩側留白（預設 SIDE） */
  side?: number;
}

export const UPM = 1000;
export const CAP = 700;
export const XH = 540;
export const ASC = 720;
export const DESC = -180;
/** 字的左右留白 */
export const SIDE = 31;
/** 磨圓的半徑：外角、內角 */
export const ROUND = { outer: 24, inner: 9 } as const;

/** 斜切的橫直比 */
const K = 1.35;
/** 大寫：直筆畫、橫筆畫 */
const S = 230;
const B = 170;
/** 小寫：直筆畫、橫筆畫 */
const s = 205;
const b = 142;
/** 開口端斜切的橫向距離 */
const LEAN = 70;
const W = 940;
const X = 800;
const FAR = 60;

interface Cuts {
  tl?: number;
  tr?: number;
  bl?: number;
  br?: number;
}
/** 四角可以斜切的方塊（數字是直向切掉多少） */
const box = (x0: number, y0: number, x1: number, y1: number, c: Cuts = {}): Poly => {
  const p: Pt[] = [];
  if (c.bl) p.push([x0, y0 + c.bl], [x0 + c.bl * K, y0]);
  else p.push([x0, y0]);
  if (c.br) p.push([x1 - c.br * K, y0], [x1, y0 + c.br]);
  else p.push([x1, y0]);
  if (c.tr) p.push([x1, y1 - c.tr], [x1 - c.tr * K, y1]);
  else p.push([x1, y1]);
  if (c.tl) p.push([x0 + c.tl * K, y1], [x0, y1 - c.tl]);
  else p.push([x0, y1]);
  return p;
};
/** 右端斜切的橫筆畫：lean 正＝上長下短、負＝下長上短（都不超出 x1） */
const barR = (x0: number, y0: number, x1: number, y1: number, lean = LEAN): Poly => [
  [x0, y0],
  [x1 - Math.max(0, lean), y0],
  [x1 + Math.min(0, lean), y1],
  [x0, y1],
];
/** 左端斜切的橫筆畫：lean 正＝下長上短、負＝上長下短（都不超出 x0） */
const barL = (x0: number, y0: number, x1: number, y1: number, lean = LEAN): Poly => [
  [x0 - Math.min(0, lean), y0],
  [x1, y0],
  [x1, y1],
  [x0 + Math.max(0, lean), y1],
];
/** 往右伸出去的刀（開口用） */
const T = CAP;

/* ---------- 大寫 ---------- */

const bowlP: readonly Poly[] = [box(0, 185, W, T, { tr: 130, br: 130 }), box(0, 0, S, T)];
const holeP = box(S, 355, W - S, T - B, { tr: 40, br: 40 });
const outerO = box(0, 0, W, T, { tl: 140, tr: 140, bl: 140, br: 140 });
const innerO = box(S, B, W - S, T - B, { tl: 62, tr: 62, bl: 62, br: 62 });

const UPPER: Record<string, Glyph> = {
  A: {
    w: W + 20,
    add: [box(0, 0, W + 20, T, { tl: 330 })],
    cut: [
      [
        [S, -FAR],
        [W + 20 - S, -FAR],
        [W + 20 - S, 160],
        [S, 160],
      ],
      box(S, 325, W + 20 - S, T - B, { tl: 130 }),
    ],
  },
  B: {
    w: W,
    add: [box(0, 340, W - 30, T, { tr: 110, br: 60 }), box(0, 0, W, 365, { tr: 60, br: 110 })],
    cut: [
      box(S, T - 165 - 95, W - S - 20, T - 165, { tr: 40 }),
      box(S, 165, W - S, 260, { br: 40 }),
    ],
  },
  C: {
    w: W - 20,
    add: [
      box(0, 0, 480, T, { tl: 150, bl: 150 }),
      barR(400, T - B, W - 20, T),
      barR(400, 0, W - 20, B, -LEAN),
    ],
    cut: [box(S, B, W + FAR, T - B, { tl: 66, bl: 66 })],
  },
  D: {
    w: W,
    add: [box(0, 0, W, T, { tr: 210, br: 210 })],
    cut: [box(S, B, W - S, T - B, { tr: 110, br: 110 })],
  },
  E: {
    w: W - 60,
    add: [
      box(0, 0, 420, T, { tl: 110 }),
      barR(300, T - B, W - 60, T),
      barR(300, 272, W - 130, 428),
      barR(300, 0, W - 60, B),
    ],
    cut: [box(S, 428, W, T - B), box(S, B, W, 272)],
  },
  F: {
    w: W - 80,
    add: [box(0, 0, S, T, { tl: 110 }), barR(200, T - B, W - 80, T), barR(200, 255, W - 150, 425)],
  },
  G: {
    w: W,
    add: [box(0, 0, 480, T, { tl: 150, bl: 150 }), barR(400, T - B, W - 10, T), box(400, 0, W, B)],
    cut: [box(S, B, W + FAR, T - B, { tl: 66, bl: 66 })],
    over: [box(W - S, 0, W, 410), barL(450, 262, W, 410)],
  },
  H: {
    w: W,
    add: [box(0, 0, S, T, { tl: 60 }), box(W - S, 0, W, T, { br: 60 }), box(0, 262, W, 438)],
  },
  I: { w: S + 10, add: [box(0, 0, S + 10, T)] },
  J: {
    w: 800,
    add: [box(400, 0, 800, T, { br: 150 }), barL(0, 0, 500, B, 90)],
    cut: [box(-FAR, B, 800 - S, T + FAR, { br: 50 })],
  },
  K: {
    w: W + 10,
    add: [
      box(0, 0, S, T),
      box(100, 262, 480, 438),
      [
        [330, 420],
        [640, T],
        [W, T],
        [W, T - 30],
        [585, 350],
        [420, 300],
      ],
      [
        [330, 280],
        [420, 400],
        [585, 350],
        [W + 10, 30],
        [W + 10, 0],
        [660, 0],
      ],
    ],
  },
  L: { w: W - 110, add: [box(0, 0, S, T), box(0, 0, 300, B), barR(200, 0, W - 110, B, -LEAN)] },
  M: {
    w: 1250,
    add: [box(0, 0, 1250, T, { tl: 60, tr: 170 })],
    cut: [
      box(S, -FAR, 510, T - B),
      box(740, -FAR, 1250 - S, T - B, { tr: 70 }),
      [
        [450, T + FAR],
        [625, T - 125],
        [800, T + FAR],
      ],
    ],
  },
  N: {
    w: W + 20,
    add: [
      box(0, 0, S, T),
      box(W + 20 - S, 0, W + 20, T),
      [
        [0, T],
        [300, T],
        [W + 20, 40],
        [W + 20, 0],
        [W - 280, 0],
        [0, 660],
      ],
    ],
  },
  O: { w: W, add: [outerO], cut: [innerO] },
  P: { w: W, add: bowlP, cut: [holeP] },
  Q: {
    w: W + 20,
    add: [
      outerO,
      [
        [500, 290],
        [735, 290],
        [W + 20, 60],
        [W + 20, -60],
        [830, -60],
      ],
    ],
    cut: [
      [
        [S, B + 62],
        [S + 62 * K, B],
        [560, B],
        [430, 290],
        [W - S, 290],
        [W - S, T - B - 62],
        [W - S - 62 * K, T - B],
        [S + 62 * K, T - B],
        [S, T - B - 62],
      ],
    ],
  },
  R: {
    w: W + 10,
    add: [
      ...bowlP,
      [
        [380, 200],
        [700, 200],
        [W + 10, 30],
        [W + 10, 0],
        [630, 0],
      ],
    ],
    cut: [holeP],
  },
  S: {
    w: W - 20,
    add: [box(0, 265, W - 20, T, { tl: 130 }), box(0, 0, W - 20, 435, { br: 130 })],
    cut: [
      [
        [S, 435],
        [W + FAR, 435],
        [W + FAR, T - B],
        [S, T - B],
      ],
      [
        [-FAR, B],
        [W - 20 - S, B],
        [W - 20 - S, 265],
        [-FAR, 265],
      ],
      /* 上筆畫的右端、下筆畫的左端斜切 */
      [
        [W - 20 - LEAN, T - B - 1],
        [W + FAR, T - B - 1],
        [W + FAR, T + 40],
        [W - 20 + (LEAN * 40) / B, T + 40],
      ],
      [
        [0 - (LEAN * 40) / B, -40],
        [LEAN, B + 1],
        [-FAR, B + 1],
        [-FAR, -40],
      ],
      box(W - 20 - 10, 430, W, 440),
    ],
  },
  T: {
    w: W - 40,
    add: [
      [
        [LEAN, T - B],
        [W - 40 - LEAN, T - B],
        [W - 40, T],
        [0, T],
      ],
      box((W - 40 - S) / 2, 0, (W - 40 + S) / 2, T - 10),
    ],
  },
  U: {
    w: W,
    add: [box(0, 0, W, T, { bl: 140, br: 140 })],
    cut: [box(S, B, W - S, T + FAR, { bl: 62, br: 62 })],
  },
  V: {
    w: W + 40,
    add: [
      [
        [0, T],
        [275, T],
        [490, 235],
        [705, T],
        [W + 40, T],
        [W + 40, T - 30],
        [660, 0],
        [320, 0],
        [0, T - 30],
      ],
    ],
  },
  W: {
    w: 1250,
    add: [box(0, 0, 1250, T, { bl: 170, br: 60 })],
    cut: [
      box(S, B, 510, T + FAR, { bl: 70 }),
      box(740, B, 1250 - S, T + FAR),
      [
        [450, -FAR],
        [800, -FAR],
        [625, 125],
      ],
    ],
  },
  X: {
    w: W + 20,
    add: [
      [
        [0, T],
        [310, T],
        [480, 500],
        [650, T],
        [W + 20, T],
        [W + 20, T - 30],
        [670, 350],
        [W + 20, 30],
        [W + 20, 0],
        [650, 0],
        [480, 200],
        [310, 0],
        [0, 0],
        [0, 30],
        [290, 350],
        [0, T - 30],
      ],
    ],
  },
  Y: {
    w: W,
    add: [box(0, 225, W, T, { bl: 140, br: 140 }), box((W - S) / 2, 0, (W + S) / 2, 300)],
    cut: [box(S, 395, W - S, T + FAR, { bl: 50, br: 50 })],
  },
  Z: {
    w: W - 40,
    add: [
      barL(0, T - B, W - 40, T, -LEAN),
      [
        [545, T - B + 5],
        [W - 40, T - B + 5],
        [W - 40, T - B - 30],
        [360, B - 5],
        [0, B - 5],
        [0, B + 30],
      ],
      barR(0, 0, W - 40, B, -LEAN),
    ],
  },
};

/* ---------- 小寫 ---------- */

const outerX = box(0, 0, X, XH, { tl: 105, tr: 105, bl: 105, br: 105 });
const innerX = box(s, b, X - s, XH - b, { tl: 44, tr: 44, bl: 44, br: 44 });
/** 三條橫筆畫的字（a、e、s）用細一點的橫筆畫 */
const t = 128;
const a1 = t;
const a2 = 205;
const a3 = 335;
const a4 = XH - t;

const LOWER: Record<string, Glyph> = {
  a: {
    w: X - 20,
    add: [
      box(300, 0, X - 20, XH, { tr: 100 }),
      barL(20, a4, 400, XH, 50),
      box(0, 0, 400, a3, { tl: 60, bl: 60 }),
    ],
    cut: [box(-FAR, a3, X - 20 - s, a4), box(s, a1, X - 20 - s, a2)],
  },
  b: {
    w: X,
    add: [box(0, 0, X, XH, { tr: 105, br: 105 }), box(0, 0, s, ASC)],
    cut: [box(s, b, X - s, XH - b, { tr: 44, br: 44 })],
  },
  c: {
    w: X - 60,
    add: [
      box(0, 0, 400, XH, { tl: 110, bl: 110 }),
      barR(300, XH - b, X - 60, XH, 55),
      barR(300, 0, X - 60, b, -55),
    ],
    cut: [box(s, b, X, XH - b, { tl: 46, bl: 46 })],
  },
  d: {
    w: X,
    add: [box(0, 0, X, XH, { tl: 105, bl: 105 }), box(X - s, 0, X, ASC)],
    cut: [box(s, b, X - s, XH - b, { tl: 44, bl: 44 })],
  },
  e: {
    w: X - 10,
    add: [
      box(0, 0, 400, XH, { tl: 105, bl: 105 }),
      box(300, a2, X - 10, XH, { tr: 105 }),
      barR(300, 0, X - 40, t, -50),
    ],
    cut: [box(s, a3, X - 10 - s, a4), box(s, a1, X + FAR, a2)],
  },
  f: {
    w: 590,
    add: [
      box(90, 0, 90 + s, ASC, { tl: 100 }),
      barR(200, ASC - b, 590, ASC, 55),
      barR(0, 340, 540, 340 + b - 6, 50),
    ],
  },
  g: {
    w: X,
    add: [
      box(0, 40, X, XH, { tl: 105, bl: 90 }),
      box(X - s, DESC, X, XH, { br: 80 }),
      barL(30, DESC, X - 100, DESC + 130, 50),
    ],
    cut: [box(s, 40 + 128, X - s, XH - b, { tl: 44, bl: 34 })],
  },
  h: {
    w: X,
    add: [box(0, 0, s, ASC), box(0, 0, X, XH, { tr: 115 })],
    cut: [box(s, -FAR, X - s, XH - b, { tr: 50 })],
  },
  i: { w: s, add: [box(0, 0, s, XH - 75), box(0, XH, s, ASC, { tr: 60 })] },
  j: {
    w: 430,
    add: [
      box(430 - s, DESC, 430, XH - 75, { br: 80 }),
      barL(0, DESC, 330, DESC + 130, 50),
      box(430 - s, XH, 430, ASC, { tr: 60 }),
    ],
  },
  k: {
    w: X,
    add: [
      box(0, 0, s, ASC),
      box(100, 200, 400, 340),
      [
        [280, 330],
        [530, XH],
        [X - 10, XH],
        [X - 10, XH - 25],
        [500, 270],
        [360, 240],
      ],
      [
        [280, 210],
        [360, 300],
        [500, 270],
        [X, 25],
        [X, 0],
        [545, 0],
      ],
    ],
  },
  l: { w: 330, add: [box(0, 0, s, ASC, { bl: 0 }), barR(0, 0, 330, b, -50)] },
  m: {
    w: 1090,
    add: [box(0, 0, 1090, XH, { tr: 115 })],
    cut: [
      box(s, -FAR, (1090 - s) / 2, XH - b),
      box((1090 + s) / 2, -FAR, 1090 - s, XH - b, { tr: 50 }),
    ],
  },
  n: { w: X, add: [box(0, 0, X, XH, { tr: 115 })], cut: [box(s, -FAR, X - s, XH - b, { tr: 50 })] },
  o: { w: X, add: [outerX], cut: [innerX] },
  p: {
    w: X,
    add: [box(0, 0, X, XH, { tr: 105, br: 105 }), box(0, DESC, s, XH)],
    cut: [box(s, b, X - s, XH - b, { tr: 44, br: 44 })],
  },
  q: {
    w: X,
    add: [box(0, 0, X, XH, { tl: 105, bl: 105 }), box(X - s, DESC, X, XH)],
    cut: [box(s, b, X - s, XH - b, { tl: 44, bl: 44 })],
  },
  r: { w: 600, add: [box(0, 0, s, XH, { tl: 80 }), barR(150, XH - b - 10, 600, XH, 60)] },
  s: {
    w: X - 40,
    add: [
      box(0, a2, 400, XH, { tl: 95 }),
      barR(300, a4, X - 40, XH, 50),
      box(0, a2, X - 40, a3),
      box(300, 0, X - 40, a3, { br: 95 }),
      barL(0, 0, 400, t, 50),
    ],
    cut: [box(s, a3, X, a4), box(-FAR, a1, X - 40 - s, a2)],
  },
  t: {
    w: 590,
    add: [
      box(80, 0, 80 + s, ASC - 20, { bl: 100 }),
      barR(0, XH - 136, 560, XH, 50),
      barR(200, 0, 590, b, -55),
    ],
  },
  u: {
    w: X,
    add: [box(0, 0, X, XH, { bl: 115 })],
    cut: [box(s, b, X - s, XH + FAR, { bl: 50 })],
  },
  v: {
    w: X + 10,
    add: [
      [
        [0, XH],
        [240, XH],
        [405, 195],
        [570, XH],
        [X + 10, XH],
        [X + 10, XH - 25],
        [555, 0],
        [255, 0],
        [0, XH - 25],
      ],
    ],
  },
  w: {
    w: 1090,
    add: [box(0, 0, 1090, XH, { bl: 115, br: 115 })],
    cut: [
      box(s, b, (1090 - s) / 2, XH + FAR, { bl: 50 }),
      box((1090 + s) / 2, b, 1090 - s, XH + FAR, { br: 50 }),
    ],
  },
  x: {
    w: X,
    add: [
      [
        [0, XH],
        [265, XH],
        [400, 390],
        [535, XH],
        [X, XH],
        [X, XH - 25],
        [560, 270],
        [X, 25],
        [X, 0],
        [535, 0],
        [400, 150],
        [265, 0],
        [0, 0],
        [0, 25],
        [240, 270],
        [0, XH - 25],
      ],
    ],
  },
  y: {
    w: X,
    add: [
      box(0, 40, X, XH, { bl: 105 }),
      box(X - s, DESC, X, XH, { br: 80 }),
      barL(30, DESC, X - 100, DESC + 130, 50),
    ],
    cut: [box(s, 40 + 134, X - s, XH + FAR, { bl: 44 })],
  },
  z: {
    w: X - 60,
    add: [
      barL(0, XH - b, X - 60, XH, -50),
      [
        [430, XH - b + 5],
        [X - 60, XH - b + 5],
        [X - 60, XH - b - 25],
        [310, b - 5],
        [0, b - 5],
        [0, b + 25],
      ],
      barR(0, 0, X - 60, b, -50),
    ],
  },
};

/* ---------- 數字（同寬，計時器、讀數不會跳） ---------- */

const D = 860;
const DIGIT: Record<string, Glyph> = {
  '0': {
    w: D,
    add: [box(0, 0, D, T, { tl: 140, tr: 140, bl: 140, br: 140 })],
    cut: [
      /* 斜的分隔：左上、右下兩塊 */
      [
        [S, B + 110],
        [S, T - B - 62],
        [S + 62 * K, T - B],
        [D - S - 75, T - B],
      ],
      [
        [D - S, T - B - 110],
        [D - S, B + 62],
        [D - S - 62 * K, B],
        [S + 75, B],
      ],
    ],
  },
  '1': {
    w: D,
    add: [box(330, 0, 330 + S + 10, T), barL(130, T - B, 400, T, 130), box(120, 0, D - 130, 150)],
  },
  '2': {
    w: D,
    add: [
      barL(0, T - B, 500, T, 70),
      box(300, 265, D, T, { tr: 130 }),
      box(0, 265, 400, 435, { tl: 60 }),
      box(0, 0, S, 435, { tl: 100 }),
      barR(0, 0, D, B, -LEAN),
    ],
    cut: [box(-FAR, 435, D - S, T - B), box(S, B, D + FAR, 265)],
  },
  '3': {
    w: D,
    add: [
      barL(0, T - B, 500, T, 70),
      box(400, 0, D, T, { tr: 130, br: 130 }),
      barL(150, 265, 500, 435, 60),
      barL(0, 0, 500, B, -LEAN),
    ],
    cut: [
      box(-FAR, 435, D - S, T - B),
      box(-FAR, B, D - S, 265),
      [
        [D + FAR, 350 + 60],
        [D - 60, 350],
        [D + FAR, 350 - 60],
      ],
    ],
  },
  '4': {
    w: D,
    add: [
      box(D - 120 - S, 0, D - 120, T),
      [
        [0, 165],
        [D, 165],
        [D, 335],
        [0, 335],
      ],
      [
        [0, 165],
        [S, 165],
        [S + 60, 335],
        [500, T],
        [230, T],
        [0, 400],
      ],
    ],
  },
  '5': {
    w: D,
    add: [
      box(0, 265, S, T),
      barR(0, T - B, D - 20, T),
      box(0, 265, D, 435, { tr: 90 }),
      box(500, 0, D, 435, { tr: 90, br: 130 }),
      barL(0, 0, 600, B, -LEAN),
    ],
    cut: [box(-FAR, B, D - S, 265)],
  },
  '6': {
    w: D,
    add: [
      box(0, 0, 500, T, { tl: 150, bl: 130 }),
      barR(300, T - B, D - 20, T),
      box(300, 0, D, 435, { tr: 90, br: 130 }),
    ],
    cut: [box(S, 435, D + FAR, T - B, { tl: 40 }), box(S, B, D - S, 265)],
  },
  '7': {
    w: D,
    add: [
      barL(0, T - B, D, T, -LEAN),
      [
        [D - 270, T - 60],
        [D, T],
        [D, T - 190],
        [470, 0],
        [175, 0],
        [175, 30],
        [570, T - B],
      ],
    ],
  },
  '8': {
    w: D,
    add: [
      box(20, 330, D - 20, T, { tl: 120, tr: 120, bl: 60, br: 60 }),
      box(0, 0, D, 370, { tl: 60, tr: 60, bl: 120, br: 120 }),
    ],
    cut: [box(S, 435, D - S, T - B), box(S, B, D - S, 265)],
  },
  '9': {
    w: D,
    add: [
      box(360, 0, D, T, { tr: 130, br: 150 }),
      barL(20, 0, 600, B),
      box(0, 265, 600, T, { tl: 130, bl: 90 }),
    ],
    cut: [box(-FAR, B, D - S, 265, { br: 40 }), box(S, 435, D - S, T - B)],
  },
};

/* ---------- 標點與符號 ---------- */

const DOT = 205;
const mid = (h: number) => 350 - h / 2;
const comma: Poly = [
  [40, 190],
  [40, 60],
  [0, -120],
  [130, -120],
  [245, 60],
  [245, 190],
];
const paren = (flip: boolean): Glyph =>
  flip
    ? {
        w: 360,
        add: [box(0, -60, 360, 800, { tr: 150, br: 150 })],
        cut: [box(-FAR, 80, 165, 660, { tr: 70, br: 70 })],
      }
    : {
        w: 360,
        add: [box(0, -60, 360, 800, { tl: 150, bl: 150 })],
        cut: [box(195, 80, 360 + FAR, 660, { tl: 70, bl: 70 })],
      };
const bracket = (flip: boolean): Glyph => {
  const p: Pt[] = [
    [0, -60],
    [350, -60],
    [350, 70],
    [205, 70],
    [205, 670],
    [350, 670],
    [350, 800],
    [0, 800],
  ];
  return { w: 350, add: [flip ? p.map(([x, y]) => [350 - x, y] as const).reverse() : p] };
};
const chevron = (flip: boolean): Glyph => {
  const p: Pt[] = [
    [0, 290],
    [430, 60],
    [560, 60],
    [560, 200],
    [270, 350],
    [560, 500],
    [560, 640],
    [430, 640],
    [0, 410],
  ];
  return { w: 560, add: [flip ? p.map(([x, y]) => [560 - x, y] as const).reverse() : p] };
};
const slash = (flip: boolean): Glyph => {
  const p: Pt[] = [
    [0, -60],
    [240, -60],
    [640, 780],
    [400, 780],
  ];
  return { w: 640, side: 0, add: [flip ? p.map(([x, y]) => [640 - x, y] as const).reverse() : p] };
};
const tick = (x: number): Poly => [
  [x + 40, 400],
  [x + 140, 400],
  [x + 190, T],
  [x, T],
];

const PUNCT: Record<string, Glyph> = {
  ' ': { w: 330, add: [] },
  '.': { w: DOT, add: [box(0, 0, DOT, 190)] },
  ',': { w: 245, add: [comma] },
  ':': { w: DOT, add: [box(0, 40, DOT, 230), box(0, 370, DOT, 560)] },
  ';': { w: 245, add: [comma, box(40, 370, 245, 560)] },
  '·': { w: DOT, add: [box(0, mid(190), DOT, mid(190) + 190)] },
  '…': {
    w: DOT * 3 + 160,
    add: [0, 1, 2].map((i) => box(i * (DOT + 80), 0, i * (DOT + 80) + DOT, 190)),
  },
  '!': {
    w: 240,
    add: [
      box(12, 0, 228, 180),
      [
        [30, 235],
        [210, 235],
        [240, T],
        [0, T],
      ],
    ],
  },
  '?': {
    w: 800,
    add: [
      box(290, 0, 500, 170),
      barL(0, T - B, 400, T, 70),
      box(300, 300, 800, T, { tr: 130, br: 80 }),
      box(290, 215, 500, 440),
    ],
    cut: [box(-FAR, 455, 800 - S, T - B), box(-FAR, 200, 290, 456)],
  },
  "'": { w: 190, add: [tick(0)] },
  '"': { w: 430, add: [tick(0), tick(240)] },
  '-': { w: 420, add: [barL(0, mid(160), 420, mid(160) + 160, 0)] },
  '–': { w: 640, add: [box(0, mid(160), 640, mid(160) + 160)] },
  '—': { w: 1000, side: 0, add: [box(0, mid(160), 1000, mid(160) + 160)] },
  _: { w: 800, side: 0, add: [box(0, -160, 800, -30)] },
  '+': { w: 640, add: [box(0, 270, 640, 430), box(230, 40, 410, 660)] },
  '=': { w: 640, add: [box(0, 160, 640, 310), box(0, 390, 640, 540)] },
  '×': {
    w: 620,
    add: [
      [
        [0, 160],
        [120, 40],
        [310, 230],
        [500, 40],
        [620, 160],
        [430, 350],
        [620, 540],
        [500, 660],
        [310, 470],
        [120, 660],
        [0, 540],
        [190, 350],
      ],
    ],
  },
  '/': slash(false),
  '\\': slash(true),
  '|': { w: 190, add: [box(0, -120, 190, 820)] },
  '(': paren(false),
  ')': paren(true),
  '[': bracket(false),
  ']': bracket(true),
  '{': {
    w: 410,
    add: [
      box(110, -60, 300, 800, { tl: 90, bl: 90 }),
      box(200, -60, 410, 70),
      box(200, 670, 410, 800),
      [
        [0, 370],
        [150, 240],
        [200, 240],
        [200, 500],
        [150, 500],
      ],
    ],
  },
  '}': {
    w: 410,
    add: [
      box(110, -60, 300, 800, { tr: 90, br: 90 }),
      box(0, -60, 210, 70),
      box(0, 670, 210, 800),
      [
        [410, 370],
        [260, 500],
        [210, 500],
        [210, 240],
        [260, 240],
      ],
    ],
  },
  '<': chevron(false),
  '>': chevron(true),
  '#': {
    w: 940,
    add: [
      box(0, 130, 900, 280),
      box(40, 420, 940, 570),
      [
        [140, 0],
        [330, 0],
        [430, T],
        [240, T],
      ],
      [
        [510, 0],
        [700, 0],
        [800, T],
        [610, T],
      ],
    ],
  },
  '%': {
    w: 1080,
    add: [
      box(0, 340, 460, T, { tl: 80, br: 80 }),
      box(620, 0, 1080, 360, { tl: 80, br: 80 }),
      [
        [230, 0],
        [440, 0],
        [850, T],
        [640, T],
      ],
    ],
    cut: [box(165, 455, 295, 585), box(785, 115, 915, 245)],
  },
  '&': {
    w: 960,
    add: [
      box(50, 330, 660, T, { tl: 100, tr: 100, bl: 60 }),
      box(0, 0, 740, 410, { tl: 70, bl: 120, br: 40 }),
      barR(600, 262, 960, 410),
      barR(600, 0, 960, 145, -LEAN),
    ],
    cut: [box(265, 455, 450, T - 125), box(S, 145, 740 - S + 20, 262)],
  },
  '@': {
    w: 1080,
    add: [box(0, -60, 1080, T, { tl: 150, tr: 150, bl: 150 })],
    cut: [
      box(170, 80, 910, T - 130, { tl: 80, tr: 80, bl: 80 }),
      [
        [910, 80],
        [1200, 80],
        [1200, 175],
        [910, 175],
      ],
      box(1000, -100, 1200, 90),
    ],
    over: [
      box(300, 175, 700, 480, { tl: 70, bl: 70 }),
      box(560, 175, 760, 480),
      box(560, 175, 1080, 300),
    ],
    overCut: [box(440, 275, 590, 380)],
  },
  $: {
    w: W - 20,
    add: [
      box(0, 265, W - 20, T, { tl: 130 }),
      box(0, 0, W - 20, 435, { br: 130 }),
      box(370, -90, 550, 60),
      box(370, 640, 550, 790),
    ],
    cut: [box(S, 435, W + FAR, T - B), box(-FAR, B, W - 20 - S, 265)],
  },
  '*': {
    w: 520,
    add: [0, 60, 120].map((deg) => {
      const r = (deg * Math.PI) / 180;
      const [c, n] = [Math.cos(r), Math.sin(r)];
      return (
        [
          [-70, -210],
          [70, -210],
          [70, 210],
          [-70, 210],
        ] as const
      ).map(([x, y]) => [260 + x * c - y * n, 490 + x * n + y * c] as const);
    }),
  },
  '^': {
    w: 600,
    add: [
      [
        [0, 430],
        [210, 430],
        [300, 540],
        [390, 430],
        [600, 430],
        [390, T],
        [210, T],
      ],
    ],
  },
  '~': {
    w: 700,
    add: [
      [
        [0, 250],
        [150, 250],
        [230, 330],
        [470, 250],
        [600, 250],
        [700, 380],
        [700, 460],
        [550, 460],
        [470, 380],
        [230, 460],
        [100, 460],
        [0, 330],
      ],
    ],
  },
  '`': {
    w: 280,
    add: [
      [
        [0, T + 20],
        [190, T + 20],
        [280, 560],
        [140, 560],
      ],
    ],
  },
  '°': {
    w: 380,
    add: [box(0, 340, 380, T, { tl: 80, tr: 80, bl: 80, br: 80 })],
    cut: [box(130, 460, 250, 580)],
  },
  '→': {
    w: 900,
    add: [
      box(0, 265, 640, 435),
      [
        [430, 40],
        [600, 40],
        [900, 290],
        [900, 410],
        [600, 660],
        [430, 660],
        [430, 600],
        [640, 435],
        [640, 265],
        [430, 100],
      ],
    ],
  },
  '■': { w: 700, add: [box(0, 0, 700, T)] },
  '▲': {
    w: 800,
    add: [
      [
        [0, 0],
        [800, 0],
        [430, T],
        [370, T],
      ],
    ],
  },
  '▼': {
    w: 800,
    add: [
      [
        [370, 0],
        [430, 0],
        [800, T],
        [0, T],
      ],
    ],
  },
};

/** 引號、破折號等同形的字 */
export const ALIAS: Record<string, string> = {
  '‘': "'",
  '’': "'",
  '“': '"',
  '”': '"',
  '‐': '-',
  '‑': '-',
  '−': '–',
  '\u00a0': ' ',
};

export const GLYPHS: Record<string, Glyph> = { ...PUNCT, ...DIGIT, ...UPPER, ...LOWER };

/** .notdef：空心方塊 */
export const NOTDEF: Glyph = {
  w: 640,
  add: [box(0, 0, 640, T)],
  cut: [box(110, 110, 530, T - 110)],
};

/** 字距調整（左、右、格數） */
export const KERN: readonly (readonly [string, string, number])[] = [
  ...['T', 'Y', 'V', 'P', 'F'].map((l) => [l, 'A', -150] as const),
  ...['T', 'Y', 'V'].map((r) => ['L', r, -110] as const),
  ...['a', 'c', 'e', 'o', 's', 'u', 'r', 'n', 'm', 'g', 'q', 'd'].map(
    (r) => ['T', r, -70] as const,
  ),
  ...['.', ','].flatMap((r) =>
    ['T', 'P', 'F', 'Y', 'V', '7', 'r'].map((l) => [l, r, -130] as const),
  ),
  ['L', "'", -120],
  ['A', "'", -10],
];
