/**
 * 古文書・手記（2026-12-07，規格 F52、3.14；版面本站自己設計）：
 * 上方一列編號標籤與日期 → 標題（＋印章）與裝飾線 → 附圖 → 本文（格線、朱色的首字）→ 署名與落款的朱印。
 * 直書時：標題在最右邊一行、署名與朱印在最左邊、本文在中間由右往左。
 */
import { measureWidth } from '@/core/scene';
import { type DocFields, newDocFields } from '../evidence';
import type { FlowRow } from '../layout';
import type { Segment } from '../markup';
import { writesVertically } from '../model';
import { type Ctx, fontOf, rgba, rowHeight, type TextStyle } from './canvas';
import type { Painter } from './painter';
import { hline, surface, vline, whole } from './surface';
import { columnPitch, drawColumn, flowVerticalPlain, verticalBody } from './vertical';

/** 朱字的顏色 */
export const RUBRIC = '#b0322a';
const PAD = 40;
const TOP = 34;
/** 本文的行高（字級的倍數） */
const BODY_LH = 1.9;
const SEAL = 30;
/** 首字佔幾行 */
const DROP_ROWS = 2;

export function manuscript(p: Painter): void {
  const { ctx, W, H, h } = p;
  surface(p, whole(p));
  const d: DocFields = h.doc ?? newDocFields();
  const x = PAD;
  const w = W - PAD * 2;
  const bottom = H - PAD;
  let y = TOP;
  y = metaRow(p, d, x, y, w);
  if (writesVertically(h)) vertical(p, d, x, y, w, bottom);
  else horizontal(p, d, x, y, w, bottom);
  /* 細細的內框 */
  ctx.strokeStyle = rgba(h.textColor, 0.22);
  ctx.lineWidth = 1;
  ctx.strokeRect(14.5, 14.5, W - 29, H - 29);
}

/** 編號標籤（左）與日期（右）：一行小字；都空白時不畫 */
function metaRow(p: Painter, d: DocFields, x: number, y: number, w: number): number {
  const tag = d.tag.trim();
  const date = d.date.trim();
  if (!tag && !date) return y;
  const ink = p.h.textColor;
  const ts = p.style({
    size: 12,
    lineHeight: 1.5,
    letterSpacing: 2,
    weight: p.font.bold,
    color: d.rubric ? RUBRIC : rgba(ink, 0.75),
  });
  const ds = p.style({ size: 12, lineHeight: 1.5, letterSpacing: 1, color: rgba(ink, 0.75) });
  const half = tag && date ? w / 2 - 6 : w;
  if (tag) p.drawRows(p.flowPlain(tag, ts, half).slice(0, 1), x, y, ts);
  if (date) p.drawRows(p.flowPlain(date, ds, half, 'right').slice(0, 1), x + w - half, y, ds);
  return y + rowHeight(ts) + 12;
}

