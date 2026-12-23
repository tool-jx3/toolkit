/** 把排好的花紋畫成一塊可以重複的圖：主圖的墨、枝葉的墨、主圖後面的亮底分開 */
import { findPrint } from '@/core/artlib/prints';
import { COL, type Piece, type Plan } from '../layout';
import type { UnderId } from '../model';
import { type Ctx, img, type Layer, layer } from './base';
import type { Source } from './source';
import { drawKnot, drawStrand } from './strands';

export interface Tile {
  /** 主圖、枝葉（黑色，透明度＝深淺） */
  main: Layer;
  leaves: Layer;
  /** 主圖的外形，提亮用 */
  glow: Layer;
  /** 重複的大小（花紋單位） */
  w: number;
  h: number;
}
type SourceOf = (id: string) => Source | undefined;

/** 有碰到邊的，另一邊也畫一次 */
function around(
  plan: Plan,
  x: number,
  y: number,
  r: number,
  draw: (dx: number, dy: number) => void,
) {
  const xs = plan.mirror ? [0] : [-plan.w, 0, plan.w];
  for (const dx of xs)
    for (const dy of [-plan.h, 0, plan.h]) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx + r < 0 || cy + r < 0 || cx - r > plan.w || cy - r > plan.h) continue;
      draw(dx, dy);
    }
}
function stamp(ctx: Ctx, p: Piece, c: Layer, op: GlobalCompositeOperation): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate((p.angle * Math.PI) / 180);
  if (p.flip) ctx.scale(-1, 1);
  ctx.globalCompositeOperation = op;
  ctx.drawImage(img(c), -p.w / 2, -p.h / 2, p.w, p.h);
  ctx.restore();
}
/** 畫框中間的圖：放大到蓋滿橢圓、超出的切掉 */
function inside(ctx: Ctx, p: Piece, s: Source): void {
  const win = findPrint(p.art)?.window;
  if (!win) return;
  const [cx, cy, rx, ry] = win;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.flip) ctx.scale(-1, 1);
  ctx.translate((cx - 0.5) * p.w, (cy - 0.5) * p.h);
  const w = rx * p.w;
  const h = ry * p.h;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 1.02, h * 1.02, 0, 0, Math.PI * 2);
  ctx.clip();
  /* 風景填滿，其他的整隻放進去 */
  const cover = findPrint(s.id)?.role === 'scene' || findPrint(s.id)?.role === 'oval';
  const k = cover
    ? Math.max((w * 2.1) / s.w, (h * 2.1) / s.h)
    : Math.min((w * 1.72) / s.w, (h * 1.72) / s.h);
  if (p.flip) ctx.scale(-1, 1);
  ctx.drawImage(img(s.ink), (-s.w * k) / 2, (-s.h * k) / 2, s.w * k, s.h * k);
  ctx.restore();
}

/** 底下的細紋：直接鋪在最下面 */
function underlay(ctx: Ctx, plan: Plan, under: UnderId, half: number): void {
  if (under === 'none') return;
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 1;
  const { h } = plan;
  const w = half;
  if (under === 'stripes') {
    const n = Math.round(w / 12);
    for (let i = 0; i < n; i++) ctx.fillRect(((i + 0.5) / n) * w, 0, i % 4 ? 0.9 : 2.2, h);
  } else if (under === 'hatch') {
    const n = Math.round(h / 5);
    for (let i = 0; i < n; i++) ctx.fillRect(0, ((i + 0.5) / n) * h, w, i % 6 ? 0.8 : 1.3);
  } else if (under === 'check') {
    const nx = Math.round(w / 26);
    const ny = Math.round(h / 26);
    ctx.beginPath();
    const slope = (h / ny) * nx;
    for (let i = -nx; i < ny; i++) {
      const y = (i / ny) * h;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + slope);
      ctx.moveTo(w, y);
      ctx.lineTo(0, y + slope);
    }
    ctx.stroke();
  } else {
    const nx = Math.round(w / 22);
    const ny = Math.round(h / 44);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx * 2; i++) {
        const x = ((Math.floor(i / 2) + 0.25 + (i % 2) * 0.5) / nx) * w;
        const y = ((j + 0.25 + (i % 2) * 0.5) / ny) * h;
        ctx.beginPath();
        if (under === 'dots') ctx.arc(x, y, 1.7, 0, Math.PI * 2);
        else
          for (let q = 0; q < 8; q++) {
            const a = (q / 8) * Math.PI * 2;
            const rr = q % 2 ? 1.2 : 4.6;
            ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
          }
        ctx.fill();
      }
  }
  ctx.globalAlpha = 1;
}

/** k＝一個花紋單位畫成幾個像素 */
export function drawTile(plan: Plan, of: SourceOf, k: number, under: UnderId, seed: number): Tile {
  /* 要翻過去的寬度是偶數，中間才接得起來 */
  const pw = Math.max(2, plan.mirror ? Math.round((plan.w * k) / 2) * 2 : Math.round(plan.w * k));
  const ph = Math.max(2, Math.round(plan.h * k));
  const make = (): [Layer, Ctx] => {
    const [c, ctx] = layer(pw, ph);
    ctx.scale(pw / plan.w, ph / plan.h);
    return [c, ctx];
  };
  const [main, a] = make();
  const [leaves, b] = make();
  const [glow, g] = make();
  const half = plan.mirror ? COL : plan.w;
  underlay(b, plan, under, half);
  plan.strands.forEach((s, i) => {
    const xs = s.points.map((q) => q[0]);
    const lo = Math.min(...xs) - 170;
    const hi = Math.max(...xs) + 170;
    around(plan, plan.w / 2, plan.h / 2, plan.w * 2, (dx, dy) => {
      if (hi + dx < 0 || lo + dx > half) return;
      b.save();
      b.translate(dx, dy);
      drawStrand(b, s, `strand-${seed}-${i}`);
      b.restore();
    });
  });
  for (const [x, y] of plan.knots) around(plan, x, y, 24, (dx, dy) => drawKnot(b, x + dx, y + dy));
  /* 枝葉在下、主圖在上 */
  const order = { filler: 0, minor: 1, major: 2, garnish: 3 } as const;
  for (const p of [...plan.pieces].sort((x, y) => order[x.kind] - order[y.kind])) {
    const s = of(p.art);
    if (!s) continue;
    const leafy = p.kind === 'filler' || p.kind === 'garnish' || findPrint(p.art)?.role === 'drop';
    around(plan, p.x, p.y, Math.hypot(p.w, p.h) / 2, (dx, dy) => {
      const q = { ...p, x: p.x + dx, y: p.y + dy };
      for (const c of [a, b, g]) stamp(c, q, s.sil, 'destination-out');
      stamp(leafy ? b : a, q, s.ink, 'source-over');
      if (!leafy) stamp(g, q, s.sil, 'source-over');
      const pic = p.inside ? of(p.inside) : undefined;
      if (pic) inside(a, q, pic);
    });
  }
  if (plan.mirror)
    for (const [c, ctx] of [
      [main, a],
      [leaves, b],
      [glow, g],
    ] as const) {
      const mid = Math.round(pw / 2);
      const [copy, cc] = layer(mid, ph);
      cc.drawImage(img(c), 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(mid, 0, pw - mid, ph);
      ctx.setTransform(-1, 0, 0, 1, mid * 2, 0);
      ctx.drawImage(img(copy), 0, 0);
    }
  return { main, leaves, glow, w: plan.w, h: plan.h };
}
