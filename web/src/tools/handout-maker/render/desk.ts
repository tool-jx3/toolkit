/**
 * 現場桌面（2026-12-07，規格 F68～F70、3.18；全部用程式畫，不用原作的圖）：
 * 背景（偵探桌的木紋、鑑識墊的格線與刻度、調查檔案夾）＋道具底下的影子＋小物（迴紋針、證物編號牌、鋼筆、放大鏡）。
 * 座標是畫面 px（整張＝道具＋四周的留邊）。
 */
import { createRandom } from '@/core/timeline';
import type { DeskKind } from '../evidence';
import { DECOR_SANS } from '../fonts';
import { type Ctx, fontOf, roundRectPath } from './canvas';

/** 鑑識墊的刻度數字、證物編號牌要的字 */
export const DESK_DIGITS = '0123456789';

export function drawDesk(
  ctx: Ctx,
  kind: DeskKind,
  w: number,
  h: number,
  seed: number,
  scale: number,
): void {
  const r = createRandom(seed * 271 + 5);
  ctx.save();
  if (kind === 'wood') {
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#6e4527');
    base.addColorStop(1, '#4b2d17');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    /* 木板：一條一條，顏色略有不同，接縫一條暗線 */
    let y = -r.next() * 40;
    while (y < h) {
      const ph = 80 + r.next() * 50;
      ctx.fillStyle = `rgba(${r.next() < 0.5 ? '255, 220, 180' : '30, 15, 5'}, ${0.03 + r.next() * 0.05})`;
      ctx.fillRect(0, y, w, ph);
      /* 木紋 */
      for (let i = 0; i < 9; i++) {
        const gy = y + r.next() * ph;
        ctx.strokeStyle = `rgba(30, 15, 5, ${0.06 + r.next() * 0.1})`;
        ctx.lineWidth = 0.6 + r.next() * 1.2;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        const amp = 2 + r.next() * 5;
        const f = 0.004 + r.next() * 0.01;
        const p0 = r.next() * 6;
        for (let x = 0; x <= w; x += 12) ctx.lineTo(x, gy + Math.sin(x * f + p0) * amp);
        ctx.stroke();
      }
      if (r.next() < 0.35) {
        ctx.fillStyle = 'rgba(30, 15, 5, 0.18)';
        ctx.beginPath();
        ctx.ellipse(
          r.next() * w,
          y + ph / 2,
          10 + r.next() * 10,
          4 + r.next() * 3,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      y += ph;
      ctx.fillStyle = 'rgba(20, 10, 2, 0.35)';
      ctx.fillRect(0, y - 1, w, 1.5);
    }
  } else if (kind === 'mat') {
    ctx.fillStyle = '#1f3b33';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0, i = 0; x <= w; x += 20, i++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${i % 5 === 0 ? 0.16 : 0.07})`;
      ctx.fillRect(x, 0, i % 5 === 0 ? 1 : 0.6, h);
    }
    for (let y = 0, i = 0; y <= h; y += 20, i++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${i % 5 === 0 ? 0.16 : 0.07})`;
      ctx.fillRect(0, y, w, i % 5 === 0 ? 1 : 0.6);
    }
    /* 上緣與左緣的刻度、每 100 px 一個數字 */
    ctx.fillStyle = 'rgba(240, 230, 120, 0.75)';
    for (let x = 0; x <= w; x += 10)
      ctx.fillRect(x, 0, 1, x % 100 === 0 ? 12 : x % 50 === 0 ? 8 : 4);
    for (let y = 0; y <= h; y += 10)
      ctx.fillRect(0, y, y % 100 === 0 ? 12 : y % 50 === 0 ? 8 : 4, 1);
    ctx.font = fontOf({ family: DECOR_SANS, weight: 700, size: 9 });
    ctx.textBaseline = 'top';
    for (let x = 100, n = 1; x < w; x += 100, n++) ctx.fillText(String(n), x + 2, 12);
    for (let y = 100, n = 1; y < h; y += 100, n++) ctx.fillText(String(n), 13, y + 2);
  } else if (kind === 'folder') {
    ctx.fillStyle = '#3b3a40';
    ctx.fillRect(0, 0, w, h);
    const inset = Math.min(w, h) * 0.035;
    const tabW = Math.min(160, w * 0.32);
    ctx.fillStyle = '#cfa96b';
    ctx.beginPath();
    roundRectPath(ctx, inset + 18, inset - 2, tabW, 26, [8, 8, 0, 0]);
    ctx.fill();
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 10 * scale;
    ctx.fillStyle = '#d9b77a';
    ctx.beginPath();
    roundRectPath(ctx, inset, inset + 18, w - inset * 2, h - inset * 2 - 18, 6);
    ctx.fill();
    ctx.restore();
    /* 紙的纖維與一條摺線 */
    for (let i = 0; i < (w * h) / 900; i++) {
      ctx.fillStyle = `rgba(120, 85, 35, ${0.05 + r.next() * 0.07})`;
      ctx.fillRect(
        inset + r.next() * (w - inset * 2),
        inset + 18 + r.next() * (h - inset * 2 - 18),
        1,
        1,
      );
    }
    ctx.fillStyle = 'rgba(120, 85, 35, 0.25)';
    ctx.fillRect(inset, inset + 30, w - inset * 2, 1);
  }
  /* 四周變暗 */
  const v = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.35,
    w / 2,
    h / 2,
    Math.hypot(w, h) / 2,
  );
  v.addColorStop(0, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** 小物：box＝道具在整張裡的範圍（畫面 px）；m＝留邊；scale＝畫布倍率（影子的模糊用） */
export function drawDeskProps(
  ctx: Ctx,
  box: { x: number; y: number; w: number; h: number },
  m: number,
  seed: number,
  scale: number,
): void {
  const r = createRandom(seed * 271 + 9);
  /* 鋼筆：右邊的留邊，斜放 */
  ctx.save();
  const len = Math.min(box.h * 0.55, 200);
  ctx.translate(box.x + box.w + m * 0.55, box.y + box.h * (0.25 + r.next() * 0.15));
  ctx.rotate((70 + r.signed() * 8) * (Math.PI / 180));
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 6 * scale;
  ctx.shadowOffsetY = 3 * scale;
  ctx.fillStyle = '#1d2b4a';
  ctx.beginPath();
  roundRectPath(ctx, -len / 2, -5, len, 10, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#c9a443';
  ctx.fillRect(-len / 2 + 10, -5, 8, 10);
  ctx.fillRect(-len / 2 + 14, -7, len * 0.32, 2.5);
  ctx.fillStyle = '#d8d8d8';
  ctx.beginPath();
  ctx.moveTo(len / 2, -4);
  ctx.lineTo(len / 2 + 16, 0);
  ctx.lineTo(len / 2, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  /* 放大鏡：左下角 */
  ctx.save();
  const R = Math.max(18, Math.min(m * 0.6, 40));
  const lx = box.x - m * 0.15;
  const ly = box.y + box.h - R * 0.2;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 8 * scale;
  ctx.shadowOffsetY = 3 * scale;
  ctx.strokeStyle = '#5a3f22';
  ctx.lineWidth = R * 0.32;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lx - R * 0.75, ly + R * 0.75);
  ctx.lineTo(lx - R * 1.6, ly + R * 1.6);
  ctx.stroke();
  ctx.lineWidth = R * 0.16;
  ctx.strokeStyle = '#8a6a3a';
  ctx.beginPath();
  ctx.arc(lx, ly, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(200, 230, 255, 0.16)';
  ctx.beginPath();
  ctx.arc(lx, ly, R - R * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(lx, ly, R * 0.7, Math.PI * 1.1, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
  /* 證物編號牌：右下的留邊 */
  ctx.save();
  const tw = Math.max(30, Math.min(44, m * 0.7));
  const th = tw * 0.75;
  const tx = box.x + box.w + Math.max(4, (m - tw) / 2);
  const ty = box.y + box.h - th - 6;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 6 * scale;
  ctx.shadowOffsetY = 3 * scale;
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.moveTo(tx, ty + th);
  ctx.lineTo(tx + tw * 0.12, ty);
  ctx.lineTo(tx + tw * 0.88, ty);
  ctx.lineTo(tx + tw, ty + th);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#1b1b1b';
  ctx.fillRect(tx, ty + th - 4, tw, 4);
  ctx.font = fontOf({ family: DECOR_SANS, weight: 700, size: th * 0.6 });
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(1 + (seed % 9)), tx + tw / 2, ty + th * 0.48);
  ctx.restore();
  /* 迴紋針：夾在道具上緣 */
  ctx.save();
  const cx = box.x + box.w * (0.18 + r.next() * 0.1);
  const cy = box.y - 8;
  ctx.translate(cx, cy);
  ctx.rotate((r.signed() * 10 - 4) * (Math.PI / 180));
  ctx.strokeStyle = '#a9aeb7';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 3 * scale;
  ctx.shadowOffsetY = 1.5 * scale;
  ctx.beginPath();
  ctx.moveTo(-5, 34);
  ctx.lineTo(-5, 4);
  ctx.arc(0, 4, 5, Math.PI, 0);
  ctx.lineTo(5, 40);
  ctx.arc(-1, 40, 6, 0, Math.PI);
  ctx.lineTo(-7, 0);
  ctx.arc(0, 0, 7, Math.PI, 0);
  ctx.lineTo(7, 30);
  ctx.stroke();
  ctx.restore();
}
