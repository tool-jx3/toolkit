/**
 * 頭與臉的形狀：一圈一圈的橫切面接成的面。頭的座標：原點是頭的關節、+y 往上、+z 往前，標準頭高約 23 公分。
 * 五官不是凹凸，是貼在臉上的薄片（face.ts），所以這裡只要給「臉上 (x, y) 的那一點在哪裡」（FaceMap）。
 */
import type { HeadMold, Mold } from './anime/mold';
import { Builder, type Geo, mirrorGeo, sheet, withNormals } from './mesh';

export interface HeadShape {
  /** 全部 −100～100，0＝標準 */
  width: number;
  cheek: number;
  jaw: number;
  chin: number;
  chinLength: number;
  forehead: number;
  nose: number;
  noseY: number;
}
export const HEAD_KEYS = [
  'width',
  'cheek',
  'jaw',
  'chin',
  'chinLength',
  'forehead',
  'nose',
  'noseY',
] as const satisfies readonly (keyof HeadShape)[];
export const plainHead = (): HeadShape => ({
  width: 0,
  cheek: 0,
  jaw: 0,
  chin: 0,
  chinLength: 0,
  forehead: 0,
  nose: 0,
  noseY: 0,
});
export type Row = readonly [yf: number, yb: number, w: number, zf: number, zb: number, n: number];

export function headRows(h: HeadShape): Row[] {
  const k = (v: number, by: number) => 1 + (v / 100) * by;
  const wide = k(h.width, 0.1);
  const cheek = k(h.cheek, 0.09);
  const jaw = k(h.jaw, 0.16);
  const chin = k(h.chin, 0.5);
  const drop = (h.chinLength / 100) * 1.3;
  const up = (h.forehead / 100) * 1.2;
  const rows: [number, number, number, number, number, number][] = [
    [21.8, 21.8, 0.02, 0.0, -1.4, 2],
    [21.55, 21.4, 2.3, 1.9, -3.4, 2],
    [20.3, 20.1, 4.8, 4.6, -6.2, 2],
    [17.9, 17.7, 6.9, 7.1, -8.6, 2.05],
    [15, 14.8, 7.95, 8.4, -9.8, 2.1],
    [12, 11.9, 8.3, 8.95, -10.2, 2.12],
    [9.8, 9.8, 8.3, 9.0, -10.0, 2.14],
    [8, 8.0, 8.16, 8.72, -9.3, 2.14],
    [6.2, 6.4, 7.92, 8.72, -8.3, 2.1],
    [4.7, 5.0, 7.42, 8.85, -6.8, 2.06],
    [3.3, 3.9, 6.62, 8.84, -4.9, 2.0],
    [2, 3.1, 5.42, 8.66, -3.5, 1.94],
    [0.9, 2.5, 4.0, 8.4, -2.4, 1.92],
    [0.05, 2.1, 2.6, 8.05, -1.4, 1.95],
    [-0.42, 1.8, 1.6, 7.45, -0.7, 2],
    [-0.42, 1.7, 1.75, 6.4, -0.8, 2],
    [0.1, 1.9, 2.5, 4.9, -2.0, 2],
    [1.6, 3.0, 2.8, 3.6, -3.2, 2],
    [3.2, 3.6, 0.05, 0.5, 0.3, 2],
  ];
  return rows.map(([yf, yb, w, zf, zb, n], i) => {
    let x = w * wide;
    if (i >= 7 && i <= 10) x *= cheek;
    if (i >= 10 && i <= 13) x *= jaw;
    if (i >= 12 && i <= 15) x *= chin;
    const low = Math.max(0, Math.min(1, (4.7 - yf) / 4.7));
    const high = Math.max(0, Math.min(1, (yf - 10) / 8));
    return [
      yf - drop * low + up * high * 0.5,
      yb + up * high * 0.5,
      x,
      zf + up * high * 0.25,
      zb,
      n,
    ] as const;
  });
}
const catmull = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

