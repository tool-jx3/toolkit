/** 把設定圖切成一個一個人（規格 3.1）。純計算。 */
import type { Rect } from './model';
import { gapOf } from './space';

export interface Grid2 {
  w: number;
  h: number;
  /** 1＝有東西 */
  data: Uint8Array;
}
interface Blob2 extends Rect {
  area: number;
}
/** 連在一起的一塊一塊（八個方向） */
export function blobs(m: Grid2): Blob2[] {
  const seen = new Uint8Array(m.data.length);
  const stack: number[] = [];
  const out: Blob2[] = [];
  for (let s = 0; s < m.data.length; s++) {
    if (!m.data[s] || seen[s]) continue;
    seen[s] = 1;
    stack.push(s);
    let [x0, y0, x1, y1, area] = [m.w, m.h, 0, 0, 0];
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % m.w;
      const y = (i - x) / m.w;
      area++;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (let b = Math.max(0, y - 1); b <= Math.min(m.h - 1, y + 1); b++)
        for (let a = Math.max(0, x - 1); a <= Math.min(m.w - 1, x + 1); a++) {
          const n = b * m.w + a;
          if (m.data[n] && !seen[n]) {
            seen[n] = 1;
            stack.push(n);
          }
        }
    }
    out.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, area });
  }
  return out;
}
const apart = (a: Rect, b: Rect): number =>
  Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h, 0);

/** 一個一個人的範圍，先上後下、先左後右；離得近的零碎（髮飾、手上的東西）併進去，說明文字與色票不算 */
export function figures(m: Grid2): Rect[] {
  const all = blobs(m).filter((b) => b.area >= 4);
  const tall = Math.max(0, ...all.map((b) => b.h));
  const big = Math.max(0, ...all.map((b) => b.area));
  const people = all.filter((b) => b.h >= tall * 0.5 && b.area >= big * 0.15);
  const out = people.map((b) => ({ ...b }));
  for (const b of all) {
    if (people.includes(b)) continue;
    const near = out
      .map((o) => ({ o, d: apart(o, b) }))
      .sort((p, q) => p.d - q.d)
      .find((v) => v.d <= tall * 0.03);
    if (!near) continue;
    const o = near.o;
    const [x1, y1] = [Math.max(o.x + o.w, b.x + b.w), Math.max(o.y + o.h, b.y + b.h)];
    o.x = Math.min(o.x, b.x);
    o.y = Math.min(o.y, b.y);
    o.w = x1 - o.x;
    o.h = y1 - o.y;
  }
  /* 上下錯開超過半個人高就是下一排 */
  const rows: Rect[][] = [];
  for (const r of [...out].sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2)) {
    const last = rows.at(-1);
    const mid = last && last.reduce((s, v) => s + v.y + v.h / 2, 0) / last.length;
    if (last && mid !== undefined && r.y + r.h / 2 - mid < tall * 0.5) last.push(r);
    else rows.push([r]);
  }
  return rows.flatMap((r) =>
    r.sort((a, b) => a.x + a.w / 2 - b.x - b.w / 2).map(({ x, y, w, h }) => ({ x, y, w, h })),
  );
}

/** 範圍裡最上面、最下面有東西的列，與中心軸（正面、背面找左右最像的那條，其他角度用重心） */
export function measure(m: Grid2, r: Rect, yaw: number): { cx: number; top: number; foot: number } {
  const [x0, x1] = [Math.max(0, Math.floor(r.x)), Math.min(m.w, Math.ceil(r.x + r.w))];
  const [y0, y1] = [Math.max(0, Math.floor(r.y)), Math.min(m.h, Math.ceil(r.y + r.h))];
  let [top, foot, sum, n] = [-1, 0, 0, 0];
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      if (m.data[y * m.w + x]) {
        if (top < 0) top = y;
        foot = y + 1;
        sum += x + 0.5;
        n++;
      }
  if (top < 0) return { cx: r.x + r.w / 2, top: r.y, foot: r.y + r.h };
  const mean = sum / n;
  if (gapOf(yaw, 0) > 5 && gapOf(yaw, 180) > 5) return { cx: mean, top, foot };
  const reach = Math.max(2, r.w * 0.12);
  let best = { cx: mean, miss: Number.POSITIVE_INFINITY };
  /* 兩倍的中心（0.5 px 一步） */
  for (let c = Math.round((mean - reach) * 2); c <= (mean + reach) * 2; c++) {
    let miss = Math.abs(c / 2 - mean) * 0.01 * n * (1 / reach);
    for (let y = top; y < foot; y += 2)
      for (let x = x0; x < x1; x++) {
        if (!m.data[y * m.w + x]) continue;
        const o = c - 1 - x;
        if (o < x0 || o >= x1 || !m.data[y * m.w + o]) miss++;
      }
    if (miss < best.miss) best = { cx: c / 2, miss };
  }
  return { cx: best.cx, top, foot };
}
