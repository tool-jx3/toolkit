/**
 * 一筆一筆的骨架 → 粗筆刷的外框（刷痕體用；同樣的輸入每次產生同樣的外框）。
 *
 * 每一筆是一條中心線加寬度。在 GRID 格的格點上算「這裡有沒有墨」：筆畫的邊有一點毛、收筆的地方參差不齊、
 * 越往後墨越乾，露出順著筆畫方向的條紋。幾筆疊起來之後描出邊界，再簡化成直線與二次曲線。
 */
import type { SubsetSourceGlyph } from '../../src/core/fonts/subset.ts';

export type Pt = readonly [number, number];
type Commands = SubsetSourceGlyph['path']['commands'];

export interface Stroke {
  /** 筆刷的寬度 */
  w: number;
  /** 中心線經過的點（兩點是直線，三點以上是平滑的曲線） */
  pts: readonly Pt[];
  /** 筆墨乾的程度（0＝飽滿、1＝幾乎只剩條紋） */
  dry?: number;
  /** 起筆、收筆的寬度倍率 */
  taper?: readonly [number, number];
  /** 中心線不平滑，照折線走 */
  sharp?: boolean;
}

/** 格子大小：越小越細，字型檔也越大 */
const GRID = 6;
/** 簡化外框時容許的誤差 */
const TOLERANCE = 1.7;
/** 比這個小的墨點、破洞不要 */
const MIN_AREA = { ink: 110, hole: 90 } as const;

/* ---------- 固定的亂數 ---------- */

/** 整數座標 → 0～1（同樣的輸入永遠一樣） */
export function hash(seed: number, x: number, y = 0): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ x, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15) ^ y, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 13), 0x165667b1);
  return ((h ^ (h >>> 16)) >>> 0) / 0x100000000;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** 平滑的雜訊，0～1 */
function noise(seed: number, x: number, y = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = ease(x - ix);
  const fy = ease(y - iy);
  const a = hash(seed, ix, iy) * (1 - fx) + hash(seed, ix + 1, iy) * fx;
  const b = hash(seed, ix, iy + 1) * (1 - fx) + hash(seed, ix + 1, iy + 1) * fx;
  return a * (1 - fy) + b * fy;
}

/* ---------- 一筆 ---------- */

