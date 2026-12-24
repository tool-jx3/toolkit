/** 小工具：固定的亂數、曲線、向量。同樣的輸入一定得到同樣的結果。 */
import type { Pose, Rgb, Vec3 } from './types';

export const TAU = Math.PI * 2;
export const unit = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** 0～1 的平滑曲線 */
export const ease = (x: number) => {
  const t = unit(x);
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 整數 → 0～1 */
export function rand(n: number): number {
  let x = n >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 8) / 16777216;
}
/** 立體的平滑雜訊 0～1 */
export function noise3(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const u = ease(x - xi);
  const v = ease(y - yi);
  const w = ease(z - zi);
  const at = (a: number, b: number, c: number) =>
    rand(seed + (xi + a) + 97 * (yi + b) + 9409 * (zi + c));
  const row = (b: number, c: number) => mix(at(0, b, c), at(1, b, c), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
export const times = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export function normal(a: Vec3, fallback: Vec3 = [1, 0, 0]): Vec3 {
  const d = dot(a, a);
  return d > 1e-10 ? times(a, 1 / Math.sqrt(d)) : fallback;
}
export const rgbOf = (hex: string): Rgb => {
  const n = Number.parseInt(hex.slice(1, 7), 16) || 0;
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];
/** 轉角 → 三個軸（先繞 X、再繞 Y、最後繞 Z） */
export function axesOf({ rx, ry, rz }: Pose): readonly [Vec3, Vec3, Vec3] {
  const k = Math.PI / 180;
  const [a, b] = [Math.cos(rx * k), Math.sin(rx * k)];
  const [c, d] = [Math.cos(ry * k), Math.sin(ry * k)];
  const [e, f] = [Math.cos(rz * k), Math.sin(rz * k)];
  return [
    [c * e, c * f, -d],
    [b * d * e - a * f, b * d * f + a * e, b * c],
    [a * d * e + b * f, a * d * f - b * e, a * c],
  ];
}
