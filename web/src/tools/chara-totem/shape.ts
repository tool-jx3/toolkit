/** 畫圖騰零件的小工具：`core/y2k/pen` 的形狀，加上「轉角與圓弧混在一起」的外框、髮束、火舌 */
import {
  cut,
  frameOf,
  joined,
  type Loops,
  moved,
  offset,
  type Spot,
  shared,
} from '@/core/path/clip';
import { type EmblemId, emblemShapes } from '@/core/vector/emblems';
import { draw, ribbon, wire } from '@/core/y2k/pen';

export {
  arc,
  around,
  blob,
  both,
  box,
  crescent,
  disc,
  draw,
  flip,
  grow,
  heart,
  hoop,
  move,
  pol,
  poly,
  put,
  range,
  ribbon,
  spark,
  spin,
  star,
  tail,
  taper,
  wire,
} from '@/core/y2k/pen';
export type { Loops, Spot };
export { cut, frameOf, joined, moved, offset, shared };

/** 一點：第三個數字給 1 是轉角，其他的地方順順地彎過去 */
export type Knot = readonly [x: number, y: number, corner?: 1];
/** 通過每一點的曲線（centripetal Catmull-Rom）：點的疏密不一樣也不會鼓出去 */
export function curve(pts: readonly Spot[], closed = false): Spot[] {
  const n = pts.length;
  const mirror = (a: Spot, b: Spot): Spot => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  const g = (i: number): Spot => {
    if (closed) return pts[(i + n) % n]!;
    if (i < 0) return mirror(pts[0]!, pts[1]!);
    if (i >= n) return mirror(pts[n - 1]!, pts[n - 2]!);
    return pts[i]!;
  };
  const gapOf = (a: Spot, b: Spot) => Math.max(1e-3, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const out: Spot[] = closed ? [] : [pts[0]!];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    const [d1, d2, d3] = [gapOf(p0, p1), gapOf(p1, p2), gapOf(p2, p3)];
    const m = (k: 0 | 1): readonly [number, number] => [
      d2 * ((p1[k] - p0[k]) / d1 - (p2[k] - p0[k]) / (d1 + d2) + (p2[k] - p1[k]) / d2),
      d2 * ((p2[k] - p1[k]) / d2 - (p3[k] - p1[k]) / (d2 + d3) + (p3[k] - p2[k]) / d3),
    ];
    const [mx, my] = [m(0), m(1)];
    const steps = Math.max(
      4,
      Math.min(24, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 5)),
    );
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const [t2, t3] = [t * t, t ** 3];
      const f = (k: 0 | 1, a: number, b: number) =>
        (2 * t3 - 3 * t2 + 1) * p1[k] +
        (t3 - 2 * t2 + t) * a +
        (3 * t2 - 2 * t3) * p2[k] +
        (t3 - t2) * b;
      out.push([f(0, mx[0], mx[1]), f(1, my[0], my[1])]);
    }
  }
  return out;
}
/** 照順序通過每一點，轉角的地方是尖的 */
export function through(pts: readonly Knot[], closed = true): Spot[] {
  const first = pts.findIndex((p) => p[2]);
  const at = (p: Knot): Spot => [p[0], p[1]];
  if (closed && first < 0) return curve(pts.map(at), true);
  const run = closed ? [...pts.slice(first), ...pts.slice(0, first), pts[first]!] : pts;
  const out: Spot[] = [];
  let part: Spot[] = [at(run[0]!)];
  for (let i = 1; i < run.length; i++) {
    part.push(at(run[i]!));
    if (run[i]![2] || i === run.length - 1) {
      const line = part.length > 2 ? curve(part) : part;
      out.push(...line.slice(out.length ? 1 : 0));
      part = [at(run[i]!)];
    }
  }
  if (closed) out.pop();
  return out;
}
/** 圍起來的形狀（方向不拘） */
export const sm = (...pts: readonly Knot[]): Loops => joined([oriented(through(pts))]);
const oriented = (r: Spot[]): Spot[] => {
  let s = 0;
  for (const [i, p] of r.entries()) {
    const q = r[(i + 1) % r.length]!;
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s < 0 ? r.reverse() : r;
};

/** 左右對稱的外框：給右半邊（由上到下），左半邊自己補 */
export const twin = (...right: readonly Knot[]): Loops =>
  sm(
    ...right,
    ...right
      .filter((p) => p[0] !== 0)
      .map((p): Knot => (p[2] ? [-p[0], p[1], 1] : [-p[0], p[1]]))
      .reverse(),
  );

/** 一束頭髮（也是火舌、披帶）：從 w0 長到 w、收成尖的；`fat` 是最粗的地方在哪（0～1） */
export function lock(
  pts: readonly Knot[],
  w: number,
  { from = 0.5, fat = 0.4, end = 0 } = {},
): Loops {
  const line = through(pts, false);
  /* 照長度算走到哪，點的疏密才不會影響粗細 */
  const far = [0];
  for (let i = 1; i < line.length; i++)
    far.push(
      far[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]),
    );
  const all = far[far.length - 1] || 1;
  const n = line.length - 1;
  return ribbon(line, (t) => {
    const s = far[Math.round(t * n)]! / all;
    if (s < fat) return w * (from + (1 - from) * Math.sin((s / fat) * (Math.PI / 2)));
    const u = (s - fat) / (1 - fat);
    return w * (end + (1 - end) * (1 - u ** 1.7));
  });
}
/** 一樣粗的線 */
export const bar = (pts: readonly Knot[], w: number): Loops => wire(through(pts, false), w);

const kept = new Map<EmblemId, Loops>();
/** 共用紋樣的外形，框 100 × 100、中心 (0, 0) */
export function glyph(id: EmblemId): Loops {
  let v = kept.get(id);
  if (!v) {
    const paths = emblemShapes(id, { fill: '#000', line: '#fff', lineWidth: 3.4 }).filter(
      (p) => p.type === 'path',
    );
    const solid = paths.filter((p) => p.fill || p.stroke === '#000');
    const lines = paths.filter((p) => p.stroke === '#fff');
    v = cut(
      joined(...solid.map((p) => (p.fill ? draw(p.d) : wire(p.d, p.width ?? 4)))),
      ...lines.map((p) => wire(p.d, p.width ?? 3)),
    );
    kept.set(id, v);
  }
  return v;
}
