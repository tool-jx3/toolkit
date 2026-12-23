/** 小裝飾共用的筆：星芒、縮到放得下的字、平滑的曲線 */
import type { Ctx, Pt } from './base';

export interface HudSpec {
  w: number;
  h: number;
  a: string;
  b: string;
  c: string;
  line: number;
  amount: number;
  seed: number;
  text: string;
  small: string;
  /** 0～1 */
  t: number;
}
export const TAU = Math.PI * 2;

export function spark(ctx: Ctx, x: number, y: number, r: number, thin = 0.12): void {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const q = a + Math.PI / 4;
    if (!i) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    const e = a + Math.PI / 2;
    ctx.quadraticCurveTo(
      x + Math.cos(q) * r * thin,
      y + Math.sin(q) * r * thin,
      x + Math.cos(e) * r,
      y + Math.sin(e) * r,
    );
  }
  ctx.fill();
}
/** 字太寬就縮小；回傳用了多大 */
export function fitText(
  ctx: Ctx,
  text: string,
  max: number,
  size: number,
  small: string,
  weight = 600,
): number {
  ctx.font = `${weight} ${size}px ${small}`;
  const w = ctx.measureText(text).width;
  const s = w > max ? (size * max) / w : size;
  ctx.font = `${weight} ${s}px ${small}`;
  return s;
}
/** 穿過每一點的平滑曲線 */
export function flow(p: Ctx | Path2D, pts: readonly Pt[]): void {
  if (!pts.length) return;
  p.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[i]!;
    const c = pts[i + 1]!;
    const d = pts[Math.min(pts.length - 1, i + 2)]!;
    p.bezierCurveTo(
      b[0] + (c[0] - a[0]) / 6,
      b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6,
      c[1] - (d[1] - b[1]) / 6,
      c[0],
      c[1],
    );
  }
}
/** 粗細會變的一筆：沿著中線往兩邊撐開 */
export function ribbonPath(pts: readonly Pt[], width: (t: number) => number): Path2D {
  const L: Pt[] = [];
  const R: Pt[] = [];
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(pts.length - 1, i + 1)]!;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const s = width(i / (pts.length - 1)) / 2;
    const u = (-(b[1] - a[1]) / d) * s;
    const v = ((b[0] - a[0]) / d) * s;
    L.push([x + u, y + v]);
    R.push([x - u, y - v]);
  });
  const p = new Path2D();
  [...L, ...R.reverse()].forEach(([x, y], i) => {
    if (i) p.lineTo(x, y);
    else p.moveTo(x, y);
  });
  p.closePath();
  return p;
}
