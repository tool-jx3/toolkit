/** 三角形的索引樹：找射線最近打到哪裡、離表面多遠。 */
export interface Tree {
  /** 每一節 6 個數：最小、最大 */
  box: Float32Array;
  /** 內節：右邊的子節點（左邊緊接在後）；葉：−(從哪裡開始＋1) */
  link: Int32Array;
  count: Uint16Array;
  order: Uint32Array;
  pos: Float32Array;
  tri: Uint32Array;
}
const LEAF = 6;

export function buildTree(pos: Float32Array, tri: Uint32Array): Tree {
  const n = tri.length / 3;
  const order = Uint32Array.from({ length: n }, (_, i) => i);
  const mid = new Float32Array(n * 3);
  for (let f = 0; f < n; f++)
    for (let k = 0; k < 3; k++)
      mid[f * 3 + k] =
        (pos[tri[f * 3]! * 3 + k]! +
          pos[tri[f * 3 + 1]! * 3 + k]! +
          pos[tri[f * 3 + 2]! * 3 + k]!) /
        3;
  const room = Math.max(1, Math.ceil((n / LEAF) * 4) + 8);
  const box = new Float32Array(room * 6);
  const link = new Int32Array(room);
  const count = new Uint16Array(room);
  let used = 0;
  const make = (from: number, to: number): number => {
    const id = used++;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    const cl = [Infinity, Infinity, Infinity];
    const ch = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) {
      const f = order[i]!;
      for (let k = 0; k < 3; k++) {
        const c = mid[f * 3 + k]!;
        if (c < cl[k]!) cl[k] = c;
        if (c > ch[k]!) ch[k] = c;
        for (let v = 0; v < 3; v++) {
          const p = pos[tri[f * 3 + v]! * 3 + k]!;
          if (p < lo[k]!) lo[k] = p;
          if (p > hi[k]!) hi[k] = p;
        }
      }
    }
    for (let k = 0; k < 3; k++) {
      box[id * 6 + k] = lo[k]!;
      box[id * 6 + 3 + k] = hi[k]!;
    }
    if (to - from <= LEAF) {
      link[id] = -(from + 1);
      count[id] = to - from;
      return id;
    }
    let axis = 0;
    for (let k = 1; k < 3; k++) if (ch[k]! - cl[k]! > ch[axis]! - cl[axis]!) axis = k;
    const cut = (cl[axis]! + ch[axis]!) / 2;
    let i = from;
    let j = to - 1;
    while (i <= j) {
      if (mid[order[i]! * 3 + axis]! < cut) i++;
      else {
        const t = order[i]!;
        order[i] = order[j]!;
        order[j] = t;
        j--;
      }
    }
    /* 切得太不平均就對半分 */
    if (i - from < (to - from) * 0.08 || to - i < (to - from) * 0.08) {
      order.subarray(from, to).sort((a, b) => mid[a * 3 + axis]! - mid[b * 3 + axis]!);
      i = (from + to) >> 1;
    }
    make(from, i);
    link[id] = make(i, to);
    return id;
  };
  make(0, n);
  return { box, link, count, order, pos, tri };
}

export interface Hit {
  t: number;
  face: number;
}
const stack = new Int32Array(128);

/** 射線在 far 以內最近打到的地方；skip 的面不算 */
export function cast(
  tree: Tree,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  far: number,
  near = 0,
  use?: Uint8Array | null,
): Hit | null {
  const { box, link, count, order, pos, tri } = tree;
  const ix = 1 / (dx || 1e-20);
  const iy = 1 / (dy || 1e-20);
  const iz = 1 / (dz || 1e-20);
  let best = far;
  let face = -1;
  let top = 0;
  stack[top++] = 0;
  while (top) {
    const id = stack[--top]!;
    const o = id * 6;
    const x0 = (box[o]! - ox) * ix;
    const x1 = (box[o + 3]! - ox) * ix;
    const y0 = (box[o + 1]! - oy) * iy;
    const y1 = (box[o + 4]! - oy) * iy;
    const z0 = (box[o + 2]! - oz) * iz;
    const z1 = (box[o + 5]! - oz) * iz;
    const a = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), near);
    const b = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), best);
    if (!(a <= b)) continue;
    const l = link[id]!;
    if (l >= 0) {
      stack[top++] = l;
      stack[top++] = id + 1;
      continue;
    }
    for (let i = -l - 1, e = i + count[id]!; i < e; i++) {
      const f = order[i]!;
      if (use && !use[f]) continue;
      const p = tri[f * 3]! * 3;
      const q = tri[f * 3 + 1]! * 3;
      const r = tri[f * 3 + 2]! * 3;
      const e1x = pos[q]! - pos[p]!;
      const e1y = pos[q + 1]! - pos[p + 1]!;
      const e1z = pos[q + 2]! - pos[p + 2]!;
      const e2x = pos[r]! - pos[p]!;
      const e2y = pos[r + 1]! - pos[p + 1]!;
      const e2z = pos[r + 2]! - pos[p + 2]!;
      const px = dy * e2z - dz * e2y;
      const py = dz * e2x - dx * e2z;
      const pz = dx * e2y - dy * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-18) continue;
      const inv = 1 / det;
      const tx = ox - pos[p]!;
      const ty = oy - pos[p + 1]!;
      const tz = oz - pos[p + 2]!;
      const u = (tx * px + ty * py + tz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y;
      const qy = tz * e1x - tx * e1z;
      const qz = tx * e1y - ty * e1x;
      const v = (dx * qx + dy * qy + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (t > near && t < best) {
        best = t;
        face = f;
      }
    }
  }
  return face < 0 ? null : { t: best, face };
}

