/**
 * 把高度切成一層一層的紙（規格 3.4）。純函式：輸入格點，輸出三角形；預覽、GLB、STL 用同一份。
 *
 * 單位：x、z 是 0～1，y 是第幾層（畫面再乘上一層的厚度）。每個三角形切成好幾段平的面與中間的直立面，
 * 相鄰的三角形在同一條邊上切出來的點逐位元相同，所以表面是接起來的。
 */
import { GROUND_FIELDS, type Rgb } from './ground';
import { CELLS, SIDE } from './land';

/** 每一塊幾格：雕刻時只重做碰到的那幾塊 */
export const CHUNK = 22;
export const CHUNKS = CELLS / CHUNK;

export const KIND_TOP = 0;
export const KIND_RISER = 1;
export const KIND_SIDE = 2;
export const KIND_UNDER = 3;

export interface SlabInput {
  height: Float32Array;
  ground: Float32Array;
  mask: Float32Array | null;
  /** 幾層 */
  layers: number;
  strata: readonly Rgb[];
  /** 切面最底下的顏色 */
  baseColor: Rgb;
  /** 底座多厚（層） */
  base: number;
  /** 水面在第幾層裡面；沒有水時 −1 */
  sea: number;
  /** 浮空的底：從底座再往下長多少（層）；沒有時 null */
  under: Float32Array | null;
  /** 做成封閉的立體（3D 列印）：切面也分層、加底面 */
  solid?: boolean;
}

/** 長大的陣列 */
class Bag {
  data = new Float32Array(4096);
  size = 0;
  push3(a: number, b: number, c: number) {
    if (this.size + 3 > this.data.length) this.grow();
    this.data[this.size++] = a;
    this.data[this.size++] = b;
    this.data[this.size++] = c;
  }
  private grow() {
    const next = new Float32Array(this.data.length * 2);
    next.set(this.data);
    this.data = next;
  }
  done(): Float32Array<ArrayBuffer> {
    return this.data.slice(0, this.size);
  }
}

export interface SlabMesh {
  position: Float32Array<ArrayBuffer>;
  normal: Float32Array<ArrayBuffer>;
  color: Float32Array<ArrayBuffer>;
  /** 種類、位置（平面：離上一層的牆腳多遠；直立面：在這一層的高度 0～1；切面：第幾層）、縫隙的暗 */
  info: Float32Array<ArrayBuffer>;
}
export interface ChunkMesh {
  land: SlabMesh;
  /** 水面（上面與切面）；position 的 y 是層 */
  water: {
    position: Float32Array<ArrayBuffer>;
    normal: Float32Array<ArrayBuffer>;
    /** 水深（0～1 的高度）、離岸多遠（0～1 的邊長）、0 */
    shore: Float32Array<ArrayBuffer>;
  };
}

/** 水面停在那一層的這個高度（不會和任何一層的平面重疊） */
export const SEA_REST = 0.55;

/* 頂點的欄位 */
const X = 0;
const Z = 1;
const H = 2;
const M = 3;
const U = 4;
const R = 5;
const DARK = 8;
const GX = 9;
const GZ = 10;
const F = 11;

type Vertex = Float64Array;
type Poly = Vertex[];

/** a、b 之間，欄位 key 剛好是 value 的點；一律從小的那一端算，兩邊的三角形結果相同 */
function cut(a: Vertex, b: Vertex, key: number, value: number): Vertex {
  const [lo, hi] = a[key] < b[key] ? [a, b] : [b, a];
  const t = (value - lo[key]) / (hi[key] - lo[key]);
  const out = new Float64Array(F);
  for (let i = 0; i < F; i++) out[i] = lo[i] + (hi[i] - lo[i]) * t;
  out[key] = value;
  if (key === M) out[U] = 0;
  return out;
}

interface Split {
  low: Poly;
  high: Poly;
  /** 高的那一邊的切口，照它的方向（左邊是高的） */
  edge: [Vertex, Vertex] | null;
}
function split(poly: Poly, key: number, value: number): Split {
  const low: Poly = [];
  const high: Poly = [];
  let leave: Vertex | null = null;
  let enter: Vertex | null = null;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const inA = a[key] >= value;
    const inB = b[key] >= value;
    (inA ? high : low).push(a);
    if (inA === inB) continue;
    /* 剛好在切線上的點（上一層切出來的）不再切一次 */
    const p = a[key] === value ? a : b[key] === value ? b : cut(a, b, key, value);
    if (inA) {
      if (p !== a) high.push(p);
      low.push(p);
      leave = p;
    } else {
      low.push(p);
      if (p !== b) high.push(p);
      enter = p;
    }
  }
  return { low, high, edge: leave && enter && leave !== enter ? [leave, enter] : null };
}

