/**
 * 照設定圖捏出草模（規格 3.3）。純計算，在 Worker 裡跑。
 *
 * 1. 正面（和背面平均）的剪影裡解「邊緣是 0、裡面往上鼓」的方程式，得到每一點大概多厚；
 * 2. 有側面時，每一列的前後寬度與中心照側面；
 * 3. 斜的視圖先左右對齊，再把多出來的角削掉；
 * 4. 換成網格、撫平，每個面從看得最清楚、沒被擋住的那一張取顏色。
 */
import { distanceField } from '@/core/image/effects';
import type { Pose2 } from './check';
import { bestShift } from './compare';
import { across, GRID, gapOf, HIGH, LOW, type Mask, RAD, rowAt } from './space';

export interface HullOptions {
  /** 每個身高切幾格 */
  cells: number;
  /** 0～100：撫平 */
  smooth: number;
  /** 0～100：剖面多圓（0＝接近方形） */
  round: number;
  /** 沒有側面時鼓多厚（百分比） */
  thick: number;
  /** 左右做成對稱 */
  mirror: boolean;
}
export interface Draft {
  position: Float32Array;
  normal: Float32Array;
  /** 貼圖：每張視圖一格，照 tilesOf 排；v 從上面算起 */
  uv: Float32Array;
  index: Uint32Array;
  /** 貼圖裡每一格是哪一張視圖 */
  views: string[];
  /** 和其他張合不起來、沒有用來捏的視圖 */
  skipped: string[];
}

/** 貼圖排成幾欄幾列 */
export const tilesOf = (n: number): { cols: number; rows: number } => {
  const cols = Math.ceil(Math.sqrt(n));
  return { cols, rows: Math.ceil(n / cols) };
};

/** 離邊緣多遠（身高的比例），裡面是正的 */
interface Field2 {
  yaw: number;
  /** 要加在畫面左右的位置上，才和立體對得起來 */
  shift: number;
  w: number;
  h: number;
  d: Float32Array;
}
function signed(m: Mask): Float32Array {
  const flip = m.data.map((v) => (v ? 0 : 1));
  const out = distanceField(m.data, m.w, m.h);
  const inner = distanceField(flip, m.w, m.h);
  const d = new Float32Array(out.length);
  for (let i = 0; i < d.length; i++) {
    const v = m.data[i] ? inner[i]! - 0.5 : 0.5 - out[i]!;
    d[i] = Number.isFinite(v) ? v / GRID : m.data[i] ? 1 : -1;
  }
  return d;
}
/** 取一點（兩個方向都補間）；畫面外面當成離邊緣很遠 */
function sample(f: Field2, u: number, y: number): number {
  const x = (u + f.shift) * GRID + (f.w - 1) / 2;
  const r = rowAt(y);
  if (x < 0 || r < 0 || x > f.w - 1 || r > f.h - 1) return -0.1;
  const x0 = Math.min(f.w - 2, Math.floor(x));
  const r0 = Math.min(f.h - 2, Math.floor(r));
  const fx = x - x0;
  const fr = r - r0;
  const i = r0 * f.w + x0;
  const d = f.d;
  return (
    (d[i]! * (1 - fx) + d[i + 1]! * fx) * (1 - fr) +
    (d[i + f.w]! * (1 - fx) + d[i + f.w + 1]! * fx) * fr
  );
}
const averaged = (a: Float32Array, b: Float32Array): Float32Array =>
  a.map((v, i) => (v + b[i]!) / 2);
const flipped = (d: Float32Array, w: number): Float32Array =>
  d.map((_, i) => d[Math.floor(i / w) * w + w - 1 - (i % w)]!);

