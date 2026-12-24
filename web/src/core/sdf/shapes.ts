/**
 * 用「離表面多遠」寫的立體形狀（SDF）：裡面是負的、外面是正的。交給 mesh.ts 融成一整塊封閉的網格。
 *
 * - 形狀先寫在自己的座標（shape），再用 Frame 放到世界座標（place）。
 * - 距離可以算少、不可以算多：mesh.ts 靠它跳過離表面很遠的地方。
 */
export type P3 = readonly [number, number, number];
export type Field = (x: number, y: number, z: number) => number;

/** at、r：整個形狀放得進去的球 */
export interface Shape {
  f: Field;
  at: P3;
  r: number;
}

/** 座標系：先照 q（四元數）轉、乘 s 倍，再搬到 p */
export interface Frame {
  p: P3;
  q: readonly [number, number, number, number];
  s: number;
}
export const HERE: Frame = { p: [0, 0, 0], q: [0, 0, 0, 1], s: 1 };

const matrix = ([x, y, z, w]: Frame['q']): number[] => [
  1 - 2 * (y * y + z * z),
  2 * (x * y - w * z),
  2 * (x * z + w * y),
  2 * (x * y + w * z),
  1 - 2 * (x * x + z * z),
  2 * (y * z - w * x),
  2 * (x * z - w * y),
  2 * (y * z + w * x),
  1 - 2 * (x * x + y * y),
];
/** 自己的座標 → 世界座標 */
export function toWorld(fr: Frame, [x, y, z]: P3): P3 {
  const m = matrix(fr.q) as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return [
    fr.p[0] + fr.s * (m[0] * x + m[1] * y + m[2] * z),
    fr.p[1] + fr.s * (m[3] * x + m[4] * y + m[5] * z),
    fr.p[2] + fr.s * (m[6] * x + m[7] * y + m[8] * z),
  ];
}
/** 世界座標 → 自己的座標 */
export function toLocal(fr: Frame, [x, y, z]: P3): P3 {
  const m = matrix(fr.q) as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const [a, b, c] = [(x - fr.p[0]) / fr.s, (y - fr.p[1]) / fr.s, (z - fr.p[2]) / fr.s];
  return [
    m[0] * a + m[3] * b + m[6] * c,
    m[1] * a + m[4] * b + m[7] * c,
    m[2] * a + m[5] * b + m[8] * c,
  ];
}
/** 放到世界座標 */
export function place(fr: Frame, s: Shape): Shape {
  const m = matrix(fr.q);
  const [a, b, c, d, e, g, h, i, j] = m as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const [px, py, pz] = fr.p;
  const k = fr.s;
  const one = 1 / k;
  const f = s.f;
  return {
    f: (x, y, z) => {
      const u = (x - px) * one;
      const v = (y - py) * one;
      const w = (z - pz) * one;
      return k * f(a * u + d * v + h * w, b * u + e * v + i * w, c * u + g * v + j * w);
    },
    at: toWorld(fr, s.at),
    r: s.r * k,
  };
}
/** 尤拉角（度，先 z 再 x 再 y）→ 四元數 */
export function spin(x: number, y = 0, z = 0): Frame['q'] {
  const h = Math.PI / 360;
  const mul = (a: Frame['q'], b: Frame['q']): Frame['q'] => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  return mul(
    mul([0, Math.sin(y * h), 0, Math.cos(y * h)], [Math.sin(x * h), 0, 0, Math.cos(x * h)]),
    [0, 0, Math.sin(z * h), Math.cos(z * h)],
  );
}
/** 在自己的座標裡再轉、再搬 */
export const moved = (s: Shape, p: P3, q: Frame['q'] = HERE.q, k = 1): Shape =>
  place({ p, q, s: k }, s);

const { abs, hypot, max, min, sqrt } = Math;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/* ---------- 基本形狀 ---------- */

