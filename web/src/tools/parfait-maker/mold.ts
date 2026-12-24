/**
 * 做形狀的小工具：曲面、旋轉體、管子、切片，都帶頂點顏色。長度的單位是公分。
 * 材質分成幾種（matKind），怎麼畫在 materials.ts。
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Matrix4,
  type Shape,
  type Texture,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom, type Random } from '@/core/timeline';

export type V3 = readonly [number, number, number];
export type RGB = readonly [number, number, number];
/** 質感：奶油、冰、烤過的、巧克力、果皮、糖果、金屬、花瓣、布丁果凍、印刷 */
export const MATS = [
  'cream',
  'ice',
  'baked',
  'choco',
  'fruit',
  'candy',
  'metal',
  'petal',
  'plain',
  'glow',
] as const;
export type Mat = (typeof MATS)[number];
export interface Part {
  mat: Mat;
  geo: BufferGeometry;
  /** 印在上面的圖（文字、圖片）；有 uv */
  map?: Texture;
}
/** 一個配料：形狀與疊放時用的幾顆球（配料自己的座標） */
export interface Form {
  parts: Part[];
  balls: (readonly [number, number, number, number])[];
  /** 插進去的：y = 0 是插進去的那一端，深度是插進去多少 */
  stick?: number;
}

/* ---------- 顏色與雜訊 ---------- */

