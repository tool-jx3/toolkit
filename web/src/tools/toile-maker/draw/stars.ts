/** 金屬的星星、月亮、珠子：每一面朝不同方向，亮暗不同 */
import { METALS, type MetalId, type StarShape } from '../model';
import { type Ctx, clamp, lerp, rgb, rgba } from './base';

const TAU = Math.PI * 2;
type Ramp = readonly string[];
const rampOf = (m: MetalId): Ramp => METALS[m].slice(1);
/** 0 暗 ～ 1 亮 */
export function shade(ramp: Ramp, v: number): string {
  const t = clamp(v) * (ramp.length - 1);
  const i = Math.min(ramp.length - 2, Math.floor(t));
  const a = rgb(ramp[i]!);
  const b = rgb(ramp[i + 1]!);
  const f = t - i;
  return `rgb(${a.map((c, q) => Math.round(lerp(c, b[q]!, f))).join(',')})`;
}
const LIGHT = -2.2;

/** 一根一根的尖角：[方向, 長度]，中間的凹處離中心 inner */
function facets(
  ctx: Ctx,
  ramp: Ramp,
  tips: readonly (readonly [number, number])[],
  inner: number,
): void {
  const n = tips.length;
  const valley = tips.map(([a], i) => {
    const b = tips[(i + 1) % n]![0] + (i === n - 1 ? TAU : 0);
    return (a + b) / 2;
  });
  for (let i = 0; i < n; i++) {
    const [a, len] = tips[i]!;
    const tx = Math.cos(a) * len;
    const ty = Math.sin(a) * len;
    for (const side of [-1, 1]) {
      const v = side < 0 ? valley[(i - 1 + n) % n]! : valley[i]!;
      const vx = Math.cos(v) * inner;
      const vy = Math.sin(v) * inner;
      const face = a + side * 1.15;
      const lit = 0.5 + Math.cos(face - LIGHT) * 0.46;
      const g = ctx.createLinearGradient(0, 0, tx, ty);
      g.addColorStop(0, shade(ramp, lit * 0.86 + 0.1));
      g.addColorStop(0.45, shade(ramp, lit));
      g.addColorStop(1, shade(ramp, lit * 0.6 + 0.3));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tx, ty);
      ctx.lineTo(vx, vy);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      /* 蓋住兩面之間的細縫 */
      ctx.lineWidth = 0.35;
      ctx.strokeStyle = g;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tx * 0.96, ty * 0.96);
    ctx.lineWidth = Math.max(0.3, inner * 0.09);
    ctx.strokeStyle = rgba(ramp[4]!, 0.7);
    ctx.stroke();
  }
}
const even = (n: number, len: (i: number) => number, turn = -Math.PI / 2) =>
  Array.from({ length: n }, (_, i) => [turn + (i / n) * TAU, len(i)] as const);

function glint(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, 0.95));
  g.addColorStop(0.3, rgba(color, 0.4));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function ball(ctx: Ctx, ramp: Ramp, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.05, x, y, r);
  g.addColorStop(0, ramp[4]!);
  g.addColorStop(0.28, ramp[3]!);
  g.addColorStop(0.6, ramp[2]!);
  g.addColorStop(0.88, ramp[1]!);
  g.addColorStop(1, shade(ramp, 0.42));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = g;
  ctx.fill();
}
/** 斜斜的金屬漸層 */
function sheen(ctx: Ctx, ramp: Ramp, r: number, slant = 0.7): CanvasGradient {
  const g = ctx.createLinearGradient(-r * slant, -r, r * slant, r);
  for (const [t, v] of [
    [0, 0.85],
    [0.25, 1],
    [0.45, 0.6],
    [0.62, 0.42],
    [0.78, 0.72],
    [1, 0.2],
  ] as const)
    g.addColorStop(t, shade(ramp, v));
  return g;
}
/** 有斜邊的外形：外圈亮暗、裡面平的 */
function bevel(ctx: Ctx, ramp: Ramp, r: number, path: () => void): void {
  ctx.beginPath();
  path();
  ctx.fillStyle = sheen(ctx, ramp, r);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const [o, v, w] of [
    [-1, 1, 0.16],
    [1, 0.12, 0.2],
  ] as const) {
    ctx.save();
    ctx.translate(-o * r * 0.05, -o * r * 0.06);
    ctx.beginPath();
    path();
    ctx.lineWidth = r * w;
    ctx.strokeStyle = shade(ramp, v);
    ctx.globalAlpha = 0.55;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
export const moonPath = (ctx: Ctx, r: number): void => {
  ctx.arc(0, 0, r, 0.62, TAU - 0.62);
  const x = Math.cos(0.62) * r;
  const y = Math.sin(0.62) * r;
  const cx = r * 0.52;
  const q = Math.hypot(x - cx, y);
  const a = Math.atan2(y, x - cx);
  ctx.arc(cx, 0, q, -a, a, true);
  ctx.closePath();
};
const heartPath = (ctx: Ctx, r: number): void => {
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.85, -r * 1.15, 0, -r * 0.42);
  ctx.bezierCurveTo(r * 0.85, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.9);
  ctx.closePath();
};
const dropPath = (ctx: Ctx, r: number): void => {
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r * 0.2, -r * 0.35, r * 0.62, 0, r * 0.62, r * 0.38);
  ctx.arc(0, r * 0.38, r * 0.62, 0, Math.PI);
  ctx.bezierCurveTo(-r * 0.62, 0, -r * 0.2, -r * 0.35, 0, -r);
  ctx.closePath();
};

