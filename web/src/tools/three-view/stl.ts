/**
 * 二進位 STL（規格 3.12）：單位 mm、z 往上、底部在 z＝0、左右前後置中，最長的一邊（含底座）是 longestMm。
 * 頂點照整數的位置換算，同一點逐位元相同，表面是封閉的。
 */
import { solidBox } from './box';
import type { Surface } from './surface';

export function solidStl(surface: Surface, longestMm: number): Uint8Array<ArrayBuffer> {
  const { position, index, unit } = surface;
  const triangles = index.length / 3;
  const bytes = new Uint8Array(84 + triangles * 50);
  const out = new DataView(bytes.buffer);
  for (const [i, c] of [...'three-view (mm, Z up)'].entries()) bytes[i] = c.charCodeAt(0);
  out.setUint32(80, triangles, true);
  const { min, size } = solidBox(surface);
  const mm = longestMm / Math.max(...size, 1e-9);
  const zero = [min[0] + size[0] / 2, min[1] + size[1] / 2, min[2]];
  const point = (v: number) =>
    zero.map((o, k) => (position[v * 3 + k] / unit - o) * mm) as [number, number, number];
  for (let t = 0; t < triangles; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => point(index[t * 3 + k]));
    const u = b.map((v, k) => v - a[k]);
    const w = c.map((v, k) => v - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    const at = 84 + t * 50;
    [...n.map((v) => v / len), ...a, ...b, ...c].forEach((v, k) => {
      out.setFloat32(at + k * 4, v, true);
    });
  }
  return bytes;
}
