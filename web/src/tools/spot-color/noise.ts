/** 決定性的雜訊（座標以設計尺寸計，匯出放大時形狀不變） */

const hash = (x: number, y: number, seed: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const random2 = hash;

/** 平滑的格點雜訊，0～1 */
export function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}

/** 整張圖的雜訊：`cell` 是一團多大（px），`stretch` 沿著 `angle`（度）拉長幾倍＝筆刷的毛 */
export function noiseField(
  w: number,
  h: number,
  {
    cell,
    seed,
    stretch = 1,
    angle = 0,
  }: { cell: number; seed: number; stretch?: number; angle?: number },
): Float32Array {
  const out = new Float32Array(w * h);
  const a = (angle * Math.PI) / 180;
  const cos = Math.cos(a) / (cell * stretch);
  const sin = Math.sin(a) / (cell * stretch);
  const cos2 = Math.cos(a) / cell;
  const sin2 = Math.sin(a) / cell;
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++)
      out[i] = valueNoise(x * cos + y * sin, y * cos2 - x * sin2, seed);
  return out;
}
