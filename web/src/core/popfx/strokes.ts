/** 色塊用的筆畫：圓、線、弧線、往外飛的水珠（純計算） */
import type { Pt } from '@/core/vector/kit';
import type { Stroke } from './goo';
import { clamp, count, in2, lerp, out5, pop, rnd, type Sheet, seg, TAU } from './sheet';

export const polar = (a: number, d: number, x = 0, y = 0): Pt => [
  x + Math.cos(a) * d,
  y + Math.sin(a) * d,
];
export const ball = (at: Pt, r: number): Stroke => ({ at: [at], r: [r] });
export const line = (a: Pt, b: Pt, ra: number, rb = ra): Stroke => ({ at: [a, b], r: [ra, rb] });
/** 弧線；兩頭的粗細是 ends 倍 */
export const arc = (
  r: number,
  a0: number,
  a1: number,
  width: number,
  ends = 0.4,
  x = 0,
  y = 0,
): Stroke => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.16));
  const at: Pt[] = [];
  const w: number[] = [];
  for (let i = 0; i <= n; i++) {
    at.push(polar(lerp(a0, a1, i / n), r, x, y));
    w.push(width * lerp(ends, 1, Math.sin((Math.PI * i) / n) ** 0.6));
  }
  return { at, r: w };
};
export const shrink = (u: number, a: number, b: number) => 1 - in2(seg(u, a, b));
/** 小點的大小跟著「小圖案的大小」 */
export const bits = (g: Sheet) => g.fx.size;

/** 往外飛的水珠：先拉長，再縮成點不見 */
export function drops(
  g: Sheet,
  u: number,
  tag: string,
  o: {
    n: number;
    near: number;
    far: number;
    big: number;
    x?: number;
    y?: number;
    fall?: number;
    /** 從離中心多遠的地方冒出來（預設是 near 的一半） */
    from?: number;
    /** 只往這個角度的左右 wide 弧度飛 */
    aim?: number;
    wide?: number;
  },
): Stroke[] {
  if (u <= 0 || u >= 1) return [];
  const r = rnd(g.fx, tag);
  const n = count(o.n, g.fx.amount);
  const start = (o.from ?? o.near * 0.5) * g.fx.spread;
  const list: Stroke[] = [];
  for (let i = 0; i < n; i++) {
    const part = (i + r.range(0.15, 0.85)) / n;
    const a = o.aim === undefined ? TAU * part : o.aim + (part * 2 - 1) * (o.wide ?? 0.5);
    const far = lerp(o.near, o.far, r.next()) * g.fx.spread;
    const size = o.big * lerp(0.25, 1, r.next() ** 1.8) * bits(g);
    const late = r.range(0, 0.12);
    const end = r.range(0.62, 1);
    const p = seg(u, late, end);
    if (p <= 0 || p >= 1) continue;
    const at = (v: number): Pt => {
      const [x, y] = polar(a, lerp(start, far, out5(clamp(v))), o.x, o.y);
      return [x, y + (o.fall ?? 0.03) * in2(clamp(v))];
    };
    const w = size * shrink(p, 0.3, 1) * pop(seg(p, 0, 0.12));
    const [tail, head] = [at(p - 0.06), at(p)];
    const stretch = Math.min(
      1,
      (4 * w) / Math.max(1e-6, Math.hypot(head[0] - tail[0], head[1] - tail[1])),
    );
    list.push(
      line([lerp(head[0], tail[0], stretch), lerp(head[1], tail[1], stretch)], head, w * 0.6, w),
    );
  }
  return list;
}
