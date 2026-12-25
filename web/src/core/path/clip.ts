/**
 * 形狀的合併、切掉、往外推與往內縮（2026-12-25，Y2K 裝飾素材）：用 Clipper2，尖角推出去還是尖的。
 * 一個形狀是好幾圈折線，外框與洞的方向相反（畫的時候用 nonzero）；單位不限，y 往下。純計算，Node 也能跑。
 *
 * 和 `rings` 的分別：那邊是 polygon-clipping（沒有往外推），給字的切割與稜角用。
 */
import {
  booleanOpD,
  ClipType,
  EndType,
  FillRule,
  inflatePathsD,
  JoinType,
  type PathsD,
  ramerDouglasPeuckerPathsD,
} from 'clipper2-ts';

export type Spot = readonly [x: number, y: number];
export type Loop = readonly Spot[];
/** 好幾圈：外框與洞的方向相反 */
export type Loops = readonly Loop[];

/** 算到小數第幾位（一個形狀大約 200 單位寬） */
const DIGITS = 4;
const into = (a: Loops): PathsD => a.map((r) => r.map(([x, y]) => ({ x, y })));
const back = (a: PathsD): Loops => a.map((r) => r.map(({ x, y }): Spot => [x, y]));
const run = (type: ClipType, a: Loops, b: Loops): Loops =>
  back(booleanOpD(type, into(a), into(b), FillRule.NonZero, DIGITS));

/** 合成一個形狀，重疊的線都不見 */
export const joined = (...parts: readonly Loops[]): Loops => run(ClipType.Union, parts.flat(), []);
/** a 挖掉其他的 */
export const cut = (a: Loops, ...by: readonly Loops[]): Loops =>
  run(ClipType.Difference, a, joined(...by));
/** 兩個都有的部分 */
export const shared = (a: Loops, b: Loops): Loops => run(ClipType.Intersection, a, b);

export type Joint = 'sharp' | 'round' | 'bevel';
const JOINT = { sharp: JoinType.Miter, round: JoinType.Round, bevel: JoinType.Bevel } as const;
/** 尖角最多伸出幾倍：再尖的會切平 */
const SHARPEST = 6;
/** 往外推（正）或往內縮（負） */
export function offset(a: Loops, by: number, joint: Joint = 'sharp'): Loops {
  if (!by || !a.length) return a;
  return back(
    inflatePathsD(into(a), by, JOINT[joint], EndType.Polygon, SHARPEST, DIGITS, roundness(by)),
  );
}
/** 圓角切得多細：離真正的圓最多這麼遠 */
const roundness = (by: number) => Math.min(0.03, Math.abs(by) * 0.01 + 0.004);

export type Ends = 'round' | 'flat' | 'square';
const ENDS = { round: EndType.Round, flat: EndType.Butt, square: EndType.Square } as const;
/** 線（一條或好幾條）變成有粗細的形狀 */
export function stroked(
  lines: Loops,
  width: number,
  {
    ends = 'round',
    joint = 'round',
    closed = false,
  }: { ends?: Ends; joint?: Joint; closed?: boolean } = {},
): Loops {
  return back(
    inflatePathsD(
      into(lines),
      width / 2,
      JOINT[joint],
      closed ? EndType.Joined : ENDS[ends],
      SHARPEST,
      DIGITS,
      roundness(width / 2),
    ),
  );
}
/** 靠近的東西黏在一起，像水滴碰到水滴 */
export const melted = (a: Loops, by: number): Loops =>
  offset(offset(joined(a), by, 'round'), -by, 'round');
/** 尖角磨圓：凸的與凹的都磨 */
export const softened = (a: Loops, by: number): Loops =>
  offset(offset(offset(a, -by, 'round'), by * 2, 'round'), -by, 'round');
/** 往外推，尖角還是尖的；非常細的角太長時用圓弧收住 */
export function sharpened(a: Loops, by: number): Loops {
  if (by <= 0) return offset(a, by);
  const far = back(
    inflatePathsD(into(thinned(a, 0.05)), by, JoinType.Miter, EndType.Polygon, 20, DIGITS),
  );
  return shared(far, offset(a, by * 3.4, 'round'));
}
/** 拿掉看不出差別的點 */
export const thinned = (a: Loops, by: number): Loops =>
  back(ramerDouglasPeuckerPathsD(into(a), by)).filter((r) => r.length > 2);

/** 每一點換位置；左右或上下翻過來時方向也換回來 */
export function moved(a: Loops, f: (x: number, y: number) => Spot): Loops {
  const out = a.map((r) => r.map(([x, y]) => f(x, y)));
  const [o, u, v] = [f(0, 0), f(1, 0), f(0, 1)];
  const flips = (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]) < 0;
  return flips ? out.map((r) => r.reverse()) : out;
}

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}
export function frameOf(a: Loops): Frame {
  let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const ring of a)
    for (const [x, y] of ring) {
      l = Math.min(l, x);
      t = Math.min(t, y);
      r = Math.max(r, x);
      b = Math.max(b, y);
    }
  return r < l ? { x: 0, y: 0, w: 0, h: 0 } : { x: l, y: t, w: r - l, h: b - t };
}

const fine = (v: number, digits: number) => {
  const k = 10 ** digits;
  return String(Math.round(v * k) / k || 0);
};
/** SVG 的 d（nonzero） */
export const loopsPath = (a: Loops, digits = 2): string =>
  a
    .map((r) => `M${r.map(([x, y]) => `${fine(x, digits)} ${fine(y, digits)}`).join('L')}Z`)
    .join('');
