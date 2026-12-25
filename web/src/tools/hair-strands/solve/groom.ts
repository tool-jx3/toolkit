/**
 * 長出髮絲：在表面撒種子，順著髮流往兩頭走成一條線，切掉折返的部分，往裡面塞進厚度，
 * 髮根接到頭皮，再分成一束一束。每一根的點數都一樣，後面的造型（finish.ts）、畫面與存檔都用這一份。
 */
import { buildTree, cast, nearest, type Tree } from './bvh';
import { type Flow, findFlow, type Parting, toHead } from './flow';
import { type Front, findSkull, frontAxis, type Skull, skullAt, skullOf, type V3 } from './head';
import { buildSurface, type RawMesh, type Surface } from './surface';
import { walk } from './trace';

export const KINDS = ['hair', 'beard'] as const;
export type Kind = (typeof KINDS)[number];
export interface GrowOptions {
  kind: Kind;
  /** 幾根 */
  count: number;
  /** 一根幾個點 */
  points: number;
  front: Front;
  parting: Parting;
  /** 0～1 */
  smooth: number;
  /** 往裡面塞多深（0～1） */
  depth: number;
  /** 往外蓬（−1～1） */
  loft: number;
  /** 鬍子一根多長：臉寬的幾成 */
  length: number;
  seed: number;
}
export interface Strands {
  n: number;
  points: number;
  pos: Float32Array;
  /** 原本表面朝外的方向 */
  normal: Float32Array;
  color: Float32Array;
  /** 每一點被旁邊的頭髮遮住多少（0＝全亮、1＝全暗） */
  shade: Float32Array;
  length: Float32Array;
  /** 每一根屬於哪一束 */
  lock: Uint16Array;
  /** 每一束的代表是哪一根 */
  lead: Uint32Array;
  /** 從模型的哪一片長出來的 */
  piece: Int32Array;
  /** 接到頭皮的根 */
  rooted: Uint8Array;
  /** 換過座標之後的頭：平均半徑 1、中心在原點、臉朝 +z */
  skull: Skull;
  /** 原本的頭在哪裡、多大、臉朝哪邊：匯出時換回去 */
  frame: Frame;
  part: number;
  /** 來源的顏色平均（沒有顏色時 null） */
  tint: V3 | null;
  report: { faces: number; parts: number; ms: number; skipped: number };
}

/** 原本的座標 → 以頭為準的座標 */
export interface Frame {
  center: V3;
  r: number;
  front: V3;
}
/** 換成以頭為準的座標（方向用 move＝0、scale＝1） */
export function intoFrame(p: Float32Array, f: Frame, move = 1, scale = 1 / f.r): Float32Array {
  const [cx, cy, cz] = f.center.map((v) => v * move) as V3;
  const [fx, , fz] = f.front;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i]! - cx;
    const y = p[i + 1]! - cy;
    const z = p[i + 2]! - cz;
    p[i] = (x * fz - z * fx) * scale;
    p[i + 1] = y * scale;
    p[i + 2] = (x * fx + z * fz) * scale;
  }
  return p;
}
/** 換回原本的座標 */
export function outOfFrame(p: Float32Array, f: Frame): Float32Array {
  const [cx, cy, cz] = f.center;
  const [fx, , fz] = f.front;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i]! * f.r;
    const z = p[i + 2]! * f.r;
    p[i] = x * fz + z * fx + cx;
    p[i + 1] = p[i + 1]! * f.r + cy;
    p[i + 2] = -x * fx + z * fz + cz;
  }
  return p;
}

