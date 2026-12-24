/**
 * 把一堆形狀（shapes.ts）融成一整塊封閉的網格。
 *
 * - 同一個 group 的形狀彼此融邊（blend），group 之間直接合在一起。
 * - 格子的每個角算一次正負，表面穿過的格子裡放點（每一片表面一個點），再接成四邊形；
 *   每一條邊剛好有兩片面，所以可以直接拿去 3D 列印。
 * - 只算表面附近的小區塊，離表面遠的地方整塊跳過。
 */
import { blend, type P3, type Shape } from './shapes';

export interface Solid extends Shape {
  /** 顏色的編號 */
  tone: number;
  /** 同一組會融在一起 */
  group: number;
  /** 融邊的大小（mm） */
  k: number;
  /** add：加上去；cut：從同一組挖掉；bore：從全部挖掉；paint：不改形狀，只換碰到的地方的顏色（只蓋先放的） */
  mode?: 'add' | 'cut' | 'bore' | 'paint';
}
export interface Mesh {
  /** 每個點 3 個數字（mm，y 往上） */
  position: Float32Array;
  normal: Float32Array;
  index: Uint32Array;
  tone: Uint8Array;
  /** 縫隙有多暗：255＝沒有擋到，0＝最深（畫面用，不影響形狀） */
  shade: Uint8Array;
}
export interface MeshStats {
  /** 體積（立方 mm） */
  volume: number;
  /** 沒有連在一起的塊數（1＝整隻是一塊） */
  pieces: number;
  low: P3;
  high: P3;
  /** 實際用的格子大小 */
  cell: number;
}
export interface Meshed {
  mesh: Mesh;
  stats: MeshStats;
}

/** 區塊的邊長（格）：放點用 8、找附近的形狀用 4 */
const B = 8;
const H = 4;
const CORNERS = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
] as const;
/** 12 條邊：起點、終點（角的編號）；0～3 沿 x、4～7 沿 y、8～11 沿 z */
const EDGES: readonly (readonly [number, number])[] = [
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
];
const edgeOf = (a: number, b: number) =>
  EDGES.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
/** 6 個面的四個角，照順序繞一圈 */
const FACES = [
  [0, 2, 6, 4],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [0, 1, 3, 2],
  [4, 5, 7, 6],
] as const;
/** 每一種正負的組合：每條邊屬於第幾片表面（−1＝沒有穿過）、一共幾片 */
const LOOPS = /*#__PURE__*/ loops();
function loops(): Int8Array {
  const out = new Int8Array(256 * 13);
  for (let c = 0; c < 256; c++) {
    const inside = (i: number) => ((c >> i) & 1) === 1;
    const parent = EDGES.map((_, i) => i);
    const root = (i: number): number => (parent[i] === i ? i : root(parent[i] as number));
    const link = (a: number, b: number) => {
      parent[root(a)] = root(b);
    };
    for (const f of FACES) {
      const cross: number[] = [];
      for (let i = 0; i < 4; i++) {
        const [a, b] = [f[i] as number, f[(i + 1) % 4] as number];
        if (inside(a) !== inside(b)) cross.push(edgeOf(a, b));
      }
      if (cross.length === 2) link(cross[0] as number, cross[1] as number);
      else if (cross.length === 4) {
        /* 對角的兩個角在裡面：各自分開，相鄰的格子才會接得起來 */
        const k = inside(f[0]) ? 0 : 1;
        link(cross[(k + 3) % 4] as number, cross[k] as number);
        link(cross[k + 1] as number, cross[(k + 2) % 4] as number);
      }
    }
    const seen: number[] = [];
    EDGES.forEach(([a, b], i) => {
      if (inside(a) === inside(b)) out[c * 13 + i] = -1;
      else {
        const r = root(i);
        if (!seen.includes(r)) seen.push(r);
        out[c * 13 + i] = seen.indexOf(r);
      }
    });
    out[c * 13 + 12] = seen.length;
  }
  return out;
}

