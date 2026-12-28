/**
 * 尺寸（身高、胸圍、腰圍…）→ 每一種變形各要用多少。長度直接算；六個圍度沒有公式，
 * 用皮尺量做出來的身體，差多少再修，修到對為止。改寫自 anime-body 的 body_gen（Apache-2.0）。
 */
import { SIZE_LIMITS, type Sizes } from './sizes';
import type { Field, Grid, V3 } from './space';
import type { Tables } from './table';

const MOVES = [
  'leg',
  'trunk',
  'foot',
  'arm',
  'hand',
  'shoulder',
  'calf',
  'thigh',
  'hip',
  'waist',
  'rib',
  'upperArm',
  'neck',
  'spread',
  'fat',
  'short',
  'broad',
  'shortBroad',
  'shortFat',
  'broadFat',
  'thighFat',
] as const;
type Move = (typeof MOVES)[number];
export const BODY_MOVES = MOVES.length;
export const BREAST_MOVES = 3;
export const AMOUNTS = BODY_MOVES + BREAST_MOVES;
const M = Object.fromEntries(MOVES.map((m, i) => [m, i])) as Record<Move, number>;
type Amounts = Float64Array;
const TAPES = 6;
/** 跟著皮尺調的（第一個是胸口的份量，另外算） */
const FREE = [M.waist, M.hip, M.thigh, M.calf, M.neck];

const BREAST_LOW = -1;
const BREAST_HIGH = 1.65;
const LARGER = 1.23;
const FAT_BREAST = 1.2;
const FAT_SHORT = 0.7;
const SHORT = 0.218;
const BROAD = 0.2;
const THICK = 0.15;

/** 縮短、變粗、變胖疊在一起時，把尖角磨圓的量 */
function setRound(a: Amounts): void {
  const short = Math.max(0, -(a[M.trunk] as number)) / SHORT;
  const broad = Math.max(0, a[M.waist] as number) / BROAD;
  const thigh = Math.max(0, a[M.thigh] as number) / THICK;
  const fat = a[M.fat] as number;
  a[M.short] = short;
  a[M.broad] = broad;
  a[M.shortBroad] = short * broad;
  a[M.shortFat] = short * fat;
  a[M.broadFat] = broad * fat;
  a[M.thighFat] = thigh * fat;
}
function setBreast(a: Amounts, v: number): void {
  a[BODY_MOVES] = Math.min(0, v);
  a[BODY_MOVES + 1] = Math.min(LARGER, Math.max(0, v));
  a[BODY_MOVES + 2] = Math.max(0, v - LARGER);
}

const sampleAll = (fields: readonly Field[], [x, y, z]: V3, out: Float64Array, at = 0): void => {
  /* 同一組格子的份量都一樣，算一次就好 */
  const seen = new Map<Grid, ReturnType<Grid['taps']> | null>();
  fields.forEach((f, m) => {
    let t = seen.get(f.grid);
    if (t === undefined) {
      t = f.grid.holds(x, y, z) ? f.grid.taps(x, y, z) : null;
      seen.set(f.grid, t);
    }
    if (t) f.add(t, x < 0, out, at + m * 3);
  });
};

