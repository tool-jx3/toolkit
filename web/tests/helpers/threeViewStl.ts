/** 三視錯視立體的 STL 檢查：另外寫的讀檔與檢查，不用工具自己的程式（照切片軟體的看法：同一個座標就是同一個點）。 */

type P = [number, number, number];

export interface StlReport {
  triangles: number;
  /** 不是「剛好兩個面、方向相反」的邊有幾條 */
  badEdges: number;
  /** 記的法線和三角形的方向不一致的 */
  badNormals: number;
  /** 沒有面積的三角形 */
  flat: number;
  /** 幾個殼（共用頂點就算同一個） */
  shells: number;
  /** 有向體積（mm³；朝外時是正的） */
  volume: number;
  min: P;
  max: P;
}

const minus = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P, b: P): P => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function inspectStl(bytes: Uint8Array): StlReport {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const triangles = view.getUint32(80, true);
  if (bytes.byteLength !== 84 + triangles * 50) throw new Error('STL 的長度不對');
  const at = (t: number, k: number): P => {
    const o = 84 + t * 50 + k * 12;
    return [view.getFloat32(o, true), view.getFloat32(o + 4, true), view.getFloat32(o + 8, true)];
  };
  const ids = new Map<string, number>();
  const root: number[] = [];
  const find = (i: number): number => {
    let r = i;
    while (root[r] !== r) {
      root[r] = root[root[r]];
      r = root[r];
    }
    return r;
  };
  const idOf = (p: P) => {
    const key = p.join();
    let id = ids.get(key);
    if (id === undefined) {
      id = root.length;
      root.push(id);
      ids.set(key, id);
    }
    return id;
  };
  /* 每條邊：順著走幾次、反著走幾次 */
  const edges = new Map<number, [number, number]>();
  const out: StlReport = {
    triangles,
    badEdges: 0,
    badNormals: 0,
    flat: 0,
    shells: 0,
    volume: 0,
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  for (let t = 0; t < triangles; t++) {
    const v = [at(t, 1), at(t, 2), at(t, 3)];
    const n = cross(minus(v[1], v[0]), minus(v[2], v[0]));
    const len = Math.hypot(...n);
    if (len < 1e-10) out.flat++;
    else if (dot(n, at(t, 0)) / len < 0.99) out.badNormals++;
    out.volume += dot(v[0], cross(v[1], v[2])) / 6;
    const id = v.map(idOf);
    for (let k = 0; k < 3; k++) {
      const [a, b] = [id[k], id[(k + 1) % 3]];
      root[find(a)] = find(b);
      const key = Math.min(a, b) * 16_777_216 + Math.max(a, b);
      const e = edges.get(key) ?? [0, 0];
      e[a < b ? 0 : 1]++;
      edges.set(key, e);
    }
    for (const p of v)
      for (let k = 0; k < 3; k++) {
        out.min[k] = Math.min(out.min[k], p[k]);
        out.max[k] = Math.max(out.max[k], p[k]);
      }
  }
  for (const [a, b] of edges.values()) if (a !== 1 || b !== 1) out.badEdges++;
  out.shells = new Set(root.map((_, i) => find(i))).size;
  return out;
}
