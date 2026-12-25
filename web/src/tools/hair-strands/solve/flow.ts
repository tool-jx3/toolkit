/**
 * 髮流：表面上每一點的頭髮往哪裡走。
 * 雕出來的髮溝、髮脊沿著頭髮的方向，所以「轉折的邊」往哪個方向多，頭髮就往那裡走；平滑、沒有線索的地方
 * 從旁邊補，再輕輕拉向「離開髮旋的方向」。另外量每一點離髮根多遠，決定哪一頭是根。
 */
import { type Skull, skullAt, type V3 } from './head';
import type { Surface } from './surface';

export const PARTS = ['auto', 'center', 'left', 'right', 'whorl'] as const;
export type Parting = (typeof PARTS)[number];

export interface Flow {
  /** 每一點的方向（單位長、貼著表面；從根往尾） */
  dir: Float32Array;
  /** 有多確定（0～1） */
  sure: Float32Array;
  /** 離髮根多遠（沿著表面） */
  dist: Float32Array;
  /** 分線在左右哪裡（−1～1，頭寬的幾成） */
  part: number;
}

/** 二元堆：最近的先走 */
class Heap {
  private keys: number[] = [];
  private ids: number[] = [];
  get size() {
    return this.ids.length;
  }
  push(key: number, id: number) {
    const { keys, ids } = this;
    let i = ids.length;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p]! <= key) break;
      keys[i] = keys[p]!;
      ids[i] = ids[p]!;
      i = p;
    }
    keys[i] = key;
    ids[i] = id;
  }
  pop(): number {
    const { keys, ids } = this;
    const out = ids[0]!;
    const key = keys.pop()!;
    const id = ids.pop()!;
    const n = ids.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= n) break;
        if (c + 1 < n && keys[c + 1]! < keys[c]!) c++;
        if (keys[c]! >= key) break;
        keys[i] = keys[c]!;
        ids[i] = ids[c]!;
        i = c;
      }
      keys[i] = key;
      ids[i] = id;
    }
    return out;
  }
}

/** 頭的座標：x＝左右（畫面上的右邊為正）、y＝上、z＝前，單位是半徑 */
export const toHead = (k: Skull, x: number, y: number, z: number): V3 => {
  const dx = x - k.center[0];
  const dz = z - k.center[2];
  return [
    (dx * k.front[2] - dz * k.front[0]) / k.r,
    (y - k.center[1]) / k.r,
    (dx * k.front[0] + dz * k.front[2]) / k.r,
  ];
};

/** 雕刻的線索：每一點一個對稱的 3 × 3（只存 6 個數） */
function evidence(s: Surface): Float32Array {
  const T = new Float32Array(s.vn * 6);
  for (let e = 0; e < s.fn * 3; e++) {
    const o = s.adj[e]!;
    if (o >= 0 && o < e) continue;
    const f = (e / 3) | 0;
    const a = s.tri[e]!;
    const b = s.tri[f * 3 + (((e % 3) + 1) % 3)]!;
    const x = s.pos[b * 3]! - s.pos[a * 3]!;
    const y = s.pos[b * 3 + 1]! - s.pos[a * 3 + 1]!;
    const z = s.pos[b * 3 + 2]! - s.pos[a * 3 + 2]!;
    const l = Math.hypot(x, y, z) || 1;
    let turn = 0.9;
    if (o >= 0) {
      const g = ((o / 3) | 0) * 3;
      const d =
        s.fnormal[f * 3]! * s.fnormal[g]! +
        s.fnormal[f * 3 + 1]! * s.fnormal[g + 1]! +
        s.fnormal[f * 3 + 2]! * s.fnormal[g + 2]!;
      turn = Math.min(0.9, Math.acos(Math.min(1, Math.max(-1, d))));
    }
    /* 越長的邊越可信：AI 做的模型與手拉的模型，長邊都順著頭髮 */
    const w = turn * l;
    const t = [x * x, x * y, x * z, y * y, y * z, z * z];
    for (let k = 0; k < 6; k++) {
      const v = (t[k]! / (l * l)) * w * l;
      T[a * 6 + k]! += v;
      T[b * 6 + k]! += v;
    }
  }
  return T;
}