/** 一條皮尺：先挑好的三角形，在幾個高度切開量一圈 */
class Tape {
  private readonly points: Float64Array;
  private readonly moves: Float64Array;
  private readonly levels: { y: number; rise: Float64Array }[];
  constructor(
    points: Float32Array,
    private readonly triangles: Uint32Array,
    levels: readonly V3[],
    fields: readonly Field[],
    private readonly longest: boolean,
  ) {
    const map = new Map<number, number>();
    for (let i = 0; i < triangles.length; i++) {
      const v = triangles[i] as number;
      let k = map.get(v);
      if (k === undefined) {
        k = map.size;
        map.set(v, k);
      }
      triangles[i] = k;
    }
    this.points = new Float64Array(map.size * 3);
    this.moves = new Float64Array(map.size * AMOUNTS * 3);
    for (const [v, k] of map) {
      const p: V3 = [
        points[v * 3] as number,
        points[v * 3 + 1] as number,
        points[v * 3 + 2] as number,
      ];
      this.points.set(p, k * 3);
      sampleAll(fields, p, this.moves, k * AMOUNTS * 3);
    }
    this.levels = levels.map((p) => {
      const all = new Float64Array(AMOUNTS * 3);
      sampleAll(fields, p, all);
      return {
        y: p[1],
        rise: Float64Array.from({ length: AMOUNTS }, (_, m) => all[m * 3 + 1] ?? 0),
      };
    });
  }
  girth(a: Amounts): number {
    const n = this.points.length / 3;
    const p = this.points.slice();
    for (let i = 0; i < n; i++)
      for (let m = 0; m < AMOUNTS; m++) {
        const k = a[m] as number;
        if (!k) continue;
        const at = (i * AMOUNTS + m) * 3;
        for (let c = 0; c < 3; c++)
          p[i * 3 + c] = (p[i * 3 + c] as number) + k * (this.moves[at + c] as number);
      }
    let best = this.longest ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
    for (const { y, rise } of this.levels) {
      let h = y;
      for (let m = 0; m < AMOUNTS; m++) h += (a[m] as number) * (rise[m] as number);
      const g = tight(this.section(p, h));
      best = this.longest ? Math.max(best, g) : Math.min(best, g);
    }
    return best;
  }
  private section(p: Float64Array, y: number): [number, number][] {
    const out: [number, number][] = [];
    const t = this.triangles;
    for (let i = 0; i < t.length; i += 3)
      for (let e = 0; e < 3; e++) {
        const a = (t[i + e] as number) * 3;
        const b = (t[i + ((e + 1) % 3)] as number) * 3;
        const [ya, yb] = [p[a + 1] as number, p[b + 1] as number];
        if (ya > y === yb > y) continue;
        const s = (y - ya) / (yb - ya);
        out.push([
          (p[a] as number) + s * ((p[b] as number) - (p[a] as number)),
          (p[a + 2] as number) + s * ((p[b + 2] as number) - (p[a + 2] as number)),
        ]);
      }
    return out;
  }
}
/** 凸的外圈（平面的點，照順序） */
export function hullOf(points: readonly [number, number][]): [number, number][] {
  const q = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly [number, number][]) => {
    const line: [number, number][] = [];
    for (const p of list) {
      while (line.length > 1) {
        const [a, b] = [line.at(-2), line.at(-1)] as [[number, number], [number, number]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        line.pop();
      }
      line.push(p);
    }
    return line;
  };
  if (q.length < 3) return q;
  return [...half(q).slice(0, -1), ...half(q.reverse()).slice(0, -1)];
}
/** 拉緊的皮尺有多長 */
export function tight(points: readonly [number, number][]): number {
  const h = hullOf(points);
  return h.reduce((s, p, i) => {
    const q = h[(i + 1) % h.length] as [number, number];
    return s + Math.hypot(q[0] - p[0], q[1] - p[1]);
  }, 0);
}

/** 六元一次方程式 */
function linear(m0: readonly number[][], b0: readonly number[]): number[] {
  const m = m0.map((r) => [...r]);
  const b = [...b0];
  const n = b.length;
  const at = (r: number, c: number) => (m[r] as number[])[c] as number;
  for (let i = 0; i < n; i++) {
    let top = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(at(r, i)) >= Math.abs(at(top, i))) top = r;
    [m[i], m[top]] = [m[top] as number[], m[i] as number[]];
    [b[i], b[top]] = [b[top] as number, b[i] as number];
    for (let r = i + 1; r < n; r++) {
      const f = at(r, i) / at(i, i);
      for (let c = i; c < n; c++) (m[r] as number[])[c] = at(r, c) - f * at(i, c);
      b[r] = (b[r] as number) - f * (b[i] as number);
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let rest = 0;
    for (let c = i + 1; c < n; c++) rest += at(i, c) * (b[c] as number);
    b[i] = ((b[i] as number) - rest) / at(i, i);
  }
  return b;
}

