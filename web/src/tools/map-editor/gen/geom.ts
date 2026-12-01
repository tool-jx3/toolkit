/**
 * 產生器用的幾何（單位都是「格」）：彎曲的線（道路、河）、到折線的距離場、點在多邊形內、線段交點。
 * 參考 eugea-map-maker 的 generators/outdoor.ts、city.ts（MIT），改寫成本站的模組。
 */
import { fbm2 } from '@/core/timeline/noise';
import type { Rng } from './rng';

/** 開放折線的 Chaikin 平滑（兩端點保留）：點的陣列是 [x0, y0, x1, y1, …] */
export function smoothOpen(points: readonly number[], iterations = 2): number[] {
  let p = [...points];
  for (let it = 0; it < iterations; it++) {
    const n = p.length / 2;
    if (n < 3) return p;
    const q: number[] = [p[0], p[1]];
    for (let i = 0; i < n - 1; i++) {
      const x0 = p[i * 2];
      const y0 = p[i * 2 + 1];
      const x1 = p[i * 2 + 2];
      const y1 = p[i * 2 + 3];
      if (i > 0) q.push(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1);
      if (i < n - 2) q.push(0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1);
    }
    q.push(p[n * 2 - 2], p[n * 2 - 1]);
    p = q;
  }
  return p;
}

/**
 * 從 A 到 B 的彎曲線：沿著法線方向以雜訊偏移，兩端偏移小、中間大（振幅 amp 格），每 step 格一個點，最後平滑。
 */
export function wobblyLine(
  rng: Rng,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  amp: number,
  step = 2.5,
): number[] {
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const n = Math.max(2, Math.round(len / step));
  const nx = -(by - ay) / len;
  const ny = (bx - ax) / len;
  const seed = rng.int(0, 9999);
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = Math.sin(t * Math.PI);
    const off =
      (fbm2(seed, t * len * 0.06, seed * 0.13, { octaves: 3 }) - 0.5) * 2 * amp * (0.35 + 0.65 * w);
    pts.push(ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off);
  }
  return smoothOpen(pts, 2);
}

/**
 * 每一格的中心到折線的距離（只算到折線 maxR 格以內，其餘維持原值）；out 給了就取較小值寫回。
 */
export function distField(
  cols: number,
  rows: number,
  pts: readonly number[],
  maxR: number,
  out?: Float32Array,
): Float32Array {
  const d = out ?? new Float32Array(cols * rows).fill(1e9);
  for (let s = 0; s + 3 < pts.length; s += 2) {
    const ax = pts[s];
    const ay = pts[s + 1];
    const bx = pts[s + 2];
    const by = pts[s + 3];
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - maxR));
    const x1 = Math.min(cols - 1, Math.ceil(Math.max(ax, bx) + maxR));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - maxR));
    const y1 = Math.min(rows - 1, Math.ceil(Math.max(ay, by) + maxR));
    const ex = bx - ax;
    const ey = by - ay;
    const l2 = ex * ex + ey * ey || 1e-9;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - ax;
        const py = y + 0.5 - ay;
        const t = Math.max(0, Math.min(1, (px * ex + py * ey) / l2));
        const dist = Math.hypot(px - t * ex, py - t * ey);
        const i = y * cols + x;
        if (dist < d[i]) d[i] = dist;
      }
  }
  return d;
}

/** 點在多邊形內（[x0, y0, x1, y1, …]，奇偶規則） */
export function inPolygon(poly: readonly number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i];
    const yi = poly[i + 1];
    const xj = poly[j];
    const yj = poly[j + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** 點到線段的距離 */
export function distToSegment(
  x: number,
  y: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1e-9;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

/** 兩條線段的交點（不相交時 null） */
export function segmentIntersection(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  px: number,
  py: number,
  qx: number,
  qy: number,
): { x: number; y: number } | null {
  const d = (bx - ax) * (qy - py) - (by - ay) * (qx - px);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((px - ax) * (qy - py) - (py - ay) * (qx - px)) / d;
  const u = ((px - ax) * (by - ay) - (py - ay) * (bx - ax)) / d;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: ax + t * (bx - ax), y: ay + t * (by - ay) };
}

/** 折線的每一段 [x1, y1, x2, y2]（closed 時加上最後一點回到第一點） */
export function segmentsOf(pts: readonly number[], closed: boolean): number[][] {
  const out: number[][] = [];
  const n = pts.length / 2;
  for (let i = 0; i < n - 1; i++)
    out.push([pts[i * 2], pts[i * 2 + 1], pts[i * 2 + 2], pts[i * 2 + 3]]);
  if (closed && n > 2) out.push([pts[n * 2 - 2], pts[n * 2 - 1], pts[0], pts[1]]);
  return out;
}
