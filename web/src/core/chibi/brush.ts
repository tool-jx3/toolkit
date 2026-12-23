/** 畫粗線 Q 版的筆：平塗加粗外框、頭尾收細的墨線、管子（手臂）。線寬跟著 `Pen.o` */
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { mix, type Pt, path, polygon } from '@/core/vector/kit';
import type { Colors } from './parts';

export interface Pen {
  c: Colors;
  /** 外框的粗細（角色的座標；臉寬約 500） */
  o: number;
}
type Group = Extract<Shape, { type: 'group' }>;
export const group = (items: readonly Shape[], at: Omit<Group, 'type' | 'items'> = {}): Shape => ({
  type: 'group',
  items,
  ...at,
});
/** 右邊一份、左邊相反的一份 */
export const pair = (items: readonly Shape[]): Shape[] => [
  group(items, { mirror: true }),
  group(items),
];
export const fill = (d: string, color: string): Shape => path(d, { fill: color });
export const ell = (x: number, y: number, rx: number, ry = rx): string =>
  `M${num(x - rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 1 ${num(x + rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 1 ${num(x - rx)} ${num(y)}Z`;

/** 平塗＋外框；inside 是畫在裡面的花紋與陰影（照外形裁切） */
export function cel(k: Pen, d: string, color: string, inside: readonly Shape[] = []): Shape[] {
  const edge = { stroke: k.c.line, width: k.o, join: 'round', cap: 'round' } as const;
  if (!inside.length) return [path(d, { fill: color, ...edge })];
  return [fill(d, color), group(inside, { clip: d }), path(d, edge)];
}
/** 一樣粗的圓頭線（w 是外框的幾倍） */
export const line = (k: Pen, d: string, w = 1, color = k.c.line): Shape =>
  path(d, { stroke: color, width: k.o * w, cap: 'round', join: 'round' });
/** 有外框的管子（手臂、尾巴、繩子）；width 是裡面的粗細 */
export const tube = (k: Pen, d: string, color: string, width: number): Shape[] => [
  path(d, { stroke: k.c.line, width: width + k.o * 2, cap: 'round', join: 'round' }),
  path(d, { stroke: color, width, cap: 'round', join: 'round' }),
];

/**
 * 粗細會變的墨線：經過每一點 [x, y, 粗細]（粗細是外框的幾倍）。
 * 沿著平滑的中線往兩邊展開成一塊，再用細線描一圈，頭尾才是圓的。
 */
export function ink(k: Pen, pts: readonly (readonly [number, number, number])[]): Shape {
  const at = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))]!;
  const mid: [number, number, number][] = [];
  const step = 7;
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = i ? 1 : 0; j <= step; j++) {
      const t = j / step;
      const f = (n: 0 | 1): number =>
        0.5 *
        (2 * b[n] +
          (c[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * t * t +
          (3 * b[n] - a[n] - 3 * c[n] + e[n]) * t * t * t);
      mid.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]);
    }
  }
  const soft = k.o * 0.4;
  const left: Pt[] = [];
  const right: Pt[] = [];
  mid.forEach(([x, y, w], i) => {
    const p = mid[Math.max(0, i - 1)]!;
    const q = mid[Math.min(mid.length - 1, i + 1)]!;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const r = Math.max(0.5, (w * k.o - soft) / 2);
    const [nx, ny] = [(-(q[1] - p[1]) / len) * r, ((q[0] - p[0]) / len) * r];
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  });
  /* 頭尾各補半圈 */
  const cap = (i: number, from: Pt, way: 1 | -1): Pt[] => {
    const [x, y] = mid[i]!;
    const [vx, vy] = [from[0] - x, from[1] - y];
    return [30, 60, 90, 120, 150].map((deg) => {
      const t = ((deg * Math.PI) / 180) * way;
      return [
        x + vx * Math.cos(t) - vy * Math.sin(t),
        y + vx * Math.sin(t) + vy * Math.cos(t),
      ] as const;
    });
  };
  const last = mid.length - 1;
  const d = polygon([
    ...left,
    ...cap(last, left[last]!, -1),
    ...right.reverse(),
    ...cap(0, right[last]!, -1),
  ]);
  return path(d, { fill: k.c.line, stroke: k.c.line, width: soft, join: 'round' });
}

export const WHITE = '#ffffff';
export const dark = (c: string, t = 0.24): string => mix(c, '#1b1930', t);
export const light = (c: string, t = 0.45): string => mix(c, '#ffffff', t);

/** 蝴蝶結（中心 (0, 0)、寬約 220） */
export const bow = (k: Pen, color: string, knot: string): Shape[] => [
  ...cel(
    k,
    'M0 0C-30 -56 -88 -68 -104 -48C-116 -16 -116 22 -102 46C-82 62 -30 46 0 0ZM0 0C30 -56 88 -68 104 -48C116 -16 116 22 102 46C82 62 30 46 0 0Z',
    color,
  ),
  line(k, 'M-38 -4L-66 -10M38 -4L66 -10', 0.7),
  ...cel(k, ell(0, 0, 24, 27), knot),
];
/** 五瓣花（半徑約 48） */
export const blossom = (k: Pen, color: string, core: string): Shape[] => {
  const petal = Array.from({ length: 5 }, (_, i) => {
    const a = ((i * 72 - 90) * Math.PI) / 180;
    return [Math.cos(a), Math.sin(a), a] as const;
  });
  const r = 40;
  const at = (a: number, q: number) => `${num(Math.cos(a) * q)} ${num(Math.sin(a) * q)}`;
  const h = Math.PI / 5;
  const d = `M${at(petal[0]![2] - h, 20)}${petal
    .map(
      ([, , a]) =>
        `C${at(a - h * 1.05, r * 1.45)} ${at(a - h * 0.1, r * 1.5)} ${at(a, r * 1.2)}C${at(a + h * 0.1, r * 1.5)} ${at(a + h * 1.05, r * 1.45)} ${at(a + h, 20)}`,
    )
    .join('')}Z`;
  return [
    ...cel({ ...k, o: k.o * 0.72 }, d, color),
    ...cel({ ...k, o: k.o * 0.5 }, ell(0, 0, 13), core),
  ];
};
/** 圓角的星星 */
export const starPath = (r: number, n = 5, inner = 0.5, x = 0, y = 0): string =>
  `M${Array.from({ length: n * 2 }, (_, i) => {
    const a = ((-90 + (i * 180) / n) * Math.PI) / 180;
    const q = i % 2 ? r * inner : r;
    return `${num(x + Math.cos(a) * q)} ${num(y + Math.sin(a) * q)}`;
  }).join('L')}Z`;
/** 愛心（中心 (0, 0)、半徑約 r） */
export const heartPath = (r: number, x = 0, y = 0): string => {
  const p = (a: number, b: number) => `${num(x + a * r)} ${num(y + b * r)}`;
  return `M${p(0, 0.95)}C${p(-0.5, 0.6)} ${p(-1.05, 0.2)} ${p(-1.05, -0.32)}C${p(-1.05, -0.95)} ${p(-0.25, -1.05)} ${p(0, -0.45)}C${p(0.25, -1.05)} ${p(1.05, -0.95)} ${p(1.05, -0.32)}C${p(1.05, 0.2)} ${p(0.5, 0.6)} ${p(0, 0.95)}Z`;
};
