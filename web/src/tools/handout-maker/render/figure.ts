/**
 * 報紙的預設剪影（2026-12-07 補充，規格 F80、3.19）：沒有附圖、打開「沒有附圖時畫剪影」時，在照片的位置畫一張
 * 本站自己畫的佔位照片——灰階的底（上淡下濃）、細細的顆粒，人形（胸像）或現場（街角的房子、路燈、地上的標示）的剪影。
 * 顏色都從文字顏色來（深色主題也看得出）；同樣的大小每次畫得一樣（亂數的種子是大小）。
 */
import { createRandom } from '@/core/timeline';
import type { NewsFigure } from '../evidence';
import { type Ctx, rgba } from './canvas';

/** 佔位照片的寬高比（橫書：寬 × 0.6；直書：寬 × 0.75） */
export const FIGURE_RATIO = { horizontal: 0.6, vertical: 0.75 } as const;

export function drawFigure(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: Exclude<NewsFigure, 'none'>,
  ink: string,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  /* 底：上淡下濃，像褪色的新聞照片 */
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, rgba(ink, 0.08));
  g.addColorStop(1, rgba(ink, 0.2));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  /* 顆粒 */
  const r = createRandom(Math.round(w) * 131 + Math.round(h) * 7 + 5);
  const dots = Math.round((w * h) / 70);
  for (let i = 0; i < dots; i++) {
    ctx.fillStyle = rgba(ink, 0.04 + r.next() * 0.08);
    const s = 0.6 + r.next() * 0.9;
    ctx.fillRect(x + r.next() * w, y + r.next() * h, s, s);
  }
  ctx.fillStyle = rgba(ink, 0.62);
  if (kind === 'person') person(ctx, x, y, w, h);
  else scene(ctx, x, y, w, h, ink);
  ctx.restore();
  /* 照片的細框（同附圖） */
  ctx.save();
  ctx.strokeStyle = rgba(ink, 0.5);
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}

/** 人形：胸像（頭、脖子、肩膀），置中靠下 */
function person(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const u = Math.min(w, h * 1.15);
  const cx = x + w / 2;
  const base = y + h;
  const head = u * 0.13;
  const headY = base - u * 0.46;
  ctx.beginPath();
  ctx.ellipse(cx, headY, head * 0.86, head, 0, 0, Math.PI * 2);
  ctx.fill();
  /* 肩膀與上身：兩側圓弧往下到底 */
  const sw = u * 0.33;
  const neckY = headY + head * 0.92;
  ctx.beginPath();
  ctx.moveTo(cx - head * 0.42, neckY);
  ctx.lineTo(cx + head * 0.42, neckY);
  ctx.quadraticCurveTo(cx + head * 0.5, neckY + head * 0.42, cx + sw * 0.62, neckY + head * 0.6);
  ctx.quadraticCurveTo(cx + sw, neckY + head * 0.8, cx + sw * 1.04, base);
  ctx.lineTo(cx - sw * 1.04, base);
  ctx.quadraticCurveTo(cx - sw, neckY + head * 0.8, cx - sw * 0.62, neckY + head * 0.6);
  ctx.quadraticCurveTo(cx - head * 0.5, neckY + head * 0.42, cx - head * 0.42, neckY);
  ctx.closePath();
  ctx.fill();
}

/** 現場：地平線、斜頂的房子（一扇亮著的窗）、路燈、地上畫的人形標示線 */
function scene(ctx: Ctx, x: number, y: number, w: number, h: number, ink: string): void {
  const ground = y + h * 0.7;
  /* 地面 */
  ctx.save();
  ctx.fillStyle = rgba(ink, 0.3);
  ctx.fillRect(x, ground, w, y + h - ground);
  ctx.restore();
  /* 房子 */
  const hx = x + w * 0.12;
  const hw = w * 0.38;
  const wallTop = ground - h * 0.32;
  ctx.beginPath();
  ctx.moveTo(hx, ground);
  ctx.lineTo(hx, wallTop);
  ctx.lineTo(hx + hw * 0.5, wallTop - h * 0.16);
  ctx.lineTo(hx + hw, wallTop);
  ctx.lineTo(hx + hw, ground);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.fillStyle = rgba(ink, 0.12);
  ctx.fillRect(hx + hw * 0.58, wallTop + h * 0.07, hw * 0.22, h * 0.1);
  ctx.restore();
  /* 路燈 */
  const lx = x + w * 0.74;
  const pole = Math.max(1.5, w * 0.012);
  ctx.fillRect(lx - pole / 2, ground - h * 0.5, pole, h * 0.5);
  ctx.fillRect(lx - pole / 2, ground - h * 0.5, w * 0.07, pole);
  ctx.beginPath();
  ctx.ellipse(
    lx + w * 0.07,
    ground - h * 0.5 + pole * 2.2,
    w * 0.022,
    pole * 1.6,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  /* 地上的人形標示線（白色虛線） */
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = Math.max(1, w * 0.006);
  ctx.setLineDash([Math.max(2, w * 0.012), Math.max(1.5, w * 0.008)]);
  const bx = x + w * 0.6;
  const by = ground + (y + h - ground) * 0.5;
  const s = w * 0.11;
  ctx.beginPath();
  ctx.ellipse(bx - s * 1.1, by - s * 0.1, s * 0.22, s * 0.16, 0, 0, Math.PI * 2);
  ctx.moveTo(bx - s * 0.86, by - s * 0.1);
  ctx.lineTo(bx + s * 0.7, by + s * 0.05);
  ctx.moveTo(bx - s * 0.4, by - s * 0.06);
  ctx.lineTo(bx - s * 0.2, by - s * 0.42);
  ctx.moveTo(bx - s * 0.4, by - s * 0.06);
  ctx.lineTo(bx - s * 0.1, by + s * 0.34);
  ctx.moveTo(bx + s * 0.7, by + s * 0.05);
  ctx.lineTo(bx + s * 1.1, by - s * 0.3);
  ctx.moveTo(bx + s * 0.7, by + s * 0.05);
  ctx.lineTo(bx + s * 1.15, by + s * 0.36);
  ctx.stroke();
  ctx.restore();
}
