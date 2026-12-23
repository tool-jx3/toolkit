/**
 * 會流動的表面：每種花紋先算成一張上下左右都接得起來的灰階圖，再照形狀貼上去（球面、平面、放射、漩渦），
 * 每一格只移動取樣的位置、查顏色表，所以很快，而且同樣的時間一定畫出同樣的圖。
 */
import { parseColor } from '@/core/color';
import { hashUnit } from '@/core/timeline/random';
import type { SurfaceId } from '../model';
import { type Layer, layer, TAU, type Tint } from './base';

const N = 384;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** 週期雜訊：x、y 各在 px、py 格之後接回來 */
function noise(x: number, y: number, px: number, py: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const at = (i: number, j: number) => hashUnit(((i % px) + px) % px, ((j % py) + py) % py, seed);
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
  const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
  return top + (low - top) * fy;
}
function fbm(u: number, v: number, px: number, py: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    const m = 1 << o;
    sum += amp * noise(u * px * m, v * py * m, px * m, py * m, seed + o * 17);
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}
const wave = (x: number) => 0.5 + 0.5 * Math.sin(x * TAU);
/** 雜訊集中在 0.5 附近，拉開一點 */
const spread = (x: number, k = 1.9) => Math.min(1, Math.max(0, 0.5 + (x - 0.5) * k));

type Field = (u: number, v: number, seed: number) => number;
const FIELDS: Record<SurfaceId, Field> = {
  bands: (u, v, s) => {
    const bend = fbm(u, v, 3, 3, s, 3);
    const band = wave(v * 3 + bend * 1.5);
    const streak = spread(fbm(u + bend * 0.12, v + bend * 0.1, 2, 18, s + 5, 3));
    return 0.62 * band + 0.38 * streak;
  },
  marble: (u, v, s) => {
    const w = fbm(u, v, 3, 3, s, 5);
    return 1 - Math.abs(Math.sin((u + v + w * 1.8) * TAU)) ** 0.55;
  },
  smoke: (u, v, s) => {
    const a = fbm(u, v, 3, 3, s, 3);
    const b = fbm(u, v, 3, 3, s + 9, 3);
    return spread(fbm(u + a * 0.34, v + b * 0.34, 3, 3, s + 3, 5), 2.3);
  },
  aurora: (u, v, s) => {
    const w = fbm(u, v, 2, 2, s, 2);
    return spread(fbm(u + w * 0.2, v, 12, 2, s + 4, 3), 2.2) * (0.55 + 0.45 * wave(v + w));
  },
  ripple: (u, v, s) => 0.75 * wave(v * 6 + fbm(u, v, 6, 3, s, 2) * 0.6) + 0.25 * fbm(u, v, 5, 5, s),
  rays: (u, v, s) =>
    spread(0.75 * fbm(u, v * 0.25, 48, 4, s, 2) + 0.25 * fbm(u, v, 9, 4, s + 2), 2.1),
  dots: (u, v, s) => {
    const n = 26;
    const x = u * n;
    const y = v * n;
    const odd = Math.floor(y) % 2 ? 0.5 : 0;
    const fx = ((x + odd) % 1) - 0.5;
    const fy = (y % 1) - 0.5;
    const big = spread(fbm(u, v, 3, 3, s, 2), 2.2) * 0.62;
    return Math.min(1, Math.max(0, 0.5 + (Math.hypot(fx, fy) - big) * 5));
  },
  lines: (u, v, s) => {
    const w = fbm(u, v, 3, 3, s, 3);
    const y = (v * 30 + w * 5) % 1;
    const thick = 0.12 + spread(fbm(u, v, 4, 4, s + 6, 2), 2) * 0.7;
    return Math.min(1, Math.max(0, 0.5 + (Math.abs(y - 0.5) * 2 - thick) * 5));
  },
  stars: (u, v, s) => {
    const n = 34;
    const cx = Math.floor(u * n);
    const cy = Math.floor(v * n);
    const on = hashUnit(cx, cy, s + 40);
    const x = u * n - cx - 0.25 - 0.5 * hashUnit(cx, cy, s + 41);
    const y = v * n - cy - 0.25 - 0.5 * hashUnit(cx, cy, s + 42);
    const star = on > 0.7 ? Math.max(0, 1 - Math.hypot(x, y) / (0.1 + (on - 0.7) * 0.7)) : 0;
    return Math.min(1, 0.72 * spread(fbm(u, v, 3, 3, s, 5), 1.7) + star * 1.2);
  },
  plain: (u, v, s) => 0.62 + 0.22 * (fbm(u, v, 2, 2, s, 2) - 0.5),
};

const tiles = new Map<string, Uint8Array>();
export function tile(id: SurfaceId, seed: number): Uint8Array {
  const key = `${id}:${seed}`;
  const old = tiles.get(key);
  if (old) return old;
  const out = new Uint8Array(N * N);
  const f = FIELDS[id];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) out[y * N + x] = Math.round(f(x / N, y / N, seed) * 255);
  /* 換一種排法會一直產生新的，只留最近幾張 */
  if (tiles.size > 11) tiles.delete(tiles.keys().next().value as string);
  tiles.set(key, out);
  return out;
}