/** 一組的距離；list 已經照 group 排好 */
function field(list: readonly Solid[], x: number, y: number, z: number): number {
  let total = Number.POSITIVE_INFINITY;
  let d = Number.POSITIVE_INFINITY;
  let group = -1;
  let bore = Number.NEGATIVE_INFINITY;
  let cut = Number.NEGATIVE_INFINITY;
  let ck = 0;
  for (let i = 0; i < list.length; i++) {
    const s = list[i] as Solid;
    if (s.mode === 'paint') continue;
    if (s.mode === 'bore') {
      bore = Math.max(bore, -s.f(x, y, z));
      continue;
    }
    if (s.group !== group) {
      if (cut > Number.NEGATIVE_INFINITY) d = ck ? -blend(-d, -cut, ck) : Math.max(d, cut);
      if (d < total) total = d;
      d = Number.POSITIVE_INFINITY;
      cut = Number.NEGATIVE_INFINITY;
      ck = 0;
      group = s.group;
    }
    const e = s.f(x, y, z);
    if (s.mode === 'cut') {
      if (-e > cut) cut = -e;
      if (s.k > ck) ck = s.k;
    } else d = s.k ? blend(d, e, s.k) : e < d ? e : d;
  }
  if (cut > Number.NEGATIVE_INFINITY) d = ck ? -blend(-d, -cut, ck) : Math.max(d, cut);
  if (d < total) total = d;
  return Math.max(total, bore);
}
/** 這個點是什麼顏色：最近的形狀；paint 蓋掉排在它前面的，不會蓋到後面才放的 */
function toneAt(list: readonly Solid[], x: number, y: number, z: number): number {
  let best = Number.POSITIVE_INFINITY;
  let tone = 0;
  for (const s of list) {
    if (s.mode === 'cut' || s.mode === 'bore') continue;
    const d = s.f(x, y, z);
    if (s.mode === 'paint') {
      if (d < 0) tone = s.tone;
    } else if (d < best) {
      best = d;
      tone = s.tone;
    }
  }
  return tone;
}

/** 真正有東西的範圍：外接球太寬鬆，先用大方塊找一遍表面在哪裡 */
function boundsOf(
  list: readonly Solid[],
  cell: number,
): { low: [number, number, number]; high: [number, number, number] } {
  const real = list.filter((s) => !s.mode || s.mode === 'add');
  const low = [0, 1, 2].map((i) => Math.min(...real.map((s) => (s.at[i] as number) - s.r)));
  const high = [0, 1, 2].map((i) => Math.max(...real.map((s) => (s.at[i] as number) + s.r)));
  const span = Math.max(...high.map((v, i) => v - (low[i] as number)));
  const min = [1e9, 1e9, 1e9];
  const max = [-1e9, -1e9, -1e9];
  const fine = Math.max(span / 48, cell * 4);
  const visit = (cand: readonly Solid[], c: P3, h: number) => {
    if (c.every((v, i) => v - h >= (min[i] as number) && v + h <= (max[i] as number))) return;
    const reach = h * 1.7321 * 1.06;
    const keep = cand.filter((s) => {
      const far = Math.sqrt((c[0] - s.at[0]) ** 2 + (c[1] - s.at[1]) ** 2 + (c[2] - s.at[2]) ** 2);
      return far - s.r <= reach + s.k && s.f(c[0], c[1], c[2]) <= reach + s.k;
    });
    if (!keep.length) return;
    if (h <= fine) {
      c.forEach((v, i) => {
        min[i] = Math.min(min[i] as number, v - h);
        max[i] = Math.max(max[i] as number, v + h);
      });
      return;
    }
    const k = h / 2;
    for (let i = 0; i < 8; i++)
      visit(keep, [c[0] + (i & 1 ? k : -k), c[1] + (i & 2 ? k : -k), c[2] + (i & 4 ? k : -k)], k);
  };
  visit(
    real,
    [0, 1, 2].map((i) => ((low[i] as number) + (high[i] as number)) / 2) as unknown as P3,
    span / 2 + cell,
  );
  return {
    low: min.map((v) => v - cell * 2) as [number, number, number],
    high: max.map((v) => v + cell * 2) as [number, number, number],
  };
}