const cache = new Map<string, RGB>();
/** 十六進位 → 線性的顏色 */
export function rgb(hex: string): RGB {
  let v = cache.get(hex);
  if (!v) {
    const c = new Color(hex);
    v = [c.r, c.g, c.b];
    if (cache.size > 2000) cache.clear();
    cache.set(hex, v);
  }
  return v;
}
export const mix = (a: RGB, b: RGB, t: number): RGB => {
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
export const times = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const step = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const TAU = Math.PI * 2;

const cell = (x: number, y: number, z: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** 平滑的雜訊，0～1 */
export function noise(x: number, y: number, z: number): number {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const s = (t: number) => t * t * (3 - 2 * t);
  const [fx, fy, fz] = [s(x - ix), s(y - iy), s(z - iz)];
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const row = (j: number, k: number) =>
    l(cell(ix, iy + j, iz + k), cell(ix + 1, iy + j, iz + k), fx);
  return l(l(row(0, 0), row(1, 0), fy), l(row(0, 1), row(1, 1), fy), fz);
}
export const fbm = (x: number, y: number, z: number, n = 3): number => {
  let v = 0;
  let a = 0.5;
  let k = 1;
  for (let i = 0; i < n; i++) {
    v += a * noise(x * k + i * 17, y * k - i * 9, z * k + i * 5);
    a *= 0.5;
    k *= 2.03;
  }
  return v / (1 - 0.5 ** n);
};
export const dice = (seed: string | number): Random => createRandom(seed);

/* ---------- 形狀 ---------- */

export type Paint = RGB | ((u: number, v: number, p: V3) => RGB);
const tint = (c: Paint, u: number, v: number, p: V3): RGB =>
  typeof c === 'function' ? c(u, v, p) : (c as RGB);

export function build(pos: number[], col: number[], index: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** 曲面：u 繞一圈、v 由一頭到另一頭；法線朝外是「u 逆時針、v 往上」 */
export function skin(
  nu: number,
  nv: number,
  at: (u: number, v: number) => V3,
  color: Paint,
  loop = true,
): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const cols = loop ? nu : nu + 1;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i < cols; i++) {
      const [u, v] = [i / nu, j / nv];
      const p = at(u, v);
      pos.push(p[0], p[1], p[2]);
      col.push(...tint(color, u, v, p));
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * cols + i;
      const b = j * cols + ((i + 1) % cols);
      index.push(a, a + cols, b, b, a + cols, b + cols);
    }
  return build(pos, col, index);
}
/** 圓滑地通過每一點的折線 */
export function curve(points: readonly (readonly number[])[], t: number): number[] {
  const n = points.length - 1;
  const x = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(x);
  const f = x - i;
  const g = (k: number) => points[Math.min(n, Math.max(0, k))] as readonly number[];
  const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return b.map((_, k) => {
    const [p, q, r, s] = [a[k], b[k], c[k], d[k]] as [number, number, number, number];
    return (
      0.5 *
      (2 * q + (r - p) * f + (2 * p - 5 * q + 4 * r - s) * f * f + (3 * q - p - 3 * r + s) * f ** 3)
    );
  });
}
/** 旋轉體：[半徑, 高度] 由下到上 */
export function lathe(
  points: readonly (readonly [number, number])[],
  color: Paint,
  { nu = 40, nv = 24, sharp = false, shift }: LatheOptions = {},
): BufferGeometry {
  const n = points.length - 1;
  return skin(
    nu,
    sharp ? n : nv,
    (u, v) => {
      const [r, y] = (sharp ? points[Math.round(v * n)] : curve(points, v)) as [number, number];
      const a = u * TAU;
      const p: V3 = [Math.max(0, r) * Math.cos(a), y, Math.max(0, r) * Math.sin(a)];
      return shift ? shift(p, u, v) : p;
    },
    color,
  );
}
interface LatheOptions {
  nu?: number;
  nv?: number;
  /** 每一點都是一個折角 */
  sharp?: boolean;
  shift?: (p: V3, u: number, v: number) => V3;
}
/** 球（可以推拉表面） */
export function ball(
  r: number,
  color: Paint,
  {
    nu = 40,
    nv = 26,
    shape,
  }: { nu?: number; nv?: number; shape?: (d: V3, u: number, v: number) => V3 } = {},
): BufferGeometry {
  return skin(
    nu,
    nv,
    (u, v) => {
      const a = u * TAU;
      const b = (v - 0.5) * Math.PI;
      const d: V3 = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
      return shape ? shape(d, u, v) : [d[0] * r, d[1] * r, d[2] * r];
    },
    color,
  );
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** 沿著線的管子；寬窄 radius(v)，切面可以推拉 lobe(u, v)；兩頭收起來 */
export function tube(
  path: (t: number) => V3,
  radius: number | ((v: number) => number),
  color: Paint,
  {
    nu = 12,
    nv = 40,
    lobe,
    closed = false,
    flat = 1,
    cap = true,
  }: {
    nu?: number;
    nv?: number;
    lobe?: (u: number, v: number) => number;
    closed?: boolean;
    /** 切面壓扁（副法線方向的倍數） */
    flat?: number;
    cap?: boolean;
  } = {},
): BufferGeometry {
  const rows = nv + 1;
  const at = Array.from({ length: rows }, (_, i) => path(i / nv));
  const dir = at.map((_, i) => {
    const a = at[closed ? (i - 1 + nv) % nv : Math.max(0, i - 1)] as V3;
    const b = at[closed ? (i + 1) % nv : Math.min(nv, i + 1)] as V3;
    return unit(sub(b, a));
  });
  /* 不扭轉的座標框 */
  const first = dir[0] as V3;
  let n = unit(cross(first, Math.abs(first[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const frames = dir.map((d) => {
    n = unit(sub(n, [d[0] * dot(n, d), d[1] * dot(n, d), d[2] * dot(n, d)]));
    return { n, b: cross(d, n) };
  });
  const width = typeof radius === 'number' ? () => radius : radius;
  /* 封起來的兩頭多一圈縮到中心 */
  const caps = cap && !closed;
  const rings = caps ? rows + 2 : rows;
  return skin(
    nu,
    rings - 1,
    (u, vv) => {
      const j = Math.round(vv * (rings - 1)) - (caps ? 1 : 0);
      const i = Math.min(nv, Math.max(0, j));
      const end = j !== i;
      const p = at[i] as V3;
      const f = frames[i] as { n: V3; b: V3 };
      const a = -u * TAU;
      const r = end ? 0 : width(i / nv) * (lobe ? lobe(u, i / nv) : 1);
      const [x, y] = [Math.cos(a) * r, Math.sin(a) * r * flat];
      return [
        p[0] + f.n[0] * x + f.b[0] * y,
        p[1] + f.n[1] * x + f.b[1] * y,
        p[2] + f.n[2] * x + f.b[2] * y,
      ];
    },
    typeof color === 'function'
      ? (u, vv, p) => {
          const j = Math.round(vv * (rings - 1)) - (caps ? 1 : 0);
          return color(u, Math.min(1, Math.max(0, j / nv)), p);
        }
      : color,
  );
}

/** 平面的輪廓往後長出厚度；中心在 z = 0 */
export function slab(
  shapes: Shape | Shape[],
  thick: number,
  color: Paint,
  { bevel = 0.06, curveSegments = 10 }: { bevel?: number; curveSegments?: number } = {},
): BufferGeometry {
  const b = Math.min(bevel, thick * 0.45);
  const raw = new ExtrudeGeometry(shapes, {
    depth: thick - b * 2,
    bevelEnabled: b > 0,
    bevelSize: b,
    bevelThickness: b,
    bevelOffset: -b,
    bevelSegments: 2,
    curveSegments,
  });
  raw.translate(0, 0, -(thick - b * 2) / 2);
  raw.deleteAttribute('uv');
  return painted(raw, color);
}
/** 給現成的形狀上色（u、v 沒有意義） */
export function painted(geo: BufferGeometry, color: Paint): BufferGeometry {
  const g = geo;
  g.deleteAttribute('uv');
  const p = g.getAttribute('position');
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const c = tint(color, 0, 0, [p.getX(i), p.getY(i), p.getZ(i)]);
    col.set(c, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i));
  return g;
}

/* ---------- 擺放與合併 ---------- */

const M = new Matrix4();
const R = new Matrix4();
/** 轉（度，先 z 再 x 再 y）、放大、搬 */
export function put(
  g: BufferGeometry,
  at: V3,
  turn: V3 = [0, 0, 0],
  scale: number | V3 = 1,
): BufferGeometry {
  const s: V3 = typeof scale === 'number' ? [scale, scale, scale] : scale;
  const d = Math.PI / 180;
  M.makeTranslation(at[0], at[1], at[2]);
  M.multiply(R.makeRotationY(turn[1] * d));
  M.multiply(R.makeRotationX(turn[0] * d));
  M.multiply(R.makeRotationZ(turn[2] * d));
  M.multiply(R.makeScale(s[0], s[1], s[2]));
  return g.applyMatrix4(M);
}
/** 讓 y 軸指向某個方向，再搬過去 */
export function aim(g: BufferGeometry, at: V3, up: V3, scale = 1, spin = 0): BufferGeometry {
  const y = unit(up);
  const x = unit(cross(Math.abs(y[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], y));
  const z = cross(x, y);
  M.set(x[0], y[0], z[0], at[0], x[1], y[1], z[1], at[1], x[2], y[2], z[2], at[2], 0, 0, 0, 1);
  if (spin) M.multiply(R.makeRotationY(spin));
  M.multiply(R.makeScale(scale, scale, scale));
  return g.applyMatrix4(M);
}
export function join(list: readonly BufferGeometry[]): BufferGeometry {
  if (list.length === 1) return list[0] as BufferGeometry;
  const g = mergeGeometries([...list], false);
  if (!g) throw new Error('形狀合不起來');
  for (const x of list) x.dispose();
  return g;
}
/** 同一個小形狀放很多個（每個有自己的顏色） */
export function many(
  seedShape: BufferGeometry,
  spots: readonly { at: V3; up: V3; scale: number; spin?: number; color?: RGB }[],
): BufferGeometry {
  const sp = seedShape.getAttribute('position');
  const sn = seedShape.getAttribute('normal');
  const sc = seedShape.getAttribute('color');
  const si = seedShape.index as BufferAttribute;
  const n = sp.count;
  const pos = new Float32Array(n * spots.length * 3);
  const nor = new Float32Array(n * spots.length * 3);
  const col = new Float32Array(n * spots.length * 3);
  const idx = new Uint32Array(si.count * spots.length);
  spots.forEach((s, k) => {
    const y = unit(s.up);
    const x0 = unit(cross(Math.abs(y[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], y));
    const z0 = cross(x0, y);
    const [c, w] = [Math.cos(s.spin ?? 0), Math.sin(s.spin ?? 0)];
    const x: V3 = [x0[0] * c - z0[0] * w, x0[1] * c - z0[1] * w, x0[2] * c - z0[2] * w];
    const z: V3 = [x0[0] * w + z0[0] * c, x0[1] * w + z0[1] * c, x0[2] * w + z0[2] * c];
    const o = k * n * 3;
    for (let i = 0; i < n; i++) {
      const [px, py, pz] = [sp.getX(i), sp.getY(i), sp.getZ(i)];
      const [nx, ny, nz] = [sn.getX(i), sn.getY(i), sn.getZ(i)];
      for (let a = 0; a < 3; a++) {
        const [xa, ya, za] = [x[a], y[a], z[a]] as [number, number, number];
        pos[o + i * 3 + a] = (s.at[a] as number) + (xa * px + ya * py + za * pz) * s.scale;
        nor[o + i * 3 + a] = xa * nx + ya * ny + za * nz;
      }
      const base: RGB = [sc.getX(i), sc.getY(i), sc.getZ(i)];
      const t = s.color;
      col[o + i * 3] = base[0] * (t ? t[0] : 1);
      col[o + i * 3 + 1] = base[1] * (t ? t[1] : 1);
      col[o + i * 3 + 2] = base[2] * (t ? t[2] : 1);
    }
    for (let i = 0; i < si.count; i++) idx[k * si.count + i] = si.getX(i) + k * n;
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  seedShape.dispose();
  return g;
}
/** 球面上平均散開的 n 個方向 */
export const spread = (n: number): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - ((i + 0.5) / n) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996323;
    return [r * Math.cos(a), y, r * Math.sin(a)] as const;
  });
