/**
 * 符號（規格 F16；22 個，本站自己畫）：每個符號是 −1～1 的方框裡的幾條線與色塊，
 * 由風格決定用什麼筆畫（剪紙的墨色、手抖的筆、粉筆），所以換風格時符號跟著變。
 */
import type { Point } from '@/core/path';
import type { SymbolId } from '../model';

export interface Part {
  pts: Point[];
  closed?: boolean;
  /** 塗滿 */
  solid?: boolean;
  /** 塗滿成紙色（在色塊上挖空、蓋住後面的線） */
  blank?: boolean;
  /** 線的粗細（倍） */
  w?: number;
}

type P2 = readonly [number, number];

const line = (...pts: P2[]): Part => ({ pts: pts.map(([x, y]) => ({ x, y })) });
const shape = (...pts: P2[]): Part => ({ ...line(...pts), closed: true });
const solid = (...pts: P2[]): Part => ({ ...shape(...pts), solid: true });
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): Part => {
  const n = Math.max(6, Math.ceil((Math.abs(to - from) / 360) * 28));
  return {
    pts: Array.from({ length: n + 1 }, (_, i) => {
      const t = ((from + ((to - from) * i) / n) * Math.PI) / 180;
      return { x: cx + rx * Math.cos(t), y: cy + ry * Math.sin(t) };
    }),
  };
};
const oval = (cx: number, cy: number, rx: number, ry = rx): Part => {
  const a = arc(cx, cy, rx, ry, 0, 360);
  return { pts: a.pts.slice(0, -1), closed: true };
};
const dot = (cx: number, cy: number, rx: number, ry = rx): Part => ({
  ...oval(cx, cy, rx, ry),
  solid: true,
});
const hole = (p: Part): Part => ({ ...p, solid: false, blank: true });
/** 經過各點的平滑曲線（Catmull–Rom） */
const curve = (closed: boolean, ...pts: P2[]): Part => {
  const n = pts.length;
  const at = (i: number) => pts[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))];
  const out: Point[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const f = (j: 0 | 1) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push({ x: f(0), y: f(1) });
    }
  }
  if (!closed) out.push({ x: pts[n - 1][0], y: pts[n - 1][1] });
  return { pts: out, closed };
};
const spokes = (n: number, r0: number, r1: number, turn = 0): Part[] =>
  Array.from({ length: n }, (_, i) => {
    const t = ((i / n) * 360 + turn) * (Math.PI / 180);
    return line([Math.cos(t) * r0, Math.sin(t) * r0], [Math.cos(t) * r1, Math.sin(t) * r1]);
  });
const starPts = (n: number, r: number, inner: number, turn: number): P2[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const t = ((i / (n * 2)) * 360 + turn) * (Math.PI / 180);
    const k = i % 2 ? inner : r;
    return [Math.cos(t) * k, Math.sin(t) * k] as const;
  });

const footprint = (cx: number, cy: number, flip: 1 | -1): Part[] => [
  dot(cx, cy - 0.12, 0.17, 0.26),
  dot(cx + flip * 0.03, cy + 0.34, 0.12, 0.15),
];