export interface MeshOptions {
  /** 格子的邊長（mm）；太多格時自動放大 */
  cell: number;
  /** 最多幾格 */
  limit?: number;
  /** 小於這個體積（立方 mm）又沒有連著的碎塊丟掉 */
  crumb?: number;
  /** 融邊大小差很多的形狀疊在一起時，填最大的那個；不填的話小的會太早被跳過，接縫會有缺口 */
  soft?: number;
  /** 只做這個範圍裡面的；形狀超出去的話，那裡是開口 */
  within?: { low: P3; high: P3 };
}

export function meshSolids(
  solids: readonly Solid[],
  { cell: want, limit = 22e6, crumb = 0.4, soft = 0, within }: MeshOptions,
): Meshed {
  const list = [...solids].sort((a, b) => a.group - b.group);
  const { low, high } = within ?? boundsOf(list, want);
  const bulk = (high[0] - low[0]) * (high[1] - low[1]) * (high[2] - low[2]);
  const cell = Math.max(want, Math.cbrt(bulk / limit));
  const nb = [0, 1, 2].map(
    (i) => Math.ceil(((high[i] as number) - (low[i] as number)) / cell / B) + 1,
  ) as [number, number, number];
  const n = nb.map((v) => v * B) as [number, number, number];
  const org = [0, 1, 2].map(
    (i) => ((low[i] as number) + (high[i] as number) - (n[i] as number) * cell) / 2,
  ) as [number, number, number];
  const [nx, ny, nz] = n;
  const nxy = nx * ny;
  const value = new Float32Array(nxy * nz).fill(1);
  /* 每 4 格一小塊記住附近有哪些形狀；done：每 8 格一塊有沒有算過 */
  const [mx, my] = [nb[0] * 2, nb[1] * 2];
  const near: (readonly Solid[] | null)[] = new Array(mx * my * nb[2] * 2).fill(null);
  const done = new Uint8Array(nb[0] * nb[1] * nb[2]);

  /* 由大區塊往下找：離表面太遠的整塊跳過 */
  const visit = (cand: readonly Solid[], bx: number, by: number, bz: number, size: number) => {
    /* bx、by、bz、size 的單位是 4 格 */
    const span = size * H;
    const h = (span * cell) / 2;
    const cx = org[0] + (bx * H + span / 2) * cell;
    const cy = org[1] + (by * H + span / 2) * cell;
    const cz = org[2] + (bz * H + span / 2) * cell;
    const reach = h * 1.7321 * 1.06 + cell;
    const keep: Solid[] = [];
    let deep = false;
    let bored = false;
    for (const s of cand) {
      const far = Math.sqrt((cx - s.at[0]) ** 2 + (cy - s.at[1]) ** 2 + (cz - s.at[2]) ** 2) - s.r;
      const wide = reach + (s.k > soft ? s.k : soft);
      if (far > wide) continue;
      const d = s.f(cx, cy, cz);
      if (d > wide) continue;
      keep.push(s);
      if (s.mode === 'cut' || s.mode === 'bore') bored = true;
      else if (s.mode !== 'paint' && d < -reach) deep = true;
    }
    if (!keep.some((s) => !s.mode || s.mode === 'add')) return;
    if (deep && !bored) {
      for (let z = bz * H; z < Math.min(nz, bz * H + span); z++)
        for (let y = by * H; y < Math.min(ny, by * H + span); y++) {
          const at = z * nxy + y * nx + bx * H;
          value.fill(-1, at, at + Math.min(span, nx - bx * H));
        }
      return;
    }
    if (size > 1) {
      const k = size / 2;
      for (let z = 0; z < 2; z++)
        for (let y = 0; y < 2; y++)
          for (let x = 0; x < 2; x++) {
            const [ix, iy, iz] = [bx + x * k, by + y * k, bz + z * k];
            if (ix < mx && iy < my && iz < nb[2] * 2) visit(keep, ix, iy, iz, k);
          }
      return;
    }
    near[(bz * my + by) * mx + bx] = keep;
    done[((bz >> 1) * nb[1] + (by >> 1)) * nb[0] + (bx >> 1)] = 1;
    for (let z = 0; z < H; z++)
      for (let y = 0; y < H; y++) {
        const at = (bz * H + z) * nxy + (by * H + y) * nx + bx * H;
        const wy = org[1] + (by * H + y) * cell;
        const wz = org[2] + (bz * H + z) * cell;
        for (let x = 0; x < H; x++) {
          const v = field(keep, org[0] + (bx * H + x) * cell, wy, wz);
          value[at + x] = v === 0 ? 1e-6 : v;
        }
      }
  };
  for (let z = 0; z < nb[2] * 2; z += 8)
    for (let y = 0; y < my; y += 8) for (let x = 0; x < mx; x += 8) visit(list, x, y, z, 8);

  /* 表面穿過的格子裡放點 */
  const ids: (Int32Array | null)[] = new Array(done.length).fill(null);
  const sign: (Uint8Array | null)[] = new Array(done.length).fill(null);
  const pos: number[] = [];
  const from: number[] = [];
  const offs = CORNERS.map(([x, y, z]) => z * nxy + y * nx + x);
  const sum = new Float64Array(16);
  /* 自己或下一格的區塊有算過才可能有表面 */
  const touched = (bx: number, by: number, bz: number): boolean => {
    for (let z = bz; z <= Math.min(nb[2] - 1, bz + 1); z++)
      for (let y = by; y <= Math.min(nb[1] - 1, by + 1); y++)
        for (let x = bx; x <= Math.min(nb[0] - 1, bx + 1); x++)
          if (done[(z * nb[1] + y) * nb[0] + x]) return true;
    return false;
  };
  for (let bz = 0; bz < nb[2]; bz++)
    for (let by = 0; by < nb[1]; by++)
      for (let bx = 0; bx < nb[0]; bx++) {
        const b = (bz * nb[1] + by) * nb[0] + bx;
        if (!touched(bx, by, bz)) continue;
        for (let z = bz * B; z < Math.min(nz - 1, bz * B + B); z++)
          for (let y = by * B; y < Math.min(ny - 1, by * B + B); y++)
            for (let x = bx * B; x < Math.min(nx - 1, bx * B + B); x++) {
              const at = z * nxy + y * nx + x;
              let c = 0;
              for (let i = 0; i < 8; i++)
                if ((value[at + (offs[i] as number)] as number) < 0) c |= 1 << i;
              if (c === 0 || c === 255) continue;
              let id = ids[b];
              let sg = sign[b];
              if (!id || !sg) {
                id = ids[b] = new Int32Array(B * B * B);
                sg = sign[b] = new Uint8Array(B * B * B);
              }
              const local = ((z - bz * B) * B + (y - by * B)) * B + (x - bx * B);
              id[local] = pos.length / 3;
              sg[local] = c;
              const loops = LOOPS[c * 13 + 12] as number;
              sum.fill(0, 0, loops * 4);
              for (let e = 0; e < 12; e++) {
                const l = LOOPS[c * 13 + e] as number;
                if (l < 0) continue;
                const [p, q] = EDGES[e] as [number, number];
                const vp = value[at + (offs[p] as number)] as number;
                const vq = value[at + (offs[q] as number)] as number;
                const t = vp / (vp - vq);
                const P = CORNERS[p] as readonly [number, number, number];
                const Q = CORNERS[q] as readonly [number, number, number];
                sum[l * 4] = (sum[l * 4] as number) + P[0] + (Q[0] - P[0]) * t;
                sum[l * 4 + 1] = (sum[l * 4 + 1] as number) + P[1] + (Q[1] - P[1]) * t;
                sum[l * 4 + 2] = (sum[l * 4 + 2] as number) + P[2] + (Q[2] - P[2]) * t;
                sum[l * 4 + 3] = (sum[l * 4 + 3] as number) + 1;
              }
              for (let l = 0; l < loops; l++) {
                const k = sum[l * 4 + 3] as number;
                pos.push(
                  org[0] + (x + (sum[l * 4] as number) / k) * cell,
                  org[1] + (y + (sum[l * 4 + 1] as number) / k) * cell,
                  org[2] + (z + (sum[l * 4 + 2] as number) / k) * cell,
                );
                from.push(((z >> 2) * my + (y >> 2)) * mx + (x >> 2));
              }
            }
      }
  const count = pos.length / 3;
  const position = Float32Array.from(pos);

  /* 每條穿過表面的邊，把旁邊四格的點接成四邊形 */
  const index: number[] = [];
  const vertex = (x: number, y: number, z: number, e: number): number => {
    const b = ((z >> 3) * nb[1] + (y >> 3)) * nb[0] + (x >> 3);
    const l = (((z & 7) * B + (y & 7)) * B + (x & 7)) | 0;
    const c = (sign[b] as Uint8Array)[l] as number;
    return ((ids[b] as Int32Array)[l] as number) + (LOOPS[c * 13 + e] as number);
  };
  const far = (a: number, b: number) => {
    let s = 0;
    for (let i = 0; i < 3; i++)
      s += ((position[a * 3 + i] as number) - (position[b * 3 + i] as number)) ** 2;
    return s;
  };
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    const [p, q] = flip ? [d, b] : [b, d];
    if (far(a, c) <= far(p, q)) index.push(a, p, c, a, c, q);
    else index.push(a, p, q, p, c, q);
  };
  for (let b = 0; b < sign.length; b++) {
    const sg = sign[b];
    if (!sg) continue;
    const bx = (b % nb[0]) * B;
    const by = (Math.floor(b / nb[0]) % nb[1]) * B;
    const bz = Math.floor(b / nb[0] / nb[1]) * B;
    for (let i = 0; i < sg.length; i++) {
      const c = sg[i] as number;
      if (!c) continue;
      const x = bx + (i & 7);
      const y = by + ((i >> 3) & 7);
      const z = bz + (i >> 6);
      const s = c & 1;
      if (y > 0 && z > 0 && ((c >> 1) & 1) !== s)
        quad(
          vertex(x, y, z, 0),
          vertex(x, y - 1, z, 1),
          vertex(x, y - 1, z - 1, 3),
          vertex(x, y, z - 1, 2),
          !s,
        );
      if (x > 0 && z > 0 && ((c >> 2) & 1) !== s)
        quad(
          vertex(x, y, z, 4),
          vertex(x, y, z - 1, 6),
          vertex(x - 1, y, z - 1, 7),
          vertex(x - 1, y, z, 5),
          !s,
        );
      if (x > 0 && y > 0 && ((c >> 4) & 1) !== s)
        quad(
          vertex(x, y, z, 8),
          vertex(x - 1, y, z, 9),
          vertex(x - 1, y - 1, z, 11),
          vertex(x, y - 1, z, 10),
          !s,
        );
    }
  }

  /* 貼回真正的表面，順便算法線與顏色 */
  const normal = new Float32Array(count * 3);
  const tone = new Uint8Array(count);
  const shade = new Uint8Array(count);
  const eps = cell * 0.35;
  for (let i = 0; i < count; i++) {
    const [x, y, z] = position.subarray(i * 3, i * 3 + 3) as unknown as [number, number, number];
    const cand = near[from[i] as number] ?? list;
    let gx = field(cand, x + eps, y, z) - field(cand, x - eps, y, z);
    let gy = field(cand, x, y + eps, z) - field(cand, x, y - eps, z);
    let gz = field(cand, x, y, z + eps) - field(cand, x, y, z - eps);
    const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    gx /= l;
    gy /= l;
    gz /= l;
    const slope = Math.min(1.5, Math.max(0.5, l / (2 * eps)));
    const d = Math.min(cell * 0.45, Math.max(-cell * 0.45, field(cand, x, y, z) / slope));
    position[i * 3] = x - gx * d;
    position[i * 3 + 1] = y - gy * d;
    position[i * 3 + 2] = z - gz * d;
    normal.set([gx, gy, gz], i * 3);
    tone[i] = toneAt(cand, x, y, z);
    let dim = 0;
    for (let j = 1; j <= 3; j++) {
      const o = 0.22 * j;
      const v = field(cand, x + gx * o, y + gy * o, z + gz * o);
      dim += Math.max(0, o - v * 1.25) / o / j;
    }
    shade[i] = 255 * Math.max(0, 1 - dim * 0.62);
  }
  return tidy(
    { position, normal, index: Uint32Array.from(index), tone, shade },
    cell,
    within ? null : Math.max(crumb, 6 * cell ** 3),
  );
}

