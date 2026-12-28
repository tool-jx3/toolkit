/**
 * 底的質感：一張灰階的小圖（中間灰＝不變、暗的壓暗、亮的提亮），鋪滿整張卡。同一種只做一次；沒有畫布的環境（單元測試）回傳空的。
 */
import { makeCanvas } from '@/core/image';
import type { Shape } from '@/core/vector';
import { createRandom } from '@/core/vector/kit';
import type { TextureId } from '../themes';

const N = 512;
type Field = (x: number, y: number) => number;
/** 接得起來的雜訊：格點 n × n，邊界繞回去 */
function noise(seed: string, n: number, m = n): Field {
  const r = createRandom(seed);
  const g = Float32Array.from({ length: n * m }, () => r.next() * 2 - 1);
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = (x / N) * n;
    const fy = (y / N) * m;
    const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
    const [tx, ty] = [ease(fx - ix), ease(fy - iy)];
    const at = (a: number, b: number) => g[(((b % m) + m) % m) * n + (((a % n) + n) % n)]!;
    const top = at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx;
    return top * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty;
  };
}
const sum =
  (...f: readonly [Field, number][]): Field =>
  (x, y) =>
    f.reduce((s, [q, k]) => s + q(x, y) * k, 0);
/** 每一種：明暗 -1～1 */
const MAKE: Record<Exclude<TextureId, 'none'>, () => Field> = {
  paper: () =>
    sum([noise('p1', 256), 0.16], [noise('p2', 512, 128), 0.12], [noise('p3', 40), 0.12]),
  grain: () => sum([noise('g1', 512), 0.34], [noise('g2', 256), 0.16]),
  linen: () => {
    const [a, b] = [noise('l1', 16, 256), noise('l2', 256, 16)];
    return (x, y) =>
      Math.sin((x * Math.PI * 128) / N) * 0.11 +
      Math.sin((y * Math.PI * 128) / N) * 0.11 +
      a(x, y) * 0.16 +
      b(x, y) * 0.16;
  },
  parchment: () => {
    const [a, b, c, d] = [noise('a1', 4), noise('a2', 9), noise('a3', 32), noise('a4', 256)];
    return (x, y) =>
      a(x, y) * 0.3 +
      b(x, y) * 0.24 +
      c(x, y) * 0.1 +
      d(x, y) * 0.1 -
      Math.max(0, b(x + 90, y + 40) - 0.45) * 0.7;
  },
  leather: () => {
    const [a, b] = [noise('t1', 72), noise('t2', 150)];
    return (x, y) => -(0.42 - Math.abs(a(x, y))) * 0.42 + b(x, y) * 0.12;
  },
  concrete: () => {
    const [a, b, c] = [noise('c1', 6), noise('c2', 60), noise('c3', 400)];
    return (x, y) =>
      a(x, y) * 0.22 + b(x, y) * 0.16 + c(x, y) * 0.2 - (b(x + 30, y) > 0.7 ? 0.24 : 0);
  },
  crumple: () => {
    const [a, b, c, p, q] = [
      noise('k1', 5),
      noise('k2', 11),
      noise('k3', 300),
      noise('k4', 7),
      noise('k5', 7),
    ];
    /* 先把座標推歪再取折線，才不會看到格子 */
    return (x, y) => {
      const [dx, dy] = [x + p(x, y) * 70, y + q(x, y) * 70];
      return (
        (Math.abs(a(dx, dy)) - 0.3) * 0.4 + (Math.abs(b(dx, dy)) - 0.3) * 0.26 + c(x, y) * 0.05
      );
    };
  },
  brushed: () => sum([noise('b1', 6, 512), 0.24], [noise('b2', 30, 512), 0.14]),
  halftone: () => {
    const a = noise('h1', 6);
    return (x, y) => {
      const s = 8;
      const row = Math.floor(y / s);
      const dx = (((x + (row & 1 ? s / 2 : 0)) % s) - s / 2) / s;
      const dy = ((y % s) - s / 2) / s;
      return Math.hypot(dx, dy) < 0.16 + a(x, y) * 0.14 ? -0.32 : 0.02;
    };
  },
  scratch: () => {
    const a = noise('s1', 420, 5);
    const b = noise('s2', 512);
    return (x, y) =>
      (a(x + y * 0.06, y) > 0.86 ? 0.5 : a(x, y) < -0.9 ? -0.34 : 0) + b(x, y) * 0.16;
  },
  washi: () => {
    const [a, b, c] = [noise('w1', 26, 9), noise('w2', 9, 26), noise('w3', 220)];
    return (x, y) =>
      (Math.abs(a(x, y)) < 0.035 ? 0.42 : 0) +
      (Math.abs(b(x, y)) < 0.03 ? 0.34 : 0) +
      (Math.abs(a(x + 140, y + 60)) < 0.02 ? -0.22 : 0) +
      c(x, y) * 0.12;
  },
};
const fields = new Map<TextureId, Float32Array>();
function field(id: Exclude<TextureId, 'none'>): Float32Array {
  const old = fields.get(id);
  if (old) return old;
  const f = MAKE[id]();
  const out = Float32Array.from({ length: N * N }, (_, i) => f(i % N, Math.floor(i / N)));
  fields.set(id, out);
  return out;
}
const cache = new Map<string, CanvasImageSource>();
/** 同一張圖用同一種顏色壓暗，只留最近用過的幾張 */
const KEEP = 40;
function tile(id: Exclude<TextureId, 'none'>, shade: string): CanvasImageSource | null {
  const key = `${id}${shade}`;
  const old = cache.get(key);
  if (old) return old;
  if (typeof document === 'undefined') return null;
  const canvas = makeCanvas(N, N);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  if (!ctx) return null;
  const img = ctx.createImageData(N, N);
  const f = field(id);
  const dark = [1, 3, 5].map((i) => Number.parseInt(shade.slice(i, i + 2), 16));
  for (let y = 0, i = 0; y < N; y++)
    for (let x = 0; x < N; x++, i += 4) {
      const v = f[y * N + x]!;
      for (let c = 0; c < 3; c++) img.data[i + c] = v > 0 ? 255 : dark[c]!;
      img.data[i + 3] = Math.min(255, Math.abs(v) * 255);
    }
  ctx.putImageData(img, 0, 0);
  if (cache.size >= KEEP) cache.delete(cache.keys().next().value ?? '');
  cache.set(key, canvas);
  return canvas;
}
/** 鋪滿 w × h，暗的地方壓成 shade；一張小圖寬是短邊的 60% */
export function textureShapes(
  id: TextureId,
  w: number,
  h: number,
  power: number,
  shade: string,
): Shape[] {
  if (id === 'none' || power <= 0) return [];
  const source = tile(id, shade);
  if (!source) return [];
  const s = Math.ceil(Math.min(w, h) * 0.6);
  const out: Shape[] = [];
  for (let y = 0; y < h; y += s)
    for (let x = 0; x < w; x += s) {
      const [cw, ch] = [Math.min(s, w - x), Math.min(s, h - y)];
      out.push({
        type: 'image',
        source,
        x,
        y,
        w: cw,
        h: ch,
        crop: { x: 0, y: 0, w: (cw / s) * N, h: (ch / s) * N },
        opacity: power,
      });
    }
  return out;
}
