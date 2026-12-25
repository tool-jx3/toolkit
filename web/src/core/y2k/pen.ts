/**
 * 畫 Y2K 圖案的小工具：每一個都回傳一個形狀（`core/path/clip` 的 Loops），中心 (0, 0)、大約 ±100。
 * 角度的單位是度：0 是正上方，順時針。
 */
import { cut, joined, type Loops, moved, type Spot, stroked } from '@/core/path/clip';
import { trace } from '@/core/vector/trace';

const RAD = Math.PI / 180;
export const pol = (r: number, deg: number, cx = 0, cy = 0): Spot => [
  cx + r * Math.sin(deg * RAD),
  cy - r * Math.cos(deg * RAD),
];
const lerp = (a: Spot, b: Spot, t: number): Spot => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
export const range = <T>(n: number, make: (i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => make(i));

/* ---------- 搬動 ---------- */

export const move = (a: Loops, dx: number, dy: number): Loops =>
  moved(a, (x, y) => [x + dx, y + dy]);
export const grow = (a: Loops, kx: number, ky = kx): Loops => moved(a, (x, y) => [x * kx, y * ky]);
export const spin = (a: Loops, deg: number): Loops => {
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
  return moved(a, (x, y) => [c * x - s * y, s * x + c * y]);
};
export const flip = (a: Loops): Loops => grow(a, -1, 1);
/** 自己加上左右相反的那一半 */
export const both = (...a: readonly Loops[]): Loops => {
  const one = joined(...a);
  return joined(one, flip(one));
};
/** 繞著中心排一圈 */
export const around = (n: number, make: (i: number) => Loops, turn = 0): Loops =>
  joined(...range(n, (i) => spin(make(i), turn + (360 / n) * i)));
/** 放到某個地方：先放大、再轉、再搬 */
export const put = (a: Loops, x: number, y: number, k = 1, deg = 0): Loops =>
  move(spin(grow(a, k), deg), x, y);

/* ---------- 形狀 ---------- */

/** 照順序圍起來；方向一律轉成一樣的，和別的形狀重疊時才不會抵銷 */
export const poly = (...pts: readonly Spot[]): Loops => {
  let s = 0;
  for (const [i, p] of pts.entries()) {
    const q = pts[(i + 1) % pts.length]!;
    s += p[0] * q[1] - q[0] * p[1];
  }
  return [s < 0 ? [...pts].reverse() : pts];
};
export const disc = (x: number, y: number, rx: number, ry = rx): Loops => {
  const n = Math.max(16, Math.min(160, Math.round(Math.max(rx, ry) * 2)));
  return [
    range(n, (i): Spot => pol(1, (360 / n) * i)).map(([a, b]): Spot => [x + a * rx, y + b * ry]),
  ];
};
/** 空心的圓；w 往內 */
export const hoop = (x: number, y: number, r: number, w: number, ry = r): Loops =>
  cut(disc(x, y, r, ry), disc(x, y, r - w, ry - w));
/** 兩個不同中心的圓挖出來的月牙 */
export const crescent = (r: number, r2: number, dx: number, dy = 0): Loops =>
  cut(disc(0, 0, r), disc(dx, dy, r2));
export const box = (x: number, y: number, w: number, h: number, r = 0): Loops => {
  if (!r) return poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
  const corner = (cx: number, cy: number, from: number) =>
    range(13, (i) => pol(r, from + i * 7.5, cx, cy));
  return [
    [
      ...corner(x + w - r, y + r, 0),
      ...corner(x + w - r, y + h - r, 90),
      ...corner(x + r, y + h - r, 180),
      ...corner(x + r, y + r, 270),
    ],
  ];
};
/** SVG 路徑圍起來的形狀 */
export const draw = (d: string): Loops => joined(trace(d, 28).map((t) => t.pts));

/** 平滑地通過每一點的曲線 */
export function curve(pts: readonly Spot[], closed = false, steps = 14): Spot[] {
  const n = pts.length;
  const g = (i: number): Spot =>
    closed ? pts[(i + n) % n]! : pts[Math.min(n - 1, Math.max(0, i))]!;
  const out: Spot[] = closed ? [] : [pts[0]!];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}
export const blob = (...pts: readonly Spot[]): Loops => [curve(pts, true)];
/** 圓弧上的點 */
export const arc = (
  rx: number,
  from: number,
  to: number,
  { cx = 0, cy = 0, ry = rx }: { cx?: number; cy?: number; ry?: number } = {},
): Spot[] => {
  const n = Math.max(8, Math.ceil(Math.abs(to - from) / 3));
  return range(n + 1, (i) => {
    const [x, y] = pol(1, from + ((to - from) * i) / n);
    return [cx + x * rx, cy + y * ry];
  });
};
/** 線：SVG 路徑或點，一樣粗 */
export const wire = (
  line: string | readonly Spot[],
  w: number,
  o: Parameters<typeof stroked>[2] = {},
): Loops => {
  if (typeof line !== 'string') return stroked([line], w, o);
  const all = trace(line, 28);
  return joined(
    stroked(
      all.filter((t) => !t.closed).map((t) => t.pts),
      w,
      o,
    ),
    stroked(
      all.filter((t) => t.closed).map((t) => t.pts),
      w,
      { ...o, closed: true },
    ),
  );
};
/** 粗細會變的線：w(t) 是走到 t（0～1）時的粗細 */
export function ribbon(pts: readonly Spot[], w: (t: number) => number): Loops {
  const n = pts.length;
  const edge = pts.map((p, i): readonly [Spot, Spot] => {
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(n - 1, i + 1)]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const h = w(i / (n - 1)) / 2;
    const [nx, ny] = [(-(b[1] - a[1]) / len) * h, ((b[0] - a[0]) / len) * h];
    return [
      [p[0] + nx, p[1] + ny],
      [p[0] - nx, p[1] - ny],
    ];
  });
  /* 一段一塊再合起來：轉彎很急時才不會破洞 */
  const quads: Spot[][] = [];
  for (let i = 1; i < n; i++) {
    const [a, b] = [edge[i - 1]!, edge[i]!];
    const q: Spot[] = [a[0], b[0], b[1], a[1]];
    const s = q.reduce((sum, p, k) => {
      const r = q[(k + 1) % 4]!;
      return sum + p[0] * r[1] - r[0] * p[1];
    }, 0);
    quads.push(s < 0 ? q.reverse() : q);
  }
  return joined(quads);
}
/** 中間粗、兩頭尖 */
export const taper =
  (w: number, sharp = 1) =>
  (t: number): number =>
    w * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** sharp;