/** 剪影裡「往上鼓」：長條的剖面剛好是半圓 */
function puff(inside: Uint8Array, nx: number, ny: number, cell: number): Float32Array {
  const u = new Float32Array(nx * ny);
  const list: number[] = [];
  for (let y = 1; y < ny - 1; y++)
    for (let x = 1; x < nx - 1; x++) if (inside[y * nx + x]) list.push(y * nx + x);
  const add = 2 * cell * cell;
  for (let n = 0; n < 260; n++) {
    let most = 0;
    for (const i of list) {
      const next = (u[i - 1]! + u[i + 1]! + u[i - nx]! + u[i + nx]! + add) / 4;
      const d = (next - u[i]!) * 1.86;
      u[i]! += d;
      if (Math.abs(d) > most) most = Math.abs(d);
    }
    if (most < 1e-7) break;
  }
  return u.map((v) => Math.sqrt(Math.max(0, v)));
}
/** 每一列的前後範圍（z）；沒有東西的列照上下最近的 */
function depths(side: Field2, ys: readonly number[]): { mid: number; half: number }[] {
  const out = ys.map((y) => {
    const r = Math.round(rowAt(y));
    let a = 1;
    let b = -1;
    if (r >= 0 && r < side.h)
      for (let x = 0; x < side.w; x++)
        if (side.d[r * side.w + x]! > 0) {
          const z = -((x - (side.w - 1) / 2) / GRID);
          a = Math.min(a, z);
          b = Math.max(b, z);
        }
    return b >= a ? { mid: (a + b) / 2, half: (b - a) / 2 + 0.5 / GRID } : null;
  });
  return out.map((v, i) => {
    if (v) return v;
    for (let k = 1; k < out.length; k++) {
      const near = out[i - k] ?? out[i + k];
      if (near) return near;
    }
    return { mid: 0, half: 0.1 };
  });
}
const soften = (list: Float32Array, times: number): Float32Array => {
  let a = list;
  for (let n = 0; n < times; n++)
    a = a.map((v, i) => (a[Math.max(0, i - 1)]! + 2 * v + a[Math.min(a.length - 1, i + 1)]!) / 4);
  return a;
};

interface Grid {
  nx: number;
  ny: number;
  nz: number;
  cell: number;
  x0: number;
  z0: number;
  f: Float32Array;
}
const at3 = (g: Grid, x: number, y: number, z: number): number => {
  const i = Math.round((x - g.x0) / g.cell);
  const j = Math.round((y - LOW) / g.cell);
  const k = Math.round((z - g.z0) / g.cell);
  return i < 0 || j < 0 || k < 0 || i >= g.nx || j >= g.ny || k >= g.nz
    ? -1
    : g.f[(j * g.nz + k) * g.nx + i]!;
};

/** 立體從這個角度看的剪影 */
function shadowOf(g: Grid, yaw: number, like: Mask): Mask {
  const out: Mask = { w: like.w, h: like.h, data: new Uint8Array(like.data.length) };
  const mid = (like.w - 1) / 2;
  const r = Math.ceil((g.cell * GRID) / 2);
  for (let j = 0; j < g.ny; j++) {
    const row = Math.round(rowAt(LOW + j * g.cell));
    for (let k = 0; k < g.nz; k++)
      for (let i = 0; i < g.nx; i++) {
        if (g.f[(j * g.nz + k) * g.nx + i]! <= 0) continue;
        const u = Math.round(across(g.x0 + i * g.cell, g.z0 + k * g.cell, yaw) * GRID + mid);
        for (let b = -r; b <= r; b++)
          for (let a = -r; a <= r; a++) {
            const [x, y] = [u + a, row + b];
            if (x >= 0 && y >= 0 && x < out.w && y < out.h) out.data[y * out.w + x] = 1;
          }
      }
  }
  return out;
}

