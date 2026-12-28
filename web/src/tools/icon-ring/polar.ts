/** 圓周上的位置：圓心 (0, 0)、半徑 500 是圖的邊；角度從正上方順時針（度） */
import { num, type Pt, polygon, smooth } from '@/core/vector/kit';

/** 圖的一半 */
export const EDGE = 500;
export const TAU = Math.PI * 2;

export const at = (angle: number, r: number): Pt => {
  const a = (angle * Math.PI) / 180;
  return [Math.sin(a) * r, -Math.cos(a) * r];
};
/** 一圈的點，r 可以跟著角度變 */
export const loop = (r: (angle: number) => number, n = 180): Pt[] =>
  Array.from({ length: n }, (_, i) => at((360 * i) / n, r((360 * i) / n)));
export const wavy = (r: (angle: number) => number, n?: number): string => smooth(loop(r, n), true);

export const disc = (r: number, x = 0, y = 0): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 1 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 1 ${num(-2 * r)} 0Z`;
/** 反方向的圓：在填滿的路徑裡挖洞 */
export const hole = (r: number, x = 0, y = 0): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0Z`;
export const annulus = (outer: number, inner: number): string => disc(outer) + hole(inner);

/** 一段圓弧（線） */
export const arc = (r: number, from: number, to: number): string => {
  const [a, b] = [at(from, r), at(to, r)];
  return `M${num(a[0])} ${num(a[1])}A${num(r)} ${num(r)} 0 ${to - from > 180 ? 1 : 0} 1 ${num(b[0])} ${num(b[1])}`;
};
/** 一段圓環（面） */
export const sector = (outer: number, inner: number, from: number, to: number): string => {
  const big = to - from > 180 ? 1 : 0;
  const [a, b, c, d] = [at(from, outer), at(to, outer), at(to, inner), at(from, inner)].map(
    ([x, y]) => `${num(x)} ${num(y)}`,
  );
  return `M${a}A${num(outer)} ${num(outer)} 0 ${big} 1 ${b}L${c}A${num(inner)} ${num(inner)} 0 ${big} 0 ${d}Z`;
};
/** 沿著圓周重複 n 次的多邊形：點是 [離這一格中間幾度, 半徑] */
export const repeat = (n: number, pts: readonly Pt[], turn = 0): string =>
  Array.from({ length: n }, (_, i) =>
    polygon(pts.map(([a, r]) => at(turn + (360 * i) / n + a, r))),
  ).join('');
/** 半徑 r 上的長度（px）是幾度 */
export const degrees = (length: number, r: number): number => (length / (TAU * r)) * 360;
/** 半徑 r 的圓周放得下幾個寬 size 的東西（unit 的倍數，最少一組） */
export const howMany = (r: number, size: number, unit = 1): number =>
  Math.max(1, Math.round((TAU * r) / size / unit)) * unit;
