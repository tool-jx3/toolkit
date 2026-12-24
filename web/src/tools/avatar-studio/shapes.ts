/** 小零件的形狀：圓片、管子、蝴蝶結，還有把做好的東西搬到定位。 */
import {
  Builder,
  type Geo,
  hem,
  mergeGeos,
  mirrorGeo,
  outside,
  sheet,
  warp,
  withNormals,
} from './mesh';

export type V3 = [number, number, number];
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** 圓片（釦子、寶石）：朝 dir 鼓起來 */
export function disc(c: V3, dir: V3, r: number, high: number, n = 14): Geo {
  const l = Math.hypot(...dir) || 1;
  const d: V3 = [dir[0] / l, dir[1] / l, dir[2] / l];
  const up: V3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const a: V3 = [
    up[1] * d[2] - up[2] * d[1],
    up[2] * d[0] - up[0] * d[2],
    up[0] * d[1] - up[1] * d[0],
  ];
  const al = Math.hypot(...a) || 1;
  a[0] /= al;
  a[1] /= al;
  a[2] /= al;
  const b: V3 = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  return outside(
    sheet(
      3,
      n,
      (v, u) => {
        const t = u * Math.PI * 2;
        const [rr, h] = (
          [
            [r, -0.15],
            [r, high * 0.6],
            [r * 0.7, high],
            [0.001, high * 1.05],
          ] as const
        )[Math.round(v * 3)] as [number, number];
        return [0, 1, 2].map(
          (i) =>
            (c[i] as number) +
            (a[i] as number) * Math.cos(t) * rr +
            (b[i] as number) * Math.sin(t) * rr +
            (d[i] as number) * h,
        ) as V3;
      },
      { closed: true },
    ),
  );
}
/** 一條會變粗細的管子（尾巴、角、繩子）：rx 是寬、ry 是厚 */
export function pipe(
  points: readonly V3[],
  radius: (t: number) => readonly [number, number],
  { n = 24, around = 12, up = [0, 1, 0.01] as V3 } = {},
): Geo {
  const at = (t: number): V3 => {
    const m = points.length - 1;
    const s = clamp(t, 0, 1) * m;
    const i = Math.min(m - 1, Math.floor(s));
    const f = s - i;
    const [a, b, c, d] = [
      points[Math.max(0, i - 1)],
      points[i],
      points[i + 1],
      points[Math.min(m, i + 2)],
    ] as [V3, V3, V3, V3];
    return [0, 1, 2].map((k) => {
      const [p, q, r, u] = [a[k], b[k], c[k], d[k]] as [number, number, number, number];
      return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - u + f * (3 * (q - r) + u - p)));
    }) as V3;
  };
  const crossed = (a: V3, b: V3): V3 => {
    const v: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  let side: V3 | null = null;
  const frames = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const [p, q] = [at(Math.max(0, t - 0.01)), at(Math.min(1, t + 0.01))];
    const d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const s: V3 = side ? crossed(crossed(d, side), d) : crossed(d, up);
    side = s;
    return { c: at(t), s, o: crossed(s, d) };
  });
  return outside(
    sheet(
      n,
      around,
      (v, u) => {
        const { c, s, o } = frames[Math.round(v * n)] as { c: V3; s: V3; o: V3 };
        const [rx, ry] = radius(v);
        const a = u * Math.PI * 2;
        return [0, 1, 2].map(
          (k) =>
            (c[k] as number) +
            (s[k] as number) * Math.cos(a) * rx +
            (o[k] as number) * Math.sin(a) * ry,
        ) as V3;
      },
      { closed: true },
    ),
  );
}
/** 蝴蝶結：中心在原點、朝 +z；做好再搬 */
export function bowGeo(size: number, tail = 1, droop = 0.2): { loops: Geo; knot: Geo } {
  const loop = sheet(20, 14, (v, u) => {
    /* 一圈布：從中心出去、繞回來；中間束起來，外面張開成圓角 */
    const a = v * Math.PI * 2;
    const far = (1 - Math.cos(a)) / 2;
    const e = (u - 0.5) * 2;
    const high = 0.17 + 0.5 * Math.sin(far * 1.9) ** 0.85;
    const x = far * (1.16 - 0.2 * e ** 4) - 0.1 * far * e * e;
    const crease = 0.05 * Math.sin(e * 7) * (1 - far);
    return [
      x * size + 0.02,
      (e * high - x * droop) * size,
      (Math.sin(a) * (0.27 - 0.08 * e * e) + 0.12 + crease) * size,
    ];
  });
  const strip = sheet(10, 6, (v, u) => {
    const e = (u - 0.5) * 2;
    const w = 0.11 + 0.17 * v;
    const notch = v > 0.99 ? (1 - Math.abs(e)) * 0.2 : 0;
    return [
      (0.06 + v * 0.46 + e * w) * size,
      (-0.06 - v * 1.3 + e * 0.1 * v + notch) * size,
      (0.08 + Math.sin(v * 5) * 0.06 + 0.03 * Math.sin(e * 5)) * size,
    ];
  });
  const b = new Builder();
  for (const g of tail > 0 ? [loop, warp(strip, (x, y, z) => [x, y * tail, z])] : [loop]) {
    b.add(g);
    b.add(mirrorGeo(g));
  }
  const knot = disc([0, 0, size * 0.02], [0, 0, 1], size * 0.2, size * 0.34, 12);
  return { loops: withNormals(b.done()), knot };
}
/** 搬到 p，朝著 dir（水平）轉，放大 */
export function put(g: Geo, p: V3, yaw = 0, pitch = 0, k = 1): Geo {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const turn = (x: number, y: number, z: number): V3 => {
    const [y1, z1] = [y * cp - z * sp, y * sp + z * cp];
    return [x * cy + z1 * sy, y1, -x * sy + z1 * cy];
  };
  const n = g.normal.slice();
  for (let i = 0; i < n.length; i += 3)
    n.set(turn(n[i] as number, n[i + 1] as number, n[i + 2] as number), i);
  return {
    ...warp(g, (x, y, z) => {
      const v = turn(x * k, y * k, z * k);
      return [v[0] + p[0], v[1] + p[1], v[2] + p[2]];
    }),
    normal: n,
  };
}

export { Builder, hem, mergeGeos, sheet };
