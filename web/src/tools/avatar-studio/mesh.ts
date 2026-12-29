/** 網格的小工具：照一條邊界切開、收邊、合併。頂點都在「做衣服的姿勢」（rig.ts）的座標，單位公分。 */
import type { Mesh as Solid } from '@/core/sdf';

export interface Geo {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  index: Uint32Array;
  /** 載入的人體才有：凹凸圖要的切線、臉上算影子的方向 */
  tangent?: Float32Array;
  shade?: Float32Array;
}
/** u：貼圖的位置（可以借來帶每一點自己的數字） */
export type Fn = (x: number, y: number, z: number, u: number) => number;
export type UvFn = (
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
) => [number, number];

/** 邊做邊長的網格 */
export class Builder {
  readonly p: number[] = [];
  readonly n: number[] = [];
  readonly t: number[] = [];
  readonly ix: number[] = [];
  get count(): number {
    return this.p.length / 3;
  }
  vertex(x: number, y: number, z: number, nx = 0, ny = 0, nz = 0, u = 0, v = 0): number {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.t.push(u, v);
    return this.p.length / 3 - 1;
  }
  tri(a: number, b: number, c: number): void {
    this.ix.push(a, b, c);
  }
  quad(a: number, b: number, c: number, d: number): void {
    this.ix.push(a, b, c, a, c, d);
  }
  add(g: Geo): void {
    const base = this.count;
    for (const v of g.position) this.p.push(v);
    for (const v of g.normal) this.n.push(v);
    for (const v of g.uv) this.t.push(v);
    for (const v of g.index) this.ix.push(v + base);
  }
  done(smooth = false): Geo {
    const g: Geo = {
      position: Float32Array.from(this.p),
      normal: Float32Array.from(this.n),
      uv: Float32Array.from(this.t),
      index: Uint32Array.from(this.ix),
    };
    return smooth ? withNormals(g) : g;
  }
}
export const emptyGeo = (): Geo => new Builder().done();
export function mergeGeos(list: readonly Geo[]): Geo {
  if (list.length === 1) return list[0] as Geo;
  const b = new Builder();
  for (const g of list) b.add(g);
  return b.done();
}
export const fromSolid = (m: Solid): Geo => ({
  position: m.position,
  normal: m.normal,
  uv: new Float32Array((m.position.length / 3) * 2),
  index: m.index,
});

/** 照三角形算法線；同一個位置的點（接縫）平均在一起 */
export function withNormals(g: Geo): Geo {
  const n = g.position.length / 3;
  const key = new Map<string, number>();
  const at = new Uint32Array(n);
  const p = g.position;
  for (let i = 0; i < n; i++) {
    const k = `${Math.round((p[i * 3] as number) * 500)},${Math.round((p[i * 3 + 1] as number) * 500)},${Math.round((p[i * 3 + 2] as number) * 500)}`;
    const hit = key.get(k);
    if (hit === undefined) {
      key.set(k, i);
      at[i] = i;
    } else at[i] = hit;
  }
  const sum = new Float64Array(n * 3);
  const ix = g.index;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] as number, ix[i + 1] as number, ix[i + 2] as number];
    const v = (j: number, k: number) => p[j * 3 + k] as number;
    const [ux, uy, uz] = [v(b, 0) - v(a, 0), v(b, 1) - v(a, 1), v(b, 2) - v(a, 2)];
    const [wx, wy, wz] = [v(c, 0) - v(a, 0), v(c, 1) - v(a, 1), v(c, 2) - v(a, 2)];
    const [nx, ny, nz] = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    for (const j of [a, b, c]) {
      const o = (at[j] as number) * 3;
      sum[o] = (sum[o] as number) + nx;
      sum[o + 1] = (sum[o + 1] as number) + ny;
      sum[o + 2] = (sum[o + 2] as number) + nz;
    }
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const o = (at[i] as number) * 3;
    const [x, y, z] = [sum[o] as number, sum[o + 1] as number, sum[o + 2] as number];
    const l = Math.hypot(x, y, z) || 1;
    out.set([x / l, y / l, z / l], i * 3);
  }
  return { ...g, normal: out };
}

/**
 * 照 f＝0 切成兩邊：[f < 0 的那一邊, f ≥ 0 的那一邊]。切口是平滑的線，不會照著格子變鋸齒。
 */
