/** 布簾的補丁（燈籠只共用位置的算法，貼的是紙，畫法在 lantern.ts）。 */
import { type Box, hexRgb, rgbCss, type Sheet } from './kit';
import { rand } from './noise';

export interface Patch {
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
  /** 比原來的布亮或暗多少 */
  tone: number;
}

export function patchesIn(b: Box, seed: number, amount: number, most: number): Patch[] {
  const count = amount > 0 ? Math.max(1, Math.round(amount * most)) : 0;
  return Array.from({ length: count }, (_, i) => {
    const w = 60 + 70 * rand(seed, 271, i);
    const h = 50 + 60 * rand(seed, 272, i);
    return {
      x: b.x + 20 + (b.w - w - 40) * rand(seed, 273, i),
      y: b.y + b.h * 0.14 + (b.h * 0.78 - h) * rand(seed, 274, i),
      w,
      h,
      turn: (rand(seed, 275, i) - 0.5) * 0.28,
      tone: rand(seed, 276, i) < 0.5 ? 0.74 : 1.36,
    };
  });
}

/** 補丁：另一塊布，四邊一針一針縫上去。畫在字的下面會少掉字，所以字印在補丁上面也看得到 */
export function drawPatches(s: Sheet, list: readonly Patch[], ground: string, seed: number): void {
  const { ctx } = s;
  const g = hexRgb(ground);
  list.forEach((p, i) => {
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
    ctx.rotate(p.turn);
    const c = g.map((v, j) =>
      Math.min(255, v * p.tone + (p.tone > 1 ? 14 : 0) + (j === 2 ? -4 : 0)),
    );
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.fillRect(-p.w / 2 + 2, -p.h / 2 + 3, p.w, p.h);
    ctx.fillStyle = rgbCss(c);
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    /* 另一塊布的格紋 */
    if (rand(seed, 277, i) < 0.6) {
      ctx.strokeStyle = p.tone > 1 ? 'rgba(0,0,0,.18)' : 'rgba(255,250,230,.2)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let x = -p.w / 2 + 9; x < p.w / 2; x += 15) {
        ctx.moveTo(x, -p.h / 2);
        ctx.lineTo(x, p.h / 2);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(240,230,205,.8)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 6]);
    ctx.strokeRect(-p.w / 2 + 5, -p.h / 2 + 5, p.w - 10, p.h - 10);
    ctx.setLineDash([]);
    ctx.restore();
  });
}
