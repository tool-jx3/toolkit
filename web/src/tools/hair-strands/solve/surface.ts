/**
 * 頭髮的表面：把讀進來的三角形整理成可以沿著走的網格。
 * 重合的點併成一個、去掉壞掉的面、太大的面切小、太密的先收簡單，再記下每一面的三個鄰居與每一片（連在一起的）是哪一片。
 * 座標一律 +y 往上。
 */

/** 讀進來的模型：每三個索引一個三角形；color 是每一點的顏色（0～1，sRGB） */
export interface RawMesh {
  pos: Float32Array;
  idx: Uint32Array;
  color?: Float32Array | null;
}

export interface Surface {
  /** 點 */
  vn: number;
  pos: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  /** 每一點分到的面積 */
  varea: Float32Array;
  /** 面 */
  fn: number;
  tri: Uint32Array;
  fnormal: Float32Array;
  farea: Float32Array;
  /** 第 f 面第 k 邊（k → k+1）的隔壁是哪一面、哪一邊：面 × 3 ＋ 邊；沒有＝ −1 */
  adj: Int32Array;
  /** 每一面屬於哪一片 */
  part: Int32Array;
  parts: number;
  /** 點的鄰居（CSR） */
  nbrAt: Uint32Array;
  nbr: Uint32Array;
  area: number;
  min: [number, number, number];
  max: [number, number, number];
}

const bounds = (pos: Float32Array) => {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const v = pos[i + k]!;
      if (v < min[k]!) min[k] = v;
      if (v > max[k]!) max[k] = v;
    }
  return { min, max };
};

/** 照格子併點：cell 很小時只併重合的點，大時就是收簡單 */
function weld(raw: RawMesh, cell: number): RawMesh {
  const { pos, idx, color } = raw;
  const { min, max } = bounds(pos);
  const nx = Math.floor((max[0] - min[0]) / cell) + 2;
  const ny = Math.floor((max[1] - min[1]) / cell) + 2;
  const at = new Map<number, number>();
  const n = pos.length / 3;
  const to = new Uint32Array(n);
  const sum: number[] = [];
  const col: number[] = [];
  const count: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.round((pos[i * 3]! - min[0]) / cell);
    const b = Math.round((pos[i * 3 + 1]! - min[1]) / cell);
    const c = Math.round((pos[i * 3 + 2]! - min[2]) / cell);
    const key = a + nx * (b + ny * c);
    let id = at.get(key);
    if (id === undefined) {
      id = count.length;
      at.set(key, id);
      count.push(0);
      sum.push(0, 0, 0);
      col.push(0, 0, 0);
    }
    to[i] = id;
    count[id]!++;
    for (let k = 0; k < 3; k++) {
      sum[id * 3 + k]! += pos[i * 3 + k]!;
      if (color) col[id * 3 + k]! += color[i * 3 + k]!;
    }
  }
  const outPos = new Float32Array(sum.length);
  const outCol = color ? new Float32Array(sum.length) : null;
  for (let i = 0; i < sum.length; i++) {
    const c = count[(i / 3) | 0]!;
    outPos[i] = sum[i]! / c;
    if (outCol) outCol[i] = col[i]! / c;
  }
  const keep: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = to[idx[i]!]!;
    const b = to[idx[i + 1]!]!;
    const c = to[idx[i + 2]!]!;
    if (a !== b && b !== c && a !== c) keep.push(a, b, c);
  }
  return { pos: outPos, idx: Uint32Array.from(keep), color: outCol };
}

