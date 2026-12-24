/** 不碰畫布的計算：一圈轉幾次、眨眼排在什麼時候、四角貼圖、範圍的形狀。單元測試直接測這裡。 */
import { hashUnit } from '@/core/timeline';

export type Pt = readonly [number, number];
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const ease = (v: number): number => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};
export const fract = (v: number): number => v - Math.floor(v);

/** 每秒 rate 次的動作，在 T 秒的一圈裡做幾次：一定是整數，頭尾才接得起來 */
export const cycles = (rate: number, T: number): number => Math.max(1, Math.round(rate * T));

/** 好幾個波疊起來，轉一圈回到原點；-1～1。n 是主要的次數 */
export function wobble(u: number, n: number, seed: number): number {
  const a = hashUnit(seed, 1) * TAU;
  const b = hashUnit(seed, 2) * TAU;
  const c = hashUnit(seed, 3) * TAU;
  const w = u * TAU;
  return (
    (Math.sin(w * n + a) +
      0.6 * Math.sin(w * (n * 2 + 1) + b) +
      0.4 * Math.sin(w * (n * 3 + 2) + c)) /
    2
  );
}

/* ---------- 眨眼 ---------- */

/** 一圈裡每次眨眼開始的時間（秒）：平均分開再各自錯開一點，不會跨過頭尾 */
export function blinkTimes(
  T: number,
  every: number,
  length: number,
  double: number,
  seed: number,
): number[] {
  const n = Math.max(1, Math.round(T / Math.max(0.5, every)));
  const gap = T / n;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const room = Math.max(0, gap - length * 2.6);
    const at = i * gap + room * (0.25 + 0.6 * hashUnit(seed, i, 7));
    if (at + length > T) continue;
    out.push(at);
    const again = at + length * 1.35;
    if (hashUnit(seed, i, 11) * 100 < double && again + length <= T) out.push(again);
  }
  return out.length ? out : [Math.max(0, (T - length) / 2)];
}
/** 0＝張開、1＝半閉、2＝閉上 */
export function lidAt(t: number, times: readonly number[], length: number): 0 | 1 | 2 {
  for (const s of times) {
    const p = (t - s) / length;
    if (p >= 0 && p < 1) return p < 0.22 || p >= 0.78 ? 1 : 2;
  }
  return 0;
}

/* ---------- 四角貼圖 ---------- */

/**
 * 四邊形（左上、右上、右下、左下）裡的點 → 貼上去的圖的位置（0～1）。回傳 3×3 矩陣（最後一個是 1）；
 * 四個點擠成一條線時是 null。
 */
export function quadToUnit(q: readonly Pt[]): number[] | null {
  const [a, b, c, d] = q as [Pt, Pt, Pt, Pt];
  /* 單位正方形 → 四邊形 */
  const dx1 = b[0] - c[0];
  const dx2 = d[0] - c[0];
  const dy1 = b[1] - c[1];
  const dy2 = d[1] - c[1];
  const sx = a[0] - b[0] + c[0] - d[0];
  const sy = a[1] - b[1] + c[1] - d[1];
  const den = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(den) < 1e-9) return null;
  const g = (sx * dy2 - dx2 * sy) / den;
  const h = (dx1 * sy - sx * dy1) / den;
  const m = [
    b[0] - a[0] + g * b[0],
    d[0] - a[0] + h * d[0],
    a[0],
    b[1] - a[1] + g * b[1],
    d[1] - a[1] + h * d[1],
    a[1],
    g,
    h,
    1,
  ] as const;
  /* 反過來 */
  const [A, B, C, D, E, F, G, H, I] = m;
  const inv = [
    E * I - F * H,
    C * H - B * I,
    B * F - C * E,
    F * G - D * I,
    A * I - C * G,
    C * D - A * F,
    D * H - E * G,
    B * G - A * H,
    A * E - B * D,
  ];
  const k = inv[8] as number;
  return Math.abs(k) < 1e-12 ? null : inv.map((v) => v / k);
}
export function mapPoint(m: readonly number[], x: number, y: number): [number, number] {
  const w = m[6]! * x + m[7]! * y + m[8]!;
  return [(m[0]! * x + m[1]! * y + m[2]!) / w, (m[3]! * x + m[4]! * y + m[5]!) / w];
}

/* ---------- 範圍的形狀 ---------- */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export function boxOf(pts: readonly Pt[]): Box {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
/** 圓滑的外框：經過每一個點（Catmull-Rom），一段切成 k 小段 */
export function roundPoly(pts: readonly Pt[], k = 10): Pt[] {
  const n = pts.length;
  if (n < 3) return [...pts];
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i + n - 1) % n]!, pts[i]!, pts[(i + 1) % n]!, pts[(i + 2) % n]!];
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b +
          (c - a) * t +
          (2 * a - 5 * b + 4 * c - d) * t * t +
          (3 * b - a - 3 * c + d) * t * t * t);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}