export function split(g: Geo, f: Fn): [Geo, Geo] {
  const n = g.position.length / 3;
  const d = new Float32Array(n);
  const P = g.position;
  let neg = 0;
  for (let i = 0; i < n; i++) {
    const v = f(
      P[i * 3] as number,
      P[i * 3 + 1] as number,
      P[i * 3 + 2] as number,
      g.uv[i * 2] as number,
    );
    d[i] = Math.abs(v) < 1e-4 ? 1e-4 : v;
    if (v < 0) neg++;
  }
  if (neg === n) return [g, emptyGeo()];
  if (neg === 0) return [emptyGeo(), g];
  const sides = [new Builder(), new Builder()] as const;
  const maps = [new Int32Array(n).fill(-1), new Int32Array(n).fill(-1)] as const;
  const cuts = [new Map<number, number>(), new Map<number, number>()] as const;
  const take = (s: 0 | 1, i: number): number => {
    const m = maps[s];
    if ((m[i] as number) < 0)
      m[i] = sides[s].vertex(
        P[i * 3] as number,
        P[i * 3 + 1] as number,
        P[i * 3 + 2] as number,
        g.normal[i * 3],
        g.normal[i * 3 + 1],
        g.normal[i * 3 + 2],
        g.uv[i * 2],
        g.uv[i * 2 + 1],
      );
    return m[i] as number;
  };
  const cut = (s: 0 | 1, a: number, b: number): number => {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const k = lo * n + hi;
    const hit = cuts[s].get(k);
    if (hit !== undefined) return hit;
    const t = (d[lo] as number) / ((d[lo] as number) - (d[hi] as number));
    const mix = (arr: Float32Array, w: number, j: number) =>
      (arr[lo * w + j] as number) * (1 - t) + (arr[hi * w + j] as number) * t;
    const nx = mix(g.normal, 3, 0);
    const ny = mix(g.normal, 3, 1);
    const nz = mix(g.normal, 3, 2);
    const l = Math.hypot(nx, ny, nz) || 1;
    const id = sides[s].vertex(
      mix(P, 3, 0),
      mix(P, 3, 1),
      mix(P, 3, 2),
      nx / l,
      ny / l,
      nz / l,
      mix(g.uv, 2, 0),
      mix(g.uv, 2, 1),
    );
    cuts[s].set(k, id);
    return id;
  };
  for (let i = 0; i < g.index.length; i += 3) {
    const v = [g.index[i], g.index[i + 1], g.index[i + 2]] as [number, number, number];
    const s = v.map((j) => ((d[j] as number) < 0 ? 0 : 1)) as (0 | 1)[];
    if (s[0] === s[1] && s[1] === s[2]) {
      const k = s[0] as 0 | 1;
      sides[k].tri(take(k, v[0]), take(k, v[1]), take(k, v[2]));
      continue;
    }
    /* 轉到落單的那一個點在最前面 */
    let o = 0;
    if (s[0] === s[2]) o = 1;
    else if (s[0] === s[1]) o = 2;
    const [a, b, c] = [v[o], v[(o + 1) % 3], v[(o + 2) % 3]] as [number, number, number];
    const k = s[o] as 0 | 1;
    const r = (1 - k) as 0 | 1;
    sides[k].tri(take(k, a), cut(k, a, b), cut(k, a, c));
    sides[r].quad(cut(r, a, b), take(r, b), take(r, c), cut(r, a, c));
  }
  return [sides[0].done(), sides[1].done()];
}
/** 三角形很大、又靠近 f＝0 的地方切成四個：之後切出來的邊才會順 */
export function finer(g: Geo, f: Fn, times = 2): Geo {
  const b = new Builder();
  b.add(g);
  const num = (list: readonly number[], i: number) => list[i] as number;
  for (let round = 0; round < times; round++) {
    const old = b.ix.splice(0);
    const n = b.count;
    const value = Array.from({ length: n }, (_, i) =>
      f(num(b.p, i * 3), num(b.p, i * 3 + 1), num(b.p, i * 3 + 2), num(b.t, i * 2)),
    );
    const mids = new Map<number, number>();
    const mid = (i: number, j: number): number => {
      const key = Math.min(i, j) * n + Math.max(i, j);
      const hit = mids.get(key);
      if (hit !== undefined) return hit;
      const half = (list: readonly number[], w: number, c: number) =>
        (num(list, i * w + c) + num(list, j * w + c)) / 2;
      const [x, y, z] = [half(b.n, 3, 0), half(b.n, 3, 1), half(b.n, 3, 2)];
      const l = Math.hypot(x, y, z) || 1;
      const id = b.vertex(
        half(b.p, 3, 0),
        half(b.p, 3, 1),
        half(b.p, 3, 2),
        x / l,
        y / l,
        z / l,
        half(b.t, 2, 0),
        half(b.t, 2, 1),
      );
      mids.set(key, id);
      return id;
    };
    const far = (i: number, j: number) =>
      Math.hypot(
        num(b.p, i * 3) - num(b.p, j * 3),
        num(b.p, i * 3 + 1) - num(b.p, j * 3 + 1),
        num(b.p, i * 3 + 2) - num(b.p, j * 3 + 2),
      );
    for (let i = 0; i < old.length; i += 3) {
      const [x, y, z] = [num(old, i), num(old, i + 1), num(old, i + 2)];
      const near = Math.min(...[x, y, z].map((v) => Math.abs(num(value, v))));
      if (near > Math.max(far(x, y), far(y, z), far(z, x))) {
        b.tri(x, y, z);
        continue;
      }
      const [xy, yz, zx] = [mid(x, y), mid(y, z), mid(z, x)];
      b.tri(x, xy, zx);
      b.tri(xy, y, yz);
      b.tri(zx, yz, z);
      b.tri(xy, yz, zx);
    }
  }
  return b.done();
}
/** 只留 f < 0 的地方 */
export const keep = (g: Geo, f: Fn): Geo => split(g, f)[0];