export function buildChunk(input: SlabInput, cx: number, cz: number): ChunkMesh {
  const { height, ground, mask, layers, strata, baseColor, base, sea, under, solid } = input;
  const position = new Bag();
  const normal = new Bag();
  const color = new Bag();
  const info = new Bag();
  const waterPosition = new Bag();
  const waterNormal = new Bag();
  const waterShore = new Bag();
  const seaY = sea + SEA_REST;

  const vertex = (ix: number, iz: number): Vertex => {
    const i = iz * SIDE + ix;
    const o = i * GROUND_FIELDS;
    const v = new Float64Array(F);
    v[X] = ix / CELLS;
    v[Z] = iz / CELLS;
    let h = height[i] * layers;
    /* 剛好在分層的線上時往上挪一點，切出來才不會有沒有面積的面 */
    if (Math.abs(h - Math.round(h)) < 1e-3) h = Math.round(h) + 1e-3;
    v[H] = h;
    v[M] = mask ? mask[i] : 1;
    v[U] = under ? under[i] : 0;
    for (let k = 0; k < 4; k++) v[R + k] = ground[o + k];
    v[GX] = ground[o + 4] * CELLS * layers;
    v[GZ] = ground[o + 5] * CELLS * layers;
    return v;
  };

  const top = (v: Vertex, y: number) => {
    position.push3(v[X], y, v[Z]);
    normal.push3(0, 1, 0);
    color.push3(v[R], v[R + 1], v[R + 2]);
    /* 種類、離下一層還有多遠（0～1 邊長）、暗 */
    const g = Math.max(1e-3, Math.hypot(v[GX], v[GZ]));
    info.push3(KIND_TOP, Math.min(1, (y + 1 - v[H]) / g), v[DARK]);
  };
  const face = (poly: Poly, y: number) => {
    for (let i = 1; i + 1 < poly.length; i++) {
      top(poly[0], y);
      top(poly[i], y);
      top(poly[i + 1], y);
    }
  };
  /** 底面：方向相反；solid 時跟著上面的切法，邊才對得起來 */
  const bottom = (poly: Poly) => {
    for (let i = 1; i + 1 < poly.length; i++) {
      const tri = [poly[0], poly[i + 1], poly[i]].map((v) => [v[X], -base - v[U], v[Z]] as const);
      const [a, b, c] = tri;
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const len = Math.hypot(n[0], n[1], n[2]) || 1;
      for (const p of tri) {
        position.push3(p[0], p[1], p[2]);
        normal.push3(n[0] / len, n[1] / len, n[2] / len);
        color.push3(baseColor[0], baseColor[1], baseColor[2]);
        info.push3(KIND_UNDER, p[1], 1);
      }
    }
  };

  const wallColor = (y: number, v: Vertex, kind: number): Rgb => {
    if (kind === KIND_RISER) {
      const s = strata[Math.max(0, Math.min(strata.length - 1, Math.round(y)))];
      const k = 0.42;
      return [
        s[0] + (v[R] * 0.8 - s[0]) * k,
        s[1] + (v[R + 1] * 0.8 - s[1]) * k,
        s[2] + (v[R + 2] * 0.8 - s[2]) * k,
      ];
    }
    /* 切面：上面是岩層，越往下越接近底座的顏色 */
    const s = strata[Math.max(0, Math.min(strata.length - 1, Math.round(y)))];
    const t = Math.min(1, Math.max(0, (y + base) / (base + layers * 0.3)));
    return [
      baseColor[0] + (s[0] - baseColor[0]) * t,
      baseColor[1] + (s[1] - baseColor[1]) * t,
      baseColor[2] + (s[2] - baseColor[2]) * t,
    ];
  };
  /** p → q 的直立面，外側在右手邊 */
  const wall = (p: Vertex, q: Vertex, y0: number, y1: number, kind: number) => {
    const dx = q[X] - p[X];
    const dz = q[Z] - p[Z];
    const len = Math.hypot(dx, dz) || 1;
    const outX = -dz / len;
    const outZ = dx / len;
    const put = (v: Vertex, y: number) => {
      position.push3(v[X], y, v[Z]);
      if (kind === KIND_RISER) {
        /* 照地形的坡向，彎的地方看起來才是圓的 */
        const g = Math.hypot(v[GX], v[GZ]);
        const nx = g > 1e-4 ? -v[GX] / g : outX;
        const nz = g > 1e-4 ? -v[GZ] / g : outZ;
        const ok = nx * outX + nz * outZ > 0.2;
        normal.push3(ok ? nx : outX, 0, ok ? nz : outZ);
      } else normal.push3(outX, 0, outZ);
      const c = wallColor(kind === KIND_RISER ? y1 : y, v, kind);
      color.push3(c[0], c[1], c[2]);
      info.push3(kind, kind === KIND_RISER ? y - y0 : y, v[DARK]);
    };
    put(p, y1);
    put(p, y0);
    put(q, y0);
    put(p, y1);
    put(q, y0);
    put(q, y1);
  };
  /** 外圍的切面 */
  const side = (p: Vertex, q: Vertex) => {
    const rising = p[H] < q[H];
    const end = rising ? q : p;
    let from = rising ? p : q;
    for (let k = Math.floor(from[H]); ; k++) {
      const last = k + 1 >= end[H];
      const to = last ? end : cut(from, end, H, k + 1);
      const [a, b] = rising ? [from, to] : [to, from];
      if (solid) for (let y = -base; y < k; y++) wall(a, b, y, y + 1, KIND_SIDE);
      else if (under) {
        /* 浮空：上半部才看得到，切細一點顏色才順 */
        wall(a, b, -base, k, KIND_SIDE);
      } else {
        const waist = Math.min(k, Math.round(layers * 0.3));
        if (waist > -base && waist < k) {
          wall(a, b, -base, waist, KIND_SIDE);
          wall(a, b, waist, k, KIND_SIDE);
        } else wall(a, b, -base, k, KIND_SIDE);
      }
      if (k <= sea) {
        const dx = b[X] - a[X];
        const dz = b[Z] - a[Z];
        const len = Math.hypot(dx, dz) || 1;
        for (const [v, y] of [
          [a, seaY],
          [a, k],
          [b, k],
          [a, seaY],
          [b, k],
          [b, seaY],
        ] as const) {
          waterPosition.push3(v[X], y, v[Z]);
          waterNormal.push3(-dz / len, 0, dx / len);
          waterShore.push3((seaY - y) / layers, 1, 0);
        }
      }
      if (last) return;
      from = to;
    }
  };

  const slab = (first: Poly) => {
    let poly = first;
    if (mask) {
      if (poly.every((v) => v[M] < 0)) return;
      if (poly.some((v) => v[M] < 0)) {
        const s = split(poly, M, 0);
        poly = s.high;
        if (s.edge) side(s.edge[0], s.edge[1]);
      }
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of poly) {
      lo = Math.min(lo, v[H]);
      hi = Math.max(hi, v[H]);
    }
    if (sea >= 0 && Math.floor(lo) <= sea)
      for (let i = 1; i + 1 < poly.length; i++)
        for (const v of [poly[0], poly[i], poly[i + 1]]) {
          waterPosition.push3(v[X], seaY, v[Z]);
          waterNormal.push3(0, 1, 0);
          const g = Math.max(0.5, Math.hypot(v[GX], v[GZ]));
          waterShore.push3((sea + 1 - v[H]) / layers, Math.min(1, (sea + 1 - v[H]) / g), 0);
        }
    if (under && !solid) bottom(poly);
    let k = Math.floor(lo);
    while (k + 1 < hi) {
      const s = split(poly, H, k + 1);
      if (s.low.length > 2) {
        face(s.low, k);
        if (solid) bottom(s.low);
      }
      if (s.edge) wall(s.edge[0], s.edge[1], k, k + 1, KIND_RISER);
      poly = s.high;
      k++;
    }
    if (poly.length > 2) {
      face(poly, k);
      if (solid) bottom(poly);
    }
  };

  const x0 = cx * CHUNK;
  const z0 = cz * CHUNK;
  let row = Array.from({ length: CHUNK + 1 }, (_, i) => vertex(x0 + i, z0));
  for (let j = 0; j < CHUNK; j++) {
    const next = Array.from({ length: CHUNK + 1 }, (_, i) => vertex(x0 + i, z0 + j + 1));
    for (let i = 0; i < CHUNK; i++) {
      const a = row[i];
      const b = row[i + 1];
      const c = next[i];
      const d = next[i + 1];
      if ((i + j + x0 + z0) % 2 === 0) {
        slab([a, c, b]);
        slab([b, c, d]);
      } else {
        slab([a, c, d]);
        slab([a, d, b]);
      }
      if (!mask) {
        if (x0 + i === 0) side(a, c);
        if (z0 + j + 1 === CELLS) side(c, d);
        if (x0 + i + 1 === CELLS) side(d, b);
        if (z0 + j === 0) side(b, a);
      }
    }
    row = next;
  }
  return {
    land: {
      position: position.done(),
      normal: normal.done(),
      color: color.done(),
      info: info.done(),
    },
    water: {
      position: waterPosition.done(),
      normal: waterNormal.done(),
      shore: waterShore.done(),
    },
  };
}