export function buildDraft(views: readonly Pose2[], o: HullOptions): Draft {
  const find = (yaw: number) => views.find((v) => gapOf(v.yaw, yaw) < 1);
  const front = find(0);
  const back = find(180);
  const first = front ?? back;
  if (!first) throw new Error('要有正面或背面的圖才捏得出來。');
  const { w, h } = first.mask;
  const plain = (v: Pose2): Field2 => ({ yaw: v.yaw, shift: 0, w, h, d: signed(v.mask) });

  /* 正面＋背面 */
  const face: Field2 = { yaw: 0, shift: 0, w, h, d: new Float32Array(0) };
  const f0 = front && signed(front.mask);
  const b0 = back && flipped(signed(back.mask), w);
  face.d = f0 && b0 ? averaged(f0, b0) : (f0 ?? b0)!;
  if (o.mirror) face.d = averaged(face.d, flipped(face.d, w));
  /* 側面：看到角色左邊的那一張為準 */
  const sides = views.filter((v) => gapOf(v.yaw, 90) <= 25 || gapOf(v.yaw, 270) <= 25);
  let side: Field2 | null = null;
  for (const v of sides) {
    const d = gapOf(v.yaw, 90) <= 25 ? signed(v.mask) : flipped(signed(v.mask), w);
    side = { yaw: 90, shift: 0, w, h, d: side ? averaged(side.d, d) : d };
  }

  /* 格子 */
  const cell = 1 / o.cells;
  let wide = 0.05;
  let deep = 0;
  for (let i = 0; i < face.d.length; i++) {
    if (face.d[i]! > 0) wide = Math.max(wide, Math.abs((i % w) - (w - 1) / 2) / GRID);
    if (side && side.d[i]! > 0) deep = Math.max(deep, Math.abs((i % w) - (w - 1) / 2) / GRID);
  }
  if (!side) deep = Math.min(0.5, wide);
  const nx = 2 * Math.ceil((wide + 3 * cell) / cell) + 1;
  const nz = 2 * Math.ceil((deep + 3 * cell) / cell) + 1;
  const ny = Math.ceil((HIGH - LOW) / cell) + 1;
  const g: Grid = {
    nx,
    ny,
    nz,
    cell,
    x0: (-(nx - 1) / 2) * cell,
    z0: (-(nz - 1) / 2) * cell,
    f: new Float32Array(nx * ny * nz),
  };
  const xs = Array.from({ length: nx }, (_, i) => g.x0 + i * cell);
  const zs = Array.from({ length: nz }, (_, k) => g.z0 + k * cell);
  const ys = Array.from({ length: ny }, (_, j) => LOW + j * cell);

  /* 每一點多厚 */
  const flat = new Float32Array(nx * ny);
  const inside = new Uint8Array(nx * ny);
  ys.forEach((y, j) => {
    xs.forEach((x, i) => {
      const v = sample(face, x, y);
      flat[j * nx + i] = v;
      inside[j * nx + i] = v > 0 ? 1 : 0;
    });
  });
  const fat = puff(inside, nx, ny, cell);
  const tall = new Float32Array(ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) tall[j] = Math.max(tall[j]!, fat[j * nx + i]!);
  const depth = side ? depths(side, ys) : null;
  const mid = soften(
    Float32Array.from(ys, (_, j) => depth?.[j]?.mid ?? 0),
    2,
  );
  const half = soften(
    Float32Array.from(ys, (_, j) => depth?.[j]?.half ?? (tall[j]! * o.thick) / 100),
    1,
  );
  const power = 0.4 + 0.6 * (o.round / 100);
  const near = 2.5 * cell;
  const clampNear = (v: number) => Math.max(-near, Math.min(near, v));
  for (let j = 0; j < ny; j++) {
    const b = half[j]!;
    const top = Math.max(1e-4, tall[j]!);
    const scale = Math.min(4, b / top);
    const cut = side && zs.map((z) => sample(side!, -z, ys[j]!) + 0.004);
    for (let i = 0; i < nx; i++) {
      const p = j * nx + i;
      const rel = Math.min(1, fat[p]! / top) ** power;
      /* 離身體很遠的（張開的手）照自己的粗細，不照身體的前後 */
      const off = Math.max(0, Math.min(1, (Math.abs(xs[i]!) / Math.max(b, 0.02) - 1.5) / 0.8));
      const thick = rel * top * (scale + ((o.thick / 100) * (side ? 1 : scale) - scale) * off);
      for (let k = 0; k < nz; k++) {
        let v = Math.min(flat[p]!, thick - Math.abs(zs[k]! - mid[j]!));
        if (cut) v = Math.min(v, cut[k]!);
        g.f[(j * nz + k) * nx + i] = clampNear(v);
      }
    }
  }

  /* 斜的視圖：先對齊，再削掉多出來的 */
  const skipped: string[] = [];
  const shiftOf = new Map<string, number>();
  for (const v of views) {
    if (v === front || v === back || sides.includes(v)) continue;
    const shape = shadowOf(g, v.yaw, v.mask);
    const { dx, score } = bestShift(v.mask, shape, 1, 0, 0);
    /* 立體往右移 dx 才像：看圖時加上 dx */
    if (score < 0.72 || Math.abs(dx) > 0.2) {
      skipped.push(v.id);
      continue;
    }
    shiftOf.set(v.id, dx);
    const q: Field2 = { ...plain(v), shift: dx };
    const [c, s] = [Math.cos(v.yaw * RAD), Math.sin(v.yaw * RAD)];
    for (let j = 0; j < ny; j++)
      for (let k = 0; k < nz; k++)
        for (let i = 0; i < nx; i++) {
          const n = (j * nz + k) * nx + i;
          const old = g.f[n]!;
          if (old <= -near) continue;
          const t = sample(q, xs[i]! * c - zs[k]! * s, ys[j]!) + 0.012;
          if (t < old) g.f[n] = Math.max(-near, t);
        }
  }
  for (let n = 0; n < 1 + Math.round(o.smooth / 50); n++) blur(g);

  const net = surface(g);
  if (!net.index.length) throw new Error('捏不出東西：剪影太小或太細，先檢查視圖的範圍。');
  relax(net, Math.round(2 + o.smooth / 8));
  const normal = normalsOf(net.position, net.index);

  /* 每個面從哪一張取顏色 */
  const paint = views
    .filter((v) => !skipped.includes(v.id))
    .map((v): Field2 & { id: string } => ({
      ...plain(v),
      id: v.id,
      shift: shiftOf.get(v.id) ?? 0,
    }));
  const label = pickViews(g, net, normal, paint);
  return { ...unwrap(net, normal, label, paint), skipped };
}

