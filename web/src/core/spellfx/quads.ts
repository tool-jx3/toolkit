/** 一片一片的四邊形：位置、貼圖座標、顏色、亮度、畫法、進度。寫進去的時候順便換到世界座標。 */
import { axesOf } from './math';
import type { Layer, Vec3 } from './types';

/** 每個頂點幾個數字：位置 3、貼圖座標 2、顏色 3、亮度、畫法、進度 */
export const STRIDE = 11;

/** 一層從自己的座標換到世界座標：軸心在（0, 0, offset） */
export interface Placed {
  axes: readonly [Vec3, Vec3, Vec3];
  scale: number;
  /** 軸心在世界的哪裡 */
  origin: Vec3;
  /** 換之前先移動多少 */
  shift: Vec3;
}
const STILL: Placed['axes'] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
export function placeOf(l: Layer, shift: Vec3 | null): Placed {
  const [x, y, z] = shift ?? [0, 0, 0];
  if (!l.pose) return { axes: STILL, scale: 1, origin: [0, 0, 0], shift: [x, y, z] };
  return {
    axes: axesOf(l.pose),
    scale: l.pose.scale,
    origin: [l.pose.x, l.pose.y, l.pose.z + l.offset],
    shift: [x, y, z - l.offset],
  };
}
/** 一層裡的方向與長度 → 世界 */
export function turned(p: Placed, v: Vec3): Vec3 {
  const [a, b, c] = p.axes;
  const s = p.scale;
  return [
    (a[0] * v[0] + b[0] * v[1] + c[0] * v[2]) * s,
    (a[1] * v[0] + b[1] * v[1] + c[1] * v[2]) * s,
    (a[2] * v[0] + b[2] * v[1] + c[2] * v[2]) * s,
  ];
}
export function placed(p: Placed, v: Vec3): Vec3 {
  const q = turned(p, [v[0] + p.shift[0], v[1] + p.shift[1], v[2] + p.shift[2]]);
  return [q[0] + p.origin[0], q[1] + p.origin[1], q[2] + p.origin[2]];
}

export class Quads {
  data = new Float32Array(STRIDE * 4 * 1024);
  #at = 0;
  #m = new Float64Array(12);
  #r = 1;
  #g = 1;
  #b = 1;
  #energy = 0;
  #kind = 0;
  #phase = 0;

  get count(): number {
    return this.#at / (STRIDE * 4);
  }
  reset() {
    this.#at = 0;
  }
  place(p: Placed) {
    const [a, b, c] = p.axes;
    const s = p.scale;
    const [x, y, z] = p.shift;
    for (let i = 0; i < 3; i++) {
      this.#m[i * 4] = a[i]! * s;
      this.#m[i * 4 + 1] = b[i]! * s;
      this.#m[i * 4 + 2] = c[i]! * s;
      this.#m[i * 4 + 3] = p.origin[i]! + (a[i]! * x + b[i]! * y + c[i]! * z) * s;
    }
  }
  /** 接下來幾個頂點的顏色、亮度、畫法、進度 */
  paint(r: number, g: number, b: number, energy: number, kind: number, phase: number) {
    this.#r = r;
    this.#g = g;
    this.#b = b;
    this.#energy = energy;
    this.#kind = kind;
    this.#phase = phase;
  }
  corner(x: number, y: number, z: number, u: number, v: number) {
    if (this.#at + STRIDE > this.data.length) {
      const next = new Float32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    const d = this.data;
    const m = this.#m;
    let i = this.#at;
    d[i++] = m[0]! * x + m[1]! * y + m[2]! * z + m[3]!;
    d[i++] = m[4]! * x + m[5]! * y + m[6]! * z + m[7]!;
    d[i++] = m[8]! * x + m[9]! * y + m[10]! * z + m[11]!;
    d[i++] = u;
    d[i++] = v;
    d[i++] = this.#r;
    d[i++] = this.#g;
    d[i++] = this.#b;
    d[i++] = this.#energy;
    d[i++] = this.#kind;
    d[i++] = this.#phase;
    this.#at = i;
  }
  /** 中心加上兩個半軸的一片，貼圖座標 −1～1 */
  card(c: Vec3, x: Vec3, y: Vec3) {
    this.corner(c[0] - x[0] - y[0], c[1] - x[1] - y[1], c[2] - x[2] - y[2], -1, -1);
    this.corner(c[0] + x[0] - y[0], c[1] + x[1] - y[1], c[2] + x[2] - y[2], 1, -1);
    this.corner(c[0] + x[0] + y[0], c[1] + x[1] + y[1], c[2] + x[2] + y[2], 1, 1);
    this.corner(c[0] - x[0] + y[0], c[1] - x[1] + y[1], c[2] - x[2] + y[2], -1, 1);
  }
}