export function setUv(g: Geo, f: UvFn): Geo {
  const n = g.position.length / 3;
  const uv = new Float32Array(n * 2);
  const [p, m] = [g.position, g.normal];
  for (let i = 0; i < n; i++)
    uv.set(
      f(
        p[i * 3] as number,
        p[i * 3 + 1] as number,
        p[i * 3 + 2] as number,
        m[i * 3] as number,
        m[i * 3 + 1] as number,
        m[i * 3 + 2] as number,
      ),
      i * 2,
    );
  return { ...g, uv };
}
/** 每個點搬一下（法線不變；大改之後用 withNormals 重算） */
export function warp(
  g: Geo,
  f: (x: number, y: number, z: number, i: number) => [number, number, number],
): Geo {
  const n = g.position.length / 3;
  const position = new Float32Array(n * 3);
  const p = g.position;
  for (let i = 0; i < n; i++)
    position.set(f(p[i * 3] as number, p[i * 3 + 1] as number, p[i * 3 + 2] as number, i), i * 3);
  return { ...g, position };
}
/** 往法線的方向長 by */
export const puff = (g: Geo, by: number): Geo => {
  const n = g.normal;
  return warp(g, (x, y, z, i) => [
    x + (n[i * 3] as number) * by,
    y + (n[i * 3 + 1] as number) * by,
    z + (n[i * 3 + 2] as number) * by,
  ]);
};
export function mirrorGeo(g: Geo): Geo {
  const position = g.position.slice();
  const normal = g.normal.slice();
  for (let i = 0; i < position.length; i += 3) {
    position[i] = -(position[i] as number);
    normal[i] = -(normal[i] as number);
  }
  const index = g.index.slice();
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] as number;
    index[i] = index[i + 1] as number;
    index[i + 1] = a;
  }
  return { position, normal, uv: g.uv, index };
}

