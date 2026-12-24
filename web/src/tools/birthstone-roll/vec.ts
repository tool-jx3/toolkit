/** 向量與四元數（[x, y, z, w]）。 */
export type V3 = [number, number, number];
export type Quat = [number, number, number, number];

export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const norm = (a: V3): V3 => scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
export const mixV = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

export const turnBy = (axis: V3, angle: number): Quat => {
  const s = Math.sin(angle / 2);
  const n = norm(axis);
  return [n[0] * s, n[1] * s, n[2] * s, Math.cos(angle / 2)];
};
/** 先轉 b 再轉 a */
export const mulQ = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const normQ = (q: Quat): Quat => {
  const k = 1 / (Math.hypot(q[0], q[1], q[2], q[3]) || 1);
  return [q[0] * k, q[1] * k, q[2] * k, q[3] * k];
};
export const slerp = (a: Quat, b: Quat, k: number): Quat => {
  let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = c < 0 ? -1 : 1;
  c = Math.abs(c);
  let u = 1 - k;
  let v = k;
  if (c < 0.9995) {
    const t = Math.acos(c);
    const n = Math.sin(t);
    u = Math.sin((1 - k) * t) / n;
    v = Math.sin(k * t) / n;
  }
  v *= s;
  return normQ([
    a[0] * u + b[0] * v,
    a[1] * u + b[1] * v,
    a[2] * u + b[2] * v,
    a[3] * u + b[3] * v,
  ]);
};
/** 3 × 3 的旋轉，一列一列排 */
export type Mat3 = [number, number, number, number, number, number, number, number, number];
export const matOf = ([x, y, z, w]: Quat): Mat3 => [
  1 - 2 * (y * y + z * z),
  2 * (x * y - z * w),
  2 * (x * z + y * w),
  2 * (x * y + z * w),
  1 - 2 * (x * x + z * z),
  2 * (y * z - x * w),
  2 * (x * z - y * w),
  2 * (y * z + x * w),
  1 - 2 * (x * x + y * y),
];
export const turnV = (m: Mat3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

/** 在哪裡、轉成什麼樣子 */
export interface Pose {
  p: V3;
  q: Quat;
}