/** 太長的邊從中間切開（一條邊兩邊的面都切，所以不會裂） */
function refine(raw: RawMesh, longest: number, most: number): RawMesh {
  let { idx } = raw;
  const pos = Array.from(raw.pos);
  const col = raw.color ? Array.from(raw.color) : null;
  for (let round = 0; round < 6 && idx.length / 3 < most; round++) {
    const mids = new Map<number, number>();
    const big = pos.length / 3 + idx.length;
    let cut = 0;
    const mid = (a: number, b: number): number => {
      const d = Math.hypot(
        pos[a * 3]! - pos[b * 3]!,
        pos[a * 3 + 1]! - pos[b * 3 + 1]!,
        pos[a * 3 + 2]! - pos[b * 3 + 2]!,
      );
      if (d <= longest) return -1;
      const key = Math.min(a, b) * big + Math.max(a, b);
      let m = mids.get(key);
      if (m === undefined) {
        m = pos.length / 3;
        mids.set(key, m);
        for (let k = 0; k < 3; k++) {
          pos.push((pos[a * 3 + k]! + pos[b * 3 + k]!) / 2);
          if (col) col.push((col[a * 3 + k]! + col[b * 3 + k]!) / 2);
        }
        cut++;
      }
      return m;
    };
    const out: number[] = [];
    for (let i = 0; i < idx.length; i += 3) {
      const v = [idx[i]!, idx[i + 1]!, idx[i + 2]!];
      const m = [mid(v[0]!, v[1]!), mid(v[1]!, v[2]!), mid(v[2]!, v[0]!)];
      const cuts = m.filter((x) => x >= 0).length;
      if (cuts === 0) out.push(v[0]!, v[1]!, v[2]!);
      else if (cuts === 3)
        out.push(
          v[0]!,
          m[0]!,
          m[2]!,
          m[0]!,
          v[1]!,
          m[1]!,
          m[2]!,
          m[1]!,
          v[2]!,
          m[0]!,
          m[1]!,
          m[2]!,
        );
      else {
        /* 轉到第一條切開的邊在前面 */
        let r = 0;
        if (cuts === 1) while (m[r]! < 0) r++;
        else while (m[(r + 2) % 3]! >= 0) r++;
        const [a, b, c] = [v[r]!, v[(r + 1) % 3]!, v[(r + 2) % 3]!];
        const p = m[r]!;
        if (cuts === 1) out.push(a, p, c, p, b, c);
        else {
          const q = m[(r + 1) % 3]!;
          out.push(p, b, q, a, p, q, a, q, c);
        }
      }
    }
    idx = Uint32Array.from(out);
    if (!cut) break;
  }
  return { pos: Float32Array.from(pos), idx, color: col ? Float32Array.from(col) : null };
}

export interface SurfaceOptions {
  /** 最多幾個三角形，超過就先收簡單 */
  most?: number;
  /** 邊最長是整個大小的幾分之幾 */
  edge?: number;
}

