/**
 * 等距畫面的小型光線算圖：每個零件（方塊、凸多面體、橢球、圓錐台）直接算視線打到哪裡。
 * 一格 32 × 16 像素、一單位高 20 像素；沿著視線每高 1，x、y 各多 1.25。
 */
import type { Paint } from './paint';

export const TILE = 32;
export const RISE = 20;
const SLOPE = 1.25;
/** 影子：高 1 的東西在地上往 x、y 偏多少 */
export const LIGHT = { x: 0.3, y: -0.62 };
const LEN = Math.hypot(LIGHT.x, LIGHT.y, 1);
/** 影子圖一格幾點 */
const SHADE = 16;

export type Prim =
  | { t: 'box'; a: readonly number[] }
  /** 半平面 [nx, ny, nz, d]：n·p ≤ d 都成立的地方；box 是外框 */
  | { t: 'hull'; a: readonly number[]; planes: readonly (readonly number[])[] }
  | { t: 'ball'; a: readonly number[]; c: readonly number[]; r: readonly number[] }
  | { t: 'cone'; a: readonly number[]; c: readonly number[]; r0: number; r1: number };
export interface Part {
  prim: Prim;
  paint: Paint;
  /** 同一個東西的零件之間不描邊 */
  id: number;
  /** 在哪一格上（點到它＝點到那一格） */
  cell: number;
  /** 影子不算它（薄薄一層的） */
  flat?: boolean;
}
const hit = { t: 0, nx: 0, ny: 0, nz: 0, face: 0, edge: 1 };

/** 視線 (ox + dx·t, oy + dy·t, t)：t 最大的交點 */
function cast(p: Prim, ox: number, oy: number, dx: number, dy: number): boolean {
  const a = p.a;
  if (p.t === 'box') {
    let far = a[5]!;
    let near = a[2]!;
    let face = 0;
    for (let k = 0; k < 2; k++) {
      const o = k ? oy : ox;
      const d = k ? dy : dx;
      const lo = a[k]!;
      const hi = a[k + 3]!;
      let t0 = (lo - o) / d;
      let t1 = (hi - o) / d;
      const flip = t0 > t1;
      if (flip) [t0, t1] = [t1, t0];
      if (t1 < far) {
        far = t1;
        face = flip ? -(k + 1) : k + 1;
      }
      if (t0 > near) near = t0;
    }
    if (far < near) return false;
    hit.t = far;
    hit.nx = face === 1 ? 1 : face === -1 ? -1 : 0;
    hit.ny = face === 2 ? 1 : face === -2 ? -1 : 0;
    hit.nz = face === 0 ? 1 : 0;
    hit.face = face === 0 ? 0 : Math.abs(face);
    hit.edge = 1;
    return true;
  }
  if (p.t === 'hull') {
    let far = 1e9;
    let near = -1e9;
    let best: readonly number[] | null = null;
    for (const q of p.planes) {
      const nd = q[0]! * dx + q[1]! * dy + q[2]!;
      const v = q[3]! - q[0]! * ox - q[1]! * oy;
      if (Math.abs(nd) < 1e-9) {
        if (v < 0) return false;
        continue;
      }
      const t = v / nd;
      if (nd > 0) {
        if (t < far) {
          far = t;
          best = q;
        }
      } else if (t > near) near = t;
    }
    if (far < near || !best) return false;
    hit.t = far;
    hit.nx = best[0]!;
    hit.ny = best[1]!;
    hit.nz = best[2]!;
    hit.face = Math.abs(hit.ny) > Math.abs(hit.nx) ? 2 : Math.abs(hit.nx) > 0.01 ? 1 : 0;
    hit.edge = 1;
    return true;
  }
  if (p.t === 'ball') {
    const [cx, cy, cz] = p.c as [number, number, number];
    const [rx, ry, rz] = p.r as [number, number, number];
    const x = (ox - cx) / rx;
    const y = (oy - cy) / ry;
    const z = -cz / rz;
    const ux = dx / rx;
    const uy = dy / ry;
    const uz = 1 / rz;
    const A = ux * ux + uy * uy + uz * uz;
    const B = x * ux + y * uy + z * uz;
    const C = x * x + y * y + z * z - 1;
    const D = B * B - A * C;
    if (D < 0) return false;
    const t = (-B + Math.sqrt(D)) / A;
    let nx = (x + ux * t) / rx;
    let ny = (y + uy * t) / ry;
    let nz = (z + uz * t) / rz;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    hit.t = t;
    hit.nx = nx;
    hit.ny = ny;
    hit.nz = nz;
    hit.face = 3;
    hit.edge = Math.sqrt(D / (A * (1 + 0.0001)));
    return true;
  }
  const [cx, cy, z0, z1] = p.c as [number, number, number, number];
  const b = (p.r1 - p.r0) / (z1 - z0);
  const a0 = p.r0 - b * z0;
  const x = ox - cx;
  const y = oy - cy;
  const tx = x + dx * z1;
  const ty = y + dy * z1;
  const rr = tx * tx + ty * ty;
  if (rr <= p.r1 * p.r1) {
    hit.t = z1;
    hit.nx = 0;
    hit.ny = 0;
    hit.nz = 1;
    hit.face = 0;
    hit.edge = 1 - Math.sqrt(rr) / p.r1;
    return true;
  }
  const A = dx * dx + dy * dy - b * b;
  const B = x * dx + y * dy - a0 * b;
  const C = x * x + y * y - a0 * a0;
  const D = B * B - A * C;
  if (D < 0) return false;
  const t = (-B + Math.sqrt(D)) / A;
  if (t < z0 || t > z1) return false;
  const nx = x + dx * t;
  const ny = y + dy * t;
  const l = Math.hypot(nx, ny, b) || 1;
  const flat = Math.hypot(nx, ny) || 1;
  hit.t = t;
  hit.nx = nx / flat / Math.hypot(1, b);
  hit.ny = ny / flat / Math.hypot(1, b);
  hit.nz = -b / Math.hypot(1, b);
  hit.face = 3;
  hit.edge = Math.max(0, (nx + ny) / flat / Math.SQRT2);
  void l;
  return true;
}

