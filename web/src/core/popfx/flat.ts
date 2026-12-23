/** 平塗圖形的零件（純計算）：圓、星芒、桿子、帶子、水滴、箭頭……都是一圈點；洞用 `back` 反方向繞。 */
import type { Pt } from '@/core/vector/kit';
import { flatten, type PopShape, popShapePath } from './shapes';
import { lerp, rnd, type Sheet, TAU } from './sheet';
import { polar } from './strokes';

export type Loop = readonly Pt[];
/** 縮放（kx、ky 是左右、上下另外的倍率）、轉（弧度）、再移到 (x, y) */
export const place = (l: Loop, x: number, y: number, k = 1, turn = 0, kx = 1, ky = 1): Pt[] => {
  const [c, s] = [Math.cos(turn) * k, Math.sin(turn) * k];
  return l.map(([a, b]) => [x + a * kx * c - b * ky * s, y + a * kx * s + b * ky * c]);
};
export const back = (l: Loop): Pt[] => [...l].reverse();
export const circle = (x: number, y: number, rx: number, ry = rx, n = 32): Pt[] =>
  Array.from({ length: n }, (_, i) => [
    x + Math.cos((TAU * i) / n) * rx,
    y + Math.sin((TAU * i) / n) * ry,
  ]);
/** 圓環；flat 把它壓扁成躺在地上的樣子 */
export const hoop = (x: number, y: number, r: number, w: number, flat = 1): Pt[][] => {
  const n = 56;
  const out = circle(x, y, r, r * flat, n);
  const inner = r - w;
  return inner > 0.001
    ? [out, back(circle(x, y, inner, Math.max(0, r * flat - w * 0.7), n))]
    : [out];
};
/** n 個尖角、邊往裡凹的星芒；waist 越小越細 */
export const glitter = (r: number, waist: number, n = 4): Pt[] => {
  const pts: Pt[] = [];
  /* 有權重的二次曲線：越細的，邊越貼近中心 */
  const pull = 1 + 3 * Math.max(0, 1 - waist) ** 2;
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n - Math.PI / 2;
    const [p, q] = [polar(a, r), polar(a + TAU / n, r)];
    const m = polar(a + Math.PI / n, r * waist);
    for (let j = 0; j < 8; j++) {
      const t = j / 8;
      const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t) * pull, t * t];
      const all = u + v + w;
      pts.push([(u * p[0] + v * m[0] + w * q[0]) / all, (u * p[1] + v * m[1] + w * q[1]) / all]);
    }
  }
  return pts;
};
/** 直邊的爆炸框：n 個尖角，長短由 far(i) 決定 */
export const spiky = (n: number, inner: number, far: (i: number) => number, turn = 0): Pt[] =>
  Array.from({ length: n * 2 }, (_, i) =>
    polar(turn + (Math.PI * i) / n, i % 2 ? inner : far(i / 2)),
  );
/** 沿著點走的一條帶子，兩頭是圓的；width 是半寬 */
export const band = (pts: Loop, width: (s: number) => number): Pt[] => {
  const end = pts.length - 1;
  if (end < 1) return [];
  const [left, right]: [Pt[], Pt[]] = [[], []];
  const cap = (i: number, from: number): Pt[] => {
    const w = width(i / end);
    if (w < 0.002) return [];
    const [x, y] = pts[i]!;
    return [0.25, 0.5, 0.75].map((t) => polar(from + Math.PI * t, w, x, y));
  };
  let [first, last] = [0, 0];
  for (const [i, [x, y]] of pts.entries()) {
    const [p, q] = [pts[Math.max(0, i - 1)]!, pts[Math.min(end, i + 1)]!];
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    if (i === 0) first = a;
    last = a;
    const w = width(i / end);
    left.push(polar(a - Math.PI / 2, w, x, y));
    right.push(polar(a + Math.PI / 2, w, x, y));
  }
  return [
    ...left,
    ...cap(end, last - Math.PI / 2),
    ...right.reverse(),
    ...cap(0, first + Math.PI / 2),
  ];
};
/** 一根桿子：從 a（半寬 wa）到 b（半寬 wb） */
export const rod = (a: Pt, b: Pt, wa: number, wb = wa): Pt[] =>
  band([a, b], (s) => lerp(wa, wb, s));