export const random = (seed: number): (() => number) => {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export type Progress = (part: number, step: 'surface' | 'flow' | 'grow' | 'lock') => void;

/** 裡面塞了一顆假頭的模型（AI 做的常常有）：貼著頭的球面、朝外、外面沒有頭髮的臉部 */
function headFaces(s: Surface, k: Skull): Uint8Array {
  const use = new Uint8Array(s.fn).fill(1);
  if (k.given) return use;
  const near = new Float32Array(s.parts);
  const all = new Float32Array(s.parts);
  const front = new Float32Array(s.parts);
  for (let f = 0; f < s.fn; f++) {
    const c = faceMid(s, f);
    const at = skullAt(k, ...c);
    all[s.part[f]!]! += s.farea[f]!;
    if (at < 1.1 && at > 0.86) {
      near[s.part[f]!]! += s.farea[f]!;
      const p = toHead(k, ...c);
      if (p[2] > 0.72 && Math.abs(p[1] + 0.1) < 0.45) front[s.part[f]!]! += s.farea[f]!;
    }
  }
  /* 臉的地方有一整片球面才算有假頭；短瀏海貼著額頭的不算 */
  const mask = front.reduce((a, b) => a + b, 0) > k.r * k.r * 0.8;
  for (let f = 0; f < s.fn; f++) {
    const c = faceMid(s, f);
    const p = toHead(k, ...c);
    const at = skullAt(k, ...c);
    const out =
      s.fnormal[f * 3]! * (c[0] - k.center[0]) +
      s.fnormal[f * 3 + 1]! * (c[1] - k.center[1]) +
      s.fnormal[f * 3 + 2]! * (c[2] - k.center[2]);
    /* 整片都貼著球面、連臉也有的就是假頭；連在頭髮上的只拿掉臉的部分 */
    const i = s.part[f]!;
    const whole = near[i]! / all[i]! > 0.93 && front[i]! > k.r * k.r * 0.45;
    const face = mask && at < 1.045 && p[2] > 0.25 && p[1] < 0.62 && out > 0;
    if (whole || face || at < 0.8) use[f] = 0;
  }
  /* 整頂都被當成假頭（像帽子一樣包住整顆頭的）：那就都是頭髮 */
  return use.some(Boolean) ? use : use.fill(1);
}
const faceMid = (s: Surface, f: number): V3 => {
  const [a, b, c] = [s.tri[f * 3]! * 3, s.tri[f * 3 + 1]! * 3, s.tri[f * 3 + 2]! * 3];
  return [0, 1, 2].map((i) => (s.pos[a + i]! + s.pos[b + i]! + s.pos[c + i]!) / 3) as V3;
};

/** 切掉折返：往根走時離髮根的距離該變小、往尾走時該變大；回傳留到第幾點 */
function trim(dist: number[], way: 1 | -1, slack: number): number {
  let best = 0;
  for (let i = 1; i < dist.length; i++) {
    if ((dist[i]! - dist[best]!) * way > 0) best = i;
    else if ((dist[best]! - dist[i]!) * way > slack) return best;
  }
  return dist.length - 1;
}

/** 沿著折線每 step 取一點；on 是每一段在哪一面，at 收每一點在哪一面 */
function even(p: number[], on: number[], step: number, at: number[]): number[] {
  const out = [p[0]!, p[1]!, p[2]!];
  at.push(on[0]!);
  let left = step;
  for (let i = 3; i < p.length; i += 3) {
    let [x, y, z] = [p[i - 3]!, p[i - 2]!, p[i - 1]!];
    let l = Math.hypot(p[i]! - x, p[i + 1]! - y, p[i + 2]! - z);
    while (l >= left && l > 0) {
      const t = left / l;
      x += (p[i]! - x) * t;
      y += (p[i + 1]! - y) * t;
      z += (p[i + 2]! - z) * t;
      out.push(x, y, z);
      at.push(on[i / 3 - 1]!);
      l -= left;
      left = step;
    }
    left -= l;
  }
  out.push(p.at(-3)!, p.at(-2)!, p.at(-1)!);
  at.push(on.at(-1)!);
  return out;
}

/** 短短一段就轉了大半圈＝走過了髮尾的尖端：在尖端切斷，留下種子這一邊 */
function sharpTurn(p: number[], from: number, reach: number): [number, number] {
  const n = p.length / 3;
  let lo = 0;
  let hi = n - 1;
  const turn = (i: number): number => {
    const a = i - reach;
    const b = i + reach;
    if (a < 0 || b >= n) return 1;
    const u = [0, 1, 2].map((k) => p[i * 3 + k]! - p[a * 3 + k]!);
    const v = [0, 1, 2].map((k) => p[b * 3 + k]! - p[i * 3 + k]!);
    return (
      (u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!) /
      ((Math.hypot(...u) || 1) * (Math.hypot(...v) || 1))
    );
  };
  for (let i = from; i < n; i++)
    if (turn(i) < -0.2) {
      hi = i;
      break;
    }
  for (let i = from - 1; i >= 0; i--)
    if (turn(i) < -0.2) {
      lo = i;
      break;
    }
  return [lo, hi];
}

/** 折線平均分成 n 點，寫進 out */
export function resample(p: ArrayLike<number>, n: number, out: Float32Array, at: number): number {
  const m = p.length / 3;
  const l = new Float32Array(m);
  for (let i = 1; i < m; i++)
    l[i] =
      l[i - 1]! +
      Math.hypot(
        p[i * 3]! - p[i * 3 - 3]!,
        p[i * 3 + 1]! - p[i * 3 - 2]!,
        p[i * 3 + 2]! - p[i * 3 - 1]!,
      );
  const all = l[m - 1]!;
  let j = 0;
  for (let i = 0; i < n; i++) {
    const w = (all * i) / (n - 1);
    while (j < m - 2 && l[j + 1]! < w) j++;
    const t = Math.min(1, Math.max(0, (w - l[j]!) / (l[j + 1]! - l[j]! || 1)));
    for (let k = 0; k < 3; k++) {
      const a = p[j * 3 + k]!;
      out[at + i * 3 + k] = a + (p[j * 3 + 3 + k]! - a) * t;
    }
  }
  return all;
}

export interface GrowInput {
  hair: RawMesh;
  head?: RawMesh | null;
}

export function grow({ hair, head }: GrowInput, o: GrowOptions, tell?: Progress): Strands {
  const t0 = performance.now();
  tell?.(0, 'surface');
  const s = buildSurface(hair);
  if (!s.fn) throw new Error('empty');
  const tree = buildTree(s.pos, s.tri);
  const beard = o.kind === 'beard';
  let skull: Skull;
  if (head) skull = skullOf(head.pos, frontAxis(o.front));
  else if (beard) {
    /* 只有鬍子：臉在鬍子後面 */
    const f = frontAxis(o.front);
    const wide = (Math.abs(f[0]) > 0.5 ? s.max[2] - s.min[2] : s.max[0] - s.min[0]) * 0.52;
    const c: V3 = [
      (s.min[0] + s.max[0]) / 2 - f[0] * wide * 0.7,
      s.max[1] + wide * 0.2,
      (s.min[2] + s.max[2]) / 2 - f[2] * wide * 0.7,
    ];
    skull = { center: c, radii: [wide, wide, wide], r: wide, front: f, given: false };
  } else skull = findSkull(s, tree, o.front);
  const R = skull.r;
  const headTree = head ? buildTree(head.pos, head.idx) : null;
  tell?.(0.15, 'flow');
  const flow: Flow = findFlow(s, skull, { parting: o.parting, smooth: o.smooth });
  tell?.(0.35, 'grow');

  const use = beard ? new Uint8Array(s.fn).fill(1) : headFaces(s, skull);
  let skipped = 0;
  /* 每一面的份量：朝著頭的裡側看不到，少種一點 */
  const sum = new Float64Array(s.fn + 1);
  for (let f = 0; f < s.fn; f++) {
    let w = s.farea[f]!;
    if (!use[f]) {
      w = 0;
      skipped++;
    } else {
      const c = faceMid(s, f);
      const d = [c[0] - skull.center[0], c[1] - skull.center[1], c[2] - skull.center[2]];
      const l = Math.hypot(d[0]!, d[1]!, d[2]!) || 1;
      const out =
        (s.fnormal[f * 3]! * d[0]! +
          s.fnormal[f * 3 + 1]! * d[1]! +
          s.fnormal[f * 3 + 2]! * d[2]!) /
        l;
      /* 貼著頭皮的那一層最容易露出來，多種一點 */
      if (!beard && skullAt(skull, ...c) < 1.12) w *= 1.5;
      if (beard) w *= out < -0.1 ? 0 : 1;
      else if (out < -0.15 && skullAt(skull, ...c) < 1.5) w *= 0.2;
    }
    sum[f + 1] = sum[f]! + w;
  }
  const total = sum[s.fn]!;
  if (!(total > 0)) throw new Error('empty');

  const rnd = random(o.seed + 11);
  const N = o.points;
  const pos = new Float32Array(o.count * N * 3);
  const normal = new Float32Array(o.count * N * 3);
  const color = new Float32Array(o.count * N * 3);
  const length = new Float32Array(o.count);
  const partOf = new Int32Array(o.count);
  const rooted = new Uint8Array(o.count);
  const worn = new Float32Array(s.fn);
  const pick = (): number => {
    const x = rnd() * total;
    let a = 0;
    let b = s.fn;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (sum[m]! <= x) a = m;
      else b = m;
    }
    return a;
  };
  /* 這附近種了多少：自己和三個鄰居一起算 */
  const thick = (f: number): number => {
    let l = worn[f]!;
    let a = s.farea[f]!;
    for (let k = 0; k < 3; k++) {
      const e = s.adj[f * 3 + k]!;
      if (e < 0) continue;
      const g = (e / 3) | 0;
      l += worn[g]!;
      a += s.farea[g]!;
    }
    return l / a;
  };
  const step = R * 0.02;
  const far = R * (beard ? 2.5 : 9);
  const faceDist = (f: number) =>
    (flow.dist[s.tri[f * 3]!]! + flow.dist[s.tri[f * 3 + 1]!]! + flow.dist[s.tri[f * 3 + 2]!]!) / 3;
  const T = 48;
  const fine = new Float32Array(T * 3);
  const deep = new Float32Array(T);
  const wide = new Float32Array(T);
  let n = 0;
  let tries = 0;
  const shortest = beard ? R * 0.02 : R * 0.12;
  while (n < o.count && tries < o.count * 6) {
    tries++;
    if ((tries & 1023) === 0) tell?.(0.35 + 0.45 * (n / o.count), 'grow');
    let f = pick();
    let least = thick(f);
    for (let i = 0; i < 4; i++) {
      const g = pick();
      const t = thick(g);
      if (t < least) {
        least = t;
        f = g;
      }
    }
    /* 面上隨便一點 */
    let u = rnd();
    let v = rnd();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const [A, B, C] = [s.tri[f * 3]! * 3, s.tri[f * 3 + 1]! * 3, s.tri[f * 3 + 2]! * 3];
    const q = [0, 1, 2].map(
      (k) =>
        s.pos[A + k]! + (s.pos[B + k]! - s.pos[A + k]!) * u + (s.pos[C + k]! - s.pos[A + k]!) * v,
    ) as V3;
    const back = walk(s, flow, f, ...q, -1, far);
    const fore = walk(s, flow, f, ...q, 1, far);
    const d0 = faceDist(f);
    const slack = R * 0.1;
    const b = trim([d0, ...back.faces.map(faceDist)], -1, slack);
    const e = trim([d0, ...fore.faces.map(faceDist)], 1, slack);
    const line: number[] = [];
    const on: number[] = [];
    for (let i = b - 1; i >= 0; i--) {
      line.push(back.pts[i * 3]!, back.pts[i * 3 + 1]!, back.pts[i * 3 + 2]!);
      on.push(back.faces[i]!);
    }
    line.push(...q);
    for (let i = 0; i < e; i++) {
      line.push(fore.pts[i * 3]!, fore.pts[i * 3 + 1]!, fore.pts[i * 3 + 2]!);
      on.push(fore.faces[i]!);
    }
    if (line.length < 9) {
      worn[f]! += Math.sqrt(s.farea[f]!) * 0.5;
      continue;
    }
    let at: number[] = [];
    let p = even(line, on, step, at);
    /* 種子大概在第幾點 */
    let seedAt = 0;
    let close = Infinity;
    for (let i = 0; i < p.length / 3; i++) {
      const d = Math.hypot(p[i * 3]! - q[0], p[i * 3 + 1]! - q[1], p[i * 3 + 2]! - q[2]);
      if (d < close) {
        close = d;
        seedAt = i;
      }
    }
    let [lo, hi] = sharpTurn(p, seedAt, 3);
    if (beard) {
      /* 鬍子：從種子往尾端取一小段 */
      const want = Math.max(2, Math.round((o.length * (0.7 + 0.6 * rnd()) * R) / step));
      const start = Math.max(lo, Math.min(hi - want, seedAt - Math.round(want * rnd())));
      lo = Math.max(lo, start);
      hi = Math.min(hi, lo + want);
    }
    p = p.slice(lo * 3, hi * 3 + 3);
    at = at.slice(lo, hi + 1);
    const size = (p.length / 3) * step;
    /* 記下種過的地方（切掉的部分不算） */
    for (const [w, m] of [
      [back, b],
      [fore, e],
    ] as const) {
      let [x, y, z] = q;
      for (let i = 0; i < m; i++) {
        const [a, c, d] = [w.pts[i * 3]!, w.pts[i * 3 + 1]!, w.pts[i * 3 + 2]!];
        worn[w.faces[i]!]! += Math.hypot(a - x, c - y, d - z) * (beard ? o.length / 3 : 1);
        [x, y, z] = [a, c, d];
      }
    }
    if (size < shortest || p.length < 9) continue;
    /* 貼著頭皮的短髮要是橫著長（髮際線的邊上常常有），看起來像貼歪的假睫毛，不要 */
    if (!beard && size < R * 0.7) {
      const away = Math.abs(faceDist(at.at(-1)!) - faceDist(at[0]!));
      const end = p.length - 3;
      const flat =
        skullAt(skull, p[0]!, p[1]!, p[2]!) < 1.16 &&
        skullAt(skull, p[end]!, p[end + 1]!, p[end + 2]!) < 1.16;
      if (flat && away < size * 0.6) continue;
    }

    resample(p, T, fine, 0);
    /* 沿路抹平：三角形的稜角不要 */
    for (let r = 0; r < 5; r++)
      for (let i = 1; i < T - 1; i++)
        for (let k = 0; k < 3; k++)
          fine[i * 3 + k] =
            fine[i * 3 + k]! * 0.5 + (fine[i * 3 - 3 + k]! + fine[i * 3 + 3 + k]!) * 0.25;
    /* 每一點朝外的方向、厚度、顏色 */
    const nrm = new Float32Array(T * 3);
    const col = new Float32Array(T * 3);
    for (let i = 0; i < T; i++) {
      const [x, y, z] = [fine[i * 3]!, fine[i * 3 + 1]!, fine[i * 3 + 2]!];
      const g = at[Math.round((i / (T - 1)) * (at.length - 1))]!;
      const w = weights(s, g, x, y, z);
      for (let c = 0; c < 3; c++) {
        const v3 = s.tri[g * 3 + c]! * 3;
        for (let k = 0; k < 3; k++) {
          nrm[i * 3 + k]! += s.normal[v3 + k]! * w[c]!;
          col[i * 3 + k]! += s.color[v3 + k]! * w[c]!;
        }
      }
      const l = Math.hypot(nrm[i * 3]!, nrm[i * 3 + 1]!, nrm[i * 3 + 2]!) || 1;
      for (let k = 0; k < 3; k++) nrm[i * 3 + k]! /= l;
      const [a, c, d] = [nrm[i * 3]!, nrm[i * 3 + 1]!, nrm[i * 3 + 2]!];
      const e0 = R * 0.004;
      const hit =
        i % 3 === 0 ? cast(tree, x - a * e0, y - c * e0, z - d * e0, -a, -c, -d, R * 0.6) : null;
      wide[i] = i % 3 === 0 ? (hit ? hit.t : R * 0.03) : wide[i - 1]!;
    }
    for (let r = 0; r < 6; r++) {
      deep.set(wide);
      for (let i = 0; i < T; i++)
        wide[i] = (deep[Math.max(0, i - 1)]! + deep[i]! + deep[Math.min(T - 1, i + 1)]!) / 3;
    }
    /* 一半在表面、一半往裡面塞 */
    const layer = rnd() < 0.45 ? rnd() * 0.12 : rnd() ** 0.8;
    const sway = rnd() * 0.3;
    for (let i = 0; i < T; i++) {
      const t = i / (T - 1);
      const w = wide[i]!;
      let d: number;
      if (beard) d = w * 0.96 * (1 - t) ** (0.7 + layer * 0.7) + w * 0.25 * layer * t;
      else
        d =
          Math.min(w * 0.5, R * 0.11) *
          Math.min(1, layer + sway * Math.sin(t * 5 + layer * 20) * layer) *
          o.depth *
          (1 - t ** 4 * 0.5);
      d -= o.loft * R * 0.06 * Math.sin(Math.min(1, t * 2.2) * (Math.PI / 2)) * (1 - layer * 0.5);
      for (let k = 0; k < 3; k++) fine[i * 3 + k]! -= nrm[i * 3 + k]! * d;
    }
    /* 髮根接到頭皮 */
    let path: ArrayLike<number> = fine;
    const at0 = skullAt(skull, fine[0]!, fine[1]!, fine[2]!);
    let root = false;
    if (!beard && at0 > 0.98 && at0 < 1.75) {
      const tx = fine[9]! - fine[0]!;
      const ty = fine[10]! - fine[1]!;
      const tz = fine[11]! - fine[2]!;
      const l = Math.hypot(tx, ty, tz) || 1;
      const gap = (at0 - 1) * R;
      const c: V3 = [
        fine[0]! - (tx / l) * gap * 0.9,
        fine[1]! - (ty / l) * gap * 0.9,
        fine[2]! - (tz / l) * gap * 0.9,
      ];
      const m = skullAt(skull, ...c) || 1;
      const g = [0, 1, 2].map(
        (k) => skull.center[k]! + ((c[k]! - skull.center[k]!) / m) * 0.985,
      ) as V3;
      /* 根部彎出來：頭皮 → 中間 → 原本的第一點 */
      const more: number[] = [];
      const M = Math.max(2, Math.min(10, Math.round(gap / (R * 0.03))));
      const mid = [0, 1, 2].map(
        (k) => fine[k]! - ([tx, ty, tz][k]! / l) * gap * 0.45 + (g[k]! - fine[k]!) * 0.12,
      );
      for (let i = 0; i < M; i++) {
        const t = i / M;
        for (let k = 0; k < 3; k++)
          more.push(g[k]! * (1 - t) ** 2 + 2 * mid[k]! * t * (1 - t) + fine[k]! * t * t);
      }
      path = [...more, ...fine];
      root = true;
    }
    const extra = path.length / 3 - T;
    const o3 = n * N * 3;
    length[n] = resample(path, N, pos, o3);
    /* 不可以穿進頭裡 */
    for (let i = 0; i < N; i++) {
      const a = o3 + i * 3;
      const [x, y, z] = [pos[a]!, pos[a + 1]!, pos[a + 2]!];
      const m = skullAt(skull, x, y, z);
      const need = root && i < 2 ? 0.98 : 1.005;
      if (!beard && !headTree && m < need && m > 0.3)
        for (let k = 0; k < 3; k++)
          pos[a + k] = skull.center[k]! + ((pos[a + k]! - skull.center[k]!) * need) / m;
      else if (headTree) {
        const h = nearest(headTree, x, y, z, R * 0.25);
        if (h && head) {
          const g = faceNormal(head, h.face);
          const side = (x - h.x) * g[0] + (y - h.y) * g[1] + (z - h.z) * g[2];
          const lift = i === 0 ? 0 : R * 0.008;
          if (side < lift) {
            pos[a] = h.x + g[0] * lift;
            pos[a + 1] = h.y + g[1] * lift;
            pos[a + 2] = h.z + g[2] * lift;
          }
        }
      }
    }
    for (let i = 0; i < N; i++) {
      const j = Math.min(T - 1, Math.max(0, Math.round((i / (N - 1)) * (T + extra - 1) - extra)));
      for (let k = 0; k < 3; k++) {
        normal[o3 + i * 3 + k] = nrm[j * 3 + k]!;
        color[o3 + i * 3 + k] = col[j * 3 + k]!;
      }
    }
    partOf[n] = s.part[f]!;
    rooted[n] = root ? 1 : 0;
    n++;
  }
  if (n < 8) throw new Error('empty');
  tell?.(0.82, 'lock');
  const P = pos.slice(0, n * N * 3);
  const { lock, lead } = bundle(P, n, N, partOf, R, o.seed, Math.min(420, Math.round(n / 36)));
  const shade = occlude(P, normal, R);
  let tint: V3 | null = null;
  if (hair.color) {
    const t = [0, 0, 0];
    for (let i = 0; i < n * N * 3; i++) t[i % 3]! += color[i]!;
    tint = t.map((x) => x / (n * N)) as V3;
  }
  const frame: Frame = { center: skull.center, r: R, front: skull.front };
  intoFrame(P, frame);
  const nn = intoFrame(normal.slice(0, n * N * 3), frame, 0, 1);
  const sideways = Math.abs(skull.front[0]) > 0.5;
  return {
    n,
    points: N,
    pos: P,
    normal: nn,
    color: color.slice(0, n * N * 3),
    shade,
    length: length.slice(0, n).map((l) => l / R),
    lock,
    lead,
    piece: partOf.slice(0, n),
    rooted: rooted.slice(0, n),
    skull: {
      center: [0, 0, 0],
      radii: [
        skull.radii[sideways ? 2 : 0] / R,
        skull.radii[1] / R,
        skull.radii[sideways ? 0 : 2] / R,
      ],
      r: 1,
      front: [0, 0, 1],
      given: skull.given,
    },
    frame,
    part: flow.part,
    tint,
    report: { faces: s.fn, parts: s.parts, ms: performance.now() - t0, skipped },
  };
}

