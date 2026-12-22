/**
 * 圖形密碼的畫法：摩斯的點劃、點字、豬圈密碼、旗語人像、國際信號旗。都是本站自己畫的圖元（`@/core/vector`）；
 * 豬圈的線段、旗語的方向、信號旗的配色對照 puzztool/puzzle-lib（MIT；信號旗的圖樣是公有領域）。
 * 每個圖形的高是 100（摩斯只有一條，高 30），寬看圖形。
 */
import type { Paint, Shape } from '@/core/vector';
import type { CipherId } from './ciphers';

export interface Glyph {
  width: number;
  height: number;
  items: Shape[];
}
export interface GlyphStyle {
  ink: string;
  paper: string;
  /** 點字：空的點也畫一個小圈（觸覺點字的格子比較好認） */
  brailleEmpty: boolean;
}

export const GRAPHIC = [
  'morse',
  'braille',
  'pigpen',
  'semaphore',
  'flags',
] as const satisfies readonly CipherId[];
export const isGraphic = (c: CipherId): boolean => (GRAPHIC as readonly CipherId[]).includes(c);

function morse(code: string, ink: string): Glyph {
  const items: Shape[] = [];
  let x = 0;
  for (const c of code) {
    const w = c === '-' ? 54 : 18;
    items.push({ type: 'rect', x, y: 6, w, h: 18, radius: 9, fill: ink });
    x += w + 14;
  }
  return { width: Math.max(18, x - 14), height: 30, items };
}

function braille(dots: string, s: GlyphStyle): Glyph {
  const items: Shape[] = [];
  for (let d = 1; d <= 6; d++) {
    const x = d <= 3 ? 14 : 48;
    const y = 16 + ((d - 1) % 3) * 34;
    if (dots.includes(String(d))) items.push({ type: 'circle', x, y, r: 12, fill: s.ink });
    else if (s.brailleEmpty) items.push({ type: 'circle', x, y, r: 4, fill: s.ink, opacity: 0.3 });
  }
  return { width: 62, height: 100, items };
}

/** 井字格：第 0～8 格有哪幾邊（上 右 下 左） */
const GRID = ['RB', 'LRB', 'LB', 'TRB', 'TRBL', 'TBL', 'TR', 'TRL', 'TL'] as const;
const EDGE: Record<string, string> = {
  T: 'M12 12H88',
  R: 'M88 12V88',
  B: 'M12 88H88',
  L: 'M12 12V88',
};
/** X 形的四格：S（V 形）、T（>）、U（<）、V（Λ） */
const CROSS = [
  'M12 25L50 75L88 25',
  'M25 12L75 50L25 88',
  'M75 12L25 50L75 88',
  'M12 75L50 25L88 75',
] as const;
const CROSS_DOT = [
  [50, 35],
  [38, 50],
  [62, 50],
  [50, 65],
] as const;

function pigpen(letter: string, ink: string): Glyph {
  const i = letter.charCodeAt(0) - 65;
  const line: Paint = { stroke: ink, width: 9, cap: 'round', join: 'round' };
  const items: Shape[] = [];
  let dot: readonly [number, number] | null = null;
  if (i < 18) {
    for (const e of GRID[i % 9] as string)
      items.push({ type: 'path', d: EDGE[e] as string, ...line });
    if (i >= 9) dot = [50, 50];
  } else {
    items.push({ type: 'path', d: CROSS[(i - 18) % 4] as string, ...line });
    if (i >= 22) dot = CROSS_DOT[(i - 22) % 4] as readonly [number, number];
  }
  if (dot) items.push({ type: 'circle', x: dot[0], y: dot[1], r: 9, fill: ink });
  return { width: 100, height: 100, items };
}

const ANGLE: Record<string, number> = {
  N: 0,
  NE: 45,
  E: 90,
  SE: 135,
  S: 180,
  SW: 225,
  W: 270,
  NW: 315,
};

