/** 裂痕：從一點往外岔開的折線（壓克力、木板、灰泥都用），以及破掉的那一塊的形狀。 */
import type { Box, Ctx } from './kit';
import { rand } from './noise';

export type Pt = readonly [number, number];

export interface Crack {
  origin: Pt;
  branches: Pt[][];
  /** 破掉不見的那一塊 */
  gap: Pt[];
}

/** 從 origin 岔出去的裂痕；long 是最長的一條大約多長 */
export function starCrack(seed: number, id: number, origin: Pt, long: number, arms = 5): Crack {
  const branches: Pt[][] = [];
  const gap: Pt[] = [];
  const turn = rand(seed, id, 1) * Math.PI * 2;
  for (let a = 0; a < arms; a++) {
    let dir = turn + ((a + 0.55 * (rand(seed, id, 10 + a) - 0.5)) / arms) * Math.PI * 2;
    const reach = long * (0.35 + 0.65 * rand(seed, id, 20 + a));
    let [x, y] = origin;
    const line: Pt[] = [[x, y]];
    const steps = 5 + Math.floor(rand(seed, id, 30 + a) * 4);
    for (let i = 0; i < steps; i++) {
      const n = 100 + a * 20 + i;
      dir += (rand(seed, id, n) - 0.5) * 0.44;
      const q = (reach / steps) * (0.6 + 0.8 * rand(seed, id, n + 400));
      x += Math.cos(dir) * q;
      y += Math.sin(dir) * q;
      line.push([x, y]);
      /* 岔出一小段 */
      if (i > 0 && rand(seed, id, n + 800) < 0.17) {
        const side =
          dir + (rand(seed, id, n + 900) < 0.5 ? 1 : -1) * (0.35 + 0.4 * rand(seed, id, n + 940));
        const l = q * (0.9 + 1.6 * rand(seed, id, n + 950));
        branches.push([
          [x, y],
          [x + Math.cos(side) * l, y + Math.sin(side) * l],
        ]);
      }
    }
    branches.push(line);
    /* 破口的角在第一段的盡頭再出去一點 */
    const [gx, gy] = line[1];
    gap.push([origin[0] + (gx - origin[0]) * 1.5, origin[1] + (gy - origin[1]) * 1.5]);
  }
  return { origin, branches, gap };
}

/** 裂痕的線：暗的縫，旁邊一條亮的斷面 */
export function strokeCrack(ctx: Ctx, c: Crack, width: number, dark: string, light: string): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'bevel';
  const pass = (d: number, color: string, w: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (const b of c.branches)
      b.forEach(([x, y], i) => {
        if (i) ctx.lineTo(x + d, y + d);
        else ctx.moveTo(x + d, y + d);
      });
    ctx.stroke();
  };
  pass(width * 0.9, light, width);
  pass(0, dark, width);
}

export function gapPath(ctx: Ctx, c: Crack): void {
  ctx.beginPath();
  c.gap.forEach(([x, y], i) => {
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.closePath();
}

/** 框裡的一點（避開正中間） */
export const spotIn = (b: Box, seed: number, id: number): Pt => [
  b.x + b.w * (0.08 + 0.84 * rand(seed, id, 2)),
  b.y +
    b.h *
      (rand(seed, id, 4) < 0.5 ? 0.08 + 0.24 * rand(seed, id, 3) : 0.7 + 0.22 * rand(seed, id, 3)),
];
