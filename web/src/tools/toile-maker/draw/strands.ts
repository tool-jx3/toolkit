/** 藤蔓：葉藤、渦卷莨苕、荊棘、緞帶、珠鍊，都用刻線的畫法 */
import { createRandom, type Random } from '@/core/vector/kit';
import type { Pt, Strand } from '../layout';
import type { Ctx } from './base';

const TAU = Math.PI * 2;
interface At {
  x: number;
  y: number;
  /** 前進的方向 */
  a: number;
}
/** 沿著折線等距取點 */
function walk(
  points: readonly Pt[],
  every: number,
): { at: (s: number) => At; length: number; n: number } {
  const sum = [0];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    sum.push(sum[i - 1]! + Math.hypot(x1 - x0, y1 - y0));
  }
  const length = sum.at(-1)!;
  const at = (s: number): At => {
    const v = Math.min(length - 1e-6, Math.max(0, s));
    let lo = 0;
    let hi = sum.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (sum[m]! <= v) lo = m;
      else hi = m;
    }
    const [x0, y0] = points[lo]!;
    const [x1, y1] = points[hi]!;
    const t = (v - sum[lo]!) / Math.max(1e-6, sum[hi]! - sum[lo]!);
    return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a: Math.atan2(y1 - y0, x1 - x0) };
  };
  return { at, length, n: Math.max(2, Math.round(length / every)) };
}
/** 挖空（露出底色）再畫線：後面的線會被遮住 */
function solid(ctx: Ctx, path: () => void, width = 1.2): void {
  ctx.beginPath();
  path();
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill();
  ctx.restore();
  if (width) {
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
/** 空心的莖 */
function stem(ctx: Ctx, points: readonly Pt[], w: number): void {
  const go = () => {
    ctx.beginPath();
    for (const [i, [x, y]] of points.entries()) i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  };
  go();
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  go();
  ctx.lineWidth = w * 0.4;
  ctx.stroke();
  ctx.restore();
}
/** 一片葉子：半邊刻線。lobes＞0 是有缺口的 */
export function leaf(ctx: Ctx, x: number, y: number, a: number, len: number, lobes = 0): void {
  const w = len * 0.36;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  solid(ctx, () => {
    ctx.moveTo(0, 0);
    if (!lobes) {
      ctx.bezierCurveTo(len * 0.25, -w, len * 0.68, -w * 0.9, len, 0);
      ctx.bezierCurveTo(len * 0.68, w * 0.9, len * 0.25, w, 0, 0);
      return;
    }
    const side = (s: number) => {
      for (let i = 0; i < lobes; i++) {
        const t = s < 0 ? i / lobes : 1 - i / lobes;
        const t2 = s < 0 ? (i + 1) / lobes : 1 - (i + 1) / lobes;
        const m = (t + t2) / 2;
        const out = Math.sin(Math.PI * Math.min(0.92, m * 0.8 + 0.14)) * w * 1.25;
        const base = i === lobes - 1 ? 0 : out * 0.45;
        ctx.quadraticCurveTo(
          (m + 0.06) * len,
          s * out * 1.35,
          t2 * len,
          s * (s < 0 || i < lobes - 1 ? base : 0),
        );
      }
    };
    side(-1);
    ctx.lineTo(len, 0);
    side(1);
  });
  /* 中間的脈與半邊的刻線 */
  ctx.beginPath();
  ctx.moveTo(-len * 0.06, 0);
  ctx.lineTo(len * 0.92, 0);
  const n = Math.max(4, Math.round(len / 3.6));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const o = Math.sin(Math.PI * Math.min(0.96, t * 0.9 + 0.08)) * w * 0.68;
    ctx.moveTo(t * len * 0.96, 0);
    ctx.lineTo(t * len * 0.96 + o * 0.55, o);
    if (i % 2 === 0) {
      ctx.moveTo(t * len * 0.96, 0);
      ctx.lineTo(t * len * 0.96 + o * 0.35, -o * 0.6);
    }
  }
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.restore();
}
/** 五瓣的小花 */
export function blossom(ctx: Ctx, x: number, y: number, r: number, turn: number): void {
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * TAU;
    const px = x + Math.cos(a) * r * 0.55;
    const py = y + Math.sin(a) * r * 0.55;
    solid(ctx, () => ctx.ellipse(px, py, r * 0.52, r * 0.44, a, 0, TAU), 1.1);
    ctx.beginPath();
    for (const q of [-0.3, 0, 0.3]) {
      ctx.moveTo(x + Math.cos(a + q * 0.4) * r * 0.22, y + Math.sin(a + q * 0.4) * r * 0.22);
      ctx.lineTo(x + Math.cos(a + q) * r * 0.72, y + Math.sin(a + q) * r * 0.72);
    }
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  solid(ctx, () => ctx.arc(x, y, r * 0.24, 0, TAU), 1.1);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.1, 0, TAU);
  ctx.fill();
}
/** 層層的玫瑰 */
function rosette(ctx: Ctx, x: number, y: number, r: number, turn: number): void {
  for (const [q, n, o] of [
    [1, 6, 0],
    [0.7, 5, 0.5],
    [0.42, 4, 0.2],
  ] as const)
    for (let i = 0; i < n; i++) {
      const a = turn + o + (i / n) * TAU;
      const px = x + Math.cos(a) * r * q * 0.5;
      const py = y + Math.sin(a) * r * q * 0.5;
      const e = r * q * 0.56;
      solid(ctx, () => ctx.arc(px, py, e, a - 1.75, a + 1.75), 1.15);
      ctx.beginPath();
      for (let k = 1; k < 4; k++) {
        ctx.moveTo(
          px + Math.cos(a - 1.3) * e * (1 - k * 0.12),
          py + Math.sin(a - 1.3) * e * (1 - k * 0.12),
        );
        ctx.arc(px, py, e * (1 - k * 0.12), a - 1.3, a - 0.1);
      }
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.09, 0, TAU);
  ctx.fill();
}
function berries(ctx: Ctx, x: number, y: number, a: number, r: number): void {
  for (const [d, q] of [
    [1, -0.55],
    [1.5, 0],
    [1, 0.55],
  ] as const) {
    const px = x + Math.cos(a + q) * r * 2.2 * d;
    const py = y + Math.sin(a + q) * r * 2.2 * d;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(px, py);
    ctx.lineWidth = 1.1;
    ctx.stroke();
    solid(ctx, () => ctx.arc(px, py, r, 0, TAU), 1.1);
    ctx.beginPath();
    ctx.arc(px + r * 0.12, py + r * 0.12, r * 0.6, -0.4, 2.1);
    ctx.arc(px + r * 0.12, py + r * 0.12, r * 0.3, 2.1, -0.4, true);
    ctx.fill();
  }
}
/** 彎出去的一枝：葉子一左一右，尾巴是花或漿果 */
function sprig(ctx: Ctx, at: At, side: number, len: number, r: Random): void {
  const pts: Pt[] = [];
  let { x, y } = at;
  let a = at.a + side * 0.75;
  const n = 14;
  const turn = side * r.range(0.05, 0.13);
  const dirs: number[] = [];
  for (let i = 0; i <= n; i++) {
    pts.push([x, y]);
    dirs.push(a);
    x += (Math.cos(a) * len) / n;
    y += (Math.sin(a) * len) / n;
    a += turn;
  }
  stem(ctx, pts, 3.6);
  for (let i = 3; i < n; i += 3) {
    const [px, py] = pts[i]!;
    for (const s of [-1, 1])
      leaf(ctx, px, py, dirs[i]! + s * 0.85, len * 0.3 * (1 - (i / n) * 0.35));
  }
  const [ex, ey] = pts[n]!;
  const pick = r.next();
  if (pick < 0.4) blossom(ctx, ex, ey, 10, r.range(0, TAU));
  else if (pick < 0.7) berries(ctx, ex, ey, dirs[n]!, 3.4);
  else leaf(ctx, ex, ey, dirs[n]!, len * 0.34);
}
/** 捲進去的渦卷，外側長著葉子，中間一朵花 */
function volute(ctx: Ctx, at: At, side: number, rad: number, r: Random): void {
  const cx = at.x + Math.cos(at.a + (side * Math.PI) / 2) * rad + Math.cos(at.a) * rad * 0.35;
  const cy = at.y + Math.sin(at.a + (side * Math.PI) / 2) * rad + Math.sin(at.a) * rad * 0.35;
  const a0 = Math.atan2(at.y - cy, at.x - cx);
  const turns = 1.35;
  const n = 46;
  const pts: Pt[] = [];
  const r0 = Math.hypot(at.x - cx, at.y - cy);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const q = r0 * (1 - t) ** 0.9 + rad * 0.2 * t;
    const a = a0 + side * t * turns * TAU;
    pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]);
  }
  for (let i = 5; i < n - 14; i += 5) {
    const [px, py] = pts[i]!;
    const [qx, qy] = pts[i + 1]!;
    const dir = Math.atan2(qy - py, qx - px);
    const l = rad * 0.62 * (1 - i / n);
    leaf(ctx, px, py, dir - side * 0.7, l, i % 2 ? 0 : 3);
    if (i % 10 === 5) leaf(ctx, px, py, dir + side * 0.8, l * 0.5);
  }
  stem(ctx, pts, 4.6);
  const [ex, ey] = pts[n]!;
  blossom(ctx, ex, ey, rad * 0.3, r.range(0, TAU));
}
const line = (points: readonly Pt[]): Pt[] => {
  const w = walk(points, 5);
  return Array.from({ length: w.n + 1 }, (_, i) => {
    const p = w.at((i / w.n) * w.length);
    return [p.x, p.y] as const;
  });
};

