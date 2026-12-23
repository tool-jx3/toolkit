/** 充氣的立體感：把畫好顏色的外形當成鼓起來的東西打光（氣球、膠囊、金屬、果凍共用） */

import { clamp, noise2, step } from '@/core/artlib/photo/plate';
import { type Ctx, type Layer, layer } from './base';

export interface Puff {
  /** foil＝鋁箔氣球、chrome＝鏡面金屬、jelly＝透明果凍、clay＝霧面 */
  finish: 'foil' | 'chrome' | 'jelly' | 'clay';
  /** 鼓起來的圓邊有多寬（px） */
  round: number;
  /** 邊緣的皺褶 0～1 */
  crease?: number;
  seed?: number;
}

/** 每個點到外形邊緣的距離（px，兩趟的近似距離變換） */
function depth(alpha: Uint8ClampedArray, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  const S = Math.SQRT2;
  const far = 1e6;
  for (let i = 0; i < d.length; i++) d[i] = alpha[i * 4 + 3]! > 127 ? far : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]!);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (!d[i]) continue;
      d[i] = Math.min(
        d[i]!,
        at(x - 1, y) + 1,
        at(x, y - 1) + 1,
        at(x - 1, y - 1) + S,
        at(x + 1, y - 1) + S,
      );
    }
  for (let y = h - 1, i = d.length - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--, i--) {
      if (!d[i]) continue;
      d[i] = Math.min(
        d[i]!,
        at(x + 1, y) + 1,
        at(x, y + 1) + 1,
        at(x + 1, y + 1) + S,
        at(x - 1, y + 1) + S,
      );
    }
  return d;
}
/** 單一通道的方框模糊 */
function smooth(d: Float32Array, w: number, h: number, r: number, times: number): void {
  if (r < 1) return;
  const tmp = new Float32Array(d.length);
  const inv = 1 / (r * 2 + 1);
  const pass = (
    src: Float32Array,
    dst: Float32Array,
    n: number,
    lines: number,
    dx: number,
    dy: number,
  ) => {
    for (let y = 0; y < lines; y++) {
      const o = y * dy;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += src[o + clamp(i, 0, n - 1) * dx]!;
      for (let x = 0; x < n; x++) {
        dst[o + x * dx] = sum * inv;
        sum += src[o + Math.min(n - 1, x + r + 1) * dx]! - src[o + Math.max(0, x - r) * dx]!;
      }
    }
  };
  for (let i = 0; i < times; i++) {
    pass(d, tmp, w, h, 1, w);
    pass(tmp, d, h, w, w, 1);
  }
}
/** 棚拍的環境：上面一大片柔光、右邊一條窗、地平線、地面的反光 */
function studio(x: number, y: number): number {
  const v = y * 0.5 + 0.5;
  const top = step(0.62, 0.9, v) * 0.85;
  const strip = step(0.1, 0.02, Math.abs(x - 0.52 + y * 0.12)) * step(-0.5, 0.1, y) * 0.8;
  const floor = step(0.34, 0.1, v) * 0.42;
  const line = step(0.09, 0.0, Math.abs(v - 0.46)) * -0.5;
  return clamp(0.3 + top + strip + floor + line, 0, 1.25);
}
/** 最多算到這麼大，再大就放大（光影本來就柔） */
const LIMIT = 900;

/** 畫一個 w × h 的外形再打光；paint 畫的是東西原本的顏色 */
export function puff(w: number, h: number, k: number, o: Puff, paint: (c: Ctx) => void): Layer {
  const q = Math.min(k, LIMIT / Math.max(w, h));
  const { canvas, ctx } = layer(w, h, q);
  paint(ctx);
  const W = canvas.width;
  const H = canvas.height;
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const deep = depth(d, W, H);
  const R = Math.max(2, o.round * q);
  const n = noise2((o.seed ?? 1) + 40);
  const crease = o.crease ?? 0;
  const z = new Float32Array(W * H);
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i++) {
      const e = deep[i]!;
      if (!e) continue;
      const t = Math.min(1, e / R);
      let v = Math.sqrt(1 - (1 - t) ** 2) * R;
      if (crease) {
        /* 靠近縫線的地方擠出一道一道的皺褶，往裡面慢慢消失 */
        const near = step(R * 0.62, R * 0.05, e) + 0.05;
        v += n(x / (R * 0.17), y / (R * 0.17)) * near * crease * R * 0.12;
      }
      z[i] = v;
    }
  smooth(z, W, H, Math.max(1, Math.round(R * 0.05)), 2);
  /* 光從左上來 */
  const lx = -0.46;
  const ly = -0.62;
  const lz = 0.64;
  const { finish } = o;
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i++) {
      const p = i * 4;
      if (!d[p + 3]) continue;
      const zx = (z[y * W + Math.min(W - 1, x + 1)]! - z[y * W + Math.max(0, x - 1)]!) / 2;
      const zy = (z[Math.min(H - 1, y + 1) * W + x]! - z[Math.max(0, y - 1) * W + x]!) / 2;
      const len = Math.hypot(zx, zy, 1);
      const nx = -zx / len;
      const ny = -zy / len;
      const nz = 1 / len;
      const lit = Math.max(0, nx * lx + ny * ly + nz * lz);
      const half = Math.max(0, nx * -0.25 + ny * -0.34 + nz * 0.906);
      const rim = (1 - nz) ** 2;
      let mul = 1;
      let add = 0;
      if (finish === 'chrome') {
        const s = studio(nx * nz * 2, -ny * nz * 2);
        mul = 0.3 + s * 0.9;
        add = half ** 60 * 170 + Math.max(0, s - 0.95) * 260;
      } else if (finish === 'foil') {
        const s = studio(nx * nz * 2, -ny * nz * 2);
        mul = 0.6 + lit * 0.44 + (s - 0.4) * 0.3;
        add = half ** 46 * 190 + Math.max(0, s - 0.62) * 95 + rim * 26;
      } else if (finish === 'jelly') {
        mul = 0.86 + lit * 0.22 - rim * 0.26;
        add = half ** 70 * 210 + rim * 30 + Math.max(0, nx * 0.5 + ny * 0.7) ** 3 * 90;
      } else {
        mul = 0.5 + lit * 0.62;
        add = half ** 18 * 40;
      }
      d[p] = d[p]! * mul + add;
      d[p + 1] = d[p + 1]! * mul + add;
      d[p + 2] = d[p + 2]! * mul + add;
    }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