/** 記號：站在標準身體的哪裡、每一種變形把它移多少（只看一個方向） */
interface Mark {
  at: number;
  by: Float64Array;
}
const markOf = (p: V3, axis: number, fields: readonly Field[]): Mark => {
  const all = new Float64Array(AMOUNTS * 3);
  sampleAll(fields, p, all);
  return {
    at: p[axis] as number,
    by: Float64Array.from({ length: AMOUNTS }, (_, m) => all[m * 3 + axis] as number),
  };
};
const moved = (m: Mark, a: Amounts): number =>
  m.by.reduce((s, v, i) => s + v * (a[i] as number), 0);

export class Solver {
  private readonly tapes: Tape[];
  private readonly standard: number[];
  private readonly marks: Mark[];
  private readonly slope: number[][];
  private readonly rib: number[];
  private readonly spread: number[];
  /** fields：身體的 21 種變形，再接胸口的 3 種 */
  constructor(t: Tables, points: Float32Array, fields: readonly Field[]) {
    const rows = (a: Float64Array): V3[] =>
      Array.from({ length: a.length / 3 }, (_, i) => [...a.slice(i * 3, i * 3 + 3)] as V3);
    const [top, crotch, shoulder, wrist] = rows(t.f64('marks', 3)) as [V3, V3, V3, V3];
    const tri = t.u32('tape_triangle', 3);
    const from = t.u32('tape_triangle_start');
    const levels = rows(t.f64('tape_level', 3));
    const span = t.u32('tape_level_start');
    const longest = t.u8('tape_longest');
    this.tapes = Array.from(
      { length: TAPES },
      (_, k) =>
        new Tape(
          points,
          tri.slice((from[k] as number) * 3, (from[k + 1] as number) * 3),
          levels.slice(span[k], span[k + 1]),
          fields,
          !!longest[k],
        ),
    );
    this.marks = [
      markOf(top, 1, fields),
      markOf(crotch, 1, fields),
      markOf(shoulder, 0, fields),
      markOf(wrist, 0, fields),
    ];
    this.standard = this.girths(new Float64Array(AMOUNTS));
    const one = (m: number) => (a: Amounts, v: number) => {
      a[m] = v;
    };
    this.slope = [this.slopeOf(setBreast, 0.8), ...FREE.map((m) => this.slopeOf(one(m), 0.04))];
    this.rib = this.slopeOf(one(M.rib), 0.04);
    this.spread = this.slopeOf(one(M.spread), 0.01);
  }
  private girths(a: Amounts): number[] {
    return this.tapes.map((t) => t.girth(a));
  }
  private slopeOf(set: (a: Amounts, v: number) => void, step: number): number[] {
    const at = (v: number) => {
      const a = new Float64Array(AMOUNTS);
      set(a, v);
      return this.girths(a);
    };
    const [more, less] = [at(step), at(-step)];
    return more.map((v, k) => Math.log(v / (less[k] as number)) / (2 * step));
  }
  solve(s: Sizes): Amounts {
    const r = (k: keyof Sizes) => s[k] / SIZE_LIMITS[k][0];
    const want = [r('bust'), r('waist'), r('hip'), r('thigh'), r('calf'), r('neck')];
    const [bust, waist, hip, thigh, calf, neck] = want.map((v) => v - 1) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const height = r('height');
    const [top, crotch, shoulder, wrist] = this.marks as [Mark, Mark, Mark, Mark];
    const a = new Float64Array(AMOUNTS);
    a[M.foot] = a[M.hand] = height - 1;
    /* 腿與軀幹：頭頂與胯下要在指定的高度 */
    const by = (m: Mark, k: Move) => m.by[M[k]] as number;
    const up = top.at * (height - 1) - moved(top, a);
    const mid = crotch.at * (r('leg') * height - 1) - moved(crotch, a);
    const det = by(top, 'leg') * by(crotch, 'trunk') - by(top, 'trunk') * by(crotch, 'leg');
    a[M.leg] = (up * by(crotch, 'trunk') - by(top, 'trunk') * mid) / det;
    a[M.trunk] = (by(top, 'leg') * mid - up * by(crotch, 'leg')) / det;
    /* 沒有指定的地方跟著旁邊變一點 */
    a[M.upperArm] = (thigh + calf + neck) / 3;
    a[M.spread] = Math.min(0.018, 0.05 * thigh + 0.1 * Math.max(0, hip - thigh));
    const rib = 0.5 * (bust + waist);
    const spread = a[M.spread] as number;
    const flesh = (s.bodyFat / 100) * (1 + FAT_SHORT * Math.min(0, a[M.trunk] as number));

    const put = (v: readonly number[], fat: number): Amounts => {
      a[M.fat] = fat;
      FREE.forEach((m, i) => {
        a[m] = v[i + 1] as number;
      });
      const first = v[0] as number;
      const breast = Math.min(BREAST_HIGH, Math.max(BREAST_LOW, first));
      const large = Math.max(0, breast / BREAST_HIGH);
      setBreast(a, breast + FAT_BREAST * (1 - large) * fat);
      a[M.rib] =
        rib +
        (((this.slope[0] as number[])[0] as number) / (this.rib[0] as number)) * (first - breast);
      setRound(a);
      a[M.shoulder] = a[M.arm] = 0;
      const out = shoulder.at * (r('shoulder') - 1) - moved(shoulder, a);
      const along =
        (wrist.at - shoulder.at) * (r('arm') * height - 1) - (moved(wrist, a) - moved(shoulder, a));
      const ds = by(wrist, 'shoulder') - by(shoulder, 'shoulder');
      const da = by(wrist, 'arm') - by(shoulder, 'arm');
      const d = by(shoulder, 'shoulder') * da - by(shoulder, 'arm') * ds;
      a[M.shoulder] = (out * da - by(shoulder, 'arm') * along) / d;
      a[M.arm] = (by(shoulder, 'shoulder') * along - out * ds) / d;
      return a;
    };
    const off = (v: readonly number[]): number[] =>
      this.girths(put(v, 0)).map((g, k) =>
        Math.log(g / (this.standard[k] as number) / (want[k] as number)),
      );
    /* 從標準身體的斜率開始，一邊量一邊修（Broyden 法） */
    const slope = Array.from({ length: TAPES }, (_, k) =>
      Array.from({ length: TAPES }, (_, m) => (this.slope[m] as number[])[k] as number),
    );
    let v = linear(
      slope,
      want.map(
        (w, k) => Math.log(w) - (this.rib[k] as number) * rib - (this.spread[k] as number) * spread,
      ),
    );
    let e = off(v);
    for (let n = 0; n < 12; n++) {
      if (e.every((x) => Math.abs(x) < 1e-4)) break;
      const step = linear(
        slope,
        e.map((x) => -x),
      );
      v = v.map((x, k) => x + (step[k] as number));
      const next = off(v);
      const size = step.reduce((t, x) => t + x * x, 0) || 1;
      slope.forEach((row, k) => {
        const guess = row.reduce((t, x, m) => t + x * (step[m] as number), 0);
        const miss = (next[k] as number) - (e[k] as number) - guess;
        row.forEach((x, m) => {
          row[m] = x + (miss * (step[m] as number)) / size;
        });
      });
      e = next;
    }
    return put(v, flesh).slice();
  }
}
/** 臉的 13 種變形各要多少（公尺；眼睛的斜度拆成兩個） */
export function faceAmounts(s: Sizes, turn: Float64Array): number[] {
  const t = (s.eyeTilt * Math.PI) / 180;
  const [a, b] = [turn[0] as number, turn[1] as number];
  const angle = Math.atan2(a * Math.sin(t), Math.cos(t) + b * Math.sin(t));
  return [
    ...[
      s.faceWidth,
      s.jawWidth,
      s.chinLength,
      s.chinForward,
      s.noseForward,
      s.noseLength,
      s.mouthWidth,
      s.mouthHeight,
      s.eyeSpacing,
      s.eyeHeight,
    ].map((v) => v / 1000),
    Math.sin(angle),
    1 - Math.cos(angle),
    s.faceFat / 100,
  ];
}