export const faceNormal = (m: RawMesh, f: number): V3 => {
  const [a, b, c] = [m.idx[f * 3]! * 3, m.idx[f * 3 + 1]! * 3, m.idx[f * 3 + 2]! * 3];
  const u = [0, 1, 2].map((k) => m.pos[b + k]! - m.pos[a + k]!) as V3;
  const v = [0, 1, 2].map((k) => m.pos[c + k]! - m.pos[a + k]!) as V3;
  const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
};

/** 點在三角形裡的比例 */
function weights(s: Surface, f: number, x: number, y: number, z: number): V3 {
  const [a, b, c] = [s.tri[f * 3]! * 3, s.tri[f * 3 + 1]! * 3, s.tri[f * 3 + 2]! * 3];
  const w: V3 = [0, 0, 0];
  let all = 0;
  for (const [i, p, q] of [
    [0, b, c],
    [1, c, a],
    [2, a, b],
  ] as const) {
    const e = [0, 1, 2].map((k) => s.pos[q + k]! - s.pos[p + k]!) as V3;
    const r = [x - s.pos[p]!, y - s.pos[p + 1]!, z - s.pos[p + 2]!] as V3;
    const v =
      (e[1] * r[2] - e[2] * r[1]) * s.fnormal[f * 3]! +
      (e[2] * r[0] - e[0] * r[2]) * s.fnormal[f * 3 + 1]! +
      (e[0] * r[1] - e[1] * r[0]) * s.fnormal[f * 3 + 2]!;
    w[i] = Math.max(0, v);
    all += w[i];
  }
  return all > 0 ? [w[0] / all, w[1] / all, w[2] / all] : [1, 0, 0];
}