const HEAD_ROWS = 92;
/** 從這裡開始是下巴底下（佔整顆頭的幾成） */
export const CHIN_ROW = 72 / HEAD_ROWS;
export interface HeadModel {
  shape: HeadShape;
  /** v 0（頭頂）～1（下巴底下）、角度 a（0＝左邊 +x、π/2＝正前方） */
  point(v: number, a: number): [number, number, number];
  /** 從頭的中心往這個方向，表面有多遠 */
  reach(x: number, y: number, z: number): number;
  center: readonly [number, number, number];
  face: FaceMap;
  geo: Geo;
  /** 載入的人體：五官在哪裡（眼鏡、口罩、鬍子要對準） */
  spots?: Pick<HeadMold, 'eye' | 'mouthY'>;
}
export interface FaceMap {
  /** 臉的正面 (x, y) 那一點的 z */
  z(x: number, y: number): number;
  normal(x: number, y: number): [number, number, number];
}
/** 正面的高度圖：臉上 (x, y) 的那一點在哪裡 */
export function faceMapOf(geo: Pick<Geo, 'position' | 'index'>): FaceMap {
  const p = geo.position;
  const STEP = 0.16;
  const X0 = -9.6;
  const Y0 = -2.4;
  const NX = 121;
  const NY = 156;
  const map = new Float32Array(NX * NY).fill(Number.NaN);
  for (let i = 0; i < geo.index.length; i += 3) {
    const t = [0, 1, 2].map((j) => (geo.index[i + j] as number) * 3) as [number, number, number];
    const g = (j: number, k: number) => p[(t[j] as number) + k] as number;
    if (Math.max(g(0, 2), g(1, 2), g(2, 2)) < -0.6) continue;
    const den =
      (g(1, 1) - g(2, 1)) * (g(0, 0) - g(2, 0)) + (g(2, 0) - g(1, 0)) * (g(0, 1) - g(2, 1));
    if (Math.abs(den) < 1e-9) continue;
    const xs = [g(0, 0), g(1, 0), g(2, 0)];
    const ys = [g(0, 1), g(1, 1), g(2, 1)];
    const x1 = Math.min(NX - 1, Math.floor((Math.max(...xs) - X0) / STEP));
    const y1 = Math.min(NY - 1, Math.floor((Math.max(...ys) - Y0) / STEP));
    for (let iy = Math.max(0, Math.ceil((Math.min(...ys) - Y0) / STEP)); iy <= y1; iy++)
      for (let ix = Math.max(0, Math.ceil((Math.min(...xs) - X0) / STEP)); ix <= x1; ix++) {
        const x = X0 + ix * STEP;
        const y = Y0 + iy * STEP;
        const a = ((g(1, 1) - g(2, 1)) * (x - g(2, 0)) + (g(2, 0) - g(1, 0)) * (y - g(2, 1))) / den;
        const b = ((g(2, 1) - g(0, 1)) * (x - g(2, 0)) + (g(0, 0) - g(2, 0)) * (y - g(2, 1))) / den;
        const c = 1 - a - b;
        if (a < -1e-6 || b < -1e-6 || c < -1e-6) continue;
        const z = a * g(0, 2) + b * g(1, 2) + c * g(2, 2);
        const k = iy * NX + ix;
        if (!(z <= (map[k] as number))) map[k] = z;
      }
  }
  const cell = (ix: number, iy: number) =>
    map[Math.min(NY - 1, Math.max(0, iy)) * NX + Math.min(NX - 1, Math.max(0, ix))] as number;
  const z = (x: number, y: number): number => {
    let px = x;
    /* 超出臉的邊緣：往中間找 */
    for (let n = 0; n < 60; n++) {
      const u = (px - X0) / STEP;
      const v = (y - Y0) / STEP;
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [s, t] = [u - i, v - j];
      const r =
        (cell(i, j) * (1 - s) + cell(i + 1, j) * s) * (1 - t) +
        (cell(i, j + 1) * (1 - s) + cell(i + 1, j + 1) * s) * t;
      if (!Number.isNaN(r)) return r - Math.abs(px - x) * 1.6;
      px *= 0.98;
    }
    return 6;
  };
  return {
    z,
    normal(x, y) {
      const e = 0.3;
      const dx = (z(x + e, y) - z(x - e, y)) / (2 * e);
      const dy = (z(x, y + e) - z(x, y - e)) / (2 * e);
      const l = Math.hypot(dx, dy, 1);
      return [-dx / l, -dy / l, 1 / l];
    },
  };
}
/** 從中心往外的距離：頭髮貼著頭走用的 */
export function reachOf(
  p: Float32Array,
  center: readonly [number, number, number],
): HeadModel['reach'] {
  const AZ = 48;
  const EL = 32;
  const far = new Float32Array(AZ * (EL + 1));
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, zz] = [
      (p[i] as number) - center[0],
      (p[i + 1] as number) - center[1],
      (p[i + 2] as number) - center[2],
    ];
    const l = Math.hypot(x, y, zz);
    const a = Math.round((Math.atan2(x, zz) / (Math.PI * 2)) * AZ + AZ) % AZ;
    const e = Math.round((Math.acos(Math.max(-1, Math.min(1, y / l))) / Math.PI) * EL);
    const k = e * AZ + a;
    if (l > (far[k] as number)) far[k] = l;
  }
  for (let e = 0; e <= EL; e++)
    for (let a = 0; a < AZ; a++)
      if (!far[e * AZ + a]) {
        let v = 0;
        for (let d = 1; d < AZ && !v; d++)
          v = Math.max(
            far[e * AZ + ((a + d) % AZ)] as number,
            far[e * AZ + ((a - d + AZ) % AZ)] as number,
          );
        far[e * AZ + a] = v || 9;
      }
  return (x, y, zz) => {
    const l = Math.hypot(x, y, zz) || 1;
    const a = (Math.atan2(x, zz) / (Math.PI * 2)) * AZ + AZ;
    const e = (Math.acos(Math.max(-1, Math.min(1, y / l))) / Math.PI) * EL;
    const [a0, e0] = [Math.floor(a), Math.min(EL - 1, Math.floor(e))];
    const [s, t] = [a - a0, e - e0];
    const g = (i: number, j: number) => far[j * AZ + (i % AZ)] as number;
    return (
      (g(a0, e0) * (1 - s) + g(a0 + 1, e0) * s) * (1 - t) +
      (g(a0, e0 + 1) * (1 - s) + g(a0 + 1, e0 + 1) * s) * t
    );
  };
}
const cache = new Map<string, HeadModel>();
export function headModel(shape: HeadShape): HeadModel {
  const key = HEAD_KEYS.map((k) => shape[k]).join();
  const hit = cache.get(key);
  if (hit) return hit;
  const rows = headRows(shape);
  const last = rows.length - 1;
  const at = (v: number): number[] => {
    const s = Math.min(last - 1e-6, Math.max(0, v * last));
    const i = Math.floor(s);
    const t = s - i;
    const [a, b, c, d] = [
      rows[Math.max(0, i - 1)],
      rows[i],
      rows[i + 1],
      rows[Math.min(last, i + 2)],
    ] as [Row, Row, Row, Row];
    return b.map((_, j) =>
      catmull(a[j] as number, b[j] as number, c[j] as number, d[j] as number, t),
    );
  };
  const noseY = 4.95 + (shape.noseY / 100) * 0.9;
  const noseZ = 0.95 * (1 + (shape.nose / 100) * 0.75);
  const bump = (x: number, y: number) => {
    const tip = Math.exp(-((x / 0.72) ** 2) - ((y - noseY) / (y > noseY ? 1.0 : 0.52)) ** 2);
    const ridge = 0.2 * Math.exp(-((x / 0.7) ** 2) - ((y - noseY - 1.6) / 1.5) ** 2);
    const lips = 0.16 * Math.exp(-((x / 1.5) ** 2) - ((y - noseY + 2.3) / 0.7) ** 2);
    /* 眼睛的位置稍微凹一點，側面看才有鼻樑 */
    const socket = -0.42 * Math.exp(-(((Math.abs(x) - 3.5) / 2.1) ** 2) - ((y - 7.9) / 1.7) ** 2);
    return noseZ * tip + ridge + lips + socket;
  };
  const point = (v: number, a: number): [number, number, number] => {
    const [yf, yb, w, zf, zb, n] = at(v) as [number, number, number, number, number, number];
    const c = Math.cos(a);
    const s = Math.sin(a);
    const e = 2 / n;
    const x = Math.sign(c) * Math.abs(c) ** e * Math.max(0, w);
    const q = Math.sign(s) * Math.abs(s) ** e;
    /* 最寬的地方在耳朵前面一點 */
    const mid = zb + (zf - zb) * 0.5;
    const z = mid + q * (q > 0 ? zf - mid : mid - zb);
    const t = (q + 1) / 2;
    const y = yb + (yf - yb) * (t * t * (3 - 2 * t));
    return [x, y, z + (s > 0 ? bump(x, y) : 0)];
  };
  const COLS = 72;
  const ROWS = HEAD_ROWS;
  let geo = sheet(ROWS, COLS, (v, u) => point(v, u * Math.PI * 2), { closed: true });

  const p = geo.position;
  const face = faceMapOf(geo);

  /* 臉的明暗要乾淨：法線往「一顆蛋」靠過去，鼻子、嘴不會有髒髒的影子 */
  const center = [0, 9.4, -0.7] as const;
  const normal = geo.normal.slice();
  for (let i = 0; i < normal.length; i += 3) {
    const [x, y, zz] = [p[i], p[i + 1], p[i + 2]] as [number, number, number];
    const ex = x / 68;
    const ey = (y - center[1]) / 150;
    const ez = (zz - center[2]) / 88;
    const l = Math.hypot(ex, ey, ez) || 1;
    const front = Math.min(1, Math.max(0, (zz + 2) / 5));
    const under = Math.min(1, Math.max(0, (1.6 - y) / 1.6));
    const k = 0.82 * front * (1 - under);
    const v = [ex / l, ey / l, ez / l].map((e, j) => (normal[i + j] as number) * (1 - k) + e * k);
    const m = Math.hypot(v[0] as number, v[1] as number, v[2] as number) || 1;
    normal.set([(v[0] as number) / m, (v[1] as number) / m, (v[2] as number) / m], i);
  }
  geo = { ...geo, normal };

  const reach = reachOf(p, center);
  const model: HeadModel = { shape, point, reach, center, face, geo };
  if (cache.size > 16) cache.clear();
  cache.set(key, model);
  return model;
}