/** 布的厚度：沿著開口的邊往裡面折一圈（領口、袖口、下襬才不會像紙一樣薄） */
export function hem(g: Geo, thick: number): Geo {
  const n = g.position.length / 3;
  /* 同一個位置的點算同一個，接縫才不會被當成邊 */
  const at = new Uint32Array(n);
  const key = new Map<string, number>();
  const p = g.position;
  for (let i = 0; i < n; i++) {
    const k = `${Math.round((p[i * 3] as number) * 300)},${Math.round((p[i * 3 + 1] as number) * 300)},${Math.round((p[i * 3 + 2] as number) * 300)}`;
    const hit = key.get(k);
    if (hit === undefined) key.set(k, i);
    at[i] = hit ?? i;
  }
  const edges = new Map<number, [number, number]>();
  const { index } = g;
  for (let i = 0; i < index.length; i += 3)
    for (let e = 0; e < 3; e++) {
      const a = index[i + e] as number;
      const b = index[i + ((e + 1) % 3)] as number;
      const [u, v] = [at[a] as number, at[b] as number];
      if (u === v) continue;
      const back = v * n + u;
      if (edges.has(back)) edges.delete(back);
      else edges.set(u * n + v, [a, b]);
    }
  if (!edges.size) return g;
  const b = new Builder();
  b.add(g);
  const inner = new Map<number, [number, number]>();
  const turn = (i: number): [number, number] => {
    const u = at[i] as number;
    const hit = inner.get(u);
    if (hit) return hit;
    const [nx, ny, nz] = [g.normal[i * 3], g.normal[i * 3 + 1], g.normal[i * 3 + 2]] as [
      number,
      number,
      number,
    ];
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] as [number, number, number];
    const [s, t] = [g.uv[i * 2] as number, g.uv[i * 2 + 1] as number];
    const out: [number, number] = [
      b.vertex(x, y, z, nx, ny, nz, s, t),
      b.vertex(x - nx * thick, y - ny * thick, z - nz * thick, nx, ny, nz, s, t),
    ];
    inner.set(u, out);
    return out;
  };
  for (const [i, j] of edges.values()) {
    const [a0, a1] = turn(i);
    const [b0, b1] = turn(j);
    b.quad(b0, a0, a1, b1);
  }
  return b.done();
}

/** 一格一格的面：rows × cols 個點；closed＝左右接起來。at 回傳位置，uv 用 (j, i) 的比例乘 span */
export function sheet(
  rows: number,
  cols: number,
  at: (v: number, u: number) => readonly [number, number, number],
  { closed = false, uv = [1, 1] as readonly [number, number], flip = false } = {},
): Geo {
  const b = new Builder();
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      const v = i / rows;
      const [x, y, z] = at(v, closed && j === cols ? 0 : u);
      b.vertex(x, y, z, 0, 0, 0, u * uv[0], v * uv[1]);
    }
  const w = cols + 1;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * w + j;
      if (flip) b.quad(a, a + w, a + w + 1, a + 1);
      else b.quad(a, a + 1, a + w + 1, a + w);
    }
  return b.done(true);
}

/** 封閉（或幾乎封閉）的形狀：正面朝外。裡外相反的翻過來 */
export function outside(g: Geo): Geo {
  const { position: p, index } = g;
  const n = p.length / 3;
  const c = [0, 0, 0];
  for (let i = 0; i < p.length; i++) c[i % 3] = (c[i % 3] as number) + (p[i] as number) / n;
  let volume = 0;
  let area = 0;
  for (let i = 0; i < index.length; i += 3) {
    const v = [0, 1, 2].map((j) =>
      [0, 1, 2].map((k) => (p[(index[i + j] as number) * 3 + k] as number) - (c[k] as number)),
    );
    const [a, b, d] = v as [number[], number[], number[]];
    const x = (a[1] as number) * (b[2] as number) - (a[2] as number) * (b[1] as number);
    const y = (a[2] as number) * (b[0] as number) - (a[0] as number) * (b[2] as number);
    const z = (a[0] as number) * (b[1] as number) - (a[1] as number) * (b[0] as number);
    volume += (x * (d[0] as number) + y * (d[1] as number) + z * (d[2] as number)) / 6;
    area +=
      Math.hypot(
        ((b[1] as number) - (a[1] as number)) * ((d[2] as number) - (a[2] as number)) -
          ((b[2] as number) - (a[2] as number)) * ((d[1] as number) - (a[1] as number)),
        ((b[2] as number) - (a[2] as number)) * ((d[0] as number) - (a[0] as number)) -
          ((b[0] as number) - (a[0] as number)) * ((d[2] as number) - (a[2] as number)),
        ((b[0] as number) - (a[0] as number)) * ((d[1] as number) - (a[1] as number)) -
          ((b[1] as number) - (a[1] as number)) * ((d[0] as number) - (a[0] as number)),
      ) / 2;
  }
  return volume < -0.004 * area ** 1.5 ? turned(g) : g;
}
/** 正反面對調 */
export function turned(g: Geo): Geo {
  const index = g.index.slice();
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i + 1] as number;
    index[i + 1] = index[i + 2] as number;
    index[i + 2] = a;
  }
  return withNormals({ ...g, index });
}