function semaphore(code: string, s: GlyphStyle): Glyph {
  const items: Shape[] = [
    { type: 'circle', x: 60, y: 27, r: 8.5, fill: s.ink },
    { type: 'path', d: 'M51 40H69L66 68H54Z', fill: s.ink, stroke: s.ink, width: 3, join: 'round' },
    { type: 'path', d: 'M56.5 68V97M63.5 68V97', stroke: s.ink, width: 5, cap: 'round' },
  ];
  const dirs = code.split('+').map((d) => ANGLE[d] ?? 0);
  dirs.forEach((a, i) => {
    /* 旗面往下垂；朝正上、正下時放在另一面旗的反方向，兩面不疊在一起 */
    const other = dirs[1 - i] ?? 0;
    const mirror = a % 180 === 0 ? (a === 0) === other < 180 : a > 180;
    items.push({
      type: 'group',
      x: 60,
      y: 44,
      rotate: a,
      mirror,
      items: [
        { type: 'path', d: 'M0 0V-43', stroke: s.ink, width: 4, cap: 'round' },
        { type: 'path', d: 'M0 -43H20V-23H0Z', fill: '#fdd835' },
        { type: 'path', d: 'M0 -43L20 -23H0Z', fill: '#d32f2f' },
        { type: 'path', d: 'M0 -43H20V-23H0Z', stroke: s.ink, width: 2, join: 'round' },
      ],
    });
  });
  return { width: 120, height: 100, items };
}

/* ---------- 國際信號旗（0～100 的方框，外圍留 4） ---------- */

const W = '#ffffff';
const R = '#d32f2f';
const B = '#1a3f9c';
const Y = '#fbc02d';
const K = '#1b1b1b';
const box = (x: number, y: number, w: number, h: number, fill: string): Shape => ({
  type: 'rect',
  x: 4 + x * 0.92,
  y: 4 + y * 0.92,
  w: w * 0.92,
  h: h * 0.92,
  fill,
});
/** 0～100 座標的多邊形 */
const poly = (
  points: readonly (readonly [number, number])[],
  fill?: string,
  paint?: Paint,
): Shape => ({
  type: 'path',
  d: `M${points.map(([x, y]) => `${Math.round((4 + x * 0.92) * 100) / 100} ${Math.round((4 + y * 0.92) * 100) / 100}`).join('L')}Z`,
  fill,
  ...paint,
});
const saltire = (fill: string): Shape[] => [
  poly(
    [
      [0, 0],
      [14, 0],
      [100, 86],
      [100, 100],
      [86, 100],
      [0, 14],
    ],
    fill,
  ),
  poly(
    [
      [100, 0],
      [86, 0],
      [0, 86],
      [0, 100],
      [14, 100],
      [100, 14],
    ],
    fill,
  ),
];
/** 斜條：x＋y 從 a 到 b 的那一條（夾在方框裡） */
function stripe(a: number, b: number, fill: string): Shape {
  const cut = (s: number): [[number, number], [number, number]] =>
    s <= 100
      ? [
          [s, 0],
          [0, s],
        ]
      : [
          [100, s - 100],
          [s - 100, 100],
        ];
  const [p1, p2] = cut(a);
  const [q1, q2] = cut(b);
  const pts: [number, number][] = [p1, q1, q2, p2];
  /* 跨過對角時補上角落 */
  if (a < 100 && b > 100) pts.splice(1, 0, [100, 0]);
  if (a < 100 && b > 100) pts.splice(4, 0, [0, 100]);
  return poly(pts, fill);
}
const SWALLOW = [
  [0, 0],
  [100, 0],
  [75, 50],
  [100, 100],
  [0, 100],
] as const;

