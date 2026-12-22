/** 二進位 STL（規格 3.12）：單位 mm、z 往上、底部在 z＝0、左右前後置中。頂點照整數格點換算，同一點逐位元相同，表面是封閉的。 */
import type { Surface } from './surface';

export function solidStl(
  surface: Surface,
  dims: readonly [number, number, number],
  longestMm: number,
): Uint8Array<ArrayBuffer> {
  const { position, index, unit } = surface;
  const triangles = index.length / 3;
  const bytes = new Uint8Array(84 + triangles * 50);
  const out = new DataView(bytes.buffer);
  for (const [i, c] of [...'three-view (mm, Z up)'].entries()) bytes[i] = c.charCodeAt(0);
  out.setUint32(80, triangles, true);
  const mm = longestMm / (Math.max(...dims) * unit);
  const mid = [(dims[0] * unit) / 2, (dims[1] * unit) / 2, 0];
  const point = (v: number): [number, number, number] => [
    (position[v * 3] - mid[0]) * mm,
    (position[v * 3 + 1] - mid[1]) * mm,
    (position[v * 3 + 2] - mid[2]) * mm,
  ];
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