/** 經過每個點的平滑曲線，取樣成折線 */
function smooth(pts: readonly Pt[]): Pt[] {
  if (pts.length < 3) return [...pts];
  const out: Pt[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const b = pts[i];
    const c = pts[i + 1];
    const a = pts[i - 1] ?? [2 * b[0] - c[0], 2 * b[1] - c[1]];
    const d = pts[i + 2] ?? [2 * c[0] - b[0], 2 * c[1] - b[1]];
    const steps = 8;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const at = (n: 0 | 1) =>
        0.5 *
        (2 * b[n] +
          (c[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
          (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  return out;
}

/** 這一筆在某一點有多少墨：正的是有墨，數值大約是離邊界的距離 */
function inkField(stroke: Stroke, seed: number): (x: number, y: number) => number {
  const line = stroke.sharp ? [...stroke.pts] : smooth(stroke.pts);
  const at: number[] = [0];
  for (let i = 1; i < line.length; i++)
    at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const len = at[at.length - 1];
  const dry = stroke.dry ?? 0.45;
  const [w0, w1] = stroke.taper ?? [0.96, 1];
  const reach = stroke.w * 0.75 + 60;
  /* 起筆、收筆的斜度：每一筆不一樣 */
  const leanA = (hash(seed, 1) - 0.5) * 0.5;
  const leanB = (hash(seed, 2) - 0.5) * 0.5;
  return (x, y) => {
    let best = Infinity;
    let u = 0;
    let v = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, ay] = line[i];
      const seg = at[i + 1] - at[i];
      if (seg === 0) continue;
      const dx = (line[i + 1][0] - ax) / seg;
      const dy = (line[i + 1][1] - ay) / seg;
      const along = (x - ax) * dx + (y - ay) * dy;
      const side = (y - ay) * dx - (x - ax) * dy;
      const over = Math.max(0, -along, along - seg);
      const d = Math.hypot(over, side);
      if (d >= best) continue;
      best = d;
      const free = (i === 0 && along < 0) || (i === line.length - 2 && along > seg);
      u = at[i] + (free ? along : Math.min(seg, Math.max(0, along)));
      v = free ? side : Math.sign(side) * d;
    }
    if (best > reach) return -reach;
    const k = clamp01(u / len);
    const half = (stroke.w / 2) * (w0 + (w1 - w0) * k);
    const s = v > 0 ? 11 : 12;
    /* 邊：大致的起伏，加上一段一段出現的細毛 */
    const fuzz = noise(seed + s + 4, u / 90);
    const rough =
      (noise(seed + s, u / 75) - 0.5) * 14 + (noise(seed + s + 2, u / 15) - 0.5) * 17 * fuzz * fuzz;
    const edge = half - Math.abs(v) + rough * (0.6 + 0.8 * k);
    const start = u - leanA * v - noise(seed + 21, v / 13) * 20;
    const jag = noise(seed + 22, v / 10);
    const wide = noise(seed + 23, v / 34);
    const end = len - u - leanB * v - (jag * jag * 95 + wide * 45) * (0.25 + dry);
    /* 乾掉的條紋：順著筆畫很長、橫著很窄；越後面越多 */
    const grain =
      noise(seed + 31, v / 7.5, u / 150) * 0.6 + noise(seed + 32, v / 27, u / 210) * 0.4;
    const patch = noise(seed + 33, u / 95, v / 60);
    const worn = clamp01(
      ease(clamp01((k - 0.2) / 0.8)) * 0.8 + (patch - 0.5) * 1.2 * clamp01(k * 4),
    );
    const cover = 1.02 - dry * (0.12 + 0.62 * worn) - 0.1 * dry * (Math.abs(v) / half);
    const streak = (cover - grain) * 42;
    return Math.min(edge, start, end, streak);
  };
}

/* ---------- 描邊界 ---------- */

const areaOf = (ring: readonly Pt[]) => {
  let sum = 0;
  ring.forEach(([x, y], i) => {
    const [nx, ny] = ring[(i + 1) % ring.length];
    sum += x * ny - nx * y;
  });
  return sum / 2;
};

/** 每格 4 個角的正負 → 邊界線段 → 一圈一圈的外框；外圈順時針、洞逆時針（TrueType 的方向） */
function trace(field: Float64Array, cols: number, rows: number, x0: number, y0: number): Pt[][] {
  const val = (c: number, r: number) => field[r * cols + c];
  /* 邊的編號：橫的邊 2n，直的邊 2n+1 */
  const across = (c: number, r: number) => (r * cols + c) * 2;
  const up = (c: number, r: number) => (r * cols + c) * 2 + 1;
  const next = new Map<number, number>();
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - 1; c++) {
      const bl = val(c, r) > 0;
      const br = val(c + 1, r) > 0;
      const tr = val(c + 1, r + 1) > 0;
      const tl = val(c, r + 1) > 0;
      const code = (bl ? 1 : 0) | (br ? 2 : 0) | (tr ? 4 : 0) | (tl ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const S = across(c, r);
      const N = across(c, r + 1);
      const W = up(c, r);
      const E = up(c + 1, r);
      const join = (a: number, b: number) => next.set(a, b);
      if (code === 1) join(S, W);
      else if (code === 2) join(E, S);
      else if (code === 3) join(E, W);
      else if (code === 4) join(N, E);
      else if (code === 6) join(N, S);
      else if (code === 7) join(N, W);
      else if (code === 8) join(W, N);
      else if (code === 9) join(S, N);
      else if (code === 11) join(E, N);
      else if (code === 12) join(W, E);
      else if (code === 13) join(S, E);
      else if (code === 14) join(W, S);
      else if (code === 5) {
        join(S, W);
        join(N, E);
      } else {
        join(E, S);
        join(W, N);
      }
    }
  const point = (id: number): Pt => {
    const n = id >> 1;
    const c = n % cols;
    const r = (n - c) / cols;
    const a = val(c, r);
    const b = id & 1 ? val(c, r + 1) : val(c + 1, r);
    const t = a / (a - b);
    return id & 1 ? [x0 + c * GRID, y0 + (r + t) * GRID] : [x0 + (c + t) * GRID, y0 + r * GRID];
  };
  const rings: Pt[][] = [];
  for (const first of [...next.keys()]) {
    if (!next.has(first)) continue;
    const ring: Pt[] = [];
    let id = first;
    for (;;) {
      const to = next.get(id);
      if (to === undefined) break;
      next.delete(id);
      ring.push(point(id));
      id = to;
    }
    if (ring.length > 3) rings.push(ring.reverse());
  }
  return rings;
}

/** 去掉幾乎在直線上的點（Douglas–Peucker） */
function simplify(ring: readonly Pt[]): Pt[] {
  /* 從離第一點最遠的點切成兩段 */
  let far = 0;
  let max = 0;
  ring.forEach((p, i) => {
    const d = Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]);
    if (d > max) {
      max = d;
      far = i;
    }
  });
  const cut = (list: readonly Pt[]): Pt[] => {
    const a = list[0];
    const z = list[list.length - 1];
    const l = Math.hypot(z[0] - a[0], z[1] - a[1]);
    let at = 0;
    let worst = TOLERANCE;
    for (let i = 1; i < list.length - 1; i++) {
      const p = list[i];
      const d =
        l === 0
          ? Math.hypot(p[0] - a[0], p[1] - a[1])
          : Math.abs((p[0] - a[0]) * (z[1] - a[1]) - (p[1] - a[1]) * (z[0] - a[0])) / l;
      if (d > worst) {
        worst = d;
        at = i;
      }
    }
    return at ? [...cut(list.slice(0, at + 1)), ...cut(list.slice(at)).slice(1)] : [a, z];
  };
  const one = cut(ring.slice(0, far + 1));
  const two = cut([...ring.slice(far), ring[0]]);
  return [...one, ...two.slice(1, -1)];
}

/** 平緩的地方畫成曲線，尖的、很短的地方保留直線 */
function toCommands(ring: readonly Pt[]): { command: string; args: number[] }[] {
  const n = ring.length;
  const out: { command: string; args: number[] }[] = [];
  const add = (command: string, ...args: number[]) =>
    out.push({ command: out.length ? command : 'moveTo', args: args.map(Math.round) });
  ring.forEach((p, i) => {
    const a = ring[(i + n - 1) % n];
    const c = ring[(i + 1) % n];
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]);
    const lc = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const cos = ((p[0] - a[0]) * (c[0] - p[0]) + (p[1] - a[1]) * (c[1] - p[1])) / (la * lc);
    if (Math.min(la, lc) < 20 || cos < 0.7) {
      add('lineTo', p[0], p[1]);
      return;
    }
    const toward = (q: Pt, l: number): Pt => {
      const k = Math.min(0.5, 40 / l);
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    };
    const from = toward(a, la);
    const to = toward(c, lc);
    add('lineTo', ...from);
    out.push({ command: 'quadraticCurveTo', args: [...p, ...to].map(Math.round) });
  });
  out.push({ command: 'closePath', args: [] });
  return out;
}

