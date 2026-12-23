/**
 * 魔法少女題材共用的圖案（2026-12-23，變身演出、變身寶石、魔法少女設定、魔女檔案、動畫標題卡）：
 * 15 個象徵（單色，畫在 100 × 100、中心 (0, 0)）、閃光、緞帶與蝴蝶結。純資料，Node 也能用。
 */
import { num, type Paint, type Shape } from './index';
import { mix, type Pt, path, polygon, smooth, star } from './kit';

const TAU = Math.PI * 2;
const spin = (a: number, pts: readonly Pt[]): Pt[] =>
  pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
/** 同一片繞著中心排 n 片 */
const around = (n: number, pts: readonly Pt[], draw: (p: readonly Pt[]) => string): string =>
  Array.from({ length: n }, (_, i) => draw(spin((TAU * i) / n, pts))).join('');
const disc = (x: number, y: number, r: number): string =>
  `M${num(x - r)} ${num(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
const petal: Pt[] = [
  [0, -5],
  [-17, -26],
  [-12, -46],
  [0, -40],
  [12, -46],
  [17, -26],
];
const clover: Pt[] = [
  [0, 1],
  [-14, -17],
  [-22, -34],
  [-14, -46],
  [0, -38],
  [14, -46],
  [22, -34],
  [14, -17],
];
const leaf = (p: readonly Pt[]): string => {
  const [a, b, c, d, e, f] = p.map(([x, y]) => `${num(x)} ${num(y)}`);
  return `M${a}Q${b} ${c}L${d}L${e}Q${f} ${a}Z`;
};
const RAW = {
  star: ['星星', polygon(star(0, 4, 50, 5, 0.46))],
  heart: [
    '愛心',
    'M0 45C-32 20 -50 0 -48 -20C-46 -44 -14 -50 0 -24C14 -50 46 -44 48 -20C50 0 32 20 0 45Z',
  ],
  moon: ['月亮', 'M18 -47A48 48 0 1 0 40 28A39 39 0 1 1 18 -47Z'],
  flower: ['櫻花', around(5, petal, leaf)],
  butterfly: [
    '蝴蝶',
    'M-3 -8C-14 -44 -46 -50 -48 -28C-49 -10 -26 0 -8 2C-32 4 -40 22 -30 36C-18 48 -6 26 -3 10L-3 34C-2 40 2 40 3 34L3 10C6 26 18 48 30 36C40 22 32 4 8 2C26 0 49 -10 48 -28C46 -50 14 -44 3 -8L10 -34L7 -35L0 -12L-7 -35L-10 -34Z',
  ],
  snow: [
    '雪花',
    around(
      6,
      [
        [-3, 0],
        [-3, -20],
        [-15, -29],
        [-12, -34],
        [-3, -27],
        [-3, -48],
        [3, -48],
        [3, -27],
        [12, -34],
        [15, -29],
        [3, -20],
        [3, 0],
      ],
      (p) => polygon(p),
    ),
  ],
  drop: ['水滴', 'M0 -48C10 -24 34 -4 34 18A34 30 0 0 1 -34 18C-34 -4 -10 -24 0 -48Z'],
  flame: [
    '火焰',
    'M4 -50C10 -28 36 -14 36 16C36 38 18 48 0 48C-20 48 -36 36 -36 14C-36 0 -28 -10 -22 -20C-20 -10 -16 -6 -10 -4C-14 -22 -8 -38 4 -50Z',
  ],
  bolt: ['閃電', 'M10 -50L-32 8L-6 8L-14 50L32 -12L6 -12Z'],
  note: [
    '音符',
    'M-14 -44L38 -50L38 24C38 34 28 41 18 41C8 41 2 35 2 28C2 19 12 12 22 12C25 12 28 13 30 14L30 -28L-6 -24L-6 34C-6 43 -16 50 -26 50C-36 50 -42 44 -42 37C-42 28 -32 21 -22 21C-19 21 -16 22 -14 23Z',
  ],
  clover: [
    '四葉草',
    `${around(4, clover, (p) => smooth(p, true))}M4 4C8 20 16 34 28 44L22 48C10 36 2 22 -2 4Z`,
  ],
  key: [
    '鑰匙',
    'M0 -50A21 21 0 0 1 5 -9L5 46L-5 46L-5 40L-22 40L-22 31L-5 31L-5 24L-17 24L-17 15L-5 15L-5 -9A21 21 0 0 1 0 -50ZM0 -40A11 11 0 0 0 0 -18A11 11 0 0 0 0 -40Z',
  ],
  crown: ['皇冠', 'M-44 34L-48 -24L-24 2L0 -42L24 2L48 -24L44 34Z'],
  wing: [
    '羽翼',
    'M-40 38C-46 -6 -10 -44 46 -46C44 -34 36 -26 26 -22C36 -22 40 -22 44 -24C38 -10 28 -4 16 -2C24 0 28 0 32 -2C24 12 12 16 0 16C6 19 12 20 16 19C2 32 -22 28 -40 38Z',
  ],
  clock: [
    '時鐘',
    `${disc(0, 0, 48)}M0 -39A39 39 0 1 0 0 39A39 39 0 1 0 0 -39ZM-3 -32L3 -32L3 -2L22 12L18 17L-3 3Z`,
  ],
} as const satisfies Record<string, readonly [name: string, d: string]>;

export type CharmId = keyof typeof RAW;
export const CHARM_IDS = Object.keys(RAW) as CharmId[];
export const charmName = (id: CharmId): string => RAW[id][0];
export const charmPath = (id: CharmId): string => RAW[id][1];
export const charmOptions = () => CHARM_IDS.map((value) => ({ value, label: charmName(value) }));
/** 一個象徵：size 是整個的高（px） */
export const charm = (
  id: CharmId,
  x: number,
  y: number,
  size: number,
  paint: Paint,
  rotate = 0,
): Shape => ({
  type: 'group',
  x,
  y,
  scale: size / 100,
  rotate,
  items: [path(charmPath(id), { join: 'round', ...paint })],
});

/** 四角的閃光（thin 越小越細） */
export function twinklePath(x: number, y: number, r: number, thin = 0.14): string {
  const q = r * thin;
  return `M${num(x)} ${num(y - r)}Q${num(x + q * 0.6)} ${num(y - q * 0.6)} ${num(x + r)} ${num(y)}Q${num(x + q * 0.6)} ${num(y + q * 0.6)} ${num(x)} ${num(y + r)}Q${num(x - q * 0.6)} ${num(y + q * 0.6)} ${num(x - r)} ${num(y)}Q${num(x - q * 0.6)} ${num(y - q * 0.6)} ${num(x)} ${num(y - r)}Z`;
}
export const twinkle = (x: number, y: number, r: number, fill: string, opacity = 1): Shape =>
  path(twinklePath(x, y, r), { fill, opacity });

/** 蝴蝶結：width 是兩邊翅膀的寬；tails 是垂下來的長度（0＝沒有） */
export function bow(
  x: number,
  y: number,
  width: number,
  color: string,
  { tails = 60, rotate = 0 } = {},
): Shape {
  const dark = mix(color, '#2a0f30', 0.24);
  const light = mix(color, '#ffffff', 0.28);
  const t = tails;
  return {
    type: 'group',
    x,
    y,
    rotate,
    scale: width / 100,
    items: [
      ...(t
        ? [
            path(
              `M-3 4C-10 ${t * 0.4} -24 ${t * 0.6} -30 ${t}L-17 ${t * 0.9}L-10 ${t * 1.06}C-6 ${t * 0.7} 2 ${t * 0.4} 4 6Z`,
              { fill: dark },
            ),
            path(
              `M3 4C10 ${t * 0.4} 24 ${t * 0.6} 30 ${t}L17 ${t * 0.9}L10 ${t * 1.06}C6 ${t * 0.7} -2 ${t * 0.4} -4 6Z`,
              { fill: dark },
            ),
          ]
        : []),
      path('M0 0C-14 -26 -44 -32 -50 -22C-54 -8 -54 10 -49 22C-42 30 -14 22 0 0Z', { fill: color }),
      path('M0 0C14 -26 44 -32 50 -22C54 -8 54 10 49 22C42 30 14 22 0 0Z', { fill: color }),
      path(
        'M-6 0C-20 -10 -34 -14 -42 -13C-36 -6 -22 0 -6 0ZM6 0C20 -10 34 -14 42 -13C36 -6 22 0 6 0Z',
        { fill: light, opacity: 0.8 },
      ),
      path('M-6 3C-20 10 -32 15 -42 15M6 3C20 10 32 15 42 15', {
        stroke: dark,
        width: 2,
        cap: 'round',
      }),
      path('M-9 -8Q0 -12 9 -8Q12 0 9 9Q0 12 -9 9Q-12 0 -9 -8Z', { fill: mix(color, dark, 0.35) }),
      path('M-6 -5Q0 -8 6 -5L5 -2Q0 -4 -5 -2Z', { fill: light }),
    ],
  };
}

/** 荷葉邊：沿著一條線（由左到右）的一排半圓；n 個 */
export function frill(pts: readonly [Pt, Pt], n: number, depth: number): string {
  const [[x0, y0], [x1, y1]] = pts;
  let d = `M${num(x0)} ${num(y0)}`;
  for (let i = 0; i < n; i++) {
    const at = (k: number): Pt => [x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n];
    const [a, b] = [at(i + 0.5), at(i + 1)];
    d += `Q${num(a[0])} ${num(a[1] + depth * 2)} ${num(b[0])} ${num(b[1])}`;
  }
  return `${d}Z`;
}

/** 首飾與道具的金屬（變身寶石、魔杖與變身道具、變身玩具包裝） */
export const METALS = ['gold', 'silver', 'rose', 'black'] as const;
export type Metal = (typeof METALS)[number];
export const METAL_LABEL: Record<Metal, string> = {
  gold: '金',
  silver: '銀',
  rose: '玫瑰金',
  black: '黑鐵',
};
export const METAL_TONE: Record<Metal, { deep: string; mid: string; light: string }> = {
  gold: { deep: '#7a4a12', mid: '#dba636', light: '#fff0b0' },
  silver: { deep: '#4a5364', mid: '#b9c3d3', light: '#ffffff' },
  rose: { deep: '#7a3a3a', mid: '#e0998c', light: '#ffe6dc' },
  black: { deep: '#0d0c12', mid: '#3b3945', light: '#9a97ab' },
};