/** 一頭粗、一頭尖 */
export const tail =
  (w: number, sharp = 1) =>
  (t: number): number =>
    w * (1 - t) ** sharp;

/**
 * 星芒：n 個角，tip(i) 是第 i 個角多長，inner 是凹進去的地方離中心多遠；
 * bend 0 是直線（一般的星星）、1 是彎進去的弧線（閃光）
 */
export function spark(
  n: number,
  tip: number | ((i: number) => number),
  inner: number,
  bend = 1,
  turn = 0,
): Loops {
  const far = typeof tip === 'number' ? () => tip : tip;
  const pts: Spot[] = [];
  const steps = bend ? 28 : 2;
  for (let i = 0; i < n; i++) {
    const a = pol(far(i), turn + (360 / n) * i);
    const b = pol(far((i + 1) % n), turn + (360 / n) * (i + 1));
    const v = pol(inner, turn + (360 / n) * (i + 0.5));
    /* 兩個角各自往中間收，正中間剛好經過 v；凹得越深次方越高，尖角才不會交叉 */
    const span = Math.max(
      Math.abs(Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)),
      inner * 0.01 + 1e-6,
    );
    const e = Math.max(3, 1 + Math.log2(span / Math.max(0.5, inner * 0.62)));
    const h = 2 ** -e;
    const c: Spot = [
      (v[0] - (a[0] + b[0]) * h) / (1 - 2 * h),
      (v[1] - (a[1] + b[1]) * h) / (1 - 2 * h),
    ];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      const flat = t < 0.5 ? lerp(a, v, t * 2) : lerp(v, b, t * 2 - 1);
      const [ka, kb] = [u ** e, t ** e];
      const k = 1 - ka - kb;
      const round: Spot = [ka * a[0] + k * c[0] + kb * b[0], ka * a[1] + k * c[1] + kb * b[1]];
      pts.push(lerp(flat, round, bend));
    }
  }
  return joined([pts]);
}
export const star = (r = 100, inner = 0.42, n = 5, turn = 0): Loops =>
  spark(n, r, r * inner, 0, turn);
/** 閃光：上下可以比左右長 */
export const glint = (r: number, inner = 0.16, tall = 1): Loops =>
  spark(4, (i) => (i % 2 ? r : r * tall), r * inner);
export const heart = (k = 1): Loops =>
  grow(
    draw(
      'M0 88C-14 70 -98 24 -98 -30C-98 -64 -74 -84 -48 -84C-24 -84 -8 -70 0 -50C8 -70 24 -84 48 -84C74 -84 98 -64 98 -30C98 24 14 70 0 88Z',
    ),
    k,
  );

/* ---------- 立體的線 ---------- */

/** 地球：只畫看得到的那一面 */
export function globe(
  r: number,
  w: number,
  { lat = 5, lon = 8, tilt = 18, turn = 0, roll = -14, rim = true } = {},
): Loops {
  const [ct, st] = [Math.cos(tilt * RAD), Math.sin(tilt * RAD)];
  const lines: Spot[][] = [];
  const add = (at: (t: number) => readonly [number, number, number]) => {
    let now: Spot[] = [];
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = at((i / n) * 360);
      const [y2, z2] = [y * ct - z * st, y * st + z * ct];
      if (z2 >= -0.004) now.push([x * r, y2 * r]);
      else if (now.length) {
        if (now.length > 1) lines.push(now);
        now = [];
      }
    }
    if (now.length > 1) lines.push(now);
  };
  for (let i = 1; i <= lat; i++) {
    const a = (180 * i) / (lat + 1) - 90;
    const [c, s] = [Math.cos(a * RAD), Math.sin(a * RAD)];
    add((t) => [c * Math.cos(t * RAD), s, c * Math.sin(t * RAD)]);
  }
  for (let i = 0; i < lon; i++) {
    const a = ((180 * i) / lon + turn) * RAD;
    add((t) => {
      const [c, s] = [Math.cos(t * RAD), Math.sin(t * RAD)];
      return [c * Math.cos(a), s, c * Math.sin(a)];
    });
  }
  const net = joined(...lines.map((l) => wire(l, w)));
  return spin(rim ? joined(net, hoop(0, 0, r + w * 0.6, w * 1.4)) : net, roll);
}