/** 在表面的平面裡找張量最長的方向；回傳兩個方向差多少（0～1） */
function mainAxis(T: Float32Array, i: number, nx: number, ny: number, nz: number, out: V3): number {
  /* 平面裡的兩條軸 */
  let ax = 0;
  let ay = 0;
  let az = 0;
  if (Math.abs(nx) < 0.6) ax = 1;
  else if (Math.abs(ny) < 0.6) ay = 1;
  else az = 1;
  const d = ax * nx + ay * ny + az * nz;
  ax -= d * nx;
  ay -= d * ny;
  az -= d * nz;
  const l = Math.hypot(ax, ay, az) || 1;
  ax /= l;
  ay /= l;
  az /= l;
  const bx = ny * az - nz * ay;
  const by = nz * ax - nx * az;
  const bz = nx * ay - ny * ax;
  const o = i * 6;
  const q = (ux: number, uy: number, uz: number, vx: number, vy: number, vz: number) =>
    T[o]! * ux * vx +
    T[o + 1]! * (ux * vy + uy * vx) +
    T[o + 2]! * (ux * vz + uz * vx) +
    T[o + 3]! * uy * vy +
    T[o + 4]! * (uy * vz + uz * vy) +
    T[o + 5]! * uz * vz;
  const aa = q(ax, ay, az, ax, ay, az);
  const bb = q(bx, by, bz, bx, by, bz);
  const ab = q(ax, ay, az, bx, by, bz);
  const th = 0.5 * Math.atan2(2 * ab, aa - bb);
  const c = Math.cos(th);
  const n = Math.sin(th);
  out[0] = ax * c + bx * n;
  out[1] = ay * c + by * n;
  out[2] = az * c + bz * n;
  const sum = aa + bb;
  return sum > 0 ? Math.hypot(aa - bb, 2 * ab) / sum : 0;
}

/** 每一片從哪裡開始量：離髮旋（或分線）最近的那一頭 */
function distances(s: Surface, k: Skull, crown: (p: V3) => number): Float32Array {
  const dist = new Float32Array(s.vn).fill(Infinity);
  const start = new Float32Array(s.vn);
  const partOf = new Int32Array(s.vn).fill(-1);
  for (let f = 0; f < s.fn; f++) for (let v = 0; v < 3; v++) partOf[s.tri[f * 3 + v]!] = s.part[f]!;
  const low = new Float32Array(s.parts).fill(Infinity);
  for (let v = 0; v < s.vn; v++) {
    const [x, y, z] = [s.pos[v * 3]!, s.pos[v * 3 + 1]!, s.pos[v * 3 + 2]!];
    /* 離頭多遠最重要，其次是離髮旋多遠 */
    const off = Math.max(0, skullAt(k, x, y, z) - 1.08);
    const d = (crown(toHead(k, x, y, z)) + off * 1.6) * k.r;
    start[v] = d;
    const p = partOf[v]!;
    if (p >= 0 && d < low[p]!) low[p] = d;
  }
  const heap = new Heap();
  for (let v = 0; v < s.vn; v++) {
    const p = partOf[v]!;
    if (p >= 0 && start[v]! <= low[p]! + k.r * 0.05) {
      dist[v] = start[v]!;
      heap.push(dist[v]!, v);
    }
  }
  const done = new Uint8Array(s.vn);
  while (heap.size) {
    const v = heap.pop();
    if (done[v]) continue;
    done[v] = 1;
    for (let i = s.nbrAt[v]!; i < s.nbrAt[v + 1]!; i++) {
      const w = s.nbr[i]!;
      if (done[w]) continue;
      const d =
        dist[v]! +
        Math.hypot(
          s.pos[w * 3]! - s.pos[v * 3]!,
          s.pos[w * 3 + 1]! - s.pos[v * 3 + 1]!,
          s.pos[w * 3 + 2]! - s.pos[v * 3 + 2]!,
        );
      if (d < dist[w]!) {
        dist[w] = d;
        heap.push(d, w);
      }
    }
  }
  for (let v = 0; v < s.vn; v++) if (!Number.isFinite(dist[v]!)) dist[v] = start[v]!;
  /* 最短路徑一格一格的，抹平 */
  let a = dist;
  let b = new Float32Array(s.vn);
  for (let round = 0; round < 8; round++) {
    for (let v = 0; v < s.vn; v++) {
      const from = s.nbrAt[v]!;
      const to = s.nbrAt[v + 1]!;
      let t = a[v]!;
      for (let i = from; i < to; i++) t += a[s.nbr[i]!]!;
      b[v] = t / (to - from + 1);
    }
    [a, b] = [b, a];
  }
  return a;
}