export function buildSurface(
  raw: RawMesh,
  { most = 160000, edge = 0.03 }: SurfaceOptions = {},
): Surface {
  const b0 = bounds(raw.pos);
  const size = Math.max(b0.max[0] - b0.min[0], b0.max[1] - b0.min[1], b0.max[2] - b0.min[2]) || 1;
  let m = weld(raw, size * 1e-5);
  for (let cell = size / 900; m.idx.length / 3 > most; cell *= 1.3) m = weld(m, cell);
  m = refine(m, size * edge, 60000);
  const { pos } = m;
  const vn = pos.length / 3;
  /* 重複的面、沒有面積的面不要 */
  const seen = new Set<string>();
  const keep: number[] = [];
  const fnormal: number[] = [];
  const farea: number[] = [];
  const tiny = size * size * 1e-12;
  let area = 0;
  for (let i = 0; i < m.idx.length; i += 3) {
    const [a, b, c] = [m.idx[i]!, m.idx[i + 1]!, m.idx[i + 2]!];
    const ux = pos[b * 3]! - pos[a * 3]!;
    const uy = pos[b * 3 + 1]! - pos[a * 3 + 1]!;
    const uz = pos[b * 3 + 2]! - pos[a * 3 + 2]!;
    const wx = pos[c * 3]! - pos[a * 3]!;
    const wy = pos[c * 3 + 1]! - pos[a * 3 + 1]!;
    const wz = pos[c * 3 + 2]! - pos[a * 3 + 2]!;
    const nx = uy * wz - uz * wy;
    const ny = uz * wx - ux * wz;
    const nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz);
    if (!(l > tiny)) continue;
    const lo = Math.min(a, b, c);
    const key = lo === a ? `${a},${b},${c}` : lo === b ? `${b},${c},${a}` : `${c},${a},${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    keep.push(a, b, c);
    fnormal.push(nx / l, ny / l, nz / l);
    farea.push(l / 2);
    area += l / 2;
  }
  const tri = Uint32Array.from(keep);
  const fn = tri.length / 3;
  /* 鄰居：同一條邊剛好兩面就接起來；三面以上時，方向相反、轉得最少的兩面接 */
  const adj = new Int32Array(fn * 3).fill(-1);
  const edges = new Map<number, number[]>();
  for (let e = 0; e < fn * 3; e++) {
    const f = (e / 3) | 0;
    const a = tri[e]!;
    const b = tri[f * 3 + (((e % 3) + 1) % 3)]!;
    const key = Math.min(a, b) * vn + Math.max(a, b);
    const l = edges.get(key);
    if (l) l.push(e);
    else edges.set(key, [e]);
  }
  const FN = Float32Array.from(fnormal);
  const facing = (a: number, b: number) => {
    const p = ((a / 3) | 0) * 3;
    const q = ((b / 3) | 0) * 3;
    return FN[p]! * FN[q]! + FN[p + 1]! * FN[q + 1]! + FN[p + 2]! * FN[q + 2]!;
  };
  for (const l of edges.values()) {
    if (l.length === 2) {
      adj[l[0]!] = l[1]!;
      adj[l[1]!] = l[0]!;
      continue;
    }
    const left = [...l];
    while (left.length > 1) {
      let best = -3;
      let pi = 0;
      let pj = 1;
      for (let i = 0; i < left.length; i++)
        for (let j = i + 1; j < left.length; j++) {
          const way = tri[left[i]!] === tri[left[j]!] ? -1 : 0;
          const s = facing(left[i]!, left[j]!) + way;
          if (s > best) {
            best = s;
            pi = i;
            pj = j;
          }
        }
      const a = left[pi]!;
      const b = left[pj]!;
      adj[a] = b;
      adj[b] = a;
      left.splice(pj, 1);
      left.splice(pi, 1);
    }
  }
  const part = new Int32Array(fn).fill(-1);
  let parts = 0;
  const stack: number[] = [];
  for (let s = 0; s < fn; s++) {
    if (part[s]! >= 0) continue;
    part[s] = parts;
    stack.push(s);
    while (stack.length) {
      const f = stack.pop()!;
      for (let k = 0; k < 3; k++) {
        const g = adj[f * 3 + k]!;
        if (g < 0) continue;
        const h = (g / 3) | 0;
        if (part[h]! < 0) {
          part[h] = parts;
          stack.push(h);
        }
      }
    }
    parts++;
  }
  /* 點的法線與面積 */
  const normal = new Float32Array(vn * 3);
  const varea = new Float32Array(vn);
  for (let f = 0; f < fn; f++)
    for (let k = 0; k < 3; k++) {
      const v = tri[f * 3 + k]!;
      varea[v]! += farea[f]! / 3;
      for (let x = 0; x < 3; x++) normal[v * 3 + x]! += FN[f * 3 + x]! * farea[f]!;
    }
  for (let v = 0; v < vn; v++) {
    const l = Math.hypot(normal[v * 3]!, normal[v * 3 + 1]!, normal[v * 3 + 2]!) || 1;
    for (let x = 0; x < 3; x++) normal[v * 3 + x]! /= l;
  }
  const deg = new Uint32Array(vn + 1);
  for (const key of edges.keys()) {
    deg[Math.floor(key / vn) + 1]!++;
    deg[(key % vn) + 1]!++;
  }
  for (let v = 0; v < vn; v++) deg[v + 1]! += deg[v]!;
  const nbr = new Uint32Array(deg[vn]!);
  const fill = deg.slice();
  for (const key of edges.keys()) {
    const a = Math.floor(key / vn);
    const b = key % vn;
    nbr[fill[a]!++] = b;
    nbr[fill[b]!++] = a;
  }
  const color = m.color ?? new Float32Array(vn * 3).fill(-1);
  return {
    vn,
    pos,
    normal,
    color,
    varea,
    fn,
    tri,
    fnormal: FN,
    farea: Float32Array.from(farea),
    adj,
    part,
    parts,
    nbrAt: deg,
    nbr,
    area,
    ...bounds(pos),
  };
}