/** 走向、位置相近的分成一束（大約 most 束）；不同片的盡量分開 */
export function bundle(
  pos: Float32Array,
  n: number,
  N: number,
  part: Int32Array,
  R: number,
  seed: number,
  most: number,
): { lock: Uint16Array; lead: Uint32Array } {
  const at = [0.12, 0.35, 0.65, 0.95].map((t) => Math.round(t * (N - 1)));
  const D = at.length * 3;
  const F = new Float32Array(n * D);
  for (let i = 0; i < n; i++)
    at.forEach((a, j) => {
      for (let k = 0; k < 3; k++) F[i * D + j * 3 + k] = pos[(i * N + a) * 3 + k]! / R;
    });
  const G = Math.max(1, Math.min(most, n));
  const rnd = random(seed + 77);
  const mid = new Float32Array(G * D);
  const mp = new Int32Array(G);
  for (let g = 0; g < G; g++) {
    /* 平均跳著取，再加一點亂 */
    const i = Math.min(n - 1, Math.floor(((g + rnd()) / G) * n));
    mid.set(F.subarray(i * D, i * D + D), g * D);
    mp[g] = part[i]!;
  }
  const lock = new Uint16Array(n);
  const dist = new Float32Array(n);
  const assign = () => {
    for (let i = 0; i < n; i++) {
      let best = Infinity;
      let b = 0;
      for (let g = 0; g < G; g++) {
        let d = mp[g] === part[i] ? 0 : 0.35;
        for (let k = 0; k < D && d < best; k++) d += (F[i * D + k]! - mid[g * D + k]!) ** 2;
        if (d < best) {
          best = d;
          b = g;
        }
      }
      lock[i] = b;
      dist[i] = best;
    }
  };
  for (let round = 0; round < 4; round++) {
    assign();
    const c = new Float32Array(G);
    const m = new Float32Array(G * D);
    for (let i = 0; i < n; i++) {
      c[lock[i]!]!++;
      for (let k = 0; k < D; k++) m[lock[i]! * D + k]! += F[i * D + k]!;
    }
    for (let g = 0; g < G; g++)
      if (c[g]) for (let k = 0; k < D; k++) mid[g * D + k] = m[g * D + k]! / c[g]!;
  }
  assign();
  /* 空的束拿掉；代表＝最靠近中間的那一根 */
  const lead: number[] = [];
  const to = new Int32Array(G).fill(-1);
  const near = new Float32Array(G).fill(Infinity);
  for (let i = 0; i < n; i++) {
    const g = lock[i]!;
    if (to[g]! < 0) {
      to[g] = lead.length;
      lead.push(i);
    }
    if (dist[i]! < near[g]!) {
      near[g] = dist[i]!;
      lead[to[g]!] = i;
    }
  }
  for (let i = 0; i < n; i++) lock[i] = to[lock[i]!]!;
  return { lock, lead: Uint32Array.from(lead) };
}