/** 距離往哪裡增加：每一面的梯度平均到點上 */
function rise(s: Surface, dist: Float32Array): Float32Array {
  const g = new Float32Array(s.vn * 3);
  for (let f = 0; f < s.fn; f++) {
    const [a, b, c] = [s.tri[f * 3]!, s.tri[f * 3 + 1]!, s.tri[f * 3 + 2]!];
    const n = [s.fnormal[f * 3]!, s.fnormal[f * 3 + 1]!, s.fnormal[f * 3 + 2]!];
    const out = [0, 0, 0];
    for (const [p, q, r] of [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ] as const) {
      /* p 的對邊是 q→r */
      const e = [0, 1, 2].map((k) => s.pos[r * 3 + k]! - s.pos[q * 3 + k]!) as V3;
      out[0]! += dist[p]! * (n[1]! * e[2] - n[2]! * e[1]);
      out[1]! += dist[p]! * (n[2]! * e[0] - n[0]! * e[2]);
      out[2]! += dist[p]! * (n[0]! * e[1] - n[1]! * e[0]);
    }
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) g[v * 3 + k]! += out[k]!;
  }
  for (let v = 0; v < s.vn; v++) {
    const l = Math.hypot(g[v * 3]!, g[v * 3 + 1]!, g[v * 3 + 2]!) || 1;
    for (let k = 0; k < 3; k++) g[v * 3 + k]! /= l;
  }
  return g;
}

/** 分線在哪裡：頭頂前半部，左邊的頭髮往左下、右邊往右下，找最能分開的位置 */
function findPart(s: Surface, k: Skull, axis: Float32Array, sure: Float32Array): number {
  const bins = new Float32Array(33);
  for (let v = 0; v < s.vn; v++) {
    const p = toHead(k, s.pos[v * 3]!, s.pos[v * 3 + 1]!, s.pos[v * 3 + 2]!);
    if (p[1] < 0.75 || p[2] < -0.15 || Math.abs(p[0]) > 0.8) continue;
    const n = s.normal[v * 3 + 1]!;
    if (n < 0.3) continue;
    const d = toHead(
      { ...k, center: [0, 0, 0], r: 1 },
      axis[v * 3]!,
      axis[v * 3 + 1]!,
      axis[v * 3 + 2]!,
    );
    const i = Math.round((p[0] + 0.8) * 20);
    bins[i]! +=
      Math.sign(d[0] * d[2]) * Math.min(1, Math.abs(d[0] * d[2]) * 3) * sure[v]! * s.varea[v]!;
  }
  let all = 0;
  for (const b of bins) all += Math.abs(b);
  if (!all) return 0;
  let best = 0;
  let most = -Infinity;
  let left = 0;
  let right = 0;
  for (const b of bins) right += b;
  for (let i = 0; i < bins.length; i++) {
    const v = (right - left) / all - Math.abs(i / 20 - 0.8) * 0.25;
    if (v > most) {
      most = v;
      best = i / 20 - 0.8;
    }
    left += bins[i]!;
    right -= bins[i]!;
  }
  return Math.max(-0.6, Math.min(0.6, best));
}

export interface FlowOptions {
  parting: Parting;
  /** 線索往旁邊補多遠：0＝照雕刻的細節、1＝很順 */
  smooth: number;
}

