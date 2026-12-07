/**
 * 直書（2026-12-07，規格 F54）：本文的片段（含塗黑）用共用的 `layoutVertical`（core/richtext）排成直行，再逐格畫：
 * 正立的字置中、轉 90° 的字（括號、破折號、半形英數）以字格中心旋轉、縱中橫橫向壓縮放進一格。
 * 塗黑沿著行畫成直條（同一行裡相鄰的塗黑字合成一條；頭尾的留白同橫書）。
 */

import {
  layoutVertical,
  type RichDoc,
  tcyScaleX,
  type VerticalCell,
  type VerticalColumn,
} from '@/core/richtext';
import { fontMetrics } from '@/core/scene';
import { isCensor, padLeft, padRight, runsOf } from '../layout';
import type { Segment } from '../markup';
import { type Ctx, fontOf, measurer, roundRectPath, type TextStyle } from './canvas';
import type { Painter } from './painter';

export interface VFlowOptions {
  /** 一行的長度 */
  height: number;
  style: TextStyle;
  /** 塗黑頭尾的留白 */
  censorPad?: number;
}

/** 本文的片段排成直行 */
export function flowVertical(
  ctx: Ctx,
  lines: readonly (readonly Segment[])[],
  o: VFlowOptions,
): VerticalColumn[] {
  const doc: RichDoc = { lines: lines.map((segs) => ({ runs: runsOf(segs) })) };
  const measure = measurer(ctx, o.style);
  const pad = o.censorPad ?? 0;
  return layoutVertical(doc, {
    height: o.height,
    size: o.style.size,
    measure: (t) => measure(t),
    spacing: o.style.letterSpacing ?? 0,
    pad: (run) => ({
      before: padLeft(run.highlight) ? pad : 0,
      after: padRight(run.highlight) ? pad : 0,
    }),
  });
}

/** 一般文字（沒有塗黑）排成直行 */
export function flowVerticalPlain(ctx: Ctx, text: string, o: VFlowOptions): VerticalColumn[] {
  const t = text.trim();
  if (!t) return [];
  const lines = t
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((x) => (x ? [{ text: x, censored: false }] : []));
  return flowVertical(ctx, lines, o);
}

export interface VDrawOptions {
  style: TextStyle;
  /** 畫布倍率（發光用） */
  scale: number;
  /** 解讀後：塗黑條改用這個顏色（字照樣畫） */
  censorFill?: string;
  /** 第一個字的顏色（古文書的朱字） */
  firstColor?: string;
}

/** 行與行的間距（行的中心到中心） */
export const columnPitch = (s: Pick<TextStyle, 'size' | 'lineHeight'>): number =>
  s.size * s.lineHeight;

/**
 * 畫一行：cx 是這一行的中心 x、top 是行首的 y。
 * 正立的字以「字格中心」對齊（textBaseline middle），轉 90° 的字以字格中心旋轉。
 */