/** 頭皮上哪裡長著頭髮（0～1）：染成髮根的顏色用。頭和髮絲要在同一個座標；只看根部，垂在臉上的不算 */
export function scalpOf(
  head: Float32Array,
  s: Pick<Strands, 'pos' | 'n' | 'points' | 'rooted'>,
): Float32Array {
  const cell = 0.08;
  const at = (x: number, y: number, z: number) => ((x + 60) * 121 + y + 60) * 121 + z + 60;
  const count = new Map<number, number>();
  const near = Math.max(2, Math.round(s.points * 0.3));
  for (let i = 0; i < s.n; i++) {
    if (!s.rooted[i]) continue;
    for (let j = 0; j < near; j++) {
      const o = (i * s.points + j) * 3;
      const [x, y, z] = [s.pos[o]!, s.pos[o + 1]!, s.pos[o + 2]!];
      if (x * x + y * y + z * z > 2.2) continue;
      const k = at(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell));
      count.set(k, (count.get(k) ?? 0) + 1);
    }
  }
  const full = (s.n * near) / 9000;
  return Float32Array.from({ length: head.length / 3 }, (_, i) => {
    const p = [0, 1, 2].map((k) => head[i * 3 + k]! / cell - 0.5);
    if (Math.hypot(...p) * cell > 1.5) return 0;
    const [a, b, c] = p.map(Math.floor) as V3;
    const [u, v, w] = [p[0]! - a, p[1]! - b, p[2]! - c];
    let n = 0;
    for (let x = 0; x < 2; x++)
      for (let y = 0; y < 2; y++)
        for (let z = 0; z < 2; z++)
          n +=
            (count.get(at(a + x, b + y, c + z)) ?? 0) *
            (x ? u : 1 - u) *
            (y ? v : 1 - v) *
            (z ? w : 1 - w);
    const t = Math.min(1, n / full);
    return t * t * (3 - 2 * t);
  });
}

