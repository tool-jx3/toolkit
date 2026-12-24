/** 畫的時候把布切細一次再磨圓（Loop 細分），格子大小的稜角就看不到了。純計算。 */

export interface Finer {
  /** 細的有幾個點、三角形 */
  count: number;
  tris: Uint32Array;
  /** 把粗的值（每點 size 個數）換成細的 */
  spread: (from: Float32Array, out: Float32Array, size: number) => void;
}

export function finer(n: number, tris: ArrayLike<number>): Finer {
  const ends: number[] = [];
  const wing: number[] = [];
  const ids = new Map<number, number>();
  const edge = (a: number, b: number, c: number): number => {
    const key = a < b ? a * n + b : b * n + a;
    let e = ids.get(key);
    if (e === undefined) {
      e = ends.length / 2;
      ids.set(key, e);
      ends.push(a, b);
      wing.push(c, -1);
    } else wing[e * 2 + 1] = c;
    return e;
  };
  const out: number[] = [];
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t]!, tris[t + 1]!, tris[t + 2]!];
    const ab = n + edge(a, b, c);
    const bc = n + edge(b, c, a);
    const ca = n + edge(c, a, b);
    out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const many = ends.length / 2;
  /* 邊緣的點只看邊緣的鄰居，下襬才不會縮進去 */
  const rim = new Uint8Array(n);
  for (let e = 0; e < many; e++)
    if (wing[e * 2 + 1]! < 0) rim[ends[e * 2]!] = rim[ends[e * 2 + 1]!] = 1;
  const start = new Uint32Array(n + 1);
  const counts = (e: number, i: number) => !rim[i] || wing[e * 2 + 1]! < 0;
  for (let e = 0; e < many; e++)
    for (const i of [ends[e * 2]!, ends[e * 2 + 1]!]) if (counts(e, i)) start[i + 1]!++;
  for (let i = 0; i < n; i++) start[i + 1]! += start[i]!;
  const fill = start.slice();
  const ring = new Uint32Array(start[n]!);
  for (let e = 0; e < many; e++) {
    const [a, b] = [ends[e * 2]!, ends[e * 2 + 1]!];
    if (counts(e, a)) ring[fill[a]!++] = b;
    if (counts(e, b)) ring[fill[b]!++] = a;
  }
  const E = new Uint32Array(ends);
  const W = new Int32Array(wing);
  return {
    count: n + many,
    tris: new Uint32Array(out),
    spread(from, to, size) {
      for (let i = 0; i < n; i++) {
        const a = start[i]!;
        const b = start[i + 1]!;
        const k = b - a;
        const w = k === 0 ? 0 : rim[i] ? 0.25 / k : k === 3 ? 3 / 16 : 3 / (8 * k);
        for (let c = 0; c < size; c++) {
          let sum = 0;
          for (let e = a; e < b; e++) sum += from[ring[e]! * size + c]!;
          to[i * size + c] = from[i * size + c]! * (1 - w * k) + sum * w;
        }
      }
      for (let e = 0; e < many; e++) {
        const a = E[e * 2]! * size;
        const b = E[e * 2 + 1]! * size;
        const p = W[e * 2]! * size;
        const q = W[e * 2 + 1]! * size;
        const o = (n + e) * size;
        for (let c = 0; c < size; c++)
          to[o + c] =
            q < 0
              ? (from[a + c]! + from[b + c]!) * 0.5
              : (from[a + c]! + from[b + c]!) * 0.375 + (from[p + c]! + from[q + c]!) * 0.125;
      }
    },
  };
}
