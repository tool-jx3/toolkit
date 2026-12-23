/** 自己寫的筆跡：縮短發呆的空檔、抹平抖動、貼齊畫布 */
import type { HandDoc, PenLine } from './model';

export interface Trace {
  /** x, y, 時間（秒）, 半徑（px） */
  points: { x: number; y: number; t: number; r: number }[];
}
/** 兩筆之間最多停這麼久（毫秒），想很久才寫下一筆也不會空等 */
const MAX_REST = 450;

export function traces(d: HandDoc): { list: Trace[]; width: number; height: number; end: number } {
  const all = d.lines.flat();
  const bound = (offset: number) => {
    let [lo, hi] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (let i = offset; i < all.length; i += 4) {
      lo = Math.min(lo, all[i]!);
      hi = Math.max(hi, all[i]!);
    }
    return lo <= hi ? [lo, hi] : [0, 100];
  };
  const [x0, x1] = bound(0) as [number, number];
  const [y0, y1] = bound(1) as [number, number];
  const pad = d.margin + d.penWidth;
  const k = d.fit
    ? 1
    : Math.min(
        3,
        Math.max(20, d.width - pad * 2) / Math.max(1, x1 - x0),
        Math.max(20, d.height - pad * 2) / Math.max(1, y1 - y0),
      );
  const width = d.fit ? Math.max(100, Math.round(x1 - x0 + pad * 2)) : d.width;
  const height = d.fit ? Math.max(100, Math.round(y1 - y0 + pad * 2)) : d.height;
  const [ox, oy] = [width / 2 - ((x0 + x1) / 2) * k, height / 2 - ((y0 + y1) / 2) * k];
  const speed = 1000 * (d.tempo / 100);
  let clock = 0;
  let last = d.lines[0]?.[2] ?? 0;
  const rounds = Math.round(d.steady / 20);
  const list = d.lines.map((l: PenLine): Trace => {
    clock += Math.max(60, Math.min(MAX_REST, l[2]! - last));
    const start = l[2]!;
    let pts = Array.from({ length: l.length / 4 }, (_, i) => ({
      x: l[i * 4]! * k + ox,
      y: l[i * 4 + 1]! * k + oy,
      t: d.lead + (clock + Math.max(0, l[i * 4 + 2]! - start)) / speed,
      r: (d.penWidth / 2) * (0.35 + (l[i * 4 + 3]! / 100) * 1.3),
    }));
    for (let n = 0; n < rounds; n++)
      pts = pts.map((p, i) => {
        const a = pts[i - 1];
        const b = pts[i + 1];
        if (!a || !b) return p;
        return {
          ...p,
          x: (a.x + p.x * 2 + b.x) / 4,
          y: (a.y + p.y * 2 + b.y) / 4,
          r: (a.r + p.r * 2 + b.r) / 4,
        };
      });
    last = l.at(-2)!;
    clock += last - start;
    return { points: pts };
  });
  return { list, width, height, end: d.lead + clock / speed };
}
/** 滑鼠沒有筆壓：畫得快就細、慢就粗 */
export function speedPressure(px: number, ms: number): number {
  const v = px / Math.max(1, ms);
  return Math.round(100 * Math.max(0.15, Math.min(0.85, 0.85 - v * 0.28)));
}