export const ball = (at: P3, r: number): Shape => {
  const [a, b, c] = at;
  return {
    f: (x, y, z) => sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) - r,
    at,
    r,
  };
};
/** 橢圓球 */
export function egg(at: P3, [rx, ry, rz]: P3): Shape {
  const [a, b, c] = at;
  return {
    f: (x, y, z) => {
      const u = (x - a) / rx;
      const v = (y - b) / ry;
      const w = (z - c) / rz;
      const k0 = sqrt(u * u + v * v + w * w);
      const k1 = sqrt((u / rx) ** 2 + (v / ry) ** 2 + (w / rz) ** 2);
      return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
    },
    at,
    r: max(rx, ry, rz),
  };
}
/** 兩端圓頭、粗細不同的棒子 */
export function stick(a: P3, b: P3, ra: number, rb = ra): Shape {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = bx * bx + by * by + bz * bz;
  const at: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const len = sqrt(l2);
  if (len < 1e-6 || abs(ra - rb) >= len) return ra > rb ? ball(a, ra) : ball(b, rb);
  const rr = ra - rb;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  return {
    f: (x, y, z) => {
      const px = x - a[0];
      const py = y - a[1];
      const pz = z - a[2];
      const h = px * bx + py * by + pz * bz;
      const g = h - l2;
      const qx = px * l2 - bx * h;
      const qy = py * l2 - by * h;
      const qz = pz * l2 - bz * h;
      const x2 = qx * qx + qy * qy + qz * qz;
      const y2 = h * h * l2;
      const z2 = g * g * l2;
      const k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(g) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - rb;
      if (Math.sign(h) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - ra;
      return (sqrt(x2 * a2 * il2) + h * rr) * il2 - ra;
    },
    at,
    r: len / 2 + max(ra, rb),
  };
}
/** 圓角的方塊：half 是含圓角的一半 */
export function box(at: P3, half: P3, round = 0): Shape {
  const [a, b, c] = at;
  const [hx, hy, hz] = half.map((v) => max(0, v - round)) as unknown as P3;
  return {
    f: (x, y, z) => {
      const u = abs(x - a) - hx;
      const v = abs(y - b) - hy;
      const w = abs(z - c) - hz;
      const out = sqrt(max(u, 0) ** 2 + max(v, 0) ** 2 + max(w, 0) ** 2);
      return out + min(max(u, v, w), 0) - round;
    },
    at,
    r: hypot(...half),
  };
}
/** 直立的圓台：y 從 low 到 high，半徑從 ra 到 rb；sides 給了就是正多邊形 */
export function drum(
  [cx, low, cz]: P3,
  high: number,
  ra: number,
  rb = ra,
  { round = 0, sides = 0, turn = 0 } = {},
): Shape {
  const h = (high - low) / 2 - round;
  const mid = (high + low) / 2;
  const slope = (rb - ra) / (high - low);
  const fix = 1 / sqrt(1 + slope * slope);
  const step = sides ? (Math.PI * 2) / sides : 0;
  const base = (turn * Math.PI) / 180;
  return {
    f: (x, y, z) => {
      const u = x - cx;
      const w = z - cz;
      let d = sqrt(u * u + w * w);
      if (sides) {
        const a = Math.atan2(w, u) - base;
        const b = a - Math.round(a / step) * step;
        d *= Math.cos(b);
      }
      const v = y - mid;
      const r = (ra + rb) / 2 + slope * v - round;
      const e = (d - r) * fix;
      const g = abs(v) - h;
      return (e > 0 && g > 0 ? sqrt(e * e + g * g) : max(e, g)) - round;
    },
    at: [cx, mid, cz],
    r: hypot(high - low, 2 * max(ra, rb) * (sides ? 1.42 : 1)) / 2,
  };
}
/** 甜甜圈：平放在 xz 平面 */
export function ring([a, b, c]: P3, big: number, r: number, flat = 1): Shape {
  return {
    f: (x, y, z) => {
      const u = sqrt((x - a) ** 2 + (z - c) ** 2) - big;
      return (sqrt(u * u + ((y - b) / flat) ** 2) - r) * min(1, flat);
    },
    at: [a, b, c],
    r: big + r * max(1, flat),
  };
}

/* ---------- 由平面圖形做的 ---------- */

export type P2 = readonly [number, number];
/** 多邊形的距離（平面） */
export function polygon(points: readonly P2[]): (x: number, y: number) => number {
  const n = points.length;
  const px = Float64Array.from(points, (p) => p[0]);
  const py = Float64Array.from(points, (p) => p[1]);
  return (x, y) => {
    let d = Number.POSITIVE_INFINITY;
    let s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = px[i] as number;
      const ay = py[i] as number;
      const ex = (px[j] as number) - ax;
      const ey = (py[j] as number) - ay;
      const wx = x - ax;
      const wy = y - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1);
      const bx = wx - ex * t;
      const by = wy - ey * t;
      const l = bx * bx + by * by;
      if (l < d) d = l;
      const c1 = y >= ay;
      const c2 = y < (py[j] as number);
      const c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * sqrt(d);
  };
}
/**
 * 多邊形（xy 平面）往前後長出厚度。edge：離邊緣這麼遠以內慢慢變薄（刀刃）；
 * bow：往前鼓多少（盾牌，量在 x＝半寬的地方往後彎）。
 */
