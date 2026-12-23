/** 十種風格：底、線、字、配色與外框。全部是本站自己畫的 */
import {
  type Gradient,
  PICTURE_FONT,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Shape,
} from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  line,
  linear,
  num,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  star,
} from '@/core/vector/kit';
import type { LookId } from './model';

export interface Look {
  /** 圖案之間的底色（算對比、畫空的格子用） */
  base: string;
  ink: string;
  muted: string;
  grid: string;
  palette: readonly string[];
  /** 警戒線、標記 */
  alert: string;
  family: string;
  center?: boolean;
  /** 左右、上、下留多少（單位是短邊的 1/720） */
  pad: readonly [side: number, top: number, bottom: number];
  back: (w: number, h: number, u: number) => Shape[];
}
const full = (w: number, h: number, fill: string | Gradient): Shape => rect(0, 0, w, h, { fill });
const vignette = (w: number, h: number, color: string, power: number): Shape =>
  full(
    w,
    h,
    radial(
      w / 2,
      h / 2,
      Math.hypot(w, h) / 2,
      [0, alpha(color, 0)],
      [0.55, alpha(color, 0)],
      [1, alpha(color, power)],
    ),
  );
const lattice = (w: number, h: number, step: number): string => {
  let d = '';
  for (let x = step; x < w; x += step) d += `M${num(x)} 0V${h}`;
  for (let y = step; y < h; y += step) d += `M0 ${num(y)}H${w}`;
  return d;
};

