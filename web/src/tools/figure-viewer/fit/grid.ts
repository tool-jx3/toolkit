/**
 * 把模型切成小方格（規格 3.10）：從外面灌水，灌不到的就是身體裡面。純計算，在 Worker 裡跑。
 * 破洞、一片一片疊起來的模型也能用：表面自己算實心，漏水的地方只剩外殼。
 */

export interface Shape {
  /** 公尺、腳底 y＝0、臉朝 +z；全部的網格接在一起 */
  position: Float32Array;
  index: Uint32Array;
}
export interface Grid {
  /** 一格多大（公尺） */
  cell: number;
  /** 第 0 格的角落 */
  origin: readonly [number, number, number];
  size: readonly [number, number, number];
  /** 1＝身體 */
  solid: Uint8Array;
}
export type P3 = [number, number, number];

const EMPTY = 0;
const SURFACE = 1;
const OUTSIDE = 2;

/** 高度分成幾格 */
export const ROWS = 128;

export function makeGrid({ position, index }: Shape, rows = ROWS): Grid {
  const low: P3 = [Infinity, Infinity, Infinity];
  const high: P3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < position.length; i++) {
    const v = position[i]!;
    const k = i % 3;
    if (v < low[k]!) low[k] = v;
    if (v > high[k]!) high[k] = v;
  }
  /* 很寬的東西（翅膀、大裙子）不要讓格子多到記憶體放不下 */
  const cell = Math.max(
    (high[1] - low[1]) / rows,
    (high[0] - low[0]) / (rows * 2.5),
    (high[2] - low[2]) / (rows * 2),
    1e-4,
  );
  const pad = 3;
  const origin: P3 = [low[0] - pad * cell, low[1] - pad * cell, low[2] - pad * cell];
  const size = [0, 1, 2].map(
    (k) => Math.ceil((high[k]! - low[k]!) / cell) + pad * 2 + 1,
  ) as unknown as P3;
  const [nx, ny, nz] = size;
  const state = new Uint8Array(nx * ny * nz);
  const mark = (x: number, y: number, z: number) => {
    const i = Math.floor((x - origin[0]) / cell);
    const j = Math.floor((y - origin[1]) / cell);
    const k = Math.floor((z - origin[2]) / cell);
    state[i + nx * (j + ny * k)] = SURFACE;
  };
  for (let t = 0; t + 2 < index.length; t += 3) {
    const [a, b, c] = [index[t]! * 3, index[t + 1]! * 3, index[t + 2]! * 3];
    const [ax, ay, az] = [position[a]!, position[a + 1]!, position[a + 2]!];
    const [ux, uy, uz] = [position[b]! - ax, position[b + 1]! - ay, position[b + 2]! - az];
    const [vx, vy, vz] = [position[c]! - ax, position[c + 1]! - ay, position[c + 2]! - az];
    const longest = Math.max(
      Math.hypot(ux, uy, uz),
      Math.hypot(vx, vy, vz),
      Math.hypot(ux - vx, uy - vy, uz - vz),
    );
    if (!Number.isFinite(longest)) continue;
    const n = Math.max(1, Math.ceil(longest / (cell * 0.6)));
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const [s, r] = [i / n, j / n];
        mark(ax + ux * s + vx * r, ay + uy * s + vy * r, az + uz * s + vz * r);
      }
  }
  /* 從角落灌水 */
  const queue = new Int32Array(state.length);
  let tail = 1;
  state[0] = OUTSIDE;
  const steps = [1, -1, nx, -nx, nx * ny, -nx * ny];
  for (let head = 0; head < tail; head++) {
    const at = queue[head]!;
    const x = at % nx;
    const y = Math.floor(at / nx) % ny;
    const z = Math.floor(at / (nx * ny));
    for (let s = 0; s < 6; s++) {
      if (s === 0 && x === nx - 1) continue;
      if (s === 1 && x === 0) continue;
      if (s === 2 && y === ny - 1) continue;
      if (s === 3 && y === 0) continue;
      if (s === 4 && z === nz - 1) continue;
      if (s === 5 && z === 0) continue;
      const next = at + steps[s]!;
      if (state[next] !== EMPTY) continue;
      state[next] = OUTSIDE;
      queue[tail++] = next;
    }
  }
  for (let i = 0; i < state.length; i++) state[i] = state[i] === OUTSIDE ? 0 : 1;
  return { cell, origin, size, solid: state };
}

export const cellOf = (g: Grid, [x, y, z]: Readonly<P3>): P3 => [
  Math.floor((x - g.origin[0]) / g.cell),
  Math.floor((y - g.origin[1]) / g.cell),
  Math.floor((z - g.origin[2]) / g.cell),
];
export const inGrid = (g: Grid, x: number, y: number, z: number): boolean =>
  x >= 0 && y >= 0 && z >= 0 && x < g.size[0] && y < g.size[1] && z < g.size[2];
export const placeOf = (g: Grid, x: number, y: number, z: number): P3 => [
  g.origin[0] + (x + 0.5) * g.cell,
  g.origin[1] + (y + 0.5) * g.cell,
  g.origin[2] + (z + 0.5) * g.cell,
];
export const isSolid = (g: Grid, x: number, y: number, z: number): boolean =>
  inGrid(g, x, y, z) && g.solid[x + g.size[0] * (y + g.size[1] * z)] === 1;

/** 從正面看過去，這一點的身體前後的正中間；沒有身體就照原本的 */
export function middleAt(g: Grid, x: number, y: number, z: number, reach: number): number {
  const [i, j] = cellOf(g, [x, y, z]);
  let low = Infinity;
  let high = -Infinity;
  for (let k = 0; k < g.size[2]; k++) {
    if (!isSolid(g, i, j, k)) continue;
    const at = placeOf(g, i, j, k)[2];
    if (Math.abs(at - z) > reach) continue;
    low = Math.min(low, at);
    high = Math.max(high, at);
  }
  return low <= high ? (low + high) / 2 : z;
}

/** 往旁邊走的 26 個方向：格子、距離 */
export const AROUND: readonly (readonly [number, number, number, number])[] = (() => {
  const out: [number, number, number, number][] = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) if (x || y || z) out.push([x, y, z, Math.hypot(x, y, z)]);
  return out;
})();
