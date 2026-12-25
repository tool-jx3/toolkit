/** 把 DAZ 的形狀換成顯示卡要的樣子（規格 3.3）。純計算，單位是公分 */
import type { DazMesh, DazSkin, DazUv } from './dson';

/* ---------- 頂點 ---------- */

export interface Built {
  /** 畫面上的每個點是原本的第幾個點（貼圖接縫的地方，同一點會有兩份） */
  src: Uint32Array;
  uv: Float32Array;
  index: Uint32Array;
  /** 每一種材質從哪裡到哪裡 */
  groups: { start: number; count: number; mat: number }[];
}
/** 四邊形切成兩個三角形，同一種材質排在一起；hidden＝不畫的面 */
export function buildMesh(
  mesh: DazMesh,
  uvs: readonly DazUv[],
  uvOfMat: readonly number[],
  hidden: ReadonlySet<number> = new Set(),
): Built {
  const faces = mesh.faces.length / 4;
  const n = mesh.points.length / 3;
  /* 接縫：每一組座標各有自己的「第幾面的哪個點」 */
  const seams = uvs.map(({ seams: s }) => {
    const m = new Map<number, number>();
    for (let i = 0; i < s.length; i += 3) m.set(s[i]! * (n + 1) + s[i + 1]!, s[i + 2]!);
    return m;
  });
  const byMat = mesh.mats.map((): number[] => []);
  for (let f = 0; f < faces; f++) if (!hidden.has(f)) byMat[mesh.matOf[f]!]?.push(f);
  const src: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const groups: Built['groups'] = [];
  const known = new Map<number, number>();
  const most = Math.max(n, ...uvs.map((u) => u.uvs.length / 2)) + 1;
  byMat.forEach((list, mat) => {
    if (!list.length) return;
    const start = index.length;
    const set = uvOfMat[mat] ?? -1;
    const table = uvs[set];
    for (const f of list) {
      const c: number[] = [];
      for (let k = 0; k < 4; k++) {
        const v = mesh.faces[f * 4 + k]!;
        if (v < 0) break;
        const t = table ? (seams[set]!.get(f * (n + 1) + v) ?? v) : 0;
        const key = ((set + 1) * most + t) * most + v;
        let at = known.get(key);
        if (at === undefined) {
          at = src.push(v) - 1;
          uv.push(table?.uvs[t * 2] ?? 0, table?.uvs[t * 2 + 1] ?? 0);
          known.set(key, at);
        }
        c.push(at);
      }
      if (new Set(c).size < 3) continue;
      index.push(c[0]!, c[1]!, c[2]!);
      if (c.length === 4) index.push(c[0]!, c[2]!, c[3]!);
    }
    if (index.length > start) groups.push({ start, count: index.length - start, mat });
  });
  return {
    src: Uint32Array.from(src),
    uv: Float32Array.from(uv),
    index: Uint32Array.from(index),
    groups,
  };
}

/* ---------- 骨頭的份量 ---------- */

export interface Weights {
  /** 每點四根骨頭（joints 的第幾個） */
  at: Uint16Array;
  /** 加起來是 1 */
  weight: Float32Array;
}
/** 每點留最重的四根；沒有分到的跟著第一根 */
export function topWeights(skin: DazSkin, n: number, boneOf: (id: string) => number): Weights {
  const at = new Uint16Array(n * 4);
  const weight = new Float32Array(n * 4);
  for (const j of skin.joints) {
    const b = boneOf(j.bone);
    for (let i = 0; i < j.at.length; i++) {
      const v = j.at[i]!;
      let w = j.weight[i]!;
      let bone = b;
      if (v >= n || w <= 0) continue;
      for (let k = 0; k < 4; k++) {
        const o = v * 4 + k;
        if (w <= weight[o]!) continue;
        const [w2, b2] = [weight[o]!, at[o]!];
        weight[o] = w;
        at[o] = bone;
        w = w2;
        bone = b2;
      }
    }
  }
  for (let v = 0; v < n; v++) {
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += weight[v * 4 + k]!;
    if (sum <= 1e-6) weight[v * 4] = 1;
    else for (let k = 0; k < 4; k++) weight[v * 4 + k]! /= sum;
  }
  return { at, weight };
}

