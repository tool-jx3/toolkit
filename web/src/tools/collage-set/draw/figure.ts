/** 還沒放立繪時的替身：八種髮型的剪影，有一道邊光 */
import { type Ctx, rgba } from './base';

const HAIR: readonly ((c: Path2D) => void)[] = [
  /* 短髮 */
  (p) => {
    p.moveTo(-25, -62);
    p.bezierCurveTo(-34, -112, 30, -118, 27, -66);
    p.lineTo(22, -52);
    p.lineTo(-20, -48);
    p.closePath();
  },
  /* 長直髮 */
  (p) => {
    p.moveTo(-27, -70);
    p.bezierCurveTo(-32, -116, 32, -116, 28, -70);
    p.bezierCurveTo(34, -40, 40, 6, 34, 40);
    p.lineTo(-36, 44);
    p.bezierCurveTo(-42, 0, -32, -40, -27, -70);
    p.closePath();
  },
  /* 馬尾 */
  (p) => {
    p.moveTo(-26, -64);
    p.bezierCurveTo(-32, -114, 24, -118, 27, -74);
    p.bezierCurveTo(56, -92, 66, -46, 54, 18);
    p.bezierCurveTo(48, -14, 44, -50, 26, -60);
    p.lineTo(-18, -48);
    p.closePath();
  },
  /* 鮑伯 */
  (p) => {
    p.moveTo(-32, -34);
    p.bezierCurveTo(-42, -112, 40, -116, 34, -34);
    p.bezierCurveTo(26, -26, 18, -30, 14, -40);
    p.lineTo(-14, -40);
    p.bezierCurveTo(-18, -28, -26, -26, -32, -34);
    p.closePath();
  },
  /* 帽子 */
  (p) => {
    p.moveTo(-52, -78);
    p.bezierCurveTo(-30, -92, 34, -92, 54, -76);
    p.bezierCurveTo(30, -68, -30, -66, -52, -78);
    p.moveTo(-26, -84);
    p.bezierCurveTo(-24, -124, 22, -126, 26, -84);
    p.closePath();
    p.rect(-24, -78, 48, 14);
  },
  /* 雙馬尾 */
  (p) => {
    p.moveTo(-26, -66);
    p.bezierCurveTo(-30, -114, 30, -114, 26, -66);
    p.lineTo(20, -50);
    p.lineTo(-20, -50);
    p.closePath();
    p.moveTo(-26, -84);
    p.bezierCurveTo(-64, -92, -62, -20, -54, 26);
    p.bezierCurveTo(-46, -10, -36, -44, -24, -64);
    p.closePath();
    p.moveTo(26, -84);
    p.bezierCurveTo(64, -92, 62, -20, 54, 26);
    p.bezierCurveTo(46, -10, 36, -44, 24, -64);
    p.closePath();
  },
  /* 翹髮 */
  (p) => {
    p.moveTo(-30, -52);
    p.lineTo(-38, -76);
    p.lineTo(-28, -80);
    p.lineTo(-34, -104);
    p.lineTo(-14, -98);
    p.lineTo(-6, -118);
    p.lineTo(8, -100);
    p.lineTo(26, -110);
    p.lineTo(26, -88);
    p.lineTo(38, -84);
    p.lineTo(28, -66);
    p.lineTo(32, -50);
    p.lineTo(18, -54);
    p.lineTo(-18, -50);
    p.closePath();
  },
  /* 兜帽 */
  (p) => {
    p.moveTo(-40, -20);
    p.bezierCurveTo(-46, -130, 46, -132, 42, -20);
    p.bezierCurveTo(30, 0, -28, 0, -40, -20);
    p.closePath();
  },
];
export const FIGURES = HAIR.length;
const cache = new Map<number, Path2D[]>();
/** 頭在上面、肩膀在下面，約 −70～70 × −125～120；full＝站姿，往下到 330 */
function parts(i: number): Path2D[] {
  const hit = cache.get(i);
  if (hit) return hit;
  const head = new Path2D();
  head.ellipse(0, -66, 23, 29, 0, 0, Math.PI * 2);
  head.rect(-9, -46, 18, 30);
  const body = new Path2D();
  body.moveTo(-10, -30);
  body.bezierCurveTo(-16, -14, -54, -14, -64, 12);
  body.bezierCurveTo(-74, 46, -76, 90, -80, 130);
  body.lineTo(80, 130);
  body.bezierCurveTo(76, 90, 74, 46, 64, 12);
  body.bezierCurveTo(54, -14, 16, -14, 10, -30);
  body.closePath();
  const hair = new Path2D();
  HAIR[i % FIGURES]!(hair);
  const legs = new Path2D();
  /* 長外套與腿 */
  legs.moveTo(-62, 90);
  legs.bezierCurveTo(-60, 130, -74, 180, -84, 250);
  legs.lineTo(-30, 262);
  legs.lineTo(-26, 330);
  legs.lineTo(-4, 330);
  legs.lineTo(0, 200);
  legs.lineTo(8, 330);
  legs.lineTo(30, 330);
  legs.lineTo(34, 262);
  legs.lineTo(86, 246);
  legs.bezierCurveTo(74, 180, 60, 130, 62, 90);
  legs.closePath();
  const got = [head, body, hair, legs];
  cache.set(i, got);
  return got;
}
/** 畫在 w × h 的框裡（full＝站姿） */
export function figure(
  ctx: Ctx,
  i: number,
  w: number,
  h: number,
  ink: string,
  rim: string,
  full: boolean,
): void {
  const [head, body, hair, legs] = parts(i) as [Path2D, Path2D, Path2D, Path2D];
  ctx.save();
  const k = full ? Math.min(h / 470, w / 200) : Math.min(h / 205, (w / 150) * 1.35);
  ctx.translate(w / 2, full ? (h - 470 * k) / 2 + 130 * k : h - 88 * k);
  ctx.scale(k * (i % 2 ? -1 : 1), k);
  const list = full ? [legs, body, hair, head] : [body, hair, head];
  /* 邊光：同一個形狀往右上挪一點，畫在下面 */
  ctx.fillStyle = rgba(rim, 0.85);
  ctx.translate(2.2, -1.6);
  for (const p of list) ctx.fill(p);
  ctx.translate(-2.2, 1.6);
  const g = ctx.createLinearGradient(-60, -120, 60, full ? 330 : 130);
  g.addColorStop(0, ink);
  g.addColorStop(1, ink);
  ctx.fillStyle = g;
  for (const p of list) ctx.fill(p);
  ctx.restore();
}
