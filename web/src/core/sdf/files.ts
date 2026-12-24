/** 網格 → 給 3D 列印與 3D 軟體的檔案。單位 mm、z 往上、底在 z＝0。 */
import type { Mesh } from './mesh';

/** 二進位 STL */
export function stlOf(m: Mesh, title: string): Uint8Array<ArrayBuffer> {
  const n = m.index.length / 3;
  const bytes = new Uint8Array(84 + n * 50);
  bytes.set(new TextEncoder().encode(title).subarray(0, 79));
  const out = new DataView(bytes.buffer);
  out.setUint32(80, n, true);
  let low = Number.POSITIVE_INFINITY;
  for (let i = 1; i < m.position.length; i += 3) low = Math.min(low, m.position[i] as number);
  const v = new Float64Array(9);
  let at = 84;
  for (let t = 0; t < n; t++) {
    for (let k = 0; k < 3; k++) {
      const i = (m.index[t * 3 + k] as number) * 3;
      v[k * 3] = m.position[i] as number;
      v[k * 3 + 1] = -(m.position[i + 2] as number);
      v[k * 3 + 2] = (m.position[i + 1] as number) - low;
    }
    const d = (a: number, b: number) => (v[a] as number) - (v[b] as number);
    const [ax, ay, az] = [d(3, 0), d(4, 1), d(5, 2)];
    const [bx, by, bz] = [d(6, 0), d(7, 1), d(8, 2)];
    const c = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx] as const;
    const l = Math.hypot(...c) || 1;
    c.forEach((x, k) => {
      out.setFloat32(at + k * 4, x / l, true);
    });
    v.forEach((x, k) => {
      out.setFloat32(at + 12 + k * 4, x, true);
    });
    at += 50;
  }
  return bytes;
}

/** 每一條邊是不是都剛好接著成對、方向相反的面（封閉、可以列印）；回傳沒接好的邊數 */
export function openEdges(m: Mesh): number {
  /* 同一條邊的兩端排在一起：從小的點那一頭看，記住接到誰、差幾次 */
  const n = m.position.length / 3;
  const head = new Int32Array(n).fill(-1);
  const next = new Int32Array(m.index.length);
  const far = new Int32Array(m.index.length);
  const sum = new Int32Array(m.index.length);
  let used = 0;
  for (let t = 0; t < m.index.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = m.index[t + k] as number;
      const b = m.index[t + ((k + 1) % 3)] as number;
      const [lo, hi, s] = a < b ? [a, b, 1] : [b, a, -1];
      let e = head[lo] as number;
      while (e >= 0 && far[e] !== hi) e = next[e] as number;
      if (e < 0) {
        e = used++;
        far[e] = hi;
        next[e] = head[lo] as number;
        head[lo] = e;
      }
      sum[e] = (sum[e] as number) + s;
    }
  return sum.reduce((v, s) => v + (s ? 1 : 0), 0);
}
