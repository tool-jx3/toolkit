/** 登場與退場共用的遮罩：照雜訊的先後露出來、照畫出來的形狀留下、沿一個方向擦出來 */
import { makeCanvas } from '@/core/image';
import type { PopShape } from '@/core/popfx';
import { fbm2, hashUnit } from '@/core/timeline';
import { type Ctx, ctxOf, inside, keep, type Layer, type Pool } from './canvas';
import { clamp01, lerp } from './rules';

export interface EntryEnv {
  pool: Pool;
  u: number;
  pad: number;
  seed: number;
  /** 沒套曲線的進度 */
  raw: number;
  /** 有顏色、圖案可以選的才用得到 */
  color: string;
  motif: PopShape;
}
export type Op = (layer: Layer, k: number, e: EntryEnv) => void;

/* ---------- 雜訊的先後順序 ---------- */

export const N = 160;
export type Field = 'cloud' | 'sand' | 'ink';
const fields = new Map<string, Float32Array>();
/** 每一格輪到第幾個（0～1，平均分布）：k 走到一半剛好一半的面積 */
export function orderOf(kind: Field, seed: number, ratio = 1, n = N): Float32Array {
  /* 圖不是正方形時，花紋照比例取樣，才不會被拉扁 */
  const shape = Math.round(Math.log2(Math.min(8, Math.max(1 / 8, ratio))) * 4) / 4;
  const [ax, ay] = [2 ** Math.max(0, shape), 2 ** Math.max(0, -shape)];
  const key = `${kind}:${seed}:${shape}:${n}`;
  const hit = fields.get(key);
  if (hit) return hit;
  const v = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [a, b] = [x / n, y / n];
      const cloud = fbm2(seed, a * 6 * ax, b * 6 * ay, { octaves: 4 });
      v[y * n + x] =
        kind === 'cloud'
          ? cloud
          : kind === 'sand'
            ? a * 1.2 + (1 - b) * 0.35 + cloud * 0.5 + hashUnit(seed, x, y) * 0.35
            : Math.hypot((a - 0.5) * ax, (b - 0.5) * ay) * 1.3 + cloud * 0.75;
    }
  const rank = Array.from(v.keys()).sort((i, j) => v[i]! - v[j]!);
  const out = new Float32Array(n * n);
  for (const [i, at] of rank.entries()) out[at] = (i + 0.5) / rank.length;
  if (fields.size > 12) fields.clear();
  fields.set(key, out);
  return out;
}
let small: { mask: Layer; edge: Layer } | null = null;
/** 走到 k 時露出來的範圍；edge 是正在變化的那一圈 */
export function reveal(
  kind: Field,
  layer: Layer,
  seed: number,
  k: number,
  soft: number,
  wide: number,
) {
  small ??= { mask: makeCanvas(N, N), edge: makeCanvas(N, N) };
  const order = orderOf(kind, seed, layer.width / layer.height);
  const m = ctxOf(small.mask);
  const g = ctxOf(small.edge);
  const a = m.createImageData(N, N);
  const b = g.createImageData(N, N);
  /* 兩頭各多走一點，k＝0 全空、k＝1 全滿 */
  const at = lerp(-soft, 1 + wide, k);
  for (let i = 0; i < order.length; i++) {
    const v = clamp01((at - order[i]!) / soft + 1);
    a.data[i * 4 + 3] = 255 * v;
    b.data[i * 4 + 3] = 255 * v * clamp01(1 - (at - order[i]!) / wide);
  }
  m.putImageData(a, 0, 0);
  g.putImageData(b, 0, 0);
  return small;
}
/** 把正在變化的那一圈塗上顏色 */
export function tintEdge(layer: Layer, pool: Pool, edge: Layer, color: string, a: number): void {
  inside(pool, 'fx', layer, 'source-over', a, (x, w, h) => {
    x.imageSmoothingQuality = 'high';
    x.drawImage(edge, 0, 0, w, h);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
  });
}

/* ---------- 遮罩 ---------- */

/** 用 paint 畫出來的形狀當遮罩 */
export function masked(
  layer: Layer,
  pool: Pool,
  paint: (x: Ctx, w: number, h: number) => void,
): void {
  const c = pool.get('mask', layer.width, layer.height);
  const x = ctxOf(c);
  x.fillStyle = '#000';
  paint(x, c.width, c.height);
  keep(layer, c);
}
/** 沿一個方向擦出來，邊緣柔一點。角度：0＝往右 */
export function wipe(layer: Layer, e: EntryEnv, k: number, deg: number): void {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  const [w, h] = [layer.width - e.pad * 1.6, layer.height - e.pad * 1.6];
  const half = (Math.abs(dx) * w + Math.abs(dy) * h) / 2;
  const soft = e.u * 0.07;
  const at = lerp(-half - soft, half + soft, k);
  masked(layer, e.pool, (x, W, H) => {
    const [cx, cy] = [W / 2, H / 2];
    const g = x.createLinearGradient(
      cx + dx * (at - soft),
      cy + dy * (at - soft),
      cx + dx * (at + soft),
      cy + dy * (at + soft),
    );
    g.addColorStop(0, '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  });
}