const molds = new WeakMap<HeadMold, HeadModel>();
/** 載入的人體的頭：形狀照量到的，方向照這個工具的頭 */
export function headOfMold(m: HeadMold): HeadModel {
  const hit = molds.get(m);
  if (hit) return hit;
  const plain = headModel(plainHead());
  const { center } = plain;
  const reach = reachOf(m.position, center);
  const geo: Geo = {
    position: m.position,
    index: m.index,
    normal: new Float32Array(m.position.length),
    uv: new Float32Array((m.position.length / 3) * 2),
  };
  const model: HeadModel = {
    shape: plain.shape,
    center,
    reach,
    geo,
    face: faceMapOf(geo),
    point(v, a) {
      const [x, y, z] = plain.point(v, a);
      const d = [x - center[0], y - center[1], z - center[2]] as const;
      const l = Math.hypot(...d) || 1;
      const r = reach(...d) / l;
      return [center[0] + d[0] * r, center[1] + d[1] * r, center[2] + d[2] * r];
    },
    spots: { eye: m.eye, mouthY: m.mouthY },
  };
  molds.set(m, model);
  return model;
}
/** 這個角色的頭 */
export const headFor = (shape: HeadShape, mold?: Mold): HeadModel =>
  mold ? headOfMold(mold.head) : headModel(shape);

