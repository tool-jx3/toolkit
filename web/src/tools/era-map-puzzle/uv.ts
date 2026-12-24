/**
 * UV 隱形墨水（規格 F115、3.18）：平常看不到的一則短訊息（每人一則，80 字以內）。UV 版的地圖：
 * 整張照共用的 `@/core/uvLight` 暗下來（從 handout-maker 搬來的 UV 燈），跨時代的記號與痕跡淡淡地發光，
 * 訊息用手寫字（芫荽）以螢光綠寫在地圖範圍的中間，稍微斜一點。
 * 匯出的「UV 版」PNG、GM 一括 ZIP 的 UV 圖、玩家 HTML 的 UV 切換、CCFOLIA 房間的「UV 燈」場景、預覽的 UV 燈都用這裡。
 */
import { faceFont } from '@/core/fonts/faces';
import { paintUvDarkness } from '@/core/uvLight';
import { type CardAt, drawCrossMarks } from './crossMarks';
import { type Doc, MAP_BOX, SHEET_H, SHEET_W, type Side } from './model';
import type { Ctx } from './render';
import { wrapText } from './wrap';

/** 手寫字（芫荽；fonts.ts 先載好） */
export const UV_FONT = (px: number) => faceFont(`400 ${px}px "Iansui", "Noto Sans TC", sans-serif`);
const GLOW = '#b9ffd8';
const HALO = '#39f59a';
const MAX_LINES = 5;

/** 這一邊有沒有 UV 訊息 */
export const hasUv = (d: Doc, side: Side): boolean => d.uv[side].trim() !== '';

/**
 * 訊息的字級與行：從 72 px 縮小到放得下（最多 5 行、地圖範圍寬的 78%）；
 * 行數定了之後把每一行拉得差不多長（不會剩一兩個字自己一行）。
 */
export function layoutUv(ctx: Ctx, text: string): { px: number; lines: string[] } {
  const maxW = MAP_BOX.w * 0.78;
  let px = 72;
  let lines: string[] = [];
  for (; px >= 34; px -= 4) {
    ctx.font = UV_FONT(px);
    lines = wrapText(ctx, text, maxW);
    if (lines.length <= MAX_LINES && lines.length * px * 1.36 <= MAP_BOX.h * 0.8) break;
  }
  px = Math.max(px, 34);
  ctx.font = UV_FONT(px);
  if (lines.length > 1 && !/\n/.test(text.trim())) {
    const even = Math.ceil(ctx.measureText(text.trim()).width / lines.length) + px;
    for (let w = even; w < maxW; w += px / 2) {
      const tried = wrapText(ctx, text, w);
      if (tried.length <= lines.length) {
        lines = tried;
        break;
      }
    }
  }
  return { px, lines };
}

/** 訊息（已經暗下來之後畫） */
function drawUvMessage(ctx: Ctx, text: string): void {
  if (!text.trim()) return;
  ctx.save();
  const { px, lines } = layoutUv(ctx, text);
  ctx.translate(MAP_BOX.x + MAP_BOX.w / 2, MAP_BOX.y + MAP_BOX.h / 2);
  ctx.rotate(-0.045);
  ctx.font = UV_FONT(px);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lh = px * 1.36;
  const top = -((lines.length - 1) * lh) / 2;
  /* 外面一圈暈光，再一層清楚的字 */
  ctx.shadowColor = HALO;
  for (const [blur, alpha] of [
    [28, 0.55],
    [10, 0.9],
  ] as const) {
    ctx.shadowBlur = blur;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = HALO;
    lines.forEach((l, i) => {
      ctx.fillText(l, 0, top + i * lh);
    });
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.fillStyle = GLOW;
  lines.forEach((l, i) => {
    ctx.fillText(l, 0, top + i * lh);
  });
  ctx.restore();
}

/**
 * UV 燈照下去：在已經畫好的整張地圖上（座標 1440 × 1656）暗下來，記號與痕跡發光，寫上訊息。
 * at：預覽拖曳中的牌的位置（記號跟著牌走）
 */
export function drawUvLight(ctx: Ctx, d: Doc, side: Side, at?: CardAt): void {
  paintUvDarkness(ctx, SHEET_W, SHEET_H);
  /* 記號與痕跡淡淡地浮出來（不蓋過訊息） */
  ctx.save();
  ctx.globalAlpha = 0.36;
  ctx.shadowColor = HALO;
  ctx.shadowBlur = 10;
  drawCrossMarks(ctx, d, side, true, at);
  ctx.restore();
  drawUvMessage(ctx, d.uv[side]);
}