export function plate(
  points: readonly P2[],
  thick: number,
  { round = 0, edge = 0, thin = 0, bow = 0 } = {},
): Shape {
  const d2 = polygon(points);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)];
  const wide = max(abs(x0), abs(x1)) || 1;
  const safe = 1 / sqrt(1 + (edge ? ((thick - thin) / edge) ** 2 : 0) + (2 * bow) ** 2 / wide ** 2);
  return {
    f: (x, y, z) => {
      const e = d2(x, y) + round;
      const t = (edge ? thin + (thick - thin) * clamp(-e / edge, 0, 1) : thick) - round;
      const w = abs(z + bow * (x / wide) ** 2) - max(0, t);
      return (e > 0 && w > 0 ? sqrt(e * e + w * w) : max(e, w)) * safe - round * safe;
    },
    at: [(x0 + x1) / 2, (y0 + y1) / 2, -bow / 2],
    r: hypot(x1 - x0, y1 - y0) / 2 + thick + abs(bow),
  };
}

/** 一圈橫切面：高度、半寬、前緣、後緣（z）、左右偏移 */
export type Hoop = readonly [y: number, w: number, front: number, back: number, x?: number];
const catmull = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
/**
 * 橫切面由下往上接成的形狀。wave：表面的起伏（角度, 高度 0～1）→ 往外多少；
 * end：兩端的圓角。
 */