/* ---------- 法線 ---------- */

/** 每個原本的點一個方向：照旁邊的面平均，貼圖的接縫看不出來 */
export function normalsOf(points: Float32Array, faces: Int32Array, out: Float32Array): void {
  out.fill(0);
  for (let f = 0; f < faces.length; f += 4) {
    const a = faces[f]! * 3;
    const b = faces[f + 1]! * 3;
    const c = faces[f + 2]! * 3;
    const last = faces[f + 3]!;
    const d = last < 0 ? c : last * 3;
    /* 兩條對角線的外積；三角形時 d＝c，就是一般的寫法 */
    const ux = points[c]! - points[a]!;
    const uy = points[c + 1]! - points[a + 1]!;
    const uz = points[c + 2]! - points[a + 2]!;
    const vx = points[d]! - points[b]!;
    const vy = points[d + 1]! - points[b + 1]!;
    const vz = points[d + 2]! - points[b + 2]!;
    const x = uy * vz - uz * vy;
    const y = uz * vx - ux * vz;
    const z = ux * vy - uy * vx;
    for (const i of last < 0 ? [a, b, c] : [a, b, c, d]) {
      out[i]! += x;
      out[i + 1]! += y;
      out[i + 2]! += z;
    }
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i]!, out[i + 1]!, out[i + 2]!) || 1;
    out[i]! /= l;
    out[i + 1]! /= l;
    out[i + 2]! /= l;
  }
}

/* ---------- 衣服跟著體型 ---------- */

