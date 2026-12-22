/**
 * 點到什麼（純計算）：照畫的順序由上往下找。路線、塗鴉很細，用 tol（紙上的 px）放寬。
 */
import type { Point } from '@/core/path';
import type { PagePlan } from './draw/plan';
import { type Box, contains, distanceToPath, doodlePoints } from './geometry';

export type Hit =
  | { type: 'place' | 'route' | 'mark' | 'doodle'; id: string }
  /** 跨頁的小牌：路線的 id 與它畫在哪個地點旁邊 */
  | { type: 'badge'; id: string; place: string };

const within = (b: Box, p: Point, by = 0) =>
  p.x >= b.x - by && p.y >= b.y - by && p.x <= b.x + b.w + by && p.y <= b.y + b.h + by;

export function hitTest(plan: PagePlan, p: Point, tol: number): Hit | null {
  const { page } = plan;
  for (let i = page.doodles.length - 1; i >= 0; i--) {
    const s = page.doodles[i];
    if (distanceToPath(doodlePoints(s), p) <= s.width / 2 + tol)
      return { type: 'doodle', id: s.id };
  }
  for (let i = page.marks.length - 1; i >= 0; i--) {
    const m = page.marks[i];
    const half = m.size / 2;
    if (within({ x: m.x - half, y: m.y - half, w: m.size, h: m.size }, p))
      return { type: 'mark', id: m.id };
  }
  for (const b of [...plan.badges].reverse())
    if (within(b.box, p)) return { type: 'badge', id: b.route.id, place: b.placeId };
  for (const l of [...plan.labels].reverse())
    if (within(l.box, p)) return { type: 'route', id: l.route.id };
  /* 疊在一起的兩個地點之間的路線：只有記號點得到 */
  for (const r of plan.routes) {
    const line = plan.lines.get(r.id);
    if (line?.touching && Math.hypot(line.joint.x - p.x, line.joint.y - p.y) <= 14 + tol / 2)
      return { type: 'route', id: r.id };
  }
  for (const q of [...plan.places].reverse())
    if (
      contains(q.place, p) ||
      (q.no && within(q.noBox, p)) ||
      q.chips.some((c) => within(c.box, p))
    )
      return { type: 'place', id: q.place.id };
  let best: Hit | null = null;
  let least = tol + 8;
  for (const r of plan.routes) {
    const line = plan.lines.get(r.id);
    if (!line || line.touching) continue;
    const d = distanceToPath(line.pts, p);
    if (d < least) {
      least = d;
      best = { type: 'route', id: r.id };
    }
  }
  return best;
}

/** 方框碰到的東西（框選）：地點、符號、塗鴉整個在框裡才算 */
export function insideBox(plan: PagePlan, b: Box): string[] {
  const has = (x: number, y: number) => within(b, { x, y });
  return [
    ...plan.page.places.filter((p) => has(p.x, p.y) && has(p.x + p.w, p.y + p.h)).map((p) => p.id),
    ...plan.page.marks.filter((m) => has(m.x, m.y)).map((m) => m.id),
    ...plan.page.doodles
      .filter((s) => doodlePoints(s).every((q) => has(q.x, q.y)))
      .map((s) => s.id),
  ];
}