export function tube(
  hoops: readonly Hoop[],
  { end = 1, wave = null as ((a: number, t: number) => number) | null, steep = 1.15 } = {},
): Shape {
  const list = (
    (hoops[0] as Hoop)[0] < (hoops.at(-1) as Hoop)[0] ? hoops : [...hoops].reverse()
  ).map((h) => [h[0], h[1], h[2], h[3], h[4] ?? 0] as const);
  const low = (list[0] as Hoop)[0];
  const high = (list.at(-1) as Hoop)[0];
  /* 先切成很多層，算的時候只要查表 */
  const n = 48;
  const table = new Float64Array((n + 1) * 4);
  let far = 0;
  let mx = 0;
  let mz = 0;
  for (let i = 0; i <= n; i++) {
    const y = low + ((high - low) * i) / n;
    let k = 0;
    while (k < list.length - 2 && y > (list[k + 1] as Hoop)[0]) k++;
    const b = list[k] as Hoop;
    const c = list[k + 1] as Hoop;
    const a = list[k - 1] ?? b;
    const d = list[k + 2] ?? c;
    const t = clamp((y - b[0]) / (c[0] - b[0] || 1), 0, 1);
    const at = (j: 1 | 2 | 3 | 4) =>
      catmull(a[j] as number, b[j] as number, c[j] as number, d[j] as number, t);
    const [w, f, bk, x] = [at(1), at(2), at(3), at(4)];
    table.set([max(0.05, w), max(0.05, (f - bk) / 2), x, (f + bk) / 2], i * 4);
    mx += x / (n + 1);
    mz += (f + bk) / 2 / (n + 1);
  }
  const mid = (low + high) / 2;
  for (let i = 0; i <= n; i++) {
    const y = low + ((high - low) * i) / n;
    const [w, h, x, z] = table.subarray(i * 4, i * 4 + 4) as unknown as [
      number,
      number,
      number,
      number,
    ];
    far = max(far, hypot(y - mid, abs(x - mx) + w, abs(z - mz) + h));
  }
  const span = high - low;
  const safe = 1 / steep;
  return {
    f: (x, y, z) => {
      const v = clamp(((y - low) / span) * n, 0, n);
      const i = min(n - 1, v | 0) * 4;
      const t = v - i / 4;
      const w = (table[i] as number) * (1 - t) + (table[i + 4] as number) * t;
      const h = (table[i + 1] as number) * (1 - t) + (table[i + 5] as number) * t;
      const u = x - (table[i + 2] as number) * (1 - t) - (table[i + 6] as number) * t;
      const s = z - (table[i + 3] as number) * (1 - t) - (table[i + 7] as number) * t;
      const a = u / w;
      const b = s / h;
      const k0 = sqrt(a * a + b * b);
      const k1 = sqrt((a / w) ** 2 + (b / h) ** 2);
      let d = k1 < 1e-9 ? -min(w, h) : (k0 * (k0 - 1)) / k1;
      if (wave) d -= wave(Math.atan2(b, a), v / n);
      const e = abs(y - mid) - span / 2 + end;
      const g = d + end;
      return ((e > 0 && g > 0 ? sqrt(e * e + g * g) : max(e, g)) - end) * safe;
    },
    at: [mx, mid, mz],
    r: far + (wave ? 3 : 0) + 0.5,
  };
}
/** 一串粗細不同的棒子（尾巴、辮子、藤蔓）：點與半徑 */
export function chain(points: readonly P3[], radii: readonly number[]): Shape {
  const parts = points
    .slice(1)
    .map((p, i) => stick(points[i] as P3, p, radii[i] as number, radii[i + 1] as number));
  return union(parts);
}
/** 直接合在一起（不融邊） */
export function union(list: readonly Shape[], k = 0): Shape {
  const n = list.length;
  const at = [0, 1, 2].map(
    (i) =>
      (min(...list.map((s) => (s.at[i] as number) - s.r)) +
        max(...list.map((s) => (s.at[i] as number) + s.r))) /
      2,
  ) as unknown as P3;
  const r = max(...list.map((s) => hypot(s.at[0] - at[0], s.at[1] - at[1], s.at[2] - at[2]) + s.r));
  return {
    f: (x, y, z) => {
      let d = Number.POSITIVE_INFINITY;
      for (let i = 0; i < n; i++) {
        const s = list[i] as Shape;
        const e = s.f(x, y, z);
        d = k ? blend(d, e, k) : e < d ? e : d;
      }
      return d;
    },
    at,
    r: r + k,
  };
}
/** 只留兩個都在的地方 */
export const both = (a: Shape, b: Shape): Shape => ({
  f: (x, y, z) => max(a.f(x, y, z), b.f(x, y, z)),
  at: a.r < b.r ? a.at : b.at,
  r: min(a.r, b.r),
});
/** a 挖掉 b；k：邊緣磨圓多少 */
export const minus = (a: Shape, b: Shape, k = 0): Shape => ({
  f: (x, y, z) => (k ? -blend(-a.f(x, y, z), b.f(x, y, z), k) : max(a.f(x, y, z), -b.f(x, y, z))),
  at: a.at,
  r: a.r,
});
/** 胖一圈（負的是瘦一圈） */
export const grown = (s: Shape, by: number): Shape => ({
  f: (x, y, z) => s.f(x, y, z) - by,
  at: s.at,
  r: s.r + max(0, by),
});
/** 只留殼：表面往裡 thick 厚 */
export const shell = (s: Shape, thick: number): Shape => ({
  f: (x, y, z) => {
    const d = s.f(x, y, z);
    return max(d, -d - thick);
  },
  at: s.at,
  r: s.r,
});
/** 左右相反 */
export const mirrored = (s: Shape): Shape => ({
  f: (x, y, z) => s.f(-x, y, z),
  at: [-s.at[0], s.at[1], s.at[2]],
  r: s.r,
});
/** 半空間：n 的反方向那一邊 */
export function half(n: P3, d: number): Field {
  const l = hypot(...n);
  const [a, b, c] = [n[0] / l, n[1] / l, n[2] / l];
  return (x, y, z) => a * x + b * y + c * z - d;
}
/** 切掉：只留 f 是負的地方 */
export const clip = (s: Shape, f: Field): Shape => ({
  f: (x, y, z) => max(s.f(x, y, z), f(x, y, z)),
  at: s.at,
  r: s.r,
});
/** 圓滑的最小值 */
export function blend(a: number, b: number, k: number): number {
  const h = k - abs(a - b);
  return h > 0 ? min(a, b) - (h * h) / (4 * k) : min(a, b);
}
