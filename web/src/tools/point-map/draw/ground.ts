/**
 * 底（紙、黑板）：每種風格一種畫法，都用固定的亂數。畫在 (0, 0)～(w, h)，呼叫端先換算好倍率。
 */
import { hexRgba } from '@/core/color';
import { createRandom } from '@/core/timeline';
import type { StyleId } from '../model';
import type { Colors } from '../themes';
import { type Ctx, traceSmooth } from './pen';

/** 細細的紙屑、灰塵：每 9000 px² 一點 */
function specks(ctx: Ctx, w: number, h: number, color: string, alpha: number, seed: string) {
  const rnd = createRandom(seed);
  const n = Math.min(4000, Math.round((w * h) / 900));
  ctx.fillStyle = hexRgba(color, alpha);
  for (let i = 0; i < n; i++) {
    const s = 0.6 + rnd.next() * 1.5;
    ctx.fillRect(rnd.next() * w, rnd.next() * h, s, s * (rnd.next() < 0.3 ? 3 : 1));
  }
}

/** 剪紙：角落疊幾層同色系的紙，邊是手剪的弧線 */
function paperLayers(ctx: Ctx, w: number, h: number, c: Colors, k: number) {
  const reach = Math.min(w, h);
  const corners: [number, number, number, number][] = [
    [0, h, 1, -1],
    [w, 0, -1, 1],
  ];
  corners.forEach(([x, y, sx, sy], ci) => {
    for (let layer = 0; layer < 2; layer++) {
      const r = reach * (0.42 - layer * 0.15);
      const pts = Array.from({ length: 9 }, (_, i) => {
        const t = (i / 8) * (Math.PI / 2);
        const rr = r * (1 + Math.sin(i * 1.9 + layer * 2 + ci) * 0.12);
        return { x: x + sx * Math.cos(t) * rr * 1.5, y: y + sy * Math.sin(t) * rr };
      });
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 14 * k;
      ctx.shadowOffsetY = 3 * k;
      ctx.fillStyle = c.grain;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      traceSmooth(ctx, pts);
      ctx.lineTo(x, y);
      ctx.fill();
      ctx.restore();
    }
  });
}

function lineGrid(ctx: Ctx, w: number, h: number, c: Colors, step: number) {
  for (const [every, alpha] of [
    [step, 0.55],
    [step * 5, 1],
  ]) {
    ctx.strokeStyle = hexRgba(c.grain, alpha);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = every; x < w; x += every) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = every; y < h; y += every) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }
}

/** @param k 一個單位是幾個裝置像素（陰影不跟著 ctx 的倍率走） */
export function drawGround(
  ctx: Ctx,
  style: StyleId,
  c: Colors & { grid?: boolean },
  w: number,
  h: number,
  k: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.fillStyle = c.ground;
  ctx.fillRect(0, 0, w, h);
  if (style === 'cutout') {
    paperLayers(ctx, w, h, c, k);
    specks(ctx, w, h, c.grain, 0.35, 'fibre');
    specks(ctx, w, h, '#ffffff', 0.05, 'fleck');
  } else if (style === 'notebook') {
    if (c.grid) lineGrid(ctx, w, h, c, 20);
    else {
      ctx.fillStyle = c.grain;
      for (let y = 20; y < h; y += 20)
        for (let x = 20; x < w; x += 20) ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
    }
    specks(ctx, w, h, c.grain, 0.3, 'page');
  } else if (style === 'chalk') {
    /* 擦過的痕跡 */
    const rnd = createRandom('board');
    const n = Math.round((w * h) / 90000);
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(rnd.next() * w, rnd.next() * h);
      ctx.rotate(rnd.signed() * 0.6);
      ctx.scale(1, 0.3 + rnd.next() * 0.2);
      const r = 120 + rnd.next() * 220;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, hexRgba(c.grain, 0.07));
      g.addColorStop(1, hexRgba(c.grain, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    specks(ctx, w, h, c.grain, 0.08, 'dust');
  } else if (style === 'line' && c.grid) lineGrid(ctx, w, h, c, 20);
  ctx.restore();
}
