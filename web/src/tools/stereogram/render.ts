/**
 * 立體視謎圖的計算（純像素，不需要畫布）：同一列上隔著「左右眼看到同一點」的距離的兩個像素要同色，
 * 距離隨深度變；沒有限制的像素用花紋填。限制的找法是 Thimbleby、Inglis、Witten 1994 年公開的演算法，
 * 花紋的取法參考 KilledByAPixel/stereogram。
 */
import { createRandom } from '@/core/vector/kit';

export const PATTERNS = ['dots', 'color', 'cloud', 'weave'] as const;
export type Pattern = (typeof PATTERNS)[number];
export interface StereoOptions {
  width: number;
  height: number;
  /** 花紋重複一次的寬度（px），也是最遠處的左右距離 */
  period: number;
  /** 浮起來多少：0～1 */
  strength: number;
  /** 鬥雞眼看的（凹凸相反） */
  cross: boolean;
  pattern: Pattern;
  colors: readonly string[];
  /** 點的大小（px） */
  dot: number;
  seed: number;
}
type Rgb = readonly [number, number, number];
const rgb = (c: string): Rgb => [
  Number.parseInt(c.slice(1, 3), 16),
  Number.parseInt(c.slice(3, 5), 16),
  Number.parseInt(c.slice(5, 7), 16),
];

/** 深度 z（0 遠、1 近）的左右距離 */
export const separation = (o: Pick<StereoOptions, 'period' | 'strength' | 'cross'>, z: number) =>
  Math.round(o.period * (1 - 0.34 * o.strength * (o.cross ? 1 - z : z)));

/** 花紋的一塊（寬 period、左右接得起來）；回傳每一格的顏色 */
export function tile(o: StereoOptions): Uint8Array {
  const { period: w, height: h } = o;
  const r = createRandom(`stereo-${o.seed}-${o.pattern}`);
  const cs = (o.colors.length ? o.colors : ['#222222', '#ffffff']).map(rgb);
  const out = new Uint8Array(w * h * 3);
  const put = (i: number, c: Rgb) => {
    out[i * 3] = c[0];
    out[i * 3 + 1] = c[1];
    out[i * 3 + 2] = c[2];
  };
  if (o.pattern === 'dots' || o.pattern === 'color') {
    const list = o.pattern === 'dots' ? [cs[0]!, cs.at(-1)!] : cs;
    const n = Math.ceil(w / o.dot);
    for (let y = 0; y < h; y += o.dot) {
      const row = Array.from({ length: n }, () => r.pick(list));
      for (let yy = y; yy < Math.min(h, y + o.dot); yy++)
        for (let x = 0; x < w; x++) put(yy * w + x, row[Math.floor(x / o.dot)]!);
    }
    return out;
  }
  /* 左右接得起來的雜訊，疊三層粗細 */
  const layers = [6, 13, 27].map((nx) => {
    const step = w / nx;
    const ny = Math.ceil(h / step) + 2;
    return { nx, step, v: Array.from({ length: nx * ny }, () => r.next()) };
  });
  const s = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let sum = 0;
      layers.forEach(({ nx, step, v }, k) => {
        const [fx, fy] = [x / step, y / step];
        const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
        const at = (a: number, b: number) => v[(a % nx) + b * nx] ?? 0;
        const [u, t] = [s(fx - ix), s(fy - iy)];
        const top = at(ix, iy) * (1 - u) + at(ix + 1, iy) * u;
        const low = at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u;
        sum += (top * (1 - t) + low * t) * [0.5, 0.3, 0.2][k]!;
      });
      let v = Math.min(0.999, Math.max(0, (sum - 0.24) * 1.9));
      if (o.pattern === 'weave') v = (v * 5) % 1;
      const f = v * (cs.length - 1);
      const [a, b] = [cs[Math.floor(f)]!, cs[Math.min(cs.length - 1, Math.floor(f) + 1)]!];
      /* 太平滑的地方眼睛抓不到，加一點顆粒 */
      const g = (r.next() - 0.5) * 46;
      const t = f - Math.floor(f);
      put(
        y * w + x,
        [0, 1, 2].map((c) =>
          Math.min(255, Math.max(0, a[c]! + (b[c]! - a[c]!) * t + g)),
        ) as unknown as Rgb,
      );
    }
  return out;
}

/** 一列：每個像素要和右邊哪一個同色（沒有就是自己） */
export function linkRow(depth: Float32Array, start: number, o: StereoOptions): Int32Array {
  const w = o.width;
  const same = Int32Array.from({ length: w }, (_, i) => i);
  /* 鬥雞眼看時遠近相反 */
  const at = (x: number) => {
    const z = depth[start + x] ?? 0;
    return o.cross ? 1 - z : z;
  };
  const flat = { ...o, cross: false };
  const slope = 2 / Math.max(1, o.period * 0.34 * o.strength);
  for (let x = 0; x < w; x++) {
    const z = at(x);
    const s = separation(flat, z);
    let left = x - (s >> 1);
    let right = left + s;
    if (left < 0 || right >= w) continue;
    /* 被前面的東西擋住、只有一隻眼睛看得到的點不連 */
    let seen = true;
    for (let t = 1; seen; t++) {
      const zt = z + t * slope;
      if (zt >= 1 || x - t < 0 || x + t >= w) break;
      if (at(x - t) > zt || at(x + t) > zt) seen = false;
    }
    if (!seen) continue;
    for (let l = same[left]!; l !== left && l !== right; l = same[left]!) {
      if (l > right) {
        same[left] = right;
        left = right;
        right = l;
      } else left = l;
    }
    same[left] = right;
  }
  return same;
}

/** depth：0（底）～1（最前面），width × height */
export function stereogram(depth: Float32Array, o: StereoOptions): Uint8ClampedArray<ArrayBuffer> {
  const { width: w, height: h, period } = o;
  const t = tile(o);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const same = linkRow(depth, y * w, o);
    for (let x = w - 1; x >= 0; x--) {
      const i = (y * w + x) * 4;
      const from = same[x]!;
      if (from === x) {
        const k = (y * period + (x % period)) * 3;
        out[i] = t[k]!;
        out[i + 1] = t[k + 1]!;
        out[i + 2] = t[k + 2]!;
      } else {
        const k = (y * w + from) * 4;
        out[i] = out[k]!;
        out[i + 1] = out[k + 1]!;
        out[i + 2] = out[k + 2]!;
      }
      out[i + 3] = 255;
    }
  }
  return out;
}
