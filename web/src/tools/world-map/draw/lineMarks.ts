/**
 * 只用線畫的山與樹（墨線、藏寶圖、藍曬圖）：底色蓋住後面的，左邊一條輪廓、右邊一排斜線當陰影。
 * 大小、原點和上色的山與樹相同（marks.ts），所以排法、縮放都共用。
 */
import { mix, type ReliefColors, SNOW_WHITE } from './palette';

type Ctx = CanvasRenderingContext2D;

export function drawLineTree(ctx: Ctx, p: ReliefColors, r: number, n: number, snow: number): void {
  const lean = (n - 0.5) * 0.12 * r;
  ctx.strokeStyle = p.line;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.1;
  /* 樹幹 */
  ctx.beginPath();
  ctx.moveTo(-0.08 * r, 0.5 * r);
  ctx.lineTo(-0.1 * r, 1.2 * r);
  ctx.moveTo(0.12 * r, 0.5 * r);
  ctx.lineTo(0.12 * r, 1.2 * r);
  ctx.stroke();
  /* 樹冠：一圈凹凹凸凸的雲 */
  const bumps = 7;
  const at = (i: number) => {
    const a = (i / bumps) * Math.PI * 2 - Math.PI / 2;
    return { x: lean + Math.cos(a) * r * 0.8, y: -0.2 * r + Math.sin(a) * r * 0.72 };
  };
  ctx.beginPath();
  ctx.moveTo(at(0).x, at(0).y);
  for (let i = 0; i < bumps; i++) {
    const a = ((i + 0.5) / bumps) * Math.PI * 2 - Math.PI / 2;
    const q = at(i + 1);
    ctx.quadraticCurveTo(lean + Math.cos(a) * r * 1.3, -0.2 * r + Math.sin(a) * r * 1.2, q.x, q.y);
  }
  ctx.closePath();
  /* 淺色的線（藍曬圖）底色不塗白，不然線會看不到 */
  ctx.fillStyle = mix(p.tree, SNOW_WHITE, p.line > '#888888' ? 0 : snow * 0.8);
  ctx.fill();
  ctx.stroke();
  /* 右下的陰影 */
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (const [x, y, d] of [
    [0.62, -0.1, 0.34],
    [0.44, 0.12, 0.34],
    [0.2, 0.3, 0.28],
  ] as const) {
    ctx.moveTo(lean + x * r, y * r);
    ctx.lineTo(lean + (x - d * 0.55) * r, (y + d) * r);
  }
  ctx.stroke();
}

export function drawLineMountain(
  ctx: Ctx,
  p: ReliefColors,
  w: number,
  h: number,
  n: number,
  snow: number,
): void {
  const peak = (n - 0.5) * w * 0.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = p.line;
  const one = (dx: number, ww: number, hh: number, tip: number) => {
    /* 本體：先用底色蓋住後面的山 */
    ctx.beginPath();
    ctx.moveTo(dx - ww, 4);
    ctx.quadraticCurveTo(dx - ww * 0.62, -hh * 0.2, dx + tip - ww * 0.36, -hh * 0.56);
    ctx.quadraticCurveTo(dx + tip - ww * 0.16, -hh * 0.8, dx + tip, -hh);
    ctx.lineTo(dx + tip + ww * 0.2, -hh * 0.74);
    ctx.lineTo(dx + tip + ww * 0.28, -hh * 0.6);
    ctx.quadraticCurveTo(dx + ww * 0.62, -hh * 0.26, dx + ww, 4);
    ctx.fillStyle = p.rock;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
    /* 稜線 */
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(dx + tip, -hh);
    ctx.quadraticCurveTo(dx + tip + ww * 0.02, -hh * 0.7, dx + tip - ww * 0.06, -hh * 0.5);
    ctx.quadraticCurveTo(dx + tip + ww * 0.12, -hh * 0.3, dx + tip * 0.6 + ww * 0.02, -hh * 0.06);
    ctx.stroke();
    /* 右側的斜線；下雪的山上半不畫 */
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    const rows = 6;
    for (let i = 0; i < rows; i++) {
      const k = (i + 0.7) / rows;
      if (snow > 0.2 && k < 0.2 + snow * 0.35) continue;
      const y = -hh * (1 - k);
      const right = dx + tip * (1 - k) + ww * k * 0.86;
      ctx.moveTo(right, y + 2);
      ctx.lineTo(right - ww * (0.16 + 0.18 * k), y + 2 + hh * (0.12 + 0.05 * k));
    }
    ctx.stroke();
  };
  if (n > 0.5) one((n > 0.75 ? 1 : -1) * w * 0.55, w * 0.52, h * 0.56, 0);
  one(0, w, h, peak);
}