export type Mapping = 'sphere' | 'flat' | 'polar' | 'spiral';
interface Grid {
  u: Float32Array;
  v: Float32Array;
  /** 0（中間）～15（最邊緣） */
  rim: Uint8Array;
}
const grids = new Map<string, Grid>();
function grid(S: number, map: Mapping, reach: number): Grid {
  const key = `${S}:${map}:${reach}`;
  const old = grids.get(key);
  if (old) return old;
  const u = new Float32Array(S * S);
  const v = new Float32Array(S * S);
  const rim = new Uint8Array(S * S);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      /* reach：畫到半徑的幾倍（花瓣、齒輪會超出圓） */
      const x = ((i + 0.5) / S - 0.5) * 2 * reach;
      const y = ((j + 0.5) / S - 0.5) * 2 * reach;
      const r = Math.hypot(x, y);
      const n = j * S + i;
      if (map === 'sphere') {
        const q = Math.min(r, 0.995);
        const z = Math.sqrt(1 - q * q);
        const f = r > q ? q / r : 1;
        u[n] = 0.5 + Math.atan2(x * f, z) / TAU;
        v[n] = 0.5 + Math.asin(y * f) / Math.PI / 1.6;
      } else if (map === 'flat') {
        u[n] = 0.5 + x * 0.26;
        v[n] = 0.5 + y * 0.26;
      } else {
        const a = Math.atan2(y, x) / TAU + 0.5;
        u[n] = map === 'spiral' ? a + 0.42 * Math.log(r + 0.06) : a;
        v[n] = map === 'spiral' ? Math.log(r + 0.08) * 0.42 + 2 : r * 0.5;
      }
      rim[n] = Math.min(15, Math.max(0, Math.round((r / Math.min(1, reach)) ** 7 * 15)));
    }
  const out = { u, v, rim };
  if (grids.size > 7) grids.delete(grids.keys().next().value as string);
  grids.set(key, out);
  return out;
}

/** 顏色表：16 段邊緣 × 256 階 */
const tables = new Map<string, Uint32Array>();
function table(t: Tint, steps: number, fill: number, rimLight: number): Uint32Array {
  const key = JSON.stringify([t.ramp, t.hi, steps, fill, rimLight]);
  const old = tables.get(key);
  if (old) return old;
  const stops = t.ramp.map(([at, hex]) => [at, parseColor(hex)!] as const);
  const hi = parseColor(t.hi)!;
  const out = new Uint32Array(16 * 256);
  for (let i = 0; i < 256; i++) {
    let x = i / 255;
    if (steps > 1) x = Math.min(steps - 1, Math.floor(x * steps)) / (steps - 1);
    let n = stops.findIndex(([at]) => at >= x);
    if (n < 1) n = n < 0 ? stops.length - 1 : 1;
    const [a0, p] = stops[n - 1]!;
    const [a1, q] = stops[n]!;
    const k = Math.min(1, Math.max(0, (x - a0) / (a1 - a0 || 1)));
    for (let m = 0; m < 16; m++) {
      const e = (m / 15) * rimLight;
      const c = (s: 'r' | 'g' | 'b') => {
        const v = p[s] + (q[s] - p[s]) * k;
        return Math.round(v + (hi[s] - v) * e * 0.6);
      };
      const A = Math.round(255 * (fill + (1 - fill) * (m / 15)));
      out[m * 256 + i] = ((A << 24) | (c('b') << 16) | (c('g') << 8) | c('r')) >>> 0;
    }
  }
  if (tables.size > 40) tables.delete(tables.keys().next().value as string);
  tables.set(key, out);
  return out;
}

export interface SurfaceOptions {
  surface: SurfaceId;
  seed: number;
  map: Mapping;
  /** 畫布涵蓋半徑的幾倍 */
  reach: number;
  /** 畫布邊長（像素） */
  size: number;
  tint: Tint;
  steps: number;
  /** 中間的不透明度、邊緣亮多少（0～1） */
  fill: number;
  rim: number;
  /** 花紋放大（1＝原本） */
  zoom: number;
  /** 往哪裡流了多少（0～1 一圈） */
  du: number;
  dv: number;
}
const MAX = 420;
let buffer: { S: number; data: ImageData; px: Uint32Array } | null = null;
/** 畫成一張方形的圖（中心對齊形狀的中心） */
export function surfaceLayer(o: SurfaceOptions): Layer {
  const S = Math.min(MAX, Math.max(24, Math.round(o.size)));
  const { canvas, ctx } = layer('surface', S, S);
  const map: Mapping =
    (o.surface === 'ripple' || o.surface === 'rays') && o.map !== 'spiral' ? 'polar' : o.map;
  const g = grid(S, map, o.reach);
  const src = tile(o.surface, o.seed);
  const lut = table(o.tint, o.steps, o.fill, o.rim);
  if (buffer?.S !== S) {
    const data = ctx.createImageData(S, S);
    buffer = { S, data, px: new Uint32Array(data.data.buffer) };
  }
  const { data, px } = buffer;
  /* 繞一圈的花紋放大要取整數，接縫才對得起來 */
  const zu = map === 'polar' || map === 'spiral' ? Math.max(1, Math.round(1 / o.zoom)) : 1 / o.zoom;
  const zv = 1 / o.zoom;
  const du = (o.du - Math.floor(o.du) + 8) * N;
  const dv = (o.dv - Math.floor(o.dv) + 8) * N;
  const n = S * S;
  for (let i = 0; i < n; i++) {
    const x = g.u[i]! * zu * N + du;
    const y = g.v[i]! * zv * N + dv;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const x0 = xi % N;
    const x1 = x0 + 1 === N ? 0 : x0 + 1;
    const y0 = (yi % N) * N;
    const y1 = y0 + N === N * N ? 0 : y0 + N;
    const p = src[y0 + x0]! + (src[y0 + x1]! - src[y0 + x0]!) * fx;
    const q = src[y1 + x0]! + (src[y1 + x1]! - src[y1 + x0]!) * fx;
    px[i] = lut[g.rim[i]! * 256 + ((p + (q - p) * fy) | 0)]!;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}