/* ---------- 耳朵 ---------- */

export const EARS = ['human', 'elf', 'long', 'none'] as const;
export type EarKind = (typeof EARS)[number];
/** 耳朵：外面一片、裡面凹下去的一片 */
export function earGeo(h: HeadModel, kind: EarKind): { skin: Geo; inner: Geo } | null {
  if (kind === 'none') return null;
  const [w] = h.point(0.405, 0);
  const long = kind === 'long' ? 9 : kind === 'elf' ? 4.4 : 0;
  /* 耳朵的輪廓（側面看：往後、往上） */
  const outline = (t: number): [number, number] => {
    const a = t * Math.PI * 2;
    const back = 1.5 + 0.3 * Math.sin(a);
    return [Math.cos(a) * back - 0.1 * Math.sin(a), Math.sin(a) * 2.6];
  };
  const make = (shrink: number, lift: number): Geo => {
    const b = new Builder();
    const rings = 7;
    const n = 26;
    const pos = (r: number, t: number): [number, number, number] => {
      const [bk, up] = outline(t);
      const k = r * shrink;
      let y = up * k;
      let z = -bk * k;
      /* 往外翹：後緣離頭遠 */
      let x = 0.5 + (1 - r * r) * 0.12 * lift - z * 0.55;
      if (long && up > 0) {
        const s = Math.max(0, Math.sin(t * Math.PI * 2)) ** 1.7 * k;
        y += s * (kind === 'long' ? 1.2 : 1.9);
        x += s * long * 0.86;
        z -= s * long * 0.42;
      }
      return [w - 0.55 + x + lift * 0.03, 7.1 + y, -1.1 + z];
    };
    const mid = b.vertex(...pos(0, 0));
    for (let r = 1; r <= rings; r++) for (let i = 0; i < n; i++) b.vertex(...pos(r / rings, i / n));
    const id = (r: number, i: number) => (r ? 1 + (r - 1) * n + (i % n) : mid);
    for (let i = 0; i < n; i++) {
      b.tri(mid, id(1, i), id(1, i + 1));
      for (let r = 1; r < rings; r++)
        b.quad(id(r, i), id(r + 1, i), id(r + 1, i + 1), id(r, i + 1));
    }
    if (lift === 0) {
      /* 背面：往頭的方向收回去 */
      const edge = 1 + (rings - 1) * n;
      const base = b.count;
      for (let i = 0; i < n; i++) {
        const [x, y, z] = pos(0.8, i / n);
        b.vertex(x - 0.5, y, z);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        b.quad(edge + i, base + i, base + j, edge + j);
      }
      const c = b.vertex(w - 0.9, 7.1, -0.9);
      for (let i = 0; i < n; i++) b.tri(base + i, c, base + ((i + 1) % n));
    }
    return withNormals(b.done());
  };
  const skin = make(1, 0);
  const inner = make(0.68, 1);
  const both = (g: Geo): Geo => {
    const b = new Builder();
    b.add(g);
    b.add(mirrorGeo(g));
    return b.done();
  };
  return { skin: both(skin), inner: both(inner) };
}
