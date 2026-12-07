/**
 * 報紙的預設剪影（2026-12-07 補充，規格 F80、3.19）：沒有附圖、打開「沒有附圖時畫剪影」時，在照片的位置畫一張
 * 本站自己畫的佔位照片——灰階的底（上淡下濃）、細細的顆粒，人形（胸像）或現場（室內的門口、封鎖線、證物編號牌；
 * 驗證後改：原作內建的現場照片是霧裡的房子與路燈，避開那個構圖）的剪影。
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

/** 現場：室內的門口——牆與地板、半開的門、門口交叉的兩條封鎖線、地上的證物編號牌（三角立牌） */
function scene(ctx: Ctx, x: number, y: number, w: number, h: number, ink: string): void {
  const floor = y + h * 0.74;
  /* 地板與踢腳板 */
  ctx.save();
  ctx.fillStyle = rgba(ink, 0.26);
  ctx.fillRect(x, floor, w, y + h - floor);
  ctx.fillStyle = rgba(ink, 0.36);
  ctx.fillRect(x, floor - h * 0.025, w, h * 0.025);
  /* 門：門框裡是暗的房間，門板往裡開（右側的梯形） */
  const dl = x + w * 0.3;
  const dw = w * 0.26;
  const top = y + h * 0.16;
  ctx.fillStyle = rgba(ink, 0.58);
  ctx.fillRect(dl, top, dw, floor - top);
  ctx.fillStyle = rgba(ink, 0.3);
  ctx.beginPath();
  ctx.moveTo(dl + dw * 0.62, top + h * 0.02);
  ctx.lineTo(dl + dw, top);
  ctx.lineTo(dl + dw, floor);
  ctx.lineTo(dl + dw * 0.62, floor - h * 0.03);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(ink, 0.5);
  ctx.lineWidth = Math.max(1.5, w * 0.012);
  ctx.strokeRect(dl, top, dw, floor - top);
  ctx.restore();
  /* 封鎖線：門口交叉的兩條淡色帶子，上面一節一節的斜紋 */
  const band = Math.max(3, h * 0.05);
  const ends: [number, number, number, number][] = [
    [dl - w * 0.1, top + h * 0.14, dl + dw + w * 0.1, top + h * 0.4],
    [dl - w * 0.1, top + h * 0.42, dl + dw + w * 0.1, top + h * 0.16],
  ];
  for (const [x0, y0, x1, y1] of ends) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.fillRect(0, -band / 2, len, band);
    ctx.fillStyle = rgba(ink, 0.55);
    for (let t = band * 0.4; t < len - band; t += band * 1.8) {
      ctx.beginPath();
      ctx.moveTo(t, band / 2);
      ctx.lineTo(t + band * 0.7, -band / 2);
      ctx.lineTo(t + band * 1.2, -band / 2);
      ctx.lineTo(t + band * 0.5, band / 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  /* 證物編號牌：地上三個三角立牌（淡色的面、深色的框與一條號碼的記號） */
  const deep = y + h - floor;
  const s = Math.max(5, h * 0.08);
  for (const [fx, fy] of [
    [0.14, 0.55],
    [0.68, 0.35],
    [0.84, 0.72],
  ]) {
    const cx = x + w * fx;
    const base = floor + deep * fy;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.strokeStyle = rgba(ink, 0.6);
    ctx.lineWidth = Math.max(1, s * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.6, base);
    ctx.lineTo(cx + s * 0.6, base);
    ctx.lineTo(cx + s * 0.4, base - s);
    ctx.lineTo(cx - s * 0.4, base - s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = rgba(ink, 0.7);
    ctx.fillRect(cx - s * 0.08, base - s * 0.78, s * 0.16, s * 0.56);
    ctx.restore();
  }
}