/** 標題下的裝飾線（兩段細線中間一個菱形） */
function ornament(ctx: Ctx, cx: number, y: number, half: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(cx - half, y, half - 9, 1);
  ctx.fillRect(cx + 9, y, half - 9, 1);
  ctx.beginPath();
  ctx.moveTo(cx, y - 4.5);
  ctx.lineTo(cx + 4.5, y + 0.5);
  ctx.lineTo(cx, y + 5.5);
  ctx.lineTo(cx - 4.5, y + 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 落款的朱印：方形朱底、白字（署名的第一個字） */
function seal(p: Painter, x: number, y: number, ch: string): void {
  const { ctx } = p;
  ctx.save();
  ctx.fillStyle = RUBRIC;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(x, y, SEAL, SEAL);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 2.5, y + 2.5, SEAL - 5, SEAL - 5);
  ctx.font = fontOf({ family: p.font.family, weight: p.font.bold, size: 19 });
  ctx.fillStyle = '#fbf3e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch, x + SEAL / 2, y + SEAL / 2 + 0.5);
  ctx.restore();
}

/** 片段的前 n 個字與其餘的部分 */
export function splitSegments(segs: readonly Segment[], n: number): [Segment[], Segment[]] {
  const head: Segment[] = [];
  const tail: Segment[] = [];
  let left = n;
  for (const s of segs) {
    const cs = Array.from(s.text);
    if (left >= cs.length) {
      head.push({ ...s });
      left -= cs.length;
    } else if (left <= 0) tail.push({ ...s });
    else {
      head.push({ text: cs.slice(0, left).join(''), censored: s.censored });
      tail.push({ text: cs.slice(left).join(''), censored: s.censored });
      left = 0;
    }
  }
  return [head, tail];
}

/* ---------- 橫書 ---------- */

function horizontal(p: Painter, d: DocFields, x: number, y0: number, w: number, bottom: number) {
  const { ctx, h } = p;
  const ink = h.textColor;
  const accent = d.rubric ? RUBRIC : ink;
  let y = y0;
  if (h.title.trim() || p.hasStamp) {
    y += p.headerRow(h.title, x, y, w, p.titleStyle(24), 'center');
    if (h.title.trim()) {
      y += 12;
      ornament(
        ctx,
        x + (p.hasStamp ? w - 52 : w) / 2,
        y,
        Math.min(120, w * 0.3),
        rgba(accent, 0.8),
      );
      y += 6;
    }
    y += 18;
  }
  const ih = p.imageBlock(x, y, w, { radius: 2, border: rgba(ink, 0.25) });
  if (ih) y += ih + 18;
  /* 署名：最下面靠右（朱字時右邊是朱印） */
  const sig = d.signature.trim();
  const ss = p.style({ size: 17, lineHeight: 1.4, letterSpacing: 2 });
  let bodyBottom = bottom;
  if (sig) {
    const sh = Math.max(rowHeight(ss), d.rubric ? SEAL : 0);
    const sy = bottom - sh;
    const avail = Math.max(10, w - (d.rubric ? SEAL + 8 : 0));
    const rows = p.flowPlain(sig, ss, avail, 'right').slice(0, 1);
    p.drawRows(rows, x, sy + (sh - rowHeight(ss)) / 2, ss);
    if (d.rubric) seal(p, x + w - SEAL, sy, Array.from(sig)[0] ?? '');
    bodyBottom = sy - 14;
  }
  if (!p.check(y, bodyBottom)) return;
  const s = p.style({ size: h.fontSize, lineHeight: BODY_LH });
  const lh = rowHeight(s);
  const rowCap = Math.max(0, Math.floor((bodyBottom - y) / lh + 1e-6));
  ruleHorizontal(ctx, d, x, y, w, rowCap, lh, ink);
  const lines = p.bodyLines();
  if (!lines.length) return;
  /* 朱色的首字：佔兩行的大字（第一個字不是塗黑、不是空白時） */
  const first = lines[0][0];
  const firstCh = first && !first.censored ? Array.from(first.text)[0] : undefined;
  const drop = d.rubric && !!firstCh && firstCh.trim() !== '';
  const placed: { row: FlowRow; x: number }[] = [];
  if (drop && firstCh) {
    const dropSize = Math.round(lh * DROP_ROWS - s.size * 0.5);
    const dfont = fontOf({ family: p.font.family, weight: p.font.bold, size: dropSize });
    const dropW = measureWidth(ctx, dfont, firstCh) + 10;
    /* 前兩行縮排（首字的寬）：一行一行排，第一段放不滿兩行時接著下一段 */
    const queue: Segment[][] = [splitSegments(lines[0], 1)[1], ...lines.slice(1)];
    for (let r = 0; r < DROP_ROWS && queue.length; r++) {
      const para = queue[0];
      const rows = p.flowBody([para], Math.max(10, w - dropW), s, h.align);
      const row = rows[0];
      if (!row) {
        queue.shift();
        continue;
      }
      placed.push({ row, x: x + dropW });
      if (rows.length > 1) queue[0] = trimStart(splitSegments(para, row.cells.length)[1]);
      else queue.shift();
    }
    for (const r of p.flowBody(queue, w, s, h.align)) placed.push({ row: r, x });
    if (rowCap >= 1) {
      ctx.save();
      ctx.font = dfont;
      ctx.fillStyle = RUBRIC;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(firstCh, x, y + Math.min(DROP_ROWS, rowCap) * lh * 0.5 + 1);
      ctx.restore();
    }
  } else for (const r of p.flowBody(lines, w, s, h.align)) placed.push({ row: r, x });
  if (placed.length > rowCap) p.overflow = true;
  placed.slice(0, rowCap).forEach((it, i) => {
    p.drawRows([it.row], it.x, y + i * lh, s);
  });
}

/** 去掉開頭的空白（首字後面接著的那一行從第三行開始時） */
function trimStart(segs: Segment[]): Segment[] {
  const out = segs.map((s) => ({ ...s }));
  while (out.length && !out[0].censored) {
    out[0].text = out[0].text.replace(/^\s+/, '');
    if (out[0].text) break;
    out.shift();
  }
  return out;
}

/** 橫書的格線（跟著本文的行） */
function ruleHorizontal(
  ctx: Ctx,
  d: DocFields,
  x: number,
  y: number,
  w: number,
  rows: number,
  lh: number,
  ink: string,
): void {
  if (d.rule === 'none' || rows <= 0) return;
  ctx.save();
  if (d.rule === 'emboss') {
    for (let k = 1; k <= rows; k++) {
      const ly = Math.round(y + k * lh - 3);
      hline(ctx, x, ly, w, 1, rgba(ink, 0.09));
      hline(ctx, x, ly + 1, w, 1, 'rgba(255, 255, 255, 0.4)');
    }
  } else if (d.rule === 'lined') {
    for (let k = 1; k <= rows; k++)
      hline(ctx, x, Math.round(y + k * lh - 3), w, 1, 'rgba(70, 110, 170, 0.3)');
    vline(ctx, x - 12, y - 6, rows * lh + 6, 1, 'rgba(190, 60, 50, 0.4)');
  } else {
    const c = rgba(ink, 0.11);
    for (let k = 0; k <= rows; k++) hline(ctx, x, Math.round(y + k * lh), w, 1, c);
    for (let gx = 0; gx <= w + 0.5; gx += lh) vline(ctx, Math.round(x + gx), y, rows * lh, 1, c);
  }
  ctx.restore();
}

/* ---------- 直書 ---------- */

function vertical(p: Painter, d: DocFields, x: number, y0: number, w: number, bottom: number) {
  const { ctx, h } = p;
  const ink = h.textColor;
  const accent = d.rubric ? RUBRIC : ink;
  let top = y0;
  const ih = p.imageBlock(x, top, w, { radius: 2, border: rgba(ink, 0.25) });
  if (ih) top += ih + 16;
  if (!p.check(top + 40, bottom)) return;
  const height = bottom - top;
  let right = x + w;
  /* 標題：最右邊（粗體、可以好幾行） */
  const ts = p.titleStyle(22, { lineHeight: 1.45 });
  const tcols = flowVerticalPlain(ctx, h.title, { height, style: ts });
  const tp = columnPitch(ts);
  tcols.forEach((c, i) => {
    drawColumn(ctx, c, right - tp * (i + 0.5), top, { style: ts, scale: p.env.scale });
  });
  const titleW = tcols.length * tp;
  if (p.hasStamp) {
    const len = tcols[0]?.length ?? 0;
    if (tcols.length && top + len + 52 <= bottom) p.stamp(right - tp / 2 - 20, top + len + 12);
    else p.stamp(x, bottom - 40);
  }
  if (tcols.length) {
    const lx = Math.round(right - titleW - 8);
    vline(ctx, lx, top, height, 1, rgba(accent, 0.7));
    vline(ctx, lx - 3, top, height, 1, rgba(accent, 0.4));
    right = lx - 14;
  }
  /* 署名：最左邊、靠下（朱印在最下面） */
  let left = x;
  const sig = d.signature.trim();
  if (sig) {
    const ss: TextStyle = p.style({ size: 17, lineHeight: 1.5, letterSpacing: 2 });
    const sealH = d.rubric ? SEAL + 8 : 0;
    const scols = flowVerticalPlain(ctx, sig, { height: height - sealH, style: ss });
    const sp = columnPitch(ss);
    scols.forEach((c, i) => {
      const cx = x + sp * (scols.length - i - 0.5);
      drawColumn(ctx, c, cx, bottom - sealH - c.length, { style: ss, scale: p.env.scale });
    });
    if (d.rubric)
      seal(
        p,
        x + (sp * Math.max(1, scols.length) - SEAL) / 2,
        bottom - SEAL,
        Array.from(sig)[0] ?? '',
      );
    left = x + Math.max(sp * scols.length, d.rubric ? SEAL : 0) + 16;
  }
  const s = p.style({ size: h.fontSize, lineHeight: BODY_LH });
  ruleVertical(ctx, d, left, right, top, height, s, ink);
  verticalBody(p, [{ left, right, top }], height, s, {
    firstColor: d.rubric ? RUBRIC : undefined,
  });
}

/** 直書的格線：行與行之間的直線；方格是一字一格的稿紙 */
function ruleVertical(
  ctx: Ctx,
  d: DocFields,
  left: number,
  right: number,
  top: number,
  height: number,
  s: TextStyle,
  ink: string,
): void {
  if (d.rule === 'none') return;
  const pitch = columnPitch(s);
  const cols = Math.max(0, Math.floor((right - left) / pitch + 1e-6));
  if (!cols) return;
  ctx.save();
  if (d.rule === 'emboss') {
    for (let k = 0; k <= cols; k++) {
      const lx = Math.round(right - k * pitch);
      vline(ctx, lx, top, height, 1, rgba(ink, 0.09));
      vline(ctx, lx + 1, top, height, 1, 'rgba(255, 255, 255, 0.4)');
    }
  } else if (d.rule === 'lined') {
    for (let k = 0; k <= cols; k++)
      vline(ctx, Math.round(right - k * pitch), top, height, 1, 'rgba(70, 110, 170, 0.3)');
  } else {
    const c = rgba(ink, 0.11);
    const cell = s.size + (s.letterSpacing ?? 0);
    const n = Math.floor(height / cell + 1e-6);
    for (let k = 0; k < cols; k++) {
      const cx = right - (k + 0.5) * pitch;
      const x0 = Math.round(cx - cell / 2);
      vline(ctx, x0, top, n * cell, 1, c);
      vline(ctx, Math.round(cx + cell / 2), top, n * cell, 1, c);
      for (let j = 0; j <= n; j++)
        hline(ctx, x0, Math.round(top + j * cell), Math.round(cell), 1, c);
    }
  }
  ctx.restore();
}
