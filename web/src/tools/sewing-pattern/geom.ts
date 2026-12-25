/** 紙型用的平面幾何：折線、曲線、長度、平行線、切開。單位公分，y 往上。純計算。 */
import type { P2 } from '@/core/cloth';

export type { P2 };
export type Line = readonly P2[];

export const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
export const dist = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const between = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

export function lengthOf(l: Line): number {
  let s = 0;
  for (let i = 1; i < l.length; i++) s += dist(l[i - 1]!, l[i]!);
  return s;
}
export const reversed = (l: Line): P2[] => [...l].reverse();
export const flipX = (l: Line): P2[] => l.map(([x, y]) => [-x, y] as const);
export const moved = (l: Line, dx: number, dy: number): P2[] =>
  l.map(([x, y]) => [x + dx, y + dy] as const);
/** 繞著一點轉（度，逆時針） */
export function turned(l: Line, c: P2, deg: number): P2[] {
  const a = (deg * Math.PI) / 180;
  const [k, s] = [Math.cos(a), Math.sin(a)];
  return l.map(([x, y]) => {
    const [u, v] = [x - c[0], y - c[1]];
    return [c[0] + u * k - v * s, c[1] + u * s + v * k] as const;
  });
}
export function cubic(a: P2, b: P2, c: P2, d: P2, steps = 24): P2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const s = 1 - t;
    const w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t] as const;
    return [
      w[0] * a[0] + w[1] * b[0] + w[2] * c[0] + w[3] * d[0],
      w[0] * a[1] + w[1] * b[1] + w[2] * c[1] + w[3] * d[1],
    ] as const;
  });
}
/** 接起來（頭尾重複的點只留一個） */
export function chain(...lines: Line[]): P2[] {
  const out: P2[] = [];
  for (const l of lines)
    for (const p of l) if (!out.length || dist(out.at(-1)!, p) > 1e-6) out.push(p);
  return out;
}
/** 沿著折線走 d 公分的點；at＝在第幾段 */
export function along(l: Line, d: number): { p: P2; i: number; dir: P2 } {
  let gone = 0;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1]!, l[i]!];
    const len = dist(a, b);
    if (len > 1e-9 && (gone + len >= d || i === l.length - 1)) {
      const t = clamp((d - gone) / len, 0, 1);
      return { p: between(a, b, t), i, dir: [(b[0] - a[0]) / len, (b[1] - a[1]) / len] };
    }
    gone += len;
  }
  return { p: l[0]!, i: 1, dir: [1, 0] };
}
/** 從 from 到 to（公分）的一段 */
export function slice(l: Line, from: number, to: number): P2[] {
  const total = lengthOf(l);
  const a = clamp(from, 0, total);
  const b = clamp(to, a, total);
  const p = along(l, a);
  const q = along(l, b);
  const mid = l.slice(p.i, q.i);
  return chain([p.p], mid, [q.p]).concat(b - a < 1e-6 ? [q.p] : []);
}
/** 往左手邊（沿著走的方向）推開 d；尖角接起來 */
export function parallel(l: Line, d: number): P2[] {
  const pts = l.filter((p, i) => !i || dist(p, l[i - 1]!) > 1e-6);
  const n = pts.length;
  return pts.map((p, i) => {
    const dir = (a: P2, b: P2): P2 => {
      const k = dist(a, b);
      return [(b[0] - a[0]) / k, (b[1] - a[1]) / k];
    };
    const a = i ? dir(pts[i - 1]!, p) : dir(p, pts[1]!);
    const b = i < n - 1 ? dir(p, pts[i + 1]!) : a;
    const m: P2 = [-(a[1] + b[1]) / 2, (a[0] + b[0]) / 2];
    const k = d / Math.max(0.35, m[0] ** 2 + m[1] ** 2);
    return [p[0] + m[0] * k, p[1] + m[1] * k] as const;
  });
}
/** 折線和一條直線（過 p、方向 dir）第一個交點：沿著折線多遠 */
export function crossAt(l: Line, p: P2, dir: P2): number | null {
  const side = (q: P2) => (q[0] - p[0]) * dir[1] - (q[1] - p[1]) * dir[0];
  let gone = 0;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1]!, l[i]!];
    const [s, t] = [side(a), side(b)];
    const len = dist(a, b);
    if (s !== t && s * t <= 0) return gone + (len * s) / (s - t);
    gone += len;
  }
  return null;
}
/** 只留 x ≥ 0 的部分（從 x 大的那一頭走到 x＝0） */
export function toCentre(l: Line): P2[] {
  const out: P2[] = [];
  for (const [i, p] of l.entries()) {
    if (p[0] >= 0) {
      out.push(p);
      continue;
    }
    const q = l[i - 1];
    if (q) out.push(between(q, p, q[0] / (q[0] - p[0])));
    break;
  }
  return out;
}
/** 找出讓 f(v) ＝ 0 的 v（f 要一路往上或一路往下） */
export function solve(f: (v: number) => number, lo: number, hi: number, rounds = 60): number {
  const up = f(hi) > f(lo);
  let [a, b] = [lo, hi];
  for (let i = 0; i < rounds; i++) {
    const m = (a + b) / 2;
    if (f(m) > 0 === up) b = m;
    else a = m;
  }
  return (a + b) / 2;
}
export function boundsOf(lists: readonly Line[]): {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
} {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const l of lists)
    for (const [x, y] of l) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return { x0, y0, x1, y1 };
}
export function areaOf(l: Line): number {
  let s = 0;
  for (let i = 0; i < l.length; i++) {
    const [a, b] = [l[i]!, l[(i + 1) % l.length]!];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}
/** 有沒有自己和自己交叉 */
export function crossesItself(l: Line): boolean {
  const n = l.length;
  const turn = (a: P2, b: P2, c: P2) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (!i && j === n - 1) continue;
      const [a, b, c, d] = [l[i]!, l[(i + 1) % n]!, l[j]!, l[(j + 1) % n]!];
      if (turn(a, b, c) * turn(a, b, d) < -1e-9 && turn(c, d, a) * turn(c, d, b) < -1e-9)
        return true;
    }
  return false;
}
