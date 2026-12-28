/**
 * 花飾的筆：外框、角落、徽記都用同一支筆畫，換「做法」就從金屬浮雕變成平塗、線稿或霓虹。
 * 圖案各自畫在大約 100 的框裡，由外面的群組縮放與鏡像。
 */
import type { Gradient, Paint, Shape } from '@/core/vector';
import { linear, mix, num, type Pt, path } from '@/core/vector/kit';

export const FINISHES = ['metal', 'flat', 'line', 'neon'] as const;
export type Finish = (typeof FINISHES)[number];

/** 一張卡的六個顏色 */
export interface Tones {
  /** 底 */
  ground: string;
  /** 外框的底、標題牌的底 */
  panel: string;
  /** 花飾的主色 */
  metal: string;
  /** 花飾的第二色：葉子、寶石 */
  second: string;
  /** 內文 */
  ink: string;
  /** 重點字 */
  accent: string;
}
export const TONE_KEYS = ['ground', 'panel', 'metal', 'second', 'ink', 'accent'] as const;
export type ToneKey = (typeof TONE_KEYS)[number];

export interface Pen {
  tones: Tones;
  finish: Finish;
  /** 實心的主體；box 是漸層要跨多大（左上到右下） */
  body: (d: string, box?: readonly [number, number, number, number]) => Shape[];
  /** 第二色的實心：葉子、寶石 */
  gem: (d: string) => Shape[];
  /** 底色挖進去的地方 */
  sink: (d: string, k?: number) => Shape[];
  /** 線 */
  line: (d: string, width: number) => Shape[];
  /** 主體上面的細節線 */
  cut: (d: string, width?: number) => Shape[];
}

const round = { cap: 'round', join: 'round' } as const;

export function createPen(tones: Tones, finish: Finish): Pen {
  const { metal, second, panel } = tones;
  const deep = mix(metal, '#140a08', 0.62);
  const low = mix(metal, '#2a1608', 0.34);
  const high = mix(metal, '#ffffff', 0.62);
  const shine = (b: readonly [number, number, number, number]): Gradient =>
    linear(b[0], b[1], b[2], b[3], [0, high], [0.28, metal], [0.56, low], [0.8, metal], [1, high]);
  const stroke = (d: string, color: string, width: number, p: Paint = {}): Shape =>
    path(d, { stroke: color, width, ...round, ...p });

  switch (finish) {
    case 'metal':
      return {
        tones,
        finish,
        body: (d, box = [0, 0, 100, 100]) => [
          stroke(d, deep, 4.5),
          path(d, { fill: shine(box) }),
          stroke(d, high, 1, { opacity: 0.55 }),
        ],
        gem: (d) => [
          stroke(d, deep, 4),
          path(d, { fill: second }),
          stroke(d, mix(second, '#ffffff', 0.45), 1.2, { opacity: 0.8 }),
        ],
        sink: (d, k = 1) => [path(d, { fill: mix(panel, '#000000', 0.12), opacity: k })],
        line: (d, w) => [
          stroke(d, deep, w + 3),
          stroke(d, metal, w),
          stroke(d, high, Math.max(0.6, w * 0.34), { opacity: 0.8 }),
        ],
        cut: (d, w = 2) => [stroke(d, deep, w, { opacity: 0.72 })],
      };
    case 'flat':
      return {
        tones,
        finish,
        body: (d) => [path(d, { fill: metal })],
        gem: (d) => [path(d, { fill: second })],
        sink: (d, k = 1) => [path(d, { fill: panel, opacity: k })],
        line: (d, w) => [stroke(d, metal, w)],
        cut: (d, w = 2) => [stroke(d, panel, w + 0.6)],
      };
    case 'line':
      return {
        tones,
        finish,
        body: (d) => [path(d, { fill: mix(panel, metal, 0.16) }), stroke(d, metal, 2.6)],
        gem: (d) => [path(d, { fill: mix(panel, second, 0.5) }), stroke(d, metal, 2)],
        sink: () => [],
        line: (d, w) => [stroke(d, metal, Math.max(1.6, w * 0.7))],
        cut: (d, w = 2) => [stroke(d, metal, w * 0.8, { opacity: 0.8 })],
      };
    default: {
      const glow = (d: string, color: string, w: number): Shape[] => [
        stroke(d, color, w + 14, { opacity: 0.09 }),
        stroke(d, color, w + 7, { opacity: 0.2 }),
        stroke(d, color, w + 1.5, { opacity: 0.9 }),
        stroke(d, mix(color, '#ffffff', 0.78), Math.max(0.8, w * 0.4)),
      ];
      return {
        tones,
        finish,
        body: (d) => [path(d, { fill: metal, opacity: 0.14 }), ...glow(d, metal, 2.4)],
        gem: (d) => [path(d, { fill: second, opacity: 0.2 }), ...glow(d, second, 2.2)],
        sink: () => [],
        line: (d, w) => glow(d, metal, Math.max(1.8, w * 0.7)),
        cut: (d, w = 2) => [stroke(d, mix(metal, '#ffffff', 0.4), w * 0.7, { opacity: 0.7 })],
      };
    }
  }
}

