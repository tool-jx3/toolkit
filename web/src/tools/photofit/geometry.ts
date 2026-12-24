/** 畫臉的步驟與共用的形狀（單位換算、曲線、模糊用的橢圓）。純資料，不碰畫布 */
import type { Shape } from '@/core/vector';
import { num, type Pt, path } from '@/core/vector/kit';
import type { Cubic } from './hair';

export const FACE_W = 900;
export const FACE_H = 1120;
export interface Line {
  pts: Pt[];
  /** 粗細 */
  w: number;
  /** 深淺 0～1 */
  d: number;
  /** 兩頭變細 */
  taper?: boolean;
}
export type Op =
  /** 蓋掉後面的東西，換成這個深淺 */
  | { op: 'set'; shapes: Shape[]; tone: number }
  /** 變暗、變亮：形狀的不透明度就是強度；inside 只影響這個範圍 */
  | { op: 'dark' | 'light'; shapes: Shape[]; blur: number; inside?: string }
  | { op: 'lines'; lines: Line[]; inside?: string };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 滑桿 0～100 → a～b（50 在正中間） */
export const k = (v: number, a: number, b: number) => lerp(a, b, v / 100);
export const bez = ([a, b, c, d]: Cubic, t: number): Pt => {
  const s = 1 - t;
  const f = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
  return [0, 1].map(
    (i) => a[i]! * f[0]! + b[i]! * f[1]! + c[i]! * f[2]! + d[i]! * f[3]!,
  ) as unknown as Pt;
};
export const curve = (c: Cubic, n = 14): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => bez(c, i / n));
export const poly = (pts: readonly Pt[]) =>
  `M${pts.map((p) => `${num(p[0])} ${num(p[1])}`).join('L')}z`;
export const ink = '#000000';
export const blob = (d: string, opacity: number): Shape => path(d, { fill: ink, opacity });
export const oval = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  opacity: number,
  rotate = 0,
): Shape => ({
  type: 'group',
  x,
  y,
  rotate,
  items: [
    path(`M${-rx} 0a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`, {
      fill: ink,
      opacity,
    }),
  ],
});
export const thick = (pts: readonly Pt[], width: number, opacity: number): Shape =>
  path(`M${pts.map((p) => `${num(p[0])} ${num(p[1])}`).join('L')}`, {
    stroke: ink,
    width,
    opacity,
    cap: 'round',
    join: 'round',
  });
