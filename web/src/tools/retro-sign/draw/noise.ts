/**
 * 材質用的雜訊：一張可以接續的 1024 × 1024 雜訊圖（梯度雜訊疊 7 層，換算成大致平均分布的 0～1），開頁第一次用到時算一次。
 * 之後的鏽斑、木紋、污漬都從這張圖取樣：換種子＝換取樣的位置，座標一律是招牌的單位（不是像素），
 * 所以同樣的設定與種子一定得到同樣的圖案，倍率只改解析度、不會移動位置。
 */
import { hashUnit } from '@/core/timeline';

export const TILE = 1024;
const MASK = TILE - 1;

let tile: Float32Array | null = null;

/** 平均分布：常態分布的累積函數（近似） */
function spread(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const p =
    0.39894228 *
    Math.exp((-z * z) / 2) *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - p : p;
}

function build(): Float32Array {
  const out = new Float32Array(TILE * TILE);
  let amp = 1;
  for (let o = 0; o < 7; o++) {
    const cells = 8 << o;
    const step = cells / TILE;
    const gx = new Float32Array(cells * cells);
    const gy = new Float32Array(cells * cells);
    for (let i = 0; i < gx.length; i++) {
      const a = hashUnit(i, o, 71) * Math.PI * 2;
      gx[i] = Math.cos(a);
      gy[i] = Math.sin(a);
    }
    for (let y = 0; y < TILE; y++) {
      const v = (y + 0.5) * step;
      const iy = Math.floor(v);
      const fy = v - iy;
      const wy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const r0 = (iy % cells) * cells;
      const r1 = ((iy + 1) % cells) * cells;
      const row = y * TILE;
      for (let x = 0; x < TILE; x++) {
        const u = (x + 0.5) * step;
        const ix = Math.floor(u);
        const fx = u - ix;
        const wx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
        const c0 = ix % cells;
        const c1 = (ix + 1) % cells;
        const a = gx[r0 + c0] * fx + gy[r0 + c0] * fy;
        const b = gx[r0 + c1] * (fx - 1) + gy[r0 + c1] * fy;
        const c = gx[r1 + c0] * fx + gy[r1 + c0] * (fy - 1);
        const d = gx[r1 + c1] * (fx - 1) + gy[r1 + c1] * (fy - 1);
        const top = a + (b - a) * wx;
        out[row + x] += amp * (top + (c + (d - c) * wx - top) * wy);
      }
    }
    amp *= 0.56;
  }
  let sum = 0;
  let sq = 0;
  for (const n of out) {
    sum += n;
    sq += n * n;
  }
  const mean = sum / out.length;
  const dev = Math.sqrt(sq / out.length - mean * mean) || 1;
  for (let i = 0; i < out.length; i++) out[i] = spread((out[i] - mean) / dev);
  return out;
}

const data = (): Float32Array => {
  tile ??= build();
  return tile;
};

/** 一列的取樣：n 個值寫進 out，從 (u, v) 開始、每格走 (du, dv)（雜訊圖的座標，超出就接續） */
export function noiseRow(
  out: Float32Array,
  n: number,
  u: number,
  v: number,
  du: number,
  dv = 0,
): void {
  const t = data();
  for (let i = 0; i < n; i++) {
    const x = u + du * i;
    const y = v + dv * i;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const x0 = ix & MASK;
    const x1 = (ix + 1) & MASK;
    const r0 = (iy & MASK) << 10;
    const r1 = ((iy + 1) & MASK) << 10;
    const a = t[r0 + x0] + (t[r0 + x1] - t[r0 + x0]) * fx;
    const b = t[r1 + x0] + (t[r1 + x1] - t[r1 + x0]) * fx;
    out[i] = a + (b - a) * fy;
  }
}

export function noiseAt(u: number, v: number): number {
  const one = new Float32Array(1);
  noiseRow(one, 1, u, v, 0);
  return one[0];
}

/** 一組雜訊的設定：size＝最大的團塊大約幾個單位；sx、sy＝往那個方向拉長幾倍 */
export interface Grain {
  size: number;
  sx?: number;
  sy?: number;
}

/**
 * 依種子取一組雜訊：回傳「填一列」的函式。x0、y 是單位座標，step 是每個像素幾單位。
 * 不同的 id 取雜訊圖上不同的位置（也可能轉 90°），彼此看不出關係。
 */
export function grain(seed: number, id: number, { size, sx = 1, sy = 1 }: Grain) {
  const ou = hashUnit(seed, id, 11) * TILE;
  const ov = hashUnit(seed, id, 12) * TILE;
  const turn = hashUnit(seed, id, 13) < 0.5;
  /* 雜訊圖最低一層的團塊約 128 格 */
  const s = 128 / size;
  return (out: Float32Array, n: number, x0: number, y: number, step: number): void => {
    const u = (x0 * s) / sx;
    const v = (y * s) / sy;
    const d = (step * s) / sx;
    if (turn) noiseRow(out, n, ou + v, ov + u, 0, d);
    else noiseRow(out, n, ou + u, ov + v, d, 0);
  };
}

/** 種子的亂數：同一個 id 每次一樣 */
export const rand = (seed: number, id: number, n = 0): number => hashUnit(seed, id, n);