/** 畫在原點，r＝中心到最長的尖角 */
export function drawStar(ctx: Ctx, shape: StarShape, r: number, metal: MetalId): void {
  const ramp = rampOf(metal);
  ctx.lineJoin = 'round';
  if (shape === 'eight') {
    /* 後面四根短的、前面四根長的 */
    facets(
      ctx,
      ramp,
      even(4, () => r * 0.62, -Math.PI / 4),
      r * 0.15,
    );
    facets(
      ctx,
      ramp,
      even(4, (i) => r * (i % 2 ? 0.88 : 1)),
      r * 0.17,
    );
    ball(ctx, ramp, 0, 0, r * 0.075);
  } else if (shape === 'four')
    facets(
      ctx,
      ramp,
      even(4, (i) => r * (i % 2 ? 0.72 : 1)),
      r * 0.2,
    );
  else if (shape === 'needle') {
    facets(
      ctx,
      ramp,
      even(4, () => r * 0.34, -Math.PI / 4),
      r * 0.05,
    );
    facets(
      ctx,
      ramp,
      even(4, (i) => r * (i % 2 ? 0.6 : 1)),
      r * 0.055,
    );
    glint(ctx, 0, 0, r * 0.2, ramp[4]!);
  } else if (shape === 'six')
    facets(
      ctx,
      ramp,
      even(6, () => r),
      r * 0.5,
    );
  else if (shape === 'five')
    facets(
      ctx,
      ramp,
      even(5, () => r),
      r * 0.42,
    );
  else if (shape === 'burst') {
    facets(
      ctx,
      ramp,
      even(16, (i) => r * [1, 0.5, 0.72, 0.5][i % 4]!),
      r * 0.17,
    );
    ball(ctx, ramp, 0, 0, r * 0.12);
  } else if (shape === 'sun') {
    facets(
      ctx,
      ramp,
      even(16, (i) => r * (i % 2 ? 0.72 : 1)),
      r * 0.5,
    );
    ball(ctx, ramp, 0, 0, r * 0.46);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.37, 0, TAU);
    ctx.lineWidth = r * 0.03;
    ctx.strokeStyle = rgba(ramp[1]!, 0.7);
    ctx.stroke();
  } else if (shape === 'moon') bevel(ctx, ramp, r, () => moonPath(ctx, r));
  else if (shape === 'heart') bevel(ctx, ramp, r, () => heartPath(ctx, r));
  else if (shape === 'drop') {
    ctx.beginPath();
    dropPath(ctx, r);
    const g = ctx.createRadialGradient(-r * 0.2, r * 0.18, r * 0.04, 0, r * 0.25, r * 0.95);
    g.addColorStop(0, ramp[4]!);
    g.addColorStop(0.25, ramp[3]!);
    g.addColorStop(0.55, ramp[2]!);
    g.addColorStop(1, ramp[1]!);
    ctx.fillStyle = g;
    ctx.fill();
  } else if (shape === 'bead') ball(ctx, ramp, 0, 0, r);
  else {
    /* 寶石：中間平的，外圈八個面 */
    const out = [0, 1, 2, 3].map((i) => [0, -1, 0.68, 0, 0, 1, -0.68, 0].slice(i * 2, i * 2 + 2));
    const q = 0.46;
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = out[i] as [number, number];
      const [bx, by] = out[(i + 1) % 4] as [number, number];
      const face = Math.atan2(ay + by, ax + bx);
      ctx.beginPath();
      ctx.moveTo(ax * r, ay * r);
      ctx.lineTo(bx * r, by * r);
      ctx.lineTo(bx * r * q, by * r * q);
      ctx.lineTo(ax * r * q, ay * r * q);
      ctx.closePath();
      ctx.fillStyle = shade(ramp, 0.5 + Math.cos(face - LIGHT) * 0.42);
      ctx.fill();
    }
    ctx.beginPath();
    for (const [x, y] of out as [number, number][]) ctx.lineTo(x * r * q, y * r * q);
    ctx.closePath();
    ctx.fillStyle = sheen(ctx, ramp, r * q);
    ctx.fill();
  }
}
/** 一點一點的細鍊 */
export function chain(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  metal: MetalId,
): void {
  const ramp = rampOf(metal);
  const len = Math.hypot(x1 - x0, y1 - y0);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = size * 0.34;
  ctx.strokeStyle = rgba(ramp[2]!, 0.8);
  ctx.stroke();
  const n = Math.max(1, Math.round(len / (size * 2.6)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    ball(ctx, ramp, lerp(x0, x1, t), lerp(y0, y1, t), size * (i % 6 === 3 ? 0.95 : 0.55));
  }
}
/** 線與色塊的顏色 */
export const metalFill = (ctx: Ctx, metal: MetalId, h: number): CanvasGradient =>
  sheen(ctx, rampOf(metal), h);
/** 字的顏色：只有上下的變化，字再長兩頭也一樣亮 */
export const textFill = (ctx: Ctx, metal: MetalId, h: number): CanvasGradient =>
  sheen(ctx, rampOf(metal), h, 0);
