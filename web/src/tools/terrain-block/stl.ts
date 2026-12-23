/** 二進位 STL：單位 mm、z 往上、底在 z＝0、置中。表面是封閉的（slab 的 solid）。 */
import { buildChunk, CHUNKS, type SlabInput } from './slab';

/** ratio：一層的厚度 ÷ 邊長 */
export function solidStl(input: SlabInput, mm: number, ratio: number): Uint8Array<ArrayBuffer> {
  const parts: Float32Array[] = [];
  let count = 0;
  let low = Infinity;
  for (let i = 0; i < CHUNKS * CHUNKS; i++) {
    const { position } = buildChunk(
      { ...input, solid: true },
      i % CHUNKS,
      Math.floor(i / CHUNKS),
    ).land;
    parts.push(position);
    count += position.length / 9;
    for (let k = 1; k < position.length; k += 3) low = Math.min(low, position[k]);
  }
  const bytes = new Uint8Array(84 + count * 50);
  bytes.set(new TextEncoder().encode('terrain-block (mm, Z up)'));
  const out = new DataView(bytes.buffer);
  out.setUint32(80, count, true);
  let at = 84;
  const v = new Float64Array(9);
  for (const p of parts)
    for (let t = 0; t < p.length; t += 9) {
      for (let k = 0; k < 3; k++) {
        v[k * 3] = (p[t + k * 3] - 0.5) * mm;
        v[k * 3 + 1] = (0.5 - p[t + k * 3 + 2]) * mm;
        v[k * 3 + 2] = (p[t + k * 3 + 1] - low) * ratio * mm;
      }
      const [ax, ay, az] = [v[3] - v[0], v[4] - v[1], v[5] - v[2]];
      const [bx, by, bz] = [v[6] - v[0], v[7] - v[1], v[8] - v[2]];
      const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      const len = Math.hypot(n[0], n[1], n[2]) || 1;
      for (let k = 0; k < 3; k++) out.setFloat32(at + k * 4, n[k] / len, true);
      for (let k = 0; k < 9; k++) out.setFloat32(at + 12 + k * 4, v[k], true);
      at += 50;
    }
  return bytes;
}