export function findFlow(s: Surface, k: Skull, { parting, smooth }: FlowOptions): Flow {
  const T = evidence(s);
  const { vn } = s;
  /* 每一點的線索先變成「方向 × 可信度」 */
  let mean = 0;
  for (let v = 0; v < vn; v++) mean += T[v * 6]! + T[v * 6 + 3]! + T[v * 6 + 5]!;
  mean /= vn || 1;
  for (let i = 0; i < T.length; i += 6) {
    const m = T[i]! + T[i + 3]! + T[i + 5]!;
    const w = 1 / (m + mean * 0.6);
    for (let q = 0; q < 6; q++) T[i + q]! *= w;
  }
  const spread = (base: Float32Array, rounds: number, pull: number): Float32Array => {
    let a = base.slice();
    let b = new Float32Array(a.length);
    for (let r = 0; r < rounds; r++) {
      for (let v = 0; v < vn; v++) {
        let sum = pull;
        const o = v * 6;
        for (let q = 0; q < 6; q++) b[o + q] = base[o + q]! * pull;
        const nx = s.normal[v * 3]!;
        const ny = s.normal[v * 3 + 1]!;
        const nz = s.normal[v * 3 + 2]!;
        for (let i = s.nbrAt[v]!; i < s.nbrAt[v + 1]!; i++) {
          const w = s.nbr[i]!;
          const c = nx * s.normal[w * 3]! + ny * s.normal[w * 3 + 1]! + nz * s.normal[w * 3 + 2]!;
          if (c <= 0.05) continue;
          const t = c * c;
          sum += t;
          for (let q = 0; q < 6; q++) b[o + q]! += a[w * 6 + q]! * t;
        }
        for (let q = 0; q < 6; q++) b[o + q]! /= sum;
      }
      [a, b] = [b, a];
    }
    return a;
  };
  const edge = Math.sqrt((s.area / s.fn) * 2.3);
  const rounds = Math.round(Math.min(60, Math.max(8, ((0.12 * k.r) / edge) ** 2)));
  const pull = 1.6 * (1 - smooth) ** 2 + 0.12;
  let field = spread(T, rounds, pull);
  const dir = new Float32Array(vn * 3);
  const sure = new Float32Array(vn);
  const out: V3 = [0, 0, 0];
  const read = () => {
    for (let v = 0; v < vn; v++) {
      sure[v] = mainAxis(
        field,
        v,
        s.normal[v * 3]!,
        s.normal[v * 3 + 1]!,
        s.normal[v * 3 + 2]!,
        out,
      );
      dir[v * 3] = out[0];
      dir[v * 3 + 1] = out[1];
      dir[v * 3 + 2] = out[2];
    }
  };
  read();
  const part =
    parting === 'auto'
      ? findPart(s, k, dir, sure)
      : parting === 'left'
        ? -0.38
        : parting === 'right'
          ? 0.38
          : 0;
  /* 髮旋在頭頂偏後面；有分線時整條分線都是起點 */
  const crown = (p: V3): number => {
    const back = -0.28;
    const z = parting === 'whorl' ? back : Math.min(0.62, Math.max(back, p[2]));
    const y = Math.sqrt(Math.max(0.1, 1.1 - z * z));
    return Math.hypot(p[0] - part * (1 - Math.max(0, -z)), Math.max(0, y - p[1]), p[2] - z);
  };
  const dist = distances(s, k, crown);
  const up = rise(s, dist);
  /* 加上「離開髮根」的方向，再抹一次 */
  for (let v = 0; v < vn; v++) {
    const [x, y, z] = [up[v * 3]!, up[v * 3 + 1]!, up[v * 3 + 2]!];
    const w = 0.1 + 0.22 * (1 - Math.min(1, sure[v]! * 2.2));
    const t = [x * x, x * y, x * z, y * y, y * z, z * z];
    for (let q = 0; q < 6; q++) T[v * 6 + q]! += t[q]! * w;
  }
  field = spread(T, rounds, pull);
  read();
  for (let v = 0; v < vn; v++) {
    const d =
      dir[v * 3]! * up[v * 3]! +
      dir[v * 3 + 1]! * up[v * 3 + 1]! +
      dir[v * 3 + 2]! * up[v * 3 + 2]!;
    if (d < 0) for (let q = 0; q < 3; q++) dir[v * 3 + q]! *= -1;
  }
  return { dir, sure, dist, part };
}