export function insidePoly(pts: readonly Pt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!;
    const [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
/** 手畫的一圈點太多：離直線不到 tol 的拿掉（Ramer–Douglas–Peucker），再多就放寬 */
export function simplify(pts: readonly Pt[], tol: number, most = 40): Pt[] {
  const run = (a: number, b: number, far: number, keep: Set<number>): void => {
    const [ax, ay] = pts[a]!;
    const [bx, by] = pts[b]!;
    const len = Math.hypot(bx - ax, by - ay);
    let [best, at] = [far, -1];
    for (let i = a + 1; i < b; i++) {
      const [x, y] = pts[i]!;
      const d =
        len < 1e-9
          ? Math.hypot(x - ax, y - ay)
          : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len;
      if (d > best) [best, at] = [d, i];
    }
    if (at < 0) return;
    keep.add(at);
    run(a, at, far, keep);
    run(at, b, far, keep);
  };
  for (let far = tol; ; far *= 1.5) {
    const keep = new Set([0, pts.length - 1]);
    if (pts.length > 2) run(0, pts.length - 1, far, keep);
    if (keep.size <= most) return [...keep].sort((a, b) => a - b).map((i) => pts[i]!);
  }
}
/** 二次曲線上的點（t＝0～1），經過中間那一點 */
export function curveAt(path: readonly Pt[], t: number): [number, number] {
  const [a, m, b] = path as [Pt, Pt, Pt];
  const c = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2] as const;
  const s = 1 - t;
  return [
    s * s * a[0] + 2 * s * t * c[0] + t * t * b[0],
    s * s * a[1] + 2 * s * t * c[1] + t * t * b[1],
  ];
}

/* ---------- 挑像素、找光點 ---------- */

export const lumOf = (r: number, g: number, b: number): number =>
  (r * 0.299 + g * 0.587 + b * 0.114) / 2.55;

/** 一個像素算不算在內（0～1），交界留一點半透明 */
export function pickPixel(
  pick: string,
  level: number,
  color: readonly [number, number, number],
  r: number,
  g: number,
  b: number,
): number {
  if (pick === 'dark') return clamp((level + 4 - lumOf(r, g, b)) / 8, 0, 1);
  if (pick === 'bright') return clamp((lumOf(r, g, b) - level + 4) / 8, 0, 1);
  if (pick === 'like' || pick === 'unlike') {
    const d = Math.sqrt((r - color[0]) ** 2 + (g - color[1]) ** 2 + (b - color[2]) ** 2) / 4.42;
    /* 平方：小的數字調得細，才分得開相近的顏色 */
    const near = clamp((level * level * 0.0095 + 2 - d) / 4, 0, 1);
    return pick === 'like' ? near : 1 - near;
  }
  return 1;
}

export interface Spark {
  x: number;
  y: number;
  /** 0～100 */
  lum: number;
}
/** 範圍裡比四周亮的點，亮的優先、彼此離 apart 以上 */
export function findSparks(
  rgba: Uint8ClampedArray,
  mask: Uint8Array,
  w: number,
  h: number,
  level: number,
  apart: number,
  most: number,
): Spark[] {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < lum.length; i++)
    lum[i] = lumOf(rgba[i * 4]!, rgba[i * 4 + 1]!, rgba[i * 4 + 2]!);
  const found: Spark[] = [];
  const at = (x: number, y: number) => lum[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)]!;
  const far = Math.max(2, Math.round(apart));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = lum[y * w + x]!;
      if (v < level || mask[y * w + x]! < 128) continue;
      if (v < at(x - 1, y) || v < at(x + 1, y) || v < at(x, y - 1) || v < at(x, y + 1)) continue;
      const round = (at(x - far, y) + at(x + far, y) + at(x, y - far) + at(x, y + far)) / 4;
      if (v - round < 10) continue;
      found.push({ x, y, lum: v });
    }
  found.sort((a, b) => b.lum - a.lum || a.y - b.y || a.x - b.x);
  const out: Spark[] = [];
  for (const s of found) {
    if (out.length >= most) break;
    if (out.every((o) => (o.x - s.x) ** 2 + (o.y - s.y) ** 2 >= apart * apart)) out.push(s);
  }
  return out;
}

/* ---------- 影片播到哪裡 ---------- */

/**
 * 一圈 T 秒裡的第 t 秒，影片（長 D 秒、從 start 開始）該播到第幾秒。影片比一圈短時重複整數次；
 * 比較長時最後 fade 秒和開頭疊在一起，回傳兩個時間與後面那個佔幾成。
 */
export function filmTime(
  t: number,
  T: number,
  D: number,
  rate: number,
  start: number,
): { a: number; b: number; mix: number } {
  const room = Math.max(0.05, D - start);
  if (room / rate <= T * 1.05) {
    const n = Math.max(1, Math.round((T * rate) / room));
    const a = start + fract((t / T) * n) * room;
    return { a, b: a, mix: 0 };
  }
  const fade = Math.min(0.5, T / 4, room / rate - T);
  const a = start + t * rate;
  /* 最後 fade 秒：淡入「開頭之前」的那一段會超出影片，所以整段往後移 fade 秒 */
  const shifted = a + fade * rate;
  const mix = fade > 0 ? clamp((t - (T - fade)) / fade, 0, 1) : 0;
  return { a: shifted, b: shifted - T * rate, mix };
}