export const SYMBOL_PARTS: Record<SymbolId, readonly Part[]> = {
  stairs: [
    line(
      [-0.9, 0.8],
      [-0.9, 0.4],
      [-0.45, 0.4],
      [-0.45, 0],
      [0, 0],
      [0, -0.4],
      [0.45, -0.4],
      [0.45, -0.8],
      [0.9, -0.8],
    ),
    line([-0.9, 0.8], [0.9, 0.8], [0.9, -0.8]),
  ],
  ladder: [
    line([-0.4, -0.95], [-0.5, 0.95]),
    line([0.4, -0.95], [0.5, 0.95]),
    ...[-0.62, -0.22, 0.18, 0.58].map((y) => line([-0.44, y], [0.44, y])),
  ],
  door: [
    shape([-0.5, 0.9], [-0.5, -0.88], [0.5, -0.88], [0.5, 0.9]),
    line([-0.85, 0.9], [0.85, 0.9]),
    shape([-0.27, -0.6], [0.27, -0.6], [0.27, -0.1], [-0.27, -0.1]),
    dot(0.3, 0.16, 0.09),
  ],
  key: [
    { ...oval(-0.52, 0, 0.36), w: 1.5 },
    { ...line([-0.16, 0], [0.92, 0]), w: 1.5 },
    { ...line([0.5, 0], [0.5, 0.34]), w: 1.5 },
    { ...line([0.82, 0], [0.82, 0.42]), w: 1.5 },
  ],
  chest: [
    shape([-0.88, -0.1], [0.88, -0.1], [0.88, 0.72], [-0.88, 0.72]),
    curve(false, [-0.88, -0.1], [-0.84, -0.5], [-0.55, -0.72], [0, -0.76]),
    curve(false, [0, -0.76], [0.55, -0.72], [0.84, -0.5], [0.88, -0.1]),
    solid([-0.17, -0.2], [0.17, -0.2], [0.17, 0.2], [-0.17, 0.2]),
    line([-0.55, -0.1], [-0.55, 0.72]),
    line([0.55, -0.1], [0.55, 0.72]),
  ],
  skull: [
    {
      ...curve(
        true,
        [0, -0.9],
        [0.62, -0.68],
        [0.8, -0.1],
        [0.58, 0.34],
        [0.38, 0.44],
        [0.34, 0.84],
        [-0.34, 0.84],
        [-0.38, 0.44],
        [-0.58, 0.34],
        [-0.8, -0.1],
        [-0.62, -0.68],
      ),
      solid: true,
    },
    hole(oval(-0.33, -0.08, 0.2, 0.22)),
    hole(oval(0.33, -0.08, 0.2, 0.22)),
    hole(shape([0, 0.16], [0.11, 0.36], [-0.11, 0.36])),
    { ...hole(line([-0.12, 0.6], [-0.12, 0.84])), w: 0.6 },
    { ...hole(line([0.12, 0.6], [0.12, 0.84])), w: 0.6 },
  ],
  eye: [
    curve(true, [-0.95, 0], [-0.4, -0.5], [0.4, -0.5], [0.95, 0], [0.4, 0.5], [-0.4, 0.5]),
    dot(0, 0, 0.3),
    hole(oval(0.1, -0.1, 0.09)),
  ],
  footprints: [
    ...footprint(-0.42, 0.42, -1),
    ...footprint(0.02, -0.16, 1),
    ...footprint(0.5, -0.62, -1),
  ],
  fire: [
    curve(
      true,
      [0.02, -0.95],
      [0.3, -0.5],
      [0.28, -0.22],
      [0.5, -0.42],
      [0.68, 0.16],
      [0.42, 0.78],
      [-0.04, 0.92],
      [-0.5, 0.74],
      [-0.66, 0.2],
      [-0.34, -0.28],
    ),
    { ...curve(true, [0.02, 0], [0.26, 0.42], [0, 0.78], [-0.26, 0.44]), solid: true },
  ],
  water: [-0.5, 0, 0.5].map((y) =>
    curve(
      false,
      [-0.9, y],
      [-0.55, y - 0.2],
      [-0.2, y],
      [0.15, y + 0.2],
      [0.5, y],
      [0.9, y - 0.18],
    ),
  ),
  tree: [
    { ...line([0, 0.95], [0, 0.1]), w: 1.6 },
    line([0, 0.42], [0.26, 0.14]),
    curve(
      true,
      [0, -0.95],
      [0.5, -0.82],
      [0.76, -0.4],
      [0.6, 0.06],
      [0.16, 0.2],
      [-0.3, 0.18],
      [-0.7, -0.04],
      [-0.72, -0.5],
      [-0.42, -0.84],
    ),
  ],
  web: [
    ...spokes(8, 0, 0.95, 22.5),
    ...[0.34, 0.66].map((r) =>
      shape(
        ...Array.from({ length: 16 }, (_, i) => {
          const t = ((i / 16) * 360 + 22.5) * (Math.PI / 180);
          const k = i % 2 ? r * 0.82 : r;
          return [Math.cos(t) * k, Math.sin(t) * k] as const;
        }),
      ),
    ),
  ],
  phone: [
    {
      ...curve(false, [-0.86, -0.18], [-0.8, -0.5], [-0.4, -0.68], [0, -0.72]),
      w: 1.5,
    },
    { ...curve(false, [0, -0.72], [0.4, -0.68], [0.8, -0.5], [0.86, -0.18]), w: 1.5 },
    { ...line([-0.92, -0.16], [-0.56, -0.16]), w: 2.2 },
    { ...line([0.92, -0.16], [0.56, -0.16]), w: 2.2 },
    shape([-0.4, -0.3], [0.4, -0.3], [0.78, 0.72], [-0.78, 0.72]),
    oval(0, 0.22, 0.25),
    dot(0, 0.22, 0.07),
  ],
  book: [
    line([0, -0.52], [0, 0.72]),
    curve(false, [0, -0.52], [-0.3, -0.72], [-0.66, -0.74], [-0.94, -0.62]),
    curve(false, [0, -0.52], [0.3, -0.72], [0.66, -0.74], [0.94, -0.62]),
    curve(false, [0, 0.72], [-0.3, 0.52], [-0.66, 0.5], [-0.94, 0.62]),
    curve(false, [0, 0.72], [0.3, 0.52], [0.66, 0.5], [0.94, 0.62]),
    line([-0.94, -0.62], [-0.94, 0.62]),
    line([0.94, -0.62], [0.94, 0.62]),
    ...[-0.32, -0.02, 0.28].flatMap((y) => [
      { ...line([-0.7, y - 0.03], [-0.24, y]), w: 0.6 },
      { ...line([0.7, y - 0.03], [0.24, y]), w: 0.6 },
    ]),
  ],
  lamp: [
    curve(false, [-0.26, -0.72], [-0.2, -0.96], [0.2, -0.96], [0.26, -0.72]),
    solid([-0.34, -0.72], [0.34, -0.72], [0.42, -0.52], [-0.42, -0.52]),
    curve(false, [-0.4, -0.5], [-0.58, 0.06], [-0.42, 0.62]),
    curve(false, [0.4, -0.5], [0.58, 0.06], [0.42, 0.62]),
    solid([-0.5, 0.62], [0.5, 0.62], [0.58, 0.88], [-0.58, 0.88]),
    { ...curve(true, [0, -0.24], [0.18, 0.14], [0, 0.42], [-0.18, 0.14]), solid: true },
  ],
  car: [
    shape(
      [-0.94, 0.42],
      [-0.94, 0.02],
      [-0.62, -0.08],
      [-0.4, -0.5],
      [0.34, -0.5],
      [0.62, -0.06],
      [0.94, 0.06],
      [0.94, 0.42],
    ),
    line([-0.02, -0.5], [-0.02, -0.08]),
    line([-0.62, -0.08], [0.62, -0.06]),
    dot(-0.5, 0.44, 0.23),
    dot(0.52, 0.44, 0.23),
    hole(oval(-0.5, 0.44, 0.09)),
    hole(oval(0.52, 0.44, 0.09)),
  ],
  compass: [
    oval(0, 0.08, 0.78),
    solid([0, -0.56], [0.2, 0.08], [0, 0.2], [-0.2, 0.08]),
    shape([0, 0.72], [0.2, 0.08], [0, 0.2], [-0.2, 0.08]),
    solid([0, -1], [0.14, -0.76], [-0.14, -0.76]),
  ],
  arrow: [
    solid(
      [-0.9, -0.16],
      [0.16, -0.16],
      [0.16, -0.52],
      [0.92, 0],
      [0.16, 0.52],
      [0.16, 0.16],
      [-0.9, 0.16],
    ),
  ],
  cross: [
    { ...line([-0.72, -0.76], [0.74, 0.72]), w: 2.4 },
    { ...line([0.7, -0.74], [-0.74, 0.76]), w: 2.4 },
  ],
  star: [solid(...starPts(5, 0.95, 0.4, -90))],
  alert: [solid([-0.2, -0.92], [0.2, -0.92], [0.11, 0.3], [-0.11, 0.3]), dot(0, 0.7, 0.18)],
  question: [
    {
      ...curve(
        false,
        [-0.46, -0.42],
        [-0.36, -0.8],
        [0.06, -0.92],
        [0.46, -0.66],
        [0.42, -0.26],
        [0.1, -0.04],
        [0, 0.3],
      ),
      w: 2.4,
    },
    dot(0, 0.72, 0.17),
  ],
};
