/** 路線 → 一個一個腳印的位置。純計算 */
import { createRandom } from '@/core/timeline/random';
import type { Print } from './prints';
import { PRINTS } from './prints';

export type Pt = readonly [number, number];
export interface Step {
  x: number;
  y: number;
  /** 朝哪裡（度，0 是往上） */
  turn: number;
  left: boolean;
  /** 四隻腳的後腳 */
  hind: boolean;
  /** 走到全程的哪裡，0～1 */
  at: number;
  /** 被拖著的那一腳 */
  weak: boolean;
}
/** 經過每一點的平滑曲線，切成很密的點 */
export function curve(points: readonly Pt[], per = 24): Pt[] {
  const n = points.length;
  if (n < 2) return [...points];
  const at = (i: number) => points[Math.min(n - 1, Math.max(0, i))]!;
  const out: Pt[] = [];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per;
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(at(n - 1));
  return out;
}
export const lengthOf = (path: readonly Pt[]): number =>
  path.reduce(
    (a, p, i) => (i ? a + Math.hypot(p[0] - path[i - 1]![0], p[1] - path[i - 1]![1]) : 0),
    0,
  );
/** 走了 dist 之後在哪裡、朝哪個方向 */
function walker(path: readonly Pt[]) {
  const acc = [0];
  for (let i = 1; i < path.length; i++)
    acc.push(
      acc[i - 1]! + Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]),
    );
  return (dist: number): { x: number; y: number; a: number } => {
    let i = 1;
    while (i < path.length - 1 && acc[i]! < dist) i++;
    const [p, q] = [path[i - 1]!, path[i]!];
    const seg = acc[i]! - acc[i - 1]! || 1;
    const t = Math.min(1, Math.max(0, (dist - acc[i - 1]!) / seg));
    return {
      x: p[0] + (q[0] - p[0]) * t,
      y: p[1] + (q[1] - p[1]) * t,
      a: Math.atan2(q[1] - p[1], q[0] - p[0]),
    };
  };
}
export interface Walk {
  print: Print;
  /** 一個腳印多長 */
  size: number;
  /** 一步多遠，腳印長度的百分比 */
  stride: number;
  /** 兩腳分多開，百分比 */
  spread: number;
  /** 跛腳，0～100 */
  limp: number;
  /** 走得多亂，0～100 */
  sway: number;
  seed: number;
}
export const MAX_STEPS = 600;
export function steps(points: readonly Pt[], o: Walk): Step[] {
  const path = curve(points);
  const total = lengthOf(path);
  if (path.length < 2 || total < 1) return [];
  const at = walker(path);
  const P = PRINTS[o.print];
  if (P.trail) return [];
  const r = createRandom(`steps-${o.seed}`);
  const gap = Math.max(o.size * 0.3, (o.size * o.stride) / 100);
  const half = (o.size * P.width * o.spread) / 100;
  const out: Step[] = [];
  const mess = o.sway / 100;
  const limp = o.limp / 100;
  let left = true;
  for (let d = o.size * 0.5; d <= total - o.size * 0.3 && out.length < MAX_STEPS; ) {
    const weak = limp > 0 && !left;
    const put = (dist: number, side: number, hind: boolean) => {
      const p = at(Math.min(total, Math.max(0, dist)));
      const off = side * half * (1 + mess * r.signed() * 0.7);
      const toe = side * (P.toeOut ?? 0) * (weak ? 2.6 : 1);
      out.push({
        x: p.x - Math.sin(p.a) * off,
        y: p.y + Math.cos(p.a) * off,
        turn: (p.a * 180) / Math.PI + 90 + toe + r.signed() * 14 * mess,
        left: side < 0,
        hind,
        at: dist / total,
        weak,
      });
    };
    const side = left ? -1 : 1;
    const jump = gap * (1 + r.signed() * 0.3 * mess);
    if (P.quad) {
      /* 四隻腳：後腳踩在前腳後面一點 */
      put(d, side, false);
      put(d - o.size * 1.06, side * 0.9, true);
    } else put(d, side, false);
    /* 跛的那一腳落下之後很快換腳，好的那一腳跨得遠 */
    d += jump * (left ? 1 - limp * 0.45 : 1 + limp * 0.1);
    left = !left;
  }
  return out;
}