/** 一張畫面：每個像素打到哪個零件、多高、朝哪邊 */
export interface Frame {
  width: number;
  height: number;
  /** 世界的原點在畫面上的哪裡 */
  left: number;
  top: number;
  depth: Float32Array;
  part: Int32Array;
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  face: Uint8Array;
  edge: Float32Array;
}
/** 世界 → 畫面 */
export const project = (f: { left: number; top: number }, x: number, y: number, z: number) => ({
  x: f.left + (x - y) * (TILE / 2),
  y: f.top + (x + y) * (TILE / 4) - z * RISE,
});

export function trace(
  parts: readonly Part[],
  cols: number,
  rows: number,
  /** 原點上面留多少像素 */
  rise: number,
  zLow: number,
  skip?: (part: Part, px: number, py: number, edge: number, u: number, v: number) => boolean,
): Frame {
  const pad = 6;
  const width = (cols + rows) * (TILE / 2) + pad * 2;
  const height = Math.ceil((cols + rows) * (TILE / 4) + rise - zLow * RISE) + pad;
  const n = width * height;
  const f: Frame = {
    width,
    height,
    left: rows * (TILE / 2) + pad,
    top: rise,
    depth: new Float32Array(n).fill(-1e9),
    part: new Int32Array(n).fill(-1),
    nx: new Float32Array(n),
    ny: new Float32Array(n),
    nz: new Float32Array(n),
    face: new Uint8Array(n),
    edge: new Float32Array(n),
  };
  parts.forEach((part, k) => {
    const a = part.prim.a;
    const x0 = Math.max(0, Math.floor(f.left + (a[0]! - a[4]!) * (TILE / 2)));
    const x1 = Math.min(width - 1, Math.ceil(f.left + (a[3]! - a[1]!) * (TILE / 2)));
    const y0 = Math.max(0, Math.floor(f.top + (a[0]! + a[1]!) * (TILE / 4) - a[5]! * RISE));
    const y1 = Math.min(height - 1, Math.ceil(f.top + (a[3]! + a[4]!) * (TILE / 4) - a[2]! * RISE));
    for (let py = y0; py <= y1; py++) {
      const s = (py + 0.5 - f.top) / (TILE / 4);
      const row = py * width;
      for (let px = x0; px <= x1; px++) {
        const d = (px + 0.5 - f.left) / (TILE / 2);
        const ox = (s + d) / 2;
        const oy = (s - d) / 2;
        const i = row + px;
        if (!cast(part.prim, ox, oy, SLOPE, SLOPE)) continue;
        if (hit.t <= f.depth[i]!) continue;
        if (skip?.(part, px, py, hit.edge, ox + SLOPE * hit.t, hit.t)) continue;
        f.depth[i] = hit.t;
        f.part[i] = k;
        f.nx[i] = hit.nx;
        f.ny[i] = hit.ny;
        f.nz[i] = hit.nz;
        f.face[i] = hit.face;
        f.edge[i] = hit.edge;
      }
    }
  });
  return f;
}
/** 從光那邊看過來，每一點最高的東西 */
export interface Shadow {
  w: number;
  h: number;
  x: number;
  y: number;
  top: Float32Array;
  id: Int32Array;
}
export function castShadow(
  parts: readonly Part[],
  cols: number,
  rows: number,
  zTop: number,
  zLow: number,
): Shadow {
  const x = Math.min(0, LIGHT.x * zLow) - 1;
  const y = Math.min(0, LIGHT.y * zTop) - 1;
  const w = Math.ceil((cols + LIGHT.x * zTop - x + 1) * SHADE);
  const h = Math.ceil((rows - LIGHT.y * -zLow - y + 2) * SHADE);
  const top = new Float32Array(w * h).fill(-1e9);
  const id = new Int32Array(w * h).fill(-1);
  for (const part of parts) {
    if (part.flat) continue;
    const a = part.prim.a;
    /* 影子圖上的位置：地面上的影子落點 (x + kx·z, y + ky·z) */
    const u0 = Math.max(0, Math.floor((a[0]! + LIGHT.x * a[2]! - x) * SHADE));
    const u1 = Math.min(w - 1, Math.ceil((a[3]! + LIGHT.x * a[5]! - x) * SHADE));
    const v0 = Math.max(0, Math.floor((a[1]! + LIGHT.y * a[5]! - y) * SHADE));
    const v1 = Math.min(h - 1, Math.ceil((a[4]! + LIGHT.y * a[2]! - y) * SHADE));
    for (let j = v0; j <= v1; j++) {
      const oy = (j + 0.5) / SHADE + y;
      for (let i = u0; i <= u1; i++) {
        const ox = (i + 0.5) / SHADE + x;
        const at = j * w + i;
        if (cast(part.prim, ox, oy, -LIGHT.x, -LIGHT.y) && hit.t > top[at]!) {
          top[at] = hit.t;
          id[at] = part.id;
        }
      }
    }
  }
  return { w, h, x, y, top, id };
}
export function inShadow(s: Shadow, x: number, y: number, z: number): boolean {
  const i = Math.floor((x + LIGHT.x * z - s.x) * SHADE);
  const j = Math.floor((y + LIGHT.y * z - s.y) * SHADE);
  if (i < 0 || j < 0 || i >= s.w || j >= s.h) return false;
  return s.top[j * s.w + i]! > z + 0.14;
}
/** 朝向光的程度 0～1 */
export const facing = (nx: number, ny: number, nz: number): number =>
  Math.max(0, (-LIGHT.x * nx - LIGHT.y * ny + nz) / LEN);