export interface Near {
  /** 每點最近的四個身體的點 */
  at: Uint32Array;
  weight: Float32Array;
}
/** k-d 樹：把點的順序排成「中間那個是分界，左邊比較小、右邊比較大」，不另外存節點 */
function kdOrder(body: Float32Array): { order: Uint32Array; axis: Uint8Array } {
  const n = body.length / 3;
  const order = Uint32Array.from({ length: n }, (_, i) => i);
  const axis = new Uint8Array(n);
  const todo: [number, number][] = [[0, n]];
  while (todo.length) {
    const [from, to] = todo.pop()!;
    if (to - from < 2) continue;
    let ax = 0;
    let wide = -1;
    for (let k = 0; k < 3; k++) {
      let lo = Number.POSITIVE_INFINITY;
      let hi = Number.NEGATIVE_INFINITY;
      for (let i = from; i < to; i++) {
        const v = body[order[i]! * 3 + k]!;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      if (hi - lo > wide) {
        wide = hi - lo;
        ax = k;
      }
    }
    const mid = (from + to) >> 1;
    /* quickselect：把第 mid 名放到它的位置 */
    let l = from;
    let r = to - 1;
    while (l < r) {
      const pivot = body[order[(l + r) >> 1]! * 3 + ax]!;
      let i = l;
      let j = r;
      while (i <= j) {
        while (body[order[i]! * 3 + ax]! < pivot) i++;
        while (body[order[j]! * 3 + ax]! > pivot) j--;
        if (i <= j) {
          const t = order[i]!;
          order[i++] = order[j]!;
          order[j--] = t;
        }
      }
      if (mid <= j) r = j;
      else if (mid >= i) l = i;
      else break;
    }
    axis[mid] = ax;
    todo.push([from, mid], [mid + 1, to]);
  }
  return { order, axis };
}

/** 衣服的每個點 → 最近的四個身體的點 */
export function nearest(points: Float32Array, body: Float32Array): Near {
  const n = points.length / 3;
  const at = new Uint32Array(n * 4);
  const weight = new Float32Array(n * 4);
  const { order, axis } = kdOrder(body);
  const best = [0, 0, 0, 0];
  const far = new Float64Array(4);
  let x = 0;
  let y = 0;
  let z = 0;
  const walk = (from: number, to: number): void => {
    if (from >= to) return;
    const mid = (from + to) >> 1;
    const b = order[mid]! * 3;
    const dx = x - body[b]!;
    const dy = y - body[b + 1]!;
    const dz = z - body[b + 2]!;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < far[3]!) {
      let k = 3;
      for (; k > 0 && d < far[k - 1]!; k--) {
        far[k] = far[k - 1]!;
        best[k] = best[k - 1]!;
      }
      far[k] = d;
      best[k] = order[mid]!;
    }
    const side = axis[mid] === 0 ? dx : axis[mid] === 1 ? dy : dz;
    if (side < 0) walk(from, mid);
    else walk(mid + 1, to);
    if (side * side < far[3]!) {
      if (side < 0) walk(mid + 1, to);
      else walk(from, mid);
    }
  };
  for (let i = 0; i < n; i++) {
    x = points[i * 3]!;
    y = points[i * 3 + 1]!;
    z = points[i * 3 + 2]!;
    best.fill(0);
    far.fill(Number.POSITIVE_INFINITY);
    walk(0, order.length);
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      const w = far[k]! < Number.POSITIVE_INFINITY ? 1 / (far[k]! + 0.01) : 0;
      at[i * 4 + k] = best[k]!;
      weight[i * 4 + k] = w;
      sum += w;
    }
    if (sum > 0) for (let k = 0; k < 4; k++) weight[i * 4 + k]! /= sum;
  }
  return { at, weight };
}
/** 身體每個點移動多少 → 衣服每個點移動多少（加上去） */
export function carry(near: Near, body: Float32Array, out: Float32Array): void {
  for (let i = 0; i < out.length / 3; i++)
    for (let k = 0; k < 4; k++) {
      const w = near.weight[i * 4 + k]!;
      const b = near.at[i * 4 + k]! * 3;
      out[i * 3]! += body[b]! * w;
      out[i * 3 + 1]! += body[b + 1]! * w;
      out[i * 3 + 2]! += body[b + 2]! * w;
    }
}
/** 每個點和哪些點連著（四邊形的四個邊） */
export function edgesOf(faces: Int32Array): Uint32Array {
  const seen = new Set<number>();
  const out: number[] = [];
  for (let f = 0; f < faces.length; f += 4) {
    const m = faces[f + 3]! < 0 ? 3 : 4;
    for (let k = 0; k < m; k++) {
      const a = faces[f + k]!;
      const b = faces[f + ((k + 1) % m)]!;
      if (a === b) continue;
      const key = Math.min(a, b) * 4194304 + Math.max(a, b);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(a, b);
    }
  }
  return Uint32Array.from(out);
}
/** 和旁邊的點平均：衣服不會照著身體的每個凹凸起皺 */
export function smooth(field: Float32Array, edges: Uint32Array, times: number): void {
  const sum = new Float32Array(field.length);
  const count = new Float32Array(field.length / 3);
  for (let t = 0; t < times; t++) {
    sum.set(field);
    count.fill(1);
    for (let e = 0; e < edges.length; e += 2) {
      const a = edges[e]!;
      const b = edges[e + 1]!;
      count[a]!++;
      count[b]!++;
      for (let k = 0; k < 3; k++) {
        sum[a * 3 + k]! += field[b * 3 + k]!;
        sum[b * 3 + k]! += field[a * 3 + k]!;
      }
    }
    for (let i = 0; i < field.length; i++) field[i] = sum[i]! / count[(i / 3) | 0]!;
  }
}
/** 陷進身體裡的點推出來，離皮膚至少 gap 公分 */
export function keepOut(
  points: Float32Array,
  near: Near,
  body: Float32Array,
  normals: Float32Array,
  gap: number,
): void {
  for (let i = 0; i < points.length / 3; i++) {
    let [x, y, z, nx, ny, nz] = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const b = near.at[i * 4 + k]! * 3;
      const w = near.weight[i * 4 + k]!;
      x += body[b]! * w;
      y += body[b + 1]! * w;
      z += body[b + 2]! * w;
      nx += normals[b]! * w;
      ny += normals[b + 1]! * w;
      nz += normals[b + 2]! * w;
    }
    const l = Math.hypot(nx, ny, nz);
    if (l < 0.3) continue;
    const d =
      ((points[i * 3]! - x) * nx + (points[i * 3 + 1]! - y) * ny + (points[i * 3 + 2]! - z) * nz) /
      l;
    /* 太遠的不是穿進去，是本來就在另一邊 */
    if (d >= gap || d < -3) continue;
    const push = (gap - d) / l;
    points[i * 3]! += nx * push;
    points[i * 3 + 1]! += ny * push;
    points[i * 3 + 2]! += nz * push;
  }
}