/** 找出一塊一塊的：裡面的空洞與碎屑丟掉，算體積與範圍。crumb 是 null：有開口的網格算不出體積，全部留著 */
function tidy(m: Mesh, cell: number, crumb: number | null): Meshed {
  const count = m.tone.length;
  const parent = new Int32Array(count).map((_, i) => i);
  const root = (i: number): number => {
    let r = i;
    while (parent[r] !== r) r = parent[r] as number;
    while (parent[i] !== r) {
      const next = parent[i] as number;
      parent[i] = r;
      i = next;
    }
    return r;
  };
  const { index, position } = m;
  for (let t = 0; t < index.length; t += 3) {
    const a = root(index[t] as number);
    parent[root(index[t + 1] as number)] = a;
    parent[root(index[t + 2] as number)] = a;
  }
  const volume = new Map<number, number>();
  const P = (i: number, k: number) => position[i * 3 + k] as number;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] as number, index[t + 1] as number, index[t + 2] as number];
    const v =
      (P(a, 0) * (P(b, 1) * P(c, 2) - P(b, 2) * P(c, 1)) +
        P(a, 1) * (P(b, 2) * P(c, 0) - P(b, 0) * P(c, 2)) +
        P(a, 2) * (P(b, 0) * P(c, 1) - P(b, 1) * P(c, 0))) /
      6;
    const r = root(a);
    volume.set(r, (volume.get(r) ?? 0) + v);
  }
  const keep = new Set([...volume].filter(([, v]) => crumb === null || v > crumb).map(([r]) => r));
  const to = new Int32Array(count).fill(-1);
  let k = 0;
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  for (let i = 0; i < count; i++) {
    if (!keep.has(root(i))) continue;
    to[i] = k;
    for (let j = 0; j < 3; j++) {
      const v = P(i, j);
      position[k * 3 + j] = v;
      m.normal[k * 3 + j] = m.normal[i * 3 + j] as number;
      low[j] = Math.min(low[j] as number, v);
      high[j] = Math.max(high[j] as number, v);
    }
    m.tone[k] = m.tone[i] as number;
    m.shade[k] = m.shade[i] as number;
    k++;
  }
  const out: number[] = [];
  for (let t = 0; t < index.length; t += 3)
    if ((to[index[t] as number] as number) >= 0)
      out.push(
        to[index[t] as number] as number,
        to[index[t + 1] as number] as number,
        to[index[t + 2] as number] as number,
      );
  return {
    mesh: {
      position: position.slice(0, k * 3),
      normal: m.normal.slice(0, k * 3),
      tone: m.tone.slice(0, k),
      shade: m.shade.slice(0, k),
      index: Uint32Array.from(out),
    },
    stats: {
      volume: [...keep].reduce((s, r) => s + (volume.get(r) as number), 0),
      pieces: keep.size,
      low: low as unknown as P3,
      high: high as unknown as P3,
      cell,
    },
  };
}