function blur(g: Grid): void {
  const { nx, ny, nz, f } = g;
  const pass = (step: number, len: number, starts: (fn: (s: number) => void) => void) => {
    const line = new Float32Array(len);
    starts((s) => {
      for (let i = 0; i < len; i++) line[i] = f[s + i * step]!;
      for (let i = 1; i < len - 1; i++)
        f[s + i * step] = (line[i - 1]! + 2 * line[i]! + line[i + 1]!) / 4;
    });
  };
  pass(1, nx, (fn) => {
    for (let r = 0; r < ny * nz; r++) fn(r * nx);
  });
  pass(nx, nz, (fn) => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) fn(j * nz * nx + i);
  });
  pass(nx * nz, ny, (fn) => {
    for (let i = 0; i < nx * nz; i++) fn(i);
  });
}

interface Net {
  position: Float32Array;
  index: Uint32Array;
}
/** 格子 → 網格：每個跨過表面的格子放一點，相鄰的四格連成兩個面 */
function surface(g: Grid): Net {
  const { nx, ny, nz, cell, f } = g;
  const sy = nx * nz;
  const sz = nx;
  const id = new Int32Array(f.length).fill(-1);
  const pos: number[] = [];
  const corner = [0, 1, sz, sz + 1, sy, sy + 1, sy + sz, sy + sz + 1];
  const edges = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ] as const;
  for (let j = 0; j < ny - 1; j++)
    for (let k = 0; k < nz - 1; k++)
      for (let i = 0; i < nx - 1; i++) {
        const s = j * sy + k * sz + i;
        let code = 0;
        for (let c = 0; c < 8; c++) if (f[s + corner[c]!]! > 0) code |= 1 << c;
        if (code === 0 || code === 255) continue;
        let [x, y, z, n] = [0, 0, 0, 0];
        for (const [a, b] of edges) {
          if (((code >> a) & 1) === ((code >> b) & 1)) continue;
          const va = f[s + corner[a]!]!;
          const t = va / (va - f[s + corner[b]!]!);
          x += (a & 1) + ((b & 1) - (a & 1)) * t;
          z += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          y += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          n++;
        }
        id[s] = pos.length / 3;
        pos.push(g.x0 + (i + x / n) * cell, LOW + (j + y / n) * cell, g.z0 + (k + z / n) * cell);
      }
  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let j = 1; j < ny - 1; j++)
    for (let k = 1; k < nz - 1; k++)
      for (let i = 1; i < nx - 1; i++) {
        const s = j * sy + k * sz + i;
        const v = f[s]! > 0;
        if (v !== f[s + 1]! > 0) quad(id[s - sy - sz]!, id[s - sz]!, id[s]!, id[s - sy]!, !v);
        if (v !== f[s + sy]! > 0) quad(id[s - 1 - sz]!, id[s - 1]!, id[s]!, id[s - sz]!, !v);
        if (v !== f[s + sz]! > 0) quad(id[s - 1 - sy]!, id[s - sy]!, id[s]!, id[s - 1]!, !v);
      }
  return { position: Float32Array.from(pos), index: Uint32Array.from(index) };
}
/** 撫平但不縮小（一次往內、一次往外） */
function relax(net: Net, times: number): void {
  const { position: p, index } = net;
  const n = p.length / 3;
  const count = new Uint16Array(n);
  for (let t = 0; t < index.length; t++) count[index[t]!]! += 2;
  const sum = new Float32Array(p.length);
  const step = (k: number) => {
    sum.fill(0);
    for (let t = 0; t < index.length; t += 3)
      for (let c = 0; c < 3; c++) {
        const a = index[t + c]! * 3;
        const b = index[t + ((c + 1) % 3)]! * 3;
        const d = index[t + ((c + 2) % 3)]! * 3;
        sum[a]! += p[b]! + p[d]!;
        sum[a + 1]! += p[b + 1]! + p[d + 1]!;
        sum[a + 2]! += p[b + 2]! + p[d + 2]!;
      }
    for (let i = 0; i < p.length; i++) {
      const c = count[(i / 3) | 0]!;
      if (c) p[i]! += (sum[i]! / c - p[i]!) * k;
    }
  };
  for (let i = 0; i < times; i++) {
    step(0.5);
    step(-0.52);
  }
}
export function normalsOf(p: ArrayLike<number>, index: ArrayLike<number>): Float32Array {
  const out = new Float32Array(p.length);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t]! * 3, index[t + 1]! * 3, index[t + 2]! * 3];
    const ux = p[b]! - p[a]!;
    const uy = p[b + 1]! - p[a + 1]!;
    const uz = p[b + 2]! - p[a + 2]!;
    const vx = p[c]! - p[a]!;
    const vy = p[c + 1]! - p[a + 1]!;
    const vz = p[c + 2]! - p[a + 2]!;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) {
      out[i]! += nx;
      out[i + 1]! += ny;
      out[i + 2]! += nz;
    }
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i]!, out[i + 1]!, out[i + 2]!) || 1;
    out[i]! /= l;
    out[i + 1]! /= l;
    out[i + 2]! /= l;
  }
  return out;
}