/** 幾筆疊成一個字的外框 */
export function paint(strokes: readonly Stroke[], seed: number): Pt[][] {
  if (!strokes.length) return [];
  const pad = Math.max(...strokes.map((s) => s.w)) * 0.75 + 30;
  const xs = strokes.flatMap((s) => s.pts.map((p) => p[0]));
  const ys = strokes.flatMap((s) => s.pts.map((p) => p[1]));
  const x0 = Math.floor((Math.min(...xs) - pad) / GRID) * GRID;
  const y0 = Math.floor((Math.min(...ys) - pad) / GRID) * GRID;
  const cols = Math.ceil((Math.max(...xs) + pad - x0) / GRID) + 1;
  const rows = Math.ceil((Math.max(...ys) + pad - y0) / GRID) + 1;
  const fields = strokes.map((s, i) => inkField(s, seed * 97 + i * 13 + 5));
  const field = new Float64Array(cols * rows);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      let v = -Infinity;
      for (const f of fields) v = Math.max(v, f(x0 + c * GRID, y0 + r * GRID));
      /* 最外圈一定沒有墨，邊界才會收口；剛好 0 的當成沒有 */
      const rim = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
      field[r * cols + c] = rim ? -1 : v === 0 ? -0.001 : v;
    }
  return trace(field, cols, rows, x0, y0).filter((ring) => {
    const a = areaOf(ring);
    return a < 0 ? -a > MIN_AREA.ink : a > MIN_AREA.hole;
  });
}

export const toPath = (rings: readonly Pt[][]): Commands =>
  rings
    .map(simplify)
    .filter((r) => r.length > 2)
    .flatMap(toCommands);