export const LOOK: Record<LookId, Look> = {
  news: {
    base: '#0f1d3a',
    ink: '#ffffff',
    muted: '#a9b8d6',
    grid: '#33476f',
    palette: [
      '#4ea1ff',
      '#ffc53d',
      '#ff6b6b',
      '#4fd6b0',
      '#c08bff',
      '#ff9a4d',
      '#8fd14f',
      '#ff8ac4',
    ],
    alert: '#ff5252',
    family: PICTURE_FONT,
    pad: [56, 44, 62],
    back: (w, h, u) => [
      full(w, h, linear(0, 0, 0, h, [0, '#142649'], [1, '#0a1329'])),
      path(`M${num(w * 0.58)} 0H${w}V${num(h * 0.62)}Z`, { fill: '#ffffff', opacity: 0.03 }),
      path(`M${num(w * 0.76)} 0H${w}V${num(h * 0.38)}Z`, { fill: '#ffffff', opacity: 0.03 }),
      rect(0, h - 48 * u, w, 48 * u, { fill: '#081022' }),
      rect(0, h - 50 * u, w, 2 * u, { fill: '#d92b3a' }),
      rect(56 * u, 44 * u, 8 * u, 74 * u, { fill: '#d92b3a' }),
    ],
  },
  paper: {
    base: '#f4f0e6',
    ink: '#1b1a18',
    muted: '#5e5a51',
    grid: '#c4bdab',
    palette: [
      '#24221f',
      '#9b2f26',
      '#7d766a',
      '#2f4c66',
      '#b98b3c',
      '#55704f',
      '#8c5a72',
      '#a39b8c',
    ],
    alert: '#9b2f26',
    family: PICTURE_SERIF,
    center: true,
    pad: [54, 50, 58],
    back: (w, h, u) => [
      full(w, h, '#f4f0e6'),
      ...paperGrain(w, h, 'chart', { amount: 0.8 }),
      rect(24 * u, 24 * u, w - 48 * u, 5 * u, { fill: '#1b1a18' }),
      line(24 * u, 34 * u, w - 24 * u, 34 * u, { stroke: '#1b1a18', width: 1.4 * u }),
      line(24 * u, h - 30 * u, w - 24 * u, h - 30 * u, { stroke: '#1b1a18', width: 1.4 * u }),
    ],
  },
  parchment: {
    base: '#ecdcb4',
    ink: '#3b2413',
    muted: '#76562f',
    grid: '#c9b17c',
    palette: [
      '#8a3324',
      '#3f5f4a',
      '#b5802a',
      '#3c4f78',
      '#7a4a6b',
      '#6d5b2e',
      '#a85a32',
      '#5a7d86',
    ],
    alert: '#a3231c',
    family: PICTURE_SERIF,
    center: true,
    pad: [68, 62, 72],
    back: (w, h, u) => {
      const a = 22 * u;
      const b = 32 * u;
      const corner = (x: number, y: number) =>
        path(polygon(star(x, y, 11 * u, 4, 0.45, -90)), { fill: '#7b5426' });
      return [
        full(w, h, '#ecdcb4'),
        vignette(w, h, '#7c5522', 0.55),
        ...paperGrain(w, h, 'chart-old', { color: '#6b4319', amount: 1.3 }),
        rect(a, a, w - a * 2, h - a * 2, { stroke: '#7b5426', width: 3 * u }),
        rect(b, b, w - b * 2, h - b * 2, { stroke: '#7b5426', width: 1.2 * u }),
        ...[a, w - a].flatMap((x) => [a, h - a].map((y) => corner(x, y))),
      ];
    },
  },
  terminal: {
    base: '#06140d',
    ink: '#a8ffc4',
    muted: '#4fae76',
    grid: '#174a2e',
    palette: [
      '#43f58d',
      '#f2e75c',
      '#5ad8ff',
      '#ff8f5a',
      '#b6ffcf',
      '#c79bff',
      '#1fae5e',
      '#ff6f91',
    ],
    alert: '#ff6b52',
    family: PICTURE_MONO,
    pad: [58, 48, 60],
    back: (w, h, u) => {
      let scan = '';
      for (let y = 0; y < h; y += 4 * u) scan += `M0 ${num(y)}H${w}`;
      const [m, k] = [22 * u, 34 * u];
      return [
        full(w, h, radial(w / 2, h / 2, Math.hypot(w, h) / 2, [0, '#0a2216'], [1, '#030a06'])),
        path(scan, { stroke: '#000000', width: 1.4 * u, opacity: 0.28 }),
        path(
          `M${m} ${m + k}V${m}H${m + k}M${w - m - k} ${m}H${w - m}V${m + k}M${w - m} ${h - m - k}V${h - m}H${w - m - k}M${m + k} ${h - m}H${m}V${h - m - k}`,
          { stroke: '#43f58d', width: 2.4 * u, opacity: 0.8 },
        ),
      ];
    },
  },
  neon: {
    base: '#0d0820',
    ink: '#fdf3ff',
    muted: '#a894d6',
    grid: '#33245e',
    palette: [
      '#ff4fd8',
      '#33e6ff',
      '#ffe14f',
      '#8b6bff',
      '#4dffa6',
      '#ff7a4f',
      '#5a8cff',
      '#ff9ff0',
    ],
    alert: '#ff3d6e',
    family: PICTURE_FONT,
    pad: [56, 46, 56],
    back: (w, h, u) => [
      full(w, h, linear(0, 0, w, h, [0, '#170b38'], [0.5, '#0b0620'], [1, '#1d0a33'])),
      full(
        w,
        h,
        radial(w * 0.12, h * 0.05, w * 0.5, [0, alpha('#ff4fd8', 0.2)], [1, alpha('#ff4fd8', 0)]),
      ),
      full(
        w,
        h,
        radial(w * 0.92, h, w * 0.5, [0, alpha('#33e6ff', 0.16)], [1, alpha('#33e6ff', 0)]),
      ),
      path(lattice(w, h, 40 * u), { stroke: '#6f4fd0', width: 1, opacity: 0.12 }),
    ],
  },
  slide: {
    base: '#ffffff',
    ink: '#1d2939',
    muted: '#5b6b80',
    grid: '#dde3eb',
    palette: [
      '#2f6fed',
      '#12a594',
      '#f5a524',
      '#e5484d',
      '#8e4ec6',
      '#0091c2',
      '#7a8699',
      '#d6409f',
    ],
    alert: '#d92d20',
    family: PICTURE_FONT,
    pad: [58, 52, 56],
    back: (w, h, u) => [
      full(w, h, '#ffffff'),
      rect(0, 0, w, 10 * u, { fill: '#2f6fed' }),
      rect(0, h - 40 * u, w, 40 * u, { fill: '#f3f6fa' }),
    ],
  },
  blood: {
    base: '#1a0709',
    ink: '#f8e6df',
    muted: '#c0928a',
    grid: '#4a1d20',
    palette: [
      '#e23b46',
      '#f0b38a',
      '#9db4c4',
      '#d9b23a',
      '#b0567f',
      '#ef7a5e',
      '#8f9a7a',
      '#e6d2c3',
    ],
    alert: '#ff3a3a',
    family: PICTURE_SERIF,
    pad: [56, 48, 58],
    back: (w, h, u) => {
      const r = createRandom('chart-blood');
      let drip = `M0 0H${w}V${num(10 * u)}`;
      for (let x = w; x > 0; ) {
        const s = r.range(18, 58) * u;
        const y = (r.range(0, 1) < 0.3 ? r.range(16, 32) : r.range(6, 13)) * u;
        const q = Math.max(0, x - s);
        drip += `C${num(x - s * 0.3)} ${num(8 * u)} ${num(x - s * 0.2)} ${num(y)} ${num(x - s * 0.5)} ${num(y)}S${num(x - s * 0.7)} ${num(8 * u)} ${num(q)} ${num(8 * u)}`;
        x = q;
      }
      return [
        full(w, h, linear(0, 0, 0, h, [0, '#26090d'], [1, '#100405'])),
        vignette(w, h, '#000000', 0.7),
        path(`${drip}Z`, { fill: '#8d0f1b' }),
      ];
    },
  },
  occult: {
    base: '#17122e',
    ink: '#f6ecd0',
    muted: '#b3a4d0',
    grid: '#3a3160',
    palette: [
      '#e0b84f',
      '#8f7bea',
      '#5fc4b8',
      '#e07a8b',
      '#c9d3f2',
      '#b5678f',
      '#7fa35a',
      '#e09a5a',
    ],
    alert: '#ff7a7a',
    family: PICTURE_SERIF,
    center: true,
    pad: [64, 58, 66],
    back: (w, h, u) => {
      const r = createRandom('chart-stars');
      const [cx, cy, R] = [w / 2, h * 0.56, Math.min(w, h) * 0.46];
      return [
        full(w, h, radial(w / 2, h / 2, Math.hypot(w, h) / 2, [0, '#241b49'], [1, '#0e0a20'])),
        ...Array.from({ length: 90 }, () =>
          circle(r.range(0, w), r.range(0, h), r.range(0.5, 1.8) * u, {
            fill: '#fff5d6',
            opacity: r.range(0.15, 0.6),
          }),
        ),
        circle(cx, cy, R, { stroke: '#e0b84f', width: 1.2 * u, opacity: 0.16 }),
        circle(cx, cy, R * 0.93, { stroke: '#e0b84f', width: 1.2 * u, opacity: 0.12 }),
        path(polygon(star(cx, cy, R * 0.93, 7, undefined, -90).map((_, i, a) => a[(i * 3) % 7]!)), {
          stroke: '#e0b84f',
          width: 1.2 * u,
          opacity: 0.12,
        }),
        rect(24 * u, 24 * u, w - 48 * u, h - 48 * u, {
          stroke: '#e0b84f',
          width: 1.6 * u,
          radius: 14 * u,
        }),
      ];
    },
  },
  chalk: {
    base: '#26403a',
    ink: '#f7f7ef',
    muted: '#b9cbbf',
    grid: '#48635b',
    palette: [
      '#ffe27a',
      '#ff9f9a',
      '#8fd6ff',
      '#b5ec9c',
      '#f5b6ec',
      '#ffc184',
      '#d8d4ff',
      '#ffffff',
    ],
    alert: '#ff8f86',
    family: PICTURE_FONT,
    pad: [64, 56, 66],
    back: (w, h, u) => {
      const r = createRandom('chart-chalk');
      return [
        full(w, h, '#7a5532'),
        rect(4 * u, 4 * u, w - 8 * u, h - 8 * u, { stroke: '#a57a4c', width: 3 * u }),
        rect(18 * u, 18 * u, w - 36 * u, h - 36 * u, { fill: '#26403a' }),
        ...Array.from({ length: 9 }, () => {
          const x = r.range(60 * u, w * 0.8);
          const y = r.range(60 * u, h - 90 * u);
          return path(
            `M${num(x)} ${num(y)}q${num(r.range(60, 160) * u)} ${num(r.range(-30, 30) * u)} ${num(r.range(150, 300) * u)} ${num(r.range(-20, 20) * u)}`,
            { stroke: '#ffffff', width: r.range(18, 44) * u, cap: 'round', opacity: 0.022 },
          );
        }),
        rect(18 * u, 18 * u, w - 36 * u, h - 36 * u, { stroke: '#182a26', width: 3 * u }),
      ];
    },
  },
  blueprint: {
    base: '#15417a',
    ink: '#ffffff',
    muted: '#b9d3f2',
    grid: '#3c6aa6',
    palette: [
      '#ffffff',
      '#8fd0ff',
      '#ffd76a',
      '#ff9e80',
      '#a8f0c6',
      '#d3c2ff',
      '#6db2ff',
      '#ffc0d9',
    ],
    alert: '#ffd76a',
    family: PICTURE_MONO,
    pad: [58, 48, 60],
    back: (w, h, u) => [
      full(w, h, '#15417a'),
      path(lattice(w, h, 16 * u), { stroke: '#ffffff', width: 1, opacity: 0.045 }),
      path(lattice(w, h, 80 * u), { stroke: '#ffffff', width: 1, opacity: 0.09 }),
      rect(20 * u, 20 * u, w - 40 * u, h - 40 * u, {
        stroke: '#ffffff',
        width: 1.6 * u,
        opacity: 0.75,
      }),
    ],
  },
};