/** 往外看被多少頭髮擋住 */
export function occlude(pos: Float32Array, normal: Float32Array, R: number): Float32Array {
  const m = pos.length / 3;
  const cell = R * 0.085;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) {
    const k = i % 3;
    if (pos[i]! < lo[k]!) lo[k] = pos[i]!;
    if (pos[i]! > hi[k]!) hi[k] = pos[i]!;
  }
  const size = lo.map((l, k) => Math.min(160, Math.ceil((hi[k]! - l) / cell) + 3));
  const [X, Y, Z] = size as V3;
  let g = new Float32Array(X * Y * Z);
  const spot = (x: number, y: number, z: number) => {
    const a = Math.min(X - 1, Math.max(0, Math.round((x - lo[0]!) / cell) + 1));
    const b = Math.min(Y - 1, Math.max(0, Math.round((y - lo[1]!) / cell) + 1));
    const c = Math.min(Z - 1, Math.max(0, Math.round((z - lo[2]!) / cell) + 1));
    return a + X * (b + Y * c);
  };
  for (let i = 0; i < m; i++) g[spot(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!)]! += 1;
  let full = 0;
  let cells = 0;
  for (const v of g)
    if (v) {
      full += v;
      cells++;
    }
  full /= cells || 1;
  for (let i = 0; i < g.length; i++) g[i] = Math.min(1, g[i]! / full);
  for (const d of [1, X, X * Y]) {
    const b = new Float32Array(g.length);
    for (let i = 0; i < g.length; i++)
      b[i] = g[i]! * 0.5 + ((g[i - d] ?? 0) + (g[i + d] ?? 0)) * 0.25;
    g = b;
  }
  const out = new Float32Array(m);
  for (let i = 0; i < m; i++) {
    const [x, y, z] = [pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!];
    const [a, b, c] = [normal[i * 3]!, normal[i * 3 + 1]!, normal[i * 3 + 2]!];
    let v = 0;
    for (const [d, w] of [
      [1, 0.3],
      [2, 0.35],
      [3.2, 0.3],
      [4.6, 0.25],
    ] as const) {
      const l = d * cell;
      v += g[spot(x + a * l, y + b * l, z + c * l)]! * w;
      v += g[spot(x + a * l * 0.5, y + b * l * 0.5 + l * 0.8, z + c * l * 0.5)]! * w * 0.45;
    }
    out[i] = Math.min(1, v / 1.45);
  }
  return out;
}

export type { Tree };