/** 每個面從哪一張視圖取顏色 */
function pickViews(g: Grid, net: Net, normal: Float32Array, views: readonly Field2[]): Uint8Array {
  const { position: p, index } = net;
  const faces = index.length / 3;
  const m = views.length;
  const score = new Float32Array(faces * m);
  const dirs = views.map((v) => [Math.sin(v.yaw * RAD), Math.cos(v.yaw * RAD)] as const);
  /* 正面看得最仔細：差不多時用正面 */
  const favor = views.map((v) => 0.12 * Math.max(0, Math.cos(v.yaw * RAD)));
  /* 頭的正面盡量整片用同一張：接縫落在眼睛上會變成兩個瞳孔 */
  const front = views.map((v) => (gapOf(v.yaw, 0) < 5 ? 0.3 : 0));
  const label = new Uint8Array(faces);
  for (let t = 0; t < faces; t++) {
    const c = [0, 0, 0];
    const n = [0, 0, 0];
    for (let q = 0; q < 3; q++) {
      const i = index[t * 3 + q]! * 3;
      for (let a = 0; a < 3; a++) {
        c[a]! += p[i + a]! / 3;
        n[a]! += normal[i + a]! / 3;
      }
    }
    let best = -9;
    for (let v = 0; v < m; v++) {
      const [dx, dz] = dirs[v]!;
      const look = n[0]! * dx + n[2]! * dz;
      /* 從表面外面一點往鏡頭走，路上有東西就是被擋住 */
      let hidden = false;
      if (look > -0.2)
        for (let s = 2.5; s < 400; s++) {
          const x = c[0]! + n[0]! * g.cell * 1.5 + dx * g.cell * s;
          const z = c[2]! + n[2]! * g.cell * 1.5 + dz * g.cell * s;
          const f = at3(g, x, c[1]! + n[1]! * g.cell * 1.5, z);
          if (f <= -1) break;
          if (f > 0) {
            hidden = true;
            break;
          }
        }
      const k =
        (look < 0.08 ? look - 1 : look) -
        (hidden ? 1.5 : 0) +
        favor[v]! +
        (c[1]! > 0.6 ? front[v]! : 0);
      score[t * m + v] = k;
      if (k > best) {
        best = k;
        label[t] = v;
      }
    }
  }
  /* 零星的面跟著旁邊的，接縫才不會碎 */
  const next = neighbors(index);
  for (let round = 0; round < 5; round++) {
    let changed = 0;
    for (let t = 0; t < faces; t++) {
      const [a, b, c] = [0, 1, 2].map((e) => {
        const f = next[t * 3 + e]!;
        return f < 0 ? label[t]! : label[f]!;
      }) as [number, number, number];
      const want = a === b || a === c ? a : b === c ? b : -1;
      if (want < 0 || want === label[t]) continue;
      if (score[t * m + want]! < score[t * m + label[t]!]! - 0.45) continue;
      label[t] = want;
      changed++;
    }
    if (!changed) break;
  }
  return label;
}
/** 每個面三邊的隔壁是哪一個面（沒有＝−1） */
function neighbors(index: Uint32Array): Int32Array {
  const out = new Int32Array(index.length).fill(-1);
  const seen = new Map<number, number>();
  const big = 2 ** 26;
  for (let e = 0; e < index.length; e++) {
    const t = Math.floor(e / 3);
    const a = index[e]!;
    const b = index[t * 3 + ((e + 1) % 3)]!;
    const key = Math.min(a, b) * big + Math.max(a, b);
    const other = seen.get(key);
    if (other === undefined) seen.set(key, e);
    else {
      out[e] = Math.floor(other / 3);
      out[other] = t;
    }
  }
  return out;
}
/** 邊緣往裡面縮一點再取色，才不會取到外框線和背景 */
const INNER = 0.013;
function unwrap(
  net: Net,
  normal: Float32Array,
  label: Uint8Array,
  views: readonly (Field2 & { id: string })[],
): Omit<Draft, 'skipped'> {
  const m = views.length;
  const { cols, rows } = tilesOf(m);
  const half = (views[0]!.w - 1) / 2 / GRID;
  const made = new Map<number, number>();
  const position: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const index = new Uint32Array(net.index.length);
  net.index.forEach((v, e) => {
    const l = label[Math.floor(e / 3)]!;
    const key = v * m + l;
    let id = made.get(key);
    if (id === undefined) {
      id = position.length / 3;
      made.set(key, id);
      const [x, y, z] = [net.position[v * 3]!, net.position[v * 3 + 1]!, net.position[v * 3 + 2]!];
      position.push(x, y, z);
      norm.push(normal[v * 3]!, normal[v * 3 + 1]!, normal[v * 3 + 2]!);
      const f = views[l]!;
      let [a, b] = [across(x, z, f.yaw), y];
      for (let n = 0; n < 4; n++) {
        const s = sample(f, a, b);
        if (s >= INNER) break;
        const e1 = 2 / GRID;
        const gx = sample(f, a + e1, b) - sample(f, a - e1, b);
        const gy = sample(f, a, b + e1) - sample(f, a, b - e1);
        const len = Math.hypot(gx, gy);
        if (len < 1e-6) break;
        a += (gx / len) * (INNER - s);
        b += (gy / len) * (INNER - s);
      }
      const u = Math.max(0, Math.min(1, (a + f.shift + half) / (2 * half)));
      const v2 = Math.max(0, Math.min(1, (HIGH - b) / (HIGH - LOW)));
      uv.push(((l % cols) + u) / cols, (Math.floor(l / cols) + v2) / rows);
    }
    index[e] = id;
  });
  return {
    position: Float32Array.from(position),
    normal: Float32Array.from(norm),
    uv: Float32Array.from(uv),
    index,
    views: views.map((v) => v.id),
  };
}
