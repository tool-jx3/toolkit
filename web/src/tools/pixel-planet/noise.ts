/** 雜訊：立體的（貼在球上，沒有接縫與兩極的擠壓）與左右、上下都接得起來的平面。同一個種子永遠一樣 */
export const hash = (x: number, y: number, z: number, seed: number): number => {
  let h =
    Math.imul(x, 374761393) ^
    Math.imul(y, 668265263) ^
    Math.imul(z, 1274126177) ^
    Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 15), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const ease = (t: number) => t * t * (3 - 2 * t);
export function noise3(x: number, y: number, z: number, seed: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const row = (b: number, c: number) => {
    const a = hash(i, b, c, seed);
    return a + (hash(i + 1, b, c, seed) - a) * u;
  };
  const a = row(j, k);
  const front = a + (row(j + 1, k) - a) * v;
  const c = row(j, k + 1);
  const rear = c + (row(j + 1, k + 1) - c) * v;
  return front + (rear - front) * w;
}
/** 疊好幾層，平均約 0.5 */
export function fbm3(x: number, y: number, z: number, seed: number, layers: number): number {
  let [sum, amp, total] = [0, 0.5, 0];
  for (let i = 0; i < layers; i++) {
    const s = 2 ** i;
    sum += noise3(x * s, y * s, z * s, seed + i * 17) * amp;
    total += amp;
    amp *= 0.5;
  }
  return sum / total;
}
const wrap = (v: number, n: number) => ((v % n) + n) % n;
/** 每 px 格、py 格重複一次的平面雜訊 */
export function tile2(
  x: number,
  y: number,
  px: number,
  py: number,
  seed: number,
  layers = 1,
): number {
  let [sum, amp, total] = [0, 0.5, 0];
  for (let n = 0; n < layers; n++) {
    const s = 2 ** n;
    const [a, b, w, h] = [x * s, y * s, px * s, py * s];
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const [u, v] = [ease(a - i), ease(b - j)];
    const at = (p: number, q: number) => hash(wrap(p, w), wrap(q, h), 7, seed + n * 31);
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
    const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
    sum += (top + (low - top) * v) * amp;
    total += amp;
    amp *= 0.5;
  }
  return sum / total;
}
/** 到最近一個點的距離（立體的格子，做恆星表面的米粒與龜裂） */
export function cells3(x: number, y: number, z: number, seed: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let best = 9;
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (let c = -1; c <= 1; c++) {
        const [p, q, r] = [i + a, j + b, k + c];
        const dx = p + hash(p, q, r, seed) - x;
        const dy = q + hash(p, q, r, seed + 1) - y;
        const dz = r + hash(p, q, r, seed + 2) - z;
        best = Math.min(best, dx * dx + dy * dy + dz * dz);
      }
  return Math.sqrt(best);
}