export function drawColumn(
  ctx: Ctx,
  col: VerticalColumn,
  cx: number,
  top: number,
  o: VDrawOptions,
  first = false,
): void {
  const s = o.style;
  const font = fontOf(s);
  const m = fontMetrics(ctx, font, s.size);
  const across = m.ascent + m.descent;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = s.color;
  if (s.glow) {
    ctx.shadowColor = s.glow.color;
    ctx.shadowBlur = s.glow.blur * o.scale;
  }
  /* 塗黑：同一行裡相鄰的塗黑格合成一條 */
  let bar: { y0: number; y1: number } | null = null;
  const bars: { y0: number; y1: number }[] = [];
  for (const c of col.cells) {
    if (!isCensor(c.run.highlight)) {
      bar = null;
      continue;
    }
    if (bar) bar.y1 = c.y + c.adv;
    else {
      bar = { y0: c.y, y1: c.y + c.adv };
      bars.push(bar);
    }
  }
  if (bars.length) {
    if (o.censorFill) ctx.fillStyle = o.censorFill;
    for (const b of bars) {
      ctx.beginPath();
      roundRectPath(ctx, cx - across / 2, top + b.y0, across, b.y1 - b.y0, 2);
      ctx.fill();
    }
    ctx.fillStyle = s.color;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let firstDone = !first;
  for (const c of col.cells) {
    if (c.text === ' ' || c.text === '\t' || c.text === '　') continue;
    const cy = top + cellCenter(c);
    if (!firstDone && o.firstColor && !isCensor(c.run.highlight)) {
      ctx.fillStyle = o.firstColor;
      drawCell(ctx, c, cx, cy, s.size);
      ctx.fillStyle = s.color;
      firstDone = true;
      continue;
    }
    firstDone = true;
    drawCell(ctx, c, cx, cy, s.size);
  }
  ctx.restore();
}

/** 字格中心（從行首量） */
export const cellCenter = (c: VerticalCell): number => c.y + c.before + c.body / 2;

/** 直書時放在字格正中央的句讀（台灣的標點）：依墨跡置中，不受字型原本的位置影響 */
const CENTER_PUNCT = new Set(Array.from('、。，．！？'));

function drawCell(ctx: Ctx, c: VerticalCell, cx: number, cy: number, size: number): void {
  if (c.orient === 'upright') {
    if (CENTER_PUNCT.has(c.text)) {
      const m = ctx.measureText(c.text);
      const dx = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
      const dy = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      ctx.fillText(
        c.text,
        cx + (Number.isFinite(dx) ? dx : 0),
        cy + (Number.isFinite(dy) ? dy : 0),
      );
      return;
    }
    ctx.fillText(c.text, cx, cy);
    return;
  }
  ctx.save();
  ctx.translate(cx, cy);
  if (c.orient === 'rotate') ctx.rotate(Math.PI / 2);
  else {
    const k = tcyScaleX(ctx.measureText(c.text).width, size);
    if (k !== 1) ctx.scale(k, 1);
  }
  ctx.fillText(c.text, 0, 0);
  ctx.restore();
}

/** 一個放直行的範圍（行從 right 往左排，每行 pitch 寬、從 top 開始） */
export interface VRegion {
  left: number;
  right: number;
  top: number;
}

/** 這個範圍放得下幾行 */
export const regionCapacity = (r: VRegion, pitch: number): number =>
  Math.max(0, Math.floor((r.right - r.left) / pitch + 1e-6));

/**
 * 依序把行放進好幾個範圍（每個範圍從右往左），回傳每一行的位置；放不下的行不畫（clipped）。
 */
export function placeColumns(
  cols: readonly VerticalColumn[],
  regions: readonly VRegion[],
  pitch: number,
): { placed: { col: VerticalColumn; cx: number; top: number; index: number }[]; clipped: boolean } {
  const placed: { col: VerticalColumn; cx: number; top: number; index: number }[] = [];
  let i = 0;
  for (const r of regions) {
    const cap = regionCapacity(r, pitch);
    for (let k = 0; k < cap && i < cols.length; k++, i++)
      placed.push({ col: cols[i], cx: r.right - pitch * (k + 0.5), top: r.top, index: i });
  }
  return { placed, clipped: i < cols.length };
}

/**
 * 本文直書：排進好幾個範圍（每個範圍從右往左），放不下的行不畫並記下 overflow。回傳用掉的行。
 */
export function verticalBody(
  p: Painter,
  regions: readonly VRegion[],
  height: number,
  s: TextStyle,
  o: { firstColor?: string } = {},
): { col: VerticalColumn; cx: number; top: number; index: number }[] {
  const lines = p.bodyLines();
  if (!lines.length) return [];
  const cols = flowVertical(p.ctx, lines, {
    height,
    style: s,
    censorPad: Math.max(2, s.size * 0.25),
  });
  const { placed, clipped } = placeColumns(cols, regions, columnPitch(s));
  if (clipped) p.overflow = true;
  for (const it of placed)
    drawColumn(
      p.ctx,
      it.col,
      it.cx,
      it.top,
      { style: s, scale: p.env.scale, censorFill: p.censorFill, firstColor: o.firstColor },
      it.index === 0,
    );
  return placed;
}
