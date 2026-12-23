/** 作畫特效共用的小算式。座標：畫面中央是原點、往上是正，畫面的高度是 -1～1。 */
export const PI = Math.PI;
export const TAU = PI * 2;
export const { sin, cos, abs, pow, max, min, sqrt, floor, hypot, atan2, round } = Math;

export type Point = readonly [x: number, y: number];

export const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** 從 a 到 b 平滑地由 0 升到 1 */
export const ramp = (a: number, b: number, x: number): number => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
/** 一開始很快、後來慢下來；k 越大越急 */
export const rush = (x: number, k: number): number => 1 - (1 - clamp(x)) ** k;
/** 中間最大、兩端是 0 */
export const swell = (u: number): number => sin(PI * clamp(u));
/** 兩端收尖、不會剛好是 0 的線寬 */
export const taper = (u: number, edge = 0.1): number => sin(PI * lerp(edge, 1 - edge, u));

/** 固定的亂數：同樣的種子、編號、用途永遠是同一個 0～1 */
export function noise01(seed: number, i: number, use: number): number {
  let h =
    (Math.imul(seed | 0, 374761393) +
      Math.imul(i | 0, 668265263) +
      Math.imul(use | 0, 1442695041)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 1911520717);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export type Rand = (i: number, use: number) => number;

/** n 段的折線：f 收 0～1 的位置與第幾點 */
export const line = (n: number, f: (u: number, i: number) => Point): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
/** 0、1、…、n-1（n 可以是小數，無條件捨去） */
export const each = (n: number, f: (i: number) => void): void => {
  for (let i = 0; i < floor(n); i++) f(i);
};
export const polar = (a: number, r: number, x = 0, y = 0): Point => [
  x + cos(a) * r,
  y + sin(a) * r,
];
