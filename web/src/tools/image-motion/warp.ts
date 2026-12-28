/** 一個像素一個像素移動的扭曲（漣漪、熱浪、漩渦），與可以無縫接起來的雜訊（火焰、氣場、侵蝕） */
import { hashUnit } from '@/core/timeline';
import { ctxOf, type Layer } from './canvas';

/** 每個像素去原圖的哪裡拿顏色：把座標寫進 to（像素） */
export type Mover = (x: number, y: number, to: [number, number]) => void;
/** 有東西的範圍（像素，含左上、不含右下），往外留 room；全空是 null */
function inked(a: Uint8ClampedArray, w: number, h: number, room: number) {
  let [l, t, r, b] = [w, h, -1, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0, i = y * w * 4 + 3; x < w; x++, i += 4)
      if (a[i]) {
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        b = y;
      }
  if (r < 0) return null;
  const e = Math.ceil(room) + 1;
  return [Math.max(0, l - e), Math.max(0, t - e), Math.min(w, r + e), Math.min(h, b + e)] as const;
}
/** room：最多移動幾個像素；給了就只算圖的附近 */
export function warpPixels(layer: Layer, move: Mover, room = Number.POSITIVE_INFINITY): void {
  const c = ctxOf(layer);
  const { width: w, height: h } = layer;
  const from = c.getImageData(0, 0, w, h);
  const out = c.createImageData(w, h);
  const [a, b] = [from.data, out.data];
  const area = inked(a, w, h, Math.min(room, Math.max(w, h)));
  if (!area) return;
  const [left, top, right, bottom] = area;
  const to: [number, number] = [0, 0];
  for (let y = top; y < bottom; y++)
    for (let x = left; x < right; x++) {
      move(x, y, to);
      const [X, Y] = to;
      if (!(X >= 0 && Y >= 0 && X < w - 1 && Y < h - 1)) continue;
      const x0 = X | 0;
      const y0 = Y | 0;
      const i = (y0 * w + x0) * 4;
      const o = (y * w + x) * 4;
      const [fx, fy] = [X - x0, Y - y0];
      const k0 = (1 - fx) * (1 - fy) * a[i + 3]!;
      const k1 = fx * (1 - fy) * a[i + 7]!;
      const k2 = (1 - fx) * fy * a[i + w * 4 + 3]!;
      const k3 = fx * fy * a[i + w * 4 + 7]!;
      const s = k0 + k1 + k2 + k3;
      if (s < 0.5) continue;
      /* 顏色照透明度加權，透明的邊才不會變黑 */
      for (let j = 0; j < 3; j++)
        b[o + j] =
          (a[i + j]! * k0 +
            a[i + 4 + j]! * k1 +
            a[i + w * 4 + j]! * k2 +
            a[i + w * 4 + 4 + j]! * k3) /
          s;
      b[o + 3] = s;
    }
  c.putImageData(out, 0, 0);
}

const T = 128;
const tiles = new Map<number, Float32Array>();
/** 128 × 128、上下左右都接得起來的雲狀雜訊（0～1） */
function tile(seed: number): Float32Array {
  const hit = tiles.get(seed);
  if (hit) return hit;
  const out = new Float32Array(T * T);
  const ease = (t: number) => t * t * (3 - 2 * t);
  let sum = 0;
  for (const [o, cells] of [4, 8, 16, 32].entries()) {
    const gain = 0.5 ** o;
    sum += gain;
    const size = T / cells;
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) {
        const [i, j] = [Math.floor(x / size), Math.floor(y / size)];
        const [u, v] = [ease(x / size - i), ease(y / size - j)];
        const at = (p: number, q: number) =>
          hashUnit(seed + o * 977, (i + p) % cells, (j + q) % cells);
        const top = at(0, 0) * (1 - u) + at(1, 0) * u;
        const low = at(0, 1) * (1 - u) + at(1, 1) * u;
        out[y * T + x]! += (top * (1 - v) + low * v) * gain;
      }
  }
  for (let i = 0; i < out.length; i++) out[i]! /= sum;
  if (tiles.size > 8) tiles.clear();
  tiles.set(seed, out);
  return out;
}
/** 在接得起來的雜訊上取一點；x、y 每 1 重複一次，所以捲動整數倍就回到原樣 */
export function loopCloud(seed: number): (x: number, y: number) => number {
  const v = tile(seed);
  return (x, y) => {
    const X = (x - Math.floor(x)) * T;
    const Y = (y - Math.floor(y)) * T;
    const [i, j] = [X | 0, Y | 0];
    const [fx, fy] = [X - i, Y - j];
    const [a, b] = [i & 127, (i + 1) & 127];
    const [c, d] = [(j & 127) * T, ((j + 1) & 127) * T];
    return (
      (v[c + a]! * (1 - fx) + v[c + b]! * fx) * (1 - fy) +
      (v[d + a]! * (1 - fx) + v[d + b]! * fx) * fy
    );
  };
}