const FLAG: Record<string, Shape[]> = {
  A: [poly(SWALLOW, B), box(0, 0, 50, 100, W)],
  B: [poly(SWALLOW, R)],
  C: [box(0, 0, 100, 100, B), box(0, 20, 100, 60, W), box(0, 40, 100, 20, R)],
  D: [box(0, 0, 100, 100, Y), box(0, 25, 100, 50, B)],
  E: [box(0, 0, 100, 50, B), box(0, 50, 100, 50, R)],
  F: [
    box(0, 0, 100, 100, W),
    poly(
      [
        [50, 0],
        [100, 50],
        [50, 100],
        [0, 50],
      ],
      R,
    ),
  ],
  G: Array.from({ length: 6 }, (_, i) => box((i * 100) / 6, 0, 100 / 6, 100, i % 2 ? B : Y)),
  H: [box(0, 0, 50, 100, W), box(50, 0, 50, 100, R)],
  I: [box(0, 0, 100, 100, Y), { type: 'circle', x: 50, y: 50, r: 23, fill: K }],
  J: [box(0, 0, 100, 100, B), box(0, 33.3, 100, 33.4, W)],
  K: [box(0, 0, 50, 100, Y), box(50, 0, 50, 100, B)],
  L: [box(0, 0, 100, 100, K), box(0, 0, 50, 50, Y), box(50, 50, 50, 50, Y)],
  M: [box(0, 0, 100, 100, B), ...saltire(W)],
  N: Array.from({ length: 16 }, (_, i) =>
    box((i % 4) * 25, Math.floor(i / 4) * 25, 25, 25, (i + Math.floor(i / 4)) % 2 ? W : B),
  ),
  O: [
    box(0, 0, 100, 100, Y),
    poly(
      [
        [0, 0],
        [100, 0],
        [100, 100],
      ],
      R,
    ),
  ],
  P: [box(0, 0, 100, 100, B), box(25, 25, 50, 50, W)],
  Q: [box(0, 0, 100, 100, Y)],
  R: [box(0, 0, 100, 100, R), box(37.5, 0, 25, 100, Y), box(0, 37.5, 100, 25, Y)],
  S: [box(0, 0, 100, 100, W), box(25, 25, 50, 50, B)],
  T: [box(0, 0, 34, 100, R), box(33.3, 0, 34, 100, W), box(66.7, 0, 33.3, 100, B)],
  U: [box(0, 0, 100, 100, W), box(0, 0, 50, 50, R), box(50, 50, 50, 50, R)],
  V: [box(0, 0, 100, 100, W), ...saltire(R)],
  W: [box(0, 0, 100, 100, B), box(17, 17, 66, 66, W), box(34, 34, 32, 32, R)],
  X: [box(0, 0, 100, 100, W), box(37.5, 0, 25, 100, B), box(0, 37.5, 100, 25, B)],
  Y: [box(0, 0, 100, 100, Y), ...[1, 3, 5, 7, 9].map((i) => stripe(i * 20, (i + 1) * 20, R))],
  Z: [
    poly(
      [
        [0, 0],
        [100, 0],
        [50, 50],
      ],
      Y,
    ),
    poly(
      [
        [0, 0],
        [50, 50],
        [0, 100],
      ],
      K,
    ),
    poly(
      [
        [100, 0],
        [100, 100],
        [50, 50],
      ],
      B,
    ),
    poly(
      [
        [0, 100],
        [50, 50],
        [100, 100],
      ],
      R,
    ),
  ],
};

function flag(letter: string, ink: string): Glyph {
  const outline =
    letter === 'A' || letter === 'B'
      ? poly(SWALLOW, undefined, { stroke: ink, width: 2.5, join: 'round' })
      : poly(
          [
            [0, 0],
            [100, 0],
            [100, 100],
            [0, 100],
          ],
          undefined,
          { stroke: ink, width: 2.5, join: 'round' },
        );
  return { width: 100, height: 100, items: [...(FLAG[letter] ?? []), outline] };
}

export function glyph(cipher: CipherId, code: string, s: GlyphStyle): Glyph {
  switch (cipher) {
    case 'morse':
      return morse(code, s.ink);
    case 'braille':
      return braille(code, s);
    case 'pigpen':
      return pigpen(code, s.ink);
    case 'semaphore':
      return semaphore(code, s);
    default:
      return flag(code, s.ink);
  }
}
