/**
 * 折線的簡化（Ramer–Douglas–Peucker）：留下離「保留的兩點之間的線段」超過容許距離的點。
 * 用堆疊不用遞迴（輪廓動輒上萬點也不會溢位）；距離是點到線段（不是到直線）的距離。
 */
import type { Vec } from './types';

/** 點 p 到線段 ab 的距離 */
export function distToSegment(p: Vec, a: Vec, b: Vec): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len2 = vx * vx + vy * vy;
  let t = len2 > 0 ? ((p.x - a.x) * vx + (p.y - a.y) * vy) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

/** 標出 [from, to] 之間要留下的點（from、to 本身不動） */
function markKeep(pts: readonly Vec[], from: number, to: number, tol: number, keep: Uint8Array) {
  const stack: number[] = [from, to];
  while (stack.length) {
    const hi = stack.pop() as number;
    const lo = stack.pop() as number;
    if (hi - lo < 2) continue;
    let far = -1;
    let worst = tol;
    for (let i = lo + 1; i < hi; i++) {
      const d = distToSegment(pts[i], pts[lo], pts[hi]);
      if (d > worst) {
        worst = d;
        far = i;
      }
    }
    if (far < 0) continue;
    keep[far] = 1;
    stack.push(lo, far, far, hi);
  }
}

/** 開放的折線：頭尾一定留下 */
export function simplifyOpen(pts: readonly Vec[], tol: number): Vec[] {
  if (pts.length <= 2) return pts.map((p) => ({ x: p.x, y: p.y }));
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  markKeep(pts, 0, pts.length - 1, Math.max(0, tol), keep);
  const out: Vec[] = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push({ x: pts[i].x, y: pts[i].y });
  return out;
}

/**
 * 封閉的環（最後一點不重複第一點）：先找兩個離得最遠的點當錨點（通常是真的角），兩段各自簡化。
 * 回傳的環從第一個錨點開始，同樣不重複第一點；剩不到 3 點時回傳空陣列（退化成線）。
 */
export function simplifyLoop(ring: readonly Vec[], tol: number): Vec[] {
  let pts = ring;
  const n0 = pts.length;
  if (n0 > 1 && pts[0].x === pts[n0 - 1].x && pts[0].y === pts[n0 - 1].y) pts = pts.slice(0, -1);
  const n = pts.length;
  if (n < 3) return [];
  const farFrom = (k: number) => {
    let best = k;
    let bd = -1;
    for (let i = 0; i < n; i++) {
      const d = (pts[i].x - pts[k].x) ** 2 + (pts[i].y - pts[k].y) ** 2;
      if (d > bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  };
  const a = farFrom(0);
  const b = farFrom(a);
  /* 從 a 繞一圈回到 a（b 在中間） */
  const lin: Vec[] = [];
  for (let i = 0; i <= n; i++) lin.push(pts[(a + i) % n]);
  const mid = (b - a + n) % n;
  const keep = new Uint8Array(n + 1);
  keep[0] = 1;
  keep[mid] = 1;
  keep[n] = 1;
  const t = Math.max(0, tol);
  markKeep(lin, 0, mid, t, keep);
  markKeep(lin, mid, n, t, keep);
  const out: Vec[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push({ x: lin[i].x, y: lin[i].y });
  return out.length >= 3 ? out : [];
}