/** 水滴：尖的朝 turn 的上方，大小是高 */
export const tear = (x: number, y: number, size: number, turn = 0): Pt[] => {
  const pts: Pt[] = [[0, -0.5]];
  for (let i = 0; i <= 16; i++) pts.push(polar(-0.32 + ((Math.PI + 0.64) * i) / 16, 0.31, 0, 0.19));
  return place(pts, x, y, size, turn);
};
/** 往上的箭頭，高 1、寬 0.8 */
export const ARROW: Loop = [
  [0, -0.5],
  [0.4, -0.06],
  [0.19, -0.06],
  [0.19, 0.5],
  [-0.19, 0.5],
  [-0.19, -0.06],
  [-0.4, -0.06],
];
/** 往上的「^」 */
export const CHEVRON: Loop = [
  [0, -0.32],
  [0.5, 0.12],
  [0.5, 0.36],
  [0, -0.06],
  [-0.5, 0.36],
  [-0.5, 0.12],
];
export const PLUS: Loop = [
  [-0.17, -0.5],
  [0.17, -0.5],
  [0.17, -0.17],
  [0.5, -0.17],
  [0.5, 0.17],
  [0.17, 0.17],
  [0.17, 0.5],
  [-0.17, 0.5],
  [-0.17, 0.17],
  [-0.5, 0.17],
  [-0.5, -0.17],
  [-0.17, -0.17],
];
/** 正多邊形 */
export const ngon = (n: number, r = 1, turn = -Math.PI / 2): Pt[] =>
  Array.from({ length: n }, (_, i) => polar(turn + (TAU * i) / n, r));

const kept = new Map<PopShape, Pt[][]>();
/** 內建的圖案（高 1、中心在 0）變成一圈圈的點 */
export function emblem(id: PopShape): Pt[][] {
  let v = kept.get(id);
  if (!v) {
    v = flatten(popShapePath(id)).map((l) => l.map(([x, y]): Pt => [x / 100, y / 100]));
    kept.set(id, v);
  }
  return v;
}
/** 折來折去的線：從 a 到 b，中間左右跳；每次給不同的 tag 就換一條 */
export function jag(g: Sheet, tag: string, a: Pt, b: Pt, n: number, wild: number): Pt[] {
  const r = rnd(g.fx, tag);
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n;
    const off = i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * wild * r.range(0.5, 1);
    return [a[0] + dx * s - dy * off, a[1] + dy * s + dx * off];
  });
}
/** 粗細不一的閃電：一條折線，兩側錯開 */
export const boltOf = (pts: Loop, w: number): Pt[] => {
  const end = pts.length - 1;
  const at = (i: number) => w * (1 - i / end) ** 0.7;
  return [
    ...pts.map(([x, y], i): Pt => [x + at(i), y - at(i) * 0.3]),
    ...back(pts).map(([x, y], i): Pt => [x - at(end - i), y + at(end - i) * 0.3]),
  ];
};
/** 眼睛：left～right 寬 w，張開 open（0～1）；look 是眼珠往哪裡看 */
export function eyeball(
  g: Sheet,
  x: number,
  y: number,
  w: number,
  open: number,
  o: { look?: Pt; turn?: number; slit?: boolean; iris?: number },
): void {
  if (w < 0.004) return;
  const h = 0.62 * w * open;
  const lid = (v: number) => h * Math.max(0, 1 - (v / w) ** 2) ** 0.85;
  const n = 20;
  const xs = Array.from({ length: n + 1 }, (_, i) => -w * Math.cos((Math.PI * i) / n));
  const put = (l: Loop) => place(l, x, y, 1, o.turn ?? 0);
  if (open < 0.06) {
    /* 閉著：一條往下彎的線 */
    g.flat(
      [
        put(
          band(
            xs.map((v): Pt => [v, 0.16 * w * (1 - (v / w) ** 2)]),
            (s) => 0.05 * w * Math.sin(Math.PI * s) + 0.0015,
          ),
        ),
      ],
      2,
    );
    return;
  }
  g.flat(
    [put([...xs.map((v): Pt => [v, -lid(v)]), ...back(xs.map((v): Pt => [v, lid(v) * 0.86]))])],
    0,
  );
  const [lx, ly] = o.look ?? [0, 0];
  const big = (o.iris ?? 0.5) * w;
  const inside = (l: Loop): Pt[] =>
    l.map(([a, b]) => {
      const v = Math.min(w * 0.94, Math.max(-w * 0.94, a));
      const k = lid(v) * 0.93;
      return [v, Math.min(k * 0.84, Math.max(-k, b))];
    });
  const [cx, cy] = [lx * w * 0.4, ly * h * 0.3];
  g.flat([put(inside(circle(cx, cy, big, big, 28)))], 1, 'inner');
  g.flat(
    [put(inside(circle(cx, cy, big * (o.slit ? 0.2 : 0.5), big * (o.slit ? 0.86 : 0.5), 24)))],
    2,
    'inner',
  );
  g.flat(
    [put(inside(circle(cx - big * 0.4, cy - big * 0.42, big * 0.17, big * 0.17, 12)))],
    0,
    'lit',
  );
}
