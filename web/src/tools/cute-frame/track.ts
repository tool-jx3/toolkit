/** 沿著圓角方框走一圈：位置用「離上邊中點多遠」（順時針）算，角落與每邊中間可以空出來。 */
import { num, type Pt, polygon, smooth } from '@/core/vector/kit';

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  r: number;
}
export interface Gaps {
  /** 角落空多長（離方框的角） */
  corner: number;
  /** 上、右、下、左的中間空多寬 */
  mid: readonly [number, number, number, number];
}
/** 一段線（沿著方框的 from → from + length） */
export interface Track {
  box: Box;
  from: number;
  length: number;
  closed: boolean;
}
export interface Spot {
  x: number;
  y: number;
  /** 前進的方向（度） */
  angle: number;
}

export const inset = (b: Box, by: number): Box => ({
  x0: b.x0 + by,
  y0: b.y0 + by,
  x1: b.x1 - by,
  y1: b.y1 - by,
  r: Math.max(0, b.r - by),
});
const legs = (b: Box): number[] => {
  const w = b.x1 - b.x0 - 2 * b.r;
  const h = b.y1 - b.y0 - 2 * b.r;
  const arc = (Math.PI / 2) * b.r;
  return [w / 2, arc, h, arc, w, arc, h, arc, w / 2];
};
export const perimeter = (b: Box): number => legs(b).reduce((a, v) => a + v, 0);

export function spotAt(b: Box, s: number): Spot {
  const L = legs(b);
  const total = L.reduce((a, v) => a + v, 0);
  let t = ((s % total) + total) % total;
  let i = 0;
  while (i < 8 && t > L[i]!) t -= L[i++]!;
  const { x0, y0, x1, y1, r } = b;
  const arc = (cx: number, cy: number, start: number): Spot => {
    const a = start + (r ? (t / r) * (180 / Math.PI) : 0);
    const q = (a * Math.PI) / 180;
    return { x: cx + Math.cos(q) * r, y: cy + Math.sin(q) * r, angle: a + 90 };
  };
  switch (i) {
    case 0:
      return { x: (x0 + x1) / 2 + t, y: y0, angle: 0 };
    case 1:
      return arc(x1 - r, y0 + r, -90);
    case 2:
      return { x: x1, y: y0 + r + t, angle: 90 };
    case 3:
      return arc(x1 - r, y1 - r, 0);
    case 4:
      return { x: x1 - r - t, y: y1, angle: 180 };
    case 5:
      return arc(x0 + r, y1 - r, 90);
    case 6:
      return { x: x0, y: y1 - r - t, angle: 270 };
    case 7:
      return arc(x0 + r, y0 + r, 180);
    default:
      return { x: x0 + r + t, y: y0, angle: 360 };
  }
}

/** 扣掉空出來的地方，剩下的每一段 */
export function tracks(box: Box, gaps: Gaps): Track[] {
  const L = legs(box);
  const total = perimeter(box);
  const ends = L.map((_, i) => L.slice(0, i + 1).reduce((a, v) => a + v, 0));
  const holes: [number, number][] = [];
  if (gaps.corner > 0) {
    const more = Math.max(0, gaps.corner - box.r);
    for (const i of [1, 3, 5, 7]) holes.push([ends[i - 1]! - more, ends[i]! + more]);
  }
  const mids = [0, ends[1]! + L[2]! / 2, ends[3]! + L[4]! / 2, ends[5]! + L[6]! / 2];
  for (const [i, g] of gaps.mid.entries())
    if (g > 0) holes.push([mids[i]! - g / 2, mids[i]! + g / 2]);
  if (!holes.length) return [{ box, from: 0, length: total, closed: true }];
  holes.sort((a, b) => a[0] - b[0]);
  return holes.flatMap(([, end], i) => {
    const next = holes[i + 1]?.[0] ?? holes[0]![0] + total;
    return next - end > 6 ? [{ box, from: end, length: next - end, closed: false }] : [];
  });
}

/** 分成幾格：封閉的一定是 unit 的倍數（大小交錯的用 4），上下左右才對稱 */
export const parts = (t: Track, pitch: number, unit = 2): number =>
  t.closed
    ? Math.max(4, unit * Math.round(t.length / pitch / unit))
    : Math.max(1, Math.round(t.length / pitch));
/** 等距的點（開口的頭尾都有） */
export function spots(t: Track, pitch: number, unit?: number): Spot[] {
  const n = parts(t, pitch, unit);
  return Array.from({ length: t.closed ? n : n + 1 }, (_, i) =>
    spotAt(t.box, t.from + (t.length * i) / n),
  );
}
/** 往框裡面偏 by */
export const inward = (s: Spot, by: number): Pt => {
  const a = (s.angle * Math.PI) / 180;
  return [s.x - Math.sin(a) * by, s.y + Math.cos(a) * by];
};
/** 沿著這一段的點，off(0～1) 是往裡面偏多少 */
export function points(t: Track, off: (u: number) => number, step = 8): Pt[] {
  const n = Math.max(2, Math.ceil(t.length / step));
  return Array.from({ length: t.closed ? n : n + 1 }, (_, i) =>
    inward(spotAt(t.box, t.from + (t.length * i) / n), off(i / n)),
  );
}
/** 直線與圓弧（不取樣，角落才準） */
export function plainPath(t: Track): string {
  const L = legs(t.box);
  const total = perimeter(t.box);
  const p = (s: number) => {
    const q = spotAt(t.box, s);
    return `${num(q.x)} ${num(q.y)}`;
  };
  let d = `M${p(t.from)}`;
  let edge = 0;
  const cuts: [at: number, arc: boolean][] = [];
  for (let lap = 0; lap < 3; lap++)
    for (const [i, len] of L.entries()) {
      edge += len;
      cuts.push([edge, i % 2 === 1]);
    }
  const from = ((t.from % total) + total) % total;
  const to = from + t.length;
  let done = from;
  for (const [end, arc] of cuts) {
    if (end <= done + 1e-6) continue;
    const stop = Math.min(end, to);
    d += arc && t.box.r ? `A${num(t.box.r)} ${num(t.box.r)} 0 0 1 ${p(stop)}` : `L${p(stop)}`;
    done = stop;
    if (stop >= to - 1e-6) break;
  }
  return t.closed ? `${d}Z` : d;
}
export const curve = (t: Track, off: (u: number) => number, step?: number): string =>
  smooth(points(t, off, step), t.closed);

/** 帶子：外緣 a、內緣 b 之間填滿（封閉的是一圈） */
export function bandPath(
  t: Track,
  a: (u: number) => number,
  b: (u: number) => number,
  step = 6,
): string {
  const outer = points(t, a, step);
  const inner = points(t, b, step).reverse();
  return t.closed ? polygon(outer) + polygon(inner) : polygon([...outer, ...inner]);
}
/** 反方向的圓（在填滿的路徑裡挖洞） */
export const hole = (x: number, y: number, r: number): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0Z`;
export const disc = (x: number, y: number, r: number): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 1 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 1 ${num(-2 * r)} 0Z`;