function vine(ctx: Ctx, s: Strand, r: Random): void {
  const w = walk(s.points, s.thin ? 15 : 27);
  if (!s.thin) {
    const m = Math.max(2, Math.round(w.length / 118));
    for (let i = 0; i < m; i++)
      sprig(ctx, w.at(((i + 0.5) / m) * w.length), i % 2 ? 1 : -1, r.range(96, 136), r);
  }
  stem(ctx, line(s.points), s.thin ? 2.8 : 6);
  for (let i = 0; i < w.n; i++) {
    const p = w.at(((i + 0.5) / w.n) * w.length);
    const side = i % 2 ? 1 : -1;
    leaf(ctx, p.x, p.y, p.a + side * 0.8, s.thin ? 15 : r.range(30, 46), s.thin || i % 3 ? 0 : 3);
  }
}
function scroll(ctx: Ctx, s: Strand, r: Random): void {
  if (s.thin) {
    vine(ctx, s, r);
    return;
  }
  const w = walk(s.points, 30);
  const m = Math.max(2, Math.round(w.length / 150));
  for (let i = 0; i < m; i++)
    volute(ctx, w.at(((i + 0.3) / m) * w.length), i % 2 ? 1 : -1, r.range(44, 60), r);
  stem(ctx, line(s.points), 6.4);
  for (let i = 0; i < w.n; i++) {
    const p = w.at(((i + 0.5) / w.n) * w.length);
    leaf(ctx, p.x, p.y, p.a + (i % 2 ? 0.7 : -0.7), r.range(30, 46), 3);
  }
}
function thorn(ctx: Ctx, s: Strand, r: Random): void {
  const w = walk(s.points, s.thin ? 14 : 17);
  for (let i = 0; i < w.n; i++) {
    const p = w.at(((i + 0.5) / w.n) * w.length);
    const side = i % 2 ? 1 : -1;
    const n = p.a + (side * Math.PI) / 2;
    const l = s.thin ? 6 : 11;
    const c = Math.cos(p.a) * l * 0.34;
    const e = Math.sin(p.a) * l * 0.34;
    solid(
      ctx,
      () => {
        ctx.moveTo(p.x - c, p.y - e);
        ctx.lineTo(p.x + Math.cos(n) * l + c * 1.4, p.y + Math.sin(n) * l + e * 1.4);
        ctx.lineTo(p.x + c, p.y + e);
      },
      1.1,
    );
  }
  stem(ctx, line(s.points), s.thin ? 3 : 6.4);
  if (s.thin) return;
  const m = Math.max(2, Math.round(w.length / 92));
  for (let i = 0; i < m; i++) {
    const p = w.at(((i + 0.5) / m) * w.length);
    const side = i % 2 ? 1 : -1;
    if (i % 3 === 1) {
      const x = p.x + Math.cos(p.a + side * 1.3) * 22;
      const y = p.y + Math.sin(p.a + side * 1.3) * 22;
      for (const q of [-0.9, 0.4, 1.8]) leaf(ctx, x, y, p.a + side * 1.3 + q, 30, 3);
      rosette(ctx, x, y, 17, r.range(0, TAU));
    } else for (const q of [0.5, 1.1]) leaf(ctx, p.x, p.y, p.a + side * q, 26, 3);
  }
}
/** 轉圈的緞帶：正面留白、背面刻線 */
function ribbon(ctx: Ctx, s: Strand): void {
  const half = s.thin ? 5 : 13;
  const w = walk(s.points, s.thin ? 60 : 118);
  const m = Math.round(w.length / 3);
  const at = (i: number): [number, number, number, number, number] => {
    const p = w.at((i / m) * w.length);
    const c = Math.cos((i / m) * w.n * Math.PI);
    const o = c * half;
    const nx = -Math.sin(p.a);
    const ny = Math.cos(p.a);
    return [p.x + nx * o, p.y + ny * o, p.x - nx * o, p.y - ny * o, c];
  };
  for (let i = 0; i < m; i++) {
    const a = at(i);
    const b = at(i + 1);
    const back = a[4] + b[4] < 0;
    solid(
      ctx,
      () => {
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(b[2], b[3]);
        ctx.lineTo(a[2], a[3]);
        ctx.closePath();
      },
      0,
    );
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.moveTo(a[2], a[3]);
    ctx.lineTo(b[2], b[3]);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const narrow = 1 - Math.abs(a[4]);
    /* 背面每一段都刻；正面靠近轉折的地方才刻 */
    const reach = back ? 1 : Math.max(0, narrow * 1.6 - 0.35);
    if (reach > 0.05) {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(a[0] + (a[2] - a[0]) * reach, a[1] + (a[3] - a[1]) * reach);
      ctx.lineWidth = back ? 1.3 : 0.9;
      ctx.stroke();
    }
  }
}
function beads(ctx: Ctx, s: Strand): void {
  const big = s.thin ? 3.4 : 5.4;
  const w = walk(s.points, big * 2.15);
  for (let i = 0; i < w.n; i++) {
    const p = w.at(((i + 0.5) / w.n) * w.length);
    const pearl = i % 8 === 4 && !s.thin;
    const r = pearl ? big * 1.75 : i % 2 ? big * 0.72 : big;
    solid(ctx, () => ctx.arc(p.x, p.y, r, 0, TAU), 1.1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.78, 0.1, 2.2);
    ctx.arc(p.x - r * 0.14, p.y - r * 0.14, r * 0.7, 2.0, 0.3, true);
    ctx.fill();
    if (pearl && i % 16 === 4) {
      const side = i % 32 === 4 ? 1 : -1;
      const n = p.a + (side * Math.PI) / 2;
      for (const q of [-0.7, 0, 0.7])
        leaf(ctx, p.x + Math.cos(n) * r, p.y + Math.sin(n) * r, n + q, q ? 20 : 27);
    }
  }
}
export function drawStrand(ctx: Ctx, s: Strand, seed: string): void {
  const r = createRandom(seed);
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (s.kind === 'leaf') vine(ctx, s, r);
  else if (s.kind === 'scroll') scroll(ctx, s, r);
  else if (s.kind === 'thorn') thorn(ctx, s, r);
  else if (s.kind === 'ribbon') ribbon(ctx, s);
  else beads(ctx, s);
}
/** 菱格交叉的地方 */
export function drawKnot(ctx: Ctx, x: number, y: number): void {
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  for (let i = 0; i < 4; i++) leaf(ctx, x, y, (i / 4) * TAU + Math.PI / 4, 19);
  blossom(ctx, x, y, 11, -Math.PI / 2);
}