/* ---------- 路徑的小工具 ---------- */

export const disc = (x: number, y: number, r: number): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 1 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 1 ${num(-2 * r)} 0Z`;
export const hole = (x: number, y: number, r: number): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0Z`;
export const box = (x: number, y: number, w: number, h: number): string =>
  `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`;
export const boxHole = (x: number, y: number, w: number, h: number): string =>
  `M${num(x)} ${num(y)}v${num(h)}h${num(w)}v${num(-h)}Z`;
export const rad = (a: number): number => (a * Math.PI) / 180;
export const polar = (x: number, y: number, r: number, a: number): Pt => [
  x + r * Math.cos(rad(a)),
  y + r * Math.sin(rad(a)),
];
export const group = (
  items: readonly Shape[],
  x = 0,
  y = 0,
  scale = 1,
  rotate = 0,
  more: { mirror?: boolean; stretch?: number; opacity?: number; clip?: string } = {},
): Shape => ({ type: 'group', items, x, y, scale, rotate, ...more });
/** 繞一圈：同樣的東西轉 n 次 */
export const around = (items: readonly Shape[], n: number, x = 0, y = 0, from = 0): Shape[] =>
  Array.from({ length: n }, (_, i) => group(items, x, y, 1, from + (360 * i) / n));
/** 一片花瓣，由 (0, 0) 往上長 len、最寬 w；tip：圓、尖、心形 */
export function petal(len: number, w: number, tip: 'round' | 'point' | 'heart' = 'round'): string {
  const h = w / 2;
  if (tip === 'point')
    return `M0 0C${num(-h * 1.3)} ${num(-len * 0.3)} ${num(-h)} ${num(-len * 0.68)} 0 ${num(-len)}C${num(h)} ${num(-len * 0.68)} ${num(h * 1.3)} ${num(-len * 0.3)} 0 0Z`;
  if (tip === 'heart')
    return `M0 0C${num(-h * 1.2)} ${num(-len * 0.36)} ${num(-h * 1.15)} ${num(-len * 0.96)} ${num(-h * 0.34)} ${num(-len)}L0 ${num(-len * 0.86)}L${num(h * 0.34)} ${num(-len)}C${num(h * 1.15)} ${num(-len * 0.96)} ${num(h * 1.2)} ${num(-len * 0.36)} 0 0Z`;
  return `M0 0C${num(-h * 1.1)} ${num(-len * 0.3)} ${num(-h * 1.25)} ${num(-len)} 0 ${num(-len)}C${num(h * 1.25)} ${num(-len)} ${num(h * 1.1)} ${num(-len * 0.3)} 0 0Z`;
}
/** 一片葉子，由 (0, 0) 往右長 len */
export const leaf = (len: number, w = len * 0.42): string =>
  `M0 0C${num(len * 0.2)} ${num(-w * 0.72)} ${num(len * 0.66)} ${num(-w * 0.62)} ${num(len)} 0C${num(len * 0.66)} ${num(w * 0.62)} ${num(len * 0.2)} ${num(w * 0.72)} 0 0Z`;
/** 四角星的閃光 */
export const spark = (x: number, y: number, r: number, thin = 0.16): string => {
  const k = r * thin;
  return `M${num(x)} ${num(y - r)}Q${num(x + k)} ${num(y - k)} ${num(x + r)} ${num(y)}Q${num(x + k)} ${num(y + k)} ${num(x)} ${num(y + r)}Q${num(x - k)} ${num(y + k)} ${num(x - r)} ${num(y)}Q${num(x - k)} ${num(y - k)} ${num(x)} ${num(y - r)}Z`;
};
export const diamond = (x: number, y: number, rx: number, ry = rx): string =>
  `M${num(x)} ${num(y - ry)}L${num(x + rx)} ${num(y)}L${num(x)} ${num(y + ry)}L${num(x - rx)} ${num(y)}Z`;
/** 往內捲的螺線：圓心 (x, y)、外圈 r、轉幾圈、從哪個角度開始（dir 1＝順時針往內） */
export function spiral(
  x: number,
  y: number,
  r: number,
  turns: number,
  from: number,
  dir: 1 | -1 = 1,
): string {
  const n = Math.max(6, Math.round(turns * 10));
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return polar(x, y, r * (1 - t * 0.86), from + dir * 360 * turns * t);
  });
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (!i) {
      d = `${num(p[0])} ${num(p[1])}`;
      continue;
    }
    const q = pts[i - 1]!;
    const step = (360 * turns) / n;
    const k = (4 / 3) * Math.tan(rad(step / 4));
    const ra = r * (1 - ((i - 1) / n) * 0.86) * k * dir;
    const rb = r * (1 - (i / n) * 0.86) * k * dir;
    const a = rad(from + dir * step * (i - 1));
    const b = rad(from + dir * step * i);
    d += `C${num(q[0] - Math.sin(a) * ra)} ${num(q[1] + Math.cos(a) * ra)} ${num(p[0] + Math.sin(b) * rb)} ${num(p[1] - Math.cos(b) * rb)} ${num(p[0])} ${num(p[1])}`;
  }
  return d;
}