/** 點到三角形最近的地方，寫進 out */
function closest(
  pos: Float32Array,
  a: number,
  b: number,
  c: number,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
): number {
  const ax = pos[a]!;
  const ay = pos[a + 1]!;
  const az = pos[a + 2]!;
  const abx = pos[b]! - ax;
  const aby = pos[b + 1]! - ay;
  const abz = pos[b + 2]! - az;
  const acx = pos[c]! - ax;
  const acy = pos[c + 1]! - ay;
  const acz = pos[c + 2]! - az;
  const apx = x - ax;
  const apy = y - ay;
  const apz = z - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  const aa = abx * abx + aby * aby + abz * abz;
  const bb = abx * acx + aby * acy + abz * acz;
  const cc = acx * acx + acy * acy + acz * acz;
  const det = aa * cc - bb * bb;
  let u = det > 0 ? (cc * d1 - bb * d2) / det : 0;
  let v = det > 0 ? (aa * d2 - bb * d1) / det : 0;
  if (u < 0 || v < 0 || u + v > 1) {
    /* 在外面：三條邊各取最近 */
    let best = Infinity;
    const clamp = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
    const tryAt = (p: number, q: number) => {
      const ex = apx - abx * p - acx * q;
      const ey = apy - aby * p - acy * q;
      const ez = apz - abz * p - acz * q;
      const d = ex * ex + ey * ey + ez * ez;
      if (d < best) {
        best = d;
        u = p;
        v = q;
      }
    };
    tryAt(clamp(d1 / (aa || 1)), 0);
    tryAt(0, clamp(d2 / (cc || 1)));
    const w = clamp((d2 - d1 + aa - bb) / (aa - 2 * bb + cc || 1));
    tryAt(1 - w, w);
  }
  out[0] = ax + abx * u + acx * v;
  out[1] = ay + aby * u + acy * v;
  out[2] = az + abz * u + acz * v;
  return (x - out[0]!) ** 2 + (y - out[1]!) ** 2 + (z - out[2]!) ** 2;
}

export interface Near {
  d: number;
  face: number;
  x: number;
  y: number;
  z: number;
}
const tmp = new Float64Array(3);
/** far 以內最近的表面 */
export function nearest(
  tree: Tree,
  x: number,
  y: number,
  z: number,
  far = Infinity,
  use?: Uint8Array | null,
): Near | null {
  const { box, link, count, order, pos, tri } = tree;
  let best = far * far;
  let face = -1;
  let bx = 0;
  let by = 0;
  let bz = 0;
  const gap = (id: number) => {
    const o = id * 6;
    const dx = Math.max(box[o]! - x, 0, x - box[o + 3]!);
    const dy = Math.max(box[o + 1]! - y, 0, y - box[o + 4]!);
    const dz = Math.max(box[o + 2]! - z, 0, z - box[o + 5]!);
    return dx * dx + dy * dy + dz * dz;
  };
  let top = 0;
  stack[top++] = 0;
  while (top) {
    const id = stack[--top]!;
    if (gap(id) >= best) continue;
    const l = link[id]!;
    if (l >= 0) {
      if (gap(l) < gap(id + 1)) {
        stack[top++] = id + 1;
        stack[top++] = l;
      } else {
        stack[top++] = l;
        stack[top++] = id + 1;
      }
      continue;
    }
    for (let i = -l - 1, e = i + count[id]!; i < e; i++) {
      const f = order[i]!;
      if (use && !use[f]) continue;
      const d = closest(
        pos,
        tri[f * 3]! * 3,
        tri[f * 3 + 1]! * 3,
        tri[f * 3 + 2]! * 3,
        x,
        y,
        z,
        tmp,
      );
      if (d < best) {
        best = d;
        face = f;
        bx = tmp[0]!;
        by = tmp[1]!;
        bz = tmp[2]!;
      }
    }
  }
  return face < 0 ? null : { d: Math.sqrt(best), face, x: bx, y: by, z: bz };
}
