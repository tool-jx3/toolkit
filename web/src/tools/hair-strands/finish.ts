/**
 * 造型：從長出來的髮絲（Strands）做出最後看到的每一根——分岔、聚成束、毛躁、波浪、亂翹、修短。
 * 畫面與匯出的檔案都用這裡算出來的，所以存出去的和看到的一樣。
 */
import { random, type Strands } from './solve/groom';

export interface Style {
  /** 一根長成幾根 */
  children: number;
  /** 分岔散開多少 */
  spread: number;
  /** 聚成束 */
  clump: number;
  /** 毛躁 */
  frizz: number;
  /** 波浪的大小、多密 */
  wave: number;
  curl: number;
  /** 亂翹的頭髮 */
  stray: number;
  /** 留多長（0.2～1） */
  keep: number;
  /** 髮尾不齊 */
  ragged: number;
}
export interface Fibers {
  n: number;
  points: number;
  pos: Float32Array;
  /** 這一根是哪一根長出來的 */
  parent: Uint32Array;
  /** 每一根自己的亂數（顏色、粗細） */
  luck: Float32Array;
  length: Float32Array;
  /** 亂翹的 */
  stray: Uint8Array;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function finish(s: Strands, o: Style, seed = 1): Fibers {
  const { points: N } = s;
  const R = s.skull.r;
  const kids = Math.max(1, Math.round(o.children));
  const n = s.n * kids;
  const pos = new Float32Array(n * N * 3);
  const parent = new Uint32Array(n);
  const luck = new Float32Array(n);
  const length = new Float32Array(n);
  const stray = new Uint8Array(n);
  const rnd = random(seed * 31 + 5);
  const line = new Float32Array(N * 3);
  const side = new Float32Array(N * 3);
  let out = 0;
  for (let i = 0; i < s.n; i++) {
    const at = i * N * 3;
    const lead = s.lead[s.lock[i]!]! * N * 3;
    const L = s.length[i]!;
    const far = Math.min(1, L / (R * 1.2));
    /* 往同一束的代表靠：只靠過去，不沿著頭髮的方向拉 */
    for (let j = 0; j < N; j++) {
      const p = at + j * 3;
      const a = at + Math.max(0, j - 1) * 3;
      const b = at + Math.min(N - 1, j + 1) * 3;
      let tx = s.pos[b]! - s.pos[a]!;
      let ty = s.pos[b + 1]! - s.pos[a + 1]!;
      let tz = s.pos[b + 2]! - s.pos[a + 2]!;
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl;
      ty /= tl;
      tz /= tl;
      const [nx, ny, nz] = [s.normal[p]!, s.normal[p + 1]!, s.normal[p + 2]!];
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;
      const bl = Math.hypot(bx, by, bz) || 1;
      side[j * 3] = bx / bl;
      side[j * 3 + 1] = by / bl;
      side[j * 3 + 2] = bz / bl;
      let dx = s.pos[lead + j * 3]! - s.pos[p]!;
      let dy = s.pos[lead + j * 3 + 1]! - s.pos[p + 1]!;
      let dz = s.pos[lead + j * 3 + 2]! - s.pos[p + 2]!;
      const d = dx * tx + dy * ty + dz * tz;
      dx -= d * tx;
      dy -= d * ty;
      dz -= d * tz;
      const l = Math.hypot(dx, dy, dz);
      const t = j / (N - 1);
      const w = o.clump * smooth(0.15, 1, t) * 0.75 * (1 - smooth(R * 0.1, R * 0.3, l));
      line[j * 3] = s.pos[p]! + dx * w;
      line[j * 3 + 1] = s.pos[p + 1]! + dy * w;
      line[j * 3 + 2] = s.pos[p + 2]! + dz * w;
    }
    const phase = s.lock[i]! * 2.399;
    const turns = (L / R) * (1.6 + o.curl * 7);
    for (let c = 0; c < kids; c++) {
      const r = rnd();
      const a0 = rnd() * 6.283;
      const reach = c === 0 ? 0 : R * 0.03 * o.spread * Math.sqrt(rnd());
      const [p1, p2, p3, p4] = [rnd() * 6.283, rnd() * 6.283, rnd() * 6.283, rnd() * 6.283];
      const wild = rnd() < o.stray * 0.05 + (o.stray > 0 ? 0.004 : 0);
      const lift = wild ? (0.35 + rnd()) * o.stray * R * 0.22 : 0;
      const lean = (rnd() - 0.5) * lift * 1.6;
      const cut = Math.min(
        1,
        o.keep * (1 - o.ragged * 0.45 * rnd() ** 1.5) * (wild ? 0.6 + rnd() * 0.4 : 1),
      );
      const base = out * N * 3;
      const f1 = 2 + (L / R) * 1.7;
      const f2 = 5 + (L / R) * 4.3;
      for (let j = 0; j < N; j++) {
        const t = (j / (N - 1)) * cut;
        const g = t * (N - 1);
        const k = Math.min(N - 2, Math.floor(g));
        const f = g - k;
        const grow = smooth(0.02, 0.3, t);
        const near = 1 - o.clump * 0.72 * smooth(0.35, 1, t);
        const spin = a0 + t * 1.3;
        const rough = o.frizz * R * 0.028 * far * smooth(0.05, 0.9, t);
        const bend = o.wave * R * 0.075 * far * smooth(0.12, 0.75, t);
        const w = turns * t * 3.1 + phase;
        const u =
          Math.cos(spin) * reach * near +
          rough * (Math.sin(f1 * t * 3 + p1) + 0.6 * Math.sin(f2 * t * 3 + p2)) +
          bend * Math.sin(w) +
          lean * t * t;
        const v =
          Math.sin(spin) * reach * near * 0.7 * grow +
          rough * (Math.sin(f1 * t * 3.3 + p3) + 0.6 * Math.sin(f2 * t * 2.7 + p4)) * 0.8 +
          bend * Math.cos(w) * Math.min(1, 0.35 + o.curl) +
          lift * t ** 1.6;
        for (let q = 0; q < 3; q++) {
          const i0 = k * 3 + q;
          const x = line[i0]! + (line[i0 + 3]! - line[i0]!) * f;
          const sd = side[i0]! + (side[i0 + 3]! - side[i0]!) * f;
          const nm = s.normal[at + i0]! + (s.normal[at + i0 + 3]! - s.normal[at + i0]!) * f;
          pos[base + j * 3 + q] = x + sd * u + nm * v;
        }
      }
      parent[out] = i;
      luck[out] = r;
      length[out] = L * cut;
      stray[out] = wild ? 1 : 0;
      out++;
    }
  }
  return { n, points: N, pos, parent, luck, length, stray };
}

/** 畫幾成的時候要平均地少，不可以只剩前面的：把順序打散 */
export function shuffled(n: number, seed = 9): Uint32Array {
  const rnd = random(seed);
  const o = Uint32Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = o[i]!;
    o[i] = o[j]!;
    o[j] = t;
  }
  return o;
}

/** 一根頭髮在 t（0 根～1 尾）有多粗（最粗的幾成） */
export const taperAt = (t: number, taper: number): number =>
  (1 - 0.35 * smooth(0.12, 0, t)) * (1 - taper * smooth(0.35, 1, t) * 0.92);
