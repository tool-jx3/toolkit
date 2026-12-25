/** 把一堆形狀排在固定寬度的長條上（布、列印的紙）：從下往上、從左往右找第一個放得下的位置。純計算。 */
import { boundsOf, type Line, type P2 } from './geom';

export interface Lay {
  id: string;
  /** 轉 180 度 */
  turn: boolean;
  /** 形狀的左下角放在哪裡 */
  x: number;
  y: number;
  w: number;
  h: number;
  line: P2[];
  /** 比長條還寬 */
  over: boolean;
}
interface Shape {
  w: number;
  h: number;
  /** 每一列的左右（格） */
  rows: [number, number][];
  line: P2[];
}
function shapeOf(line: Line, cell: number, gap: number): Shape {
  const b = boundsOf([line]);
  const pts = line.map(([x, y]): P2 => [x - b.x0, y - b.y0]);
  const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
  const n = Math.max(1, Math.ceil((h + gap) / cell));
  const rows: [number, number][] = Array.from({ length: n }, () => [Infinity, -Infinity]);
  const put = (x: number, y: number) => {
    const r = rows[Math.min(n - 1, Math.max(0, Math.floor(y / cell)))]!;
    r[0] = Math.min(r[0], x);
    r[1] = Math.max(r[1], x);
  };
  for (let i = 0; i < pts.length; i++) {
    const [a, c] = [pts[i]!, pts[(i + 1) % pts.length]!];
    const steps = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / (cell * 0.45)));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const [x, y] = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      put(x, y);
      put(x, y + gap);
    }
  }
  return {
    w,
    h,
    line: pts,
    rows: rows.map(([a, c]) => [Math.floor(Math.max(0, a) / cell), Math.ceil((c + gap) / cell)]),
  };
}

export function nest(
  items: readonly { id: string; line: Line }[],
  width: number,
  o: { cell: number; gap: number; turn: boolean },
): { lays: Lay[]; length: number } {
  const { cell, gap } = o;
  const cols = Math.max(1, Math.floor((width + gap) / cell + 1e-6));
  const grid: Uint8Array[] = [];
  const row = (y: number) => {
    while (grid.length <= y) grid.push(new Uint8Array(cols));
    return grid[y]!;
  };
  const shapes = items
    .map((v) => ({ id: v.id, a: shapeOf(v.line, cell, gap) }))
    .sort((p, q) => q.a.h - p.a.h || q.a.w - p.a.w);
  const fits = (s: Shape, x: number, y: number): boolean => {
    for (let r = 0; r < s.rows.length; r++) {
      const g = row(y + r);
      const [a, b] = s.rows[r]!;
      const end = Math.min(cols, x + b);
      if (g[x + a] || g[end - 1]) return false;
      for (let c = x + a; c < end; c++) if (g[c]) return false;
    }
    return true;
  };
  const lays: Lay[] = [];
  let length = 0;
  for (const { id, a } of shapes) {
    const over = a.w > width + 1e-6;
    const turned =
      o.turn && !over
        ? shapeOf(
            a.line.map(([x, y]): P2 => [a.w - x, a.h - y]),
            cell,
            gap,
          )
        : null;
    const spare = over ? 0 : Math.max(0, cols - Math.max(...a.rows.map((r) => r[1])));
    let best: { s: Shape; x: number; y: number; t: boolean } | null = null;
    for (const [s, t] of [[a, false] as const, ...(turned ? [[turned, true] as const] : [])]) {
      search: for (let y = 0; y < (best ? best.y + (t ? 0 : 1) : 4000); y++)
        for (let x = 0; x <= spare; x++)
          if (fits(s, x, y)) {
            if (!best || y < best.y) best = { s, x, y, t };
            break search;
          }
    }
    if (!best) continue;
    for (const [r, [p, q]] of best.s.rows.entries())
      row(best.y + r).fill(1, best.x + p, Math.min(cols, best.x + q));
    lays.push({
      id,
      turn: best.t,
      x: best.x * cell,
      y: best.y * cell,
      w: a.w,
      h: a.h,
      line: best.s.line,
      over,
    });
    length = Math.max(length, best.y * cell + a.h);
  }
  return { lays, length };
}
