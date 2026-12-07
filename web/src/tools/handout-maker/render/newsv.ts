/**
 * 報紙直書（2026-12-07，規格 F56、3.15；版面本站自己設計）：報頭與日期列照橫書，下面分上中下三段：
 * 右邊上兩段是大標兩行（字級配合高度）與小標，左上是照片與照片說明，本文直書依段由右往左排、排滿一段換下一段。
 */
import { newNewsFields, newsFigure } from '../evidence';
import { rgba, type TextStyle } from './canvas';
import { drawFigure, FIGURE_RATIO } from './figure';
import type { Painter } from './painter';
import { hline, vline } from './surface';
import { columnPitch, drawColumn, flowVerticalPlain, type VRegion, verticalBody } from './vertical';

/** 段數 */
export const NEWS_TIERS = 3;
/** 段與段之間 */
const TIER_GAP = 12;
/** 大標的字級範圍 */
const HEAD_SIZE = { min: 16, max: 34 } as const;

/** 標題分成兩行：第一個空白處；沒有空白時從中間 */
export function splitHeadline(title: string): string[] {
  const t = title.trim();
  if (!t) return [];
  const m = /[\s　]+/.exec(t);
  if (m && m.index > 0) {
    const a = t.slice(0, m.index).trim();
    const b = t.slice(m.index + m[0].length).trim();
    return b ? [a, b] : [a];
  }
  const cs = Array.from(t);
  if (cs.length < 4) return [t];
  const half = Math.ceil(cs.length / 2);
  return [cs.slice(0, half).join(''), cs.slice(half).join('')];
}

export function newspaperVertical(p: Painter, x: number, y: number, w: number, bottom: number) {
  const { ctx, h } = p;
  const ink = h.textColor;
  const news = h.news ?? newNewsFields();
  const right = x + w;
  const total = bottom - y;
  if (!p.check(y + 40, bottom)) return;
  const bandH = (total - TIER_GAP * (NEWS_TIERS - 1)) / NEWS_TIERS;
  const bandTop = (i: number) => y + i * (bandH + TIER_GAP);
  /* 大標與小標：右邊、上兩段的高度 */
  const blockH = bandH * 2 + TIER_GAP;
  let blockW = 0;
  const heads = splitHeadline(h.title);
  if (heads.length) {
    const longest = Math.max(...heads.map((t) => Array.from(t).length));
    const size = Math.max(HEAD_SIZE.min, Math.min(HEAD_SIZE.max, Math.floor(blockH / longest)));
    const hs: TextStyle = p.titleStyle(size, { weight: 900, lineHeight: 1.18 });
    const pitch = columnPitch(hs);
    let k = 0;
    for (const t of heads) {
      for (const c of flowVerticalPlain(ctx, t, { height: blockH, style: hs })) {
        drawColumn(ctx, c, right - pitch * (k + 0.5), y, { style: hs, scale: p.env.scale });
        k++;
      }
    }
    blockW = k * pitch;
  }
  const sub = news.subhead.trim();
  if (sub) {
    const ss: TextStyle = p.style({ size: 15, lineHeight: 1.45, weight: p.font.bold });
    const sp = columnPitch(ss);
    const sx = right - blockW - (blockW ? 10 : 0);
    const off = blockW ? Math.round(ss.size * 1.5) : 0;
    const scols = flowVerticalPlain(ctx, sub, { height: blockH - off, style: ss });
    scols.forEach((c, i) => {
      drawColumn(ctx, c, sx - sp * (i + 0.5), y + off, { style: ss, scale: p.env.scale });
    });
    blockW += (blockW ? 10 : 0) + scols.length * sp;
  }
  if (blockW) {
    vline(ctx, Math.round(right - blockW - 8), y, blockH, 1, rgba(ink, 0.35));
    blockW += 16;
  }
  /* 照片與說明：左上（第一段）；沒有附圖時的剪影（2026-12-07 補充，規格 F80）也放在這裡，寬高比 4：3 */
  let picW = 0;
  const img = p.env.image && h.image ? p.env.image : null;
  const fig = h.image ? null : newsFigure(news);
  if (img || fig) {
    const cap = news.caption.trim();
    const cs = p.style({ size: 11, lineHeight: 1.45, color: rgba(ink, 0.85) });
    const capRows = cap ? p.flowPlain(cap, cs, 9999).length : 0;
    const maxW = Math.max(40, (w - blockW) * 0.46 * (h.imageSize / 90));
    const capH = cap ? Math.min(2, capRows) * cs.size * cs.lineHeight + 4 : 0;
    const maxH = Math.max(24, bandH - capH);
    const nat = img
      ? { width: img.width, height: img.height }
      : { width: maxW, height: maxW * FIGURE_RATIO.vertical };
    let pw = Math.min(maxW, nat.width);
    let ph = (pw * nat.height) / nat.width;
    if (ph > maxH) {
      ph = maxH;
      pw = (ph * nat.width) / nat.height;
    }
    if (img) p.drawImage(x, y, pw, ph, { radius: 0, border: rgba(ink, 0.5) });
    else if (fig) drawFigure(ctx, x, y, Math.round(pw), Math.round(ph), fig, ink);
    if (cap) {
      const rows = p.flowPlain(cap, cs, Math.max(20, pw)).slice(0, 2);
      p.drawRows(rows, x, y + ph + 4, cs);
    }
    picW = pw + 12;
  }
  /* 段與段之間的線 */
  for (let i = 1; i < NEWS_TIERS; i++) {
    const ly = Math.round(bandTop(i) - TIER_GAP / 2);
    const r = i < 2 && blockW ? right - blockW : right;
    hline(ctx, x, ly, r - x, 1, rgba(ink, 0.35));
  }
  const regions: VRegion[] = [];
  for (let i = 0; i < NEWS_TIERS; i++) {
    const r = i < 2 ? right - blockW : right;
    const l = i === 0 ? x + picW : x;
    regions.push({ left: l, right: r, top: bandTop(i) });
  }
  verticalBody(p, regions, bandH, p.style({ size: h.fontSize, lineHeight: 1.65 }));
}
