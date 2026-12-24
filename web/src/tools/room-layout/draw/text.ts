/**
 * 畫布上的文字：字型清單、逐字的字距、縮到放得下、直書（一字一格往下排）。
 */

import { defineFontChoices, FALLBACK_STACK } from '@/core/fonts';
import { faceFont } from '@/core/fonts/faces';
import type { FontId, RuleStyle } from '../model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 標題的字型（family 是要載入的 Google Fonts；stack 是畫布用的字型堆疊） */
const FONT_LIST = defineFontChoices<{ id: FontId; cjk: string }>([
  { family: 'Noto Serif TC', weight: 700, data: { id: 'serif', cjk: 'Noto Serif TC' } },
  { family: 'Noto Sans TC', weight: 700, data: { id: 'sans', cjk: 'Noto Sans TC' } },
  { family: 'Cormorant Garamond', weight: 600, data: { id: 'latinSerif', cjk: 'Noto Serif TC' } },
  { family: 'Inter', weight: 600, data: { id: 'latinSans', cjk: 'Noto Sans TC' } },
  { family: 'Huninn', weight: 400, data: { id: 'rounded', cjk: 'Huninn' } },
]);

export interface FontSpec {
  family: string;
  weight: number;
  /** 中文字要另外載入的字型（和 family 相同時不另外載） */
  cjk: string;
  stack: string;
}

const stackOf = (family: string, cjk: string) =>
  family === cjk ? `"${family}", ${FALLBACK_STACK}` : `"${family}", "${cjk}", ${FALLBACK_STACK}`;

export function titleFont(id: FontId): FontSpec {
  const f = FONT_LIST.find((x) => x.data.id === id) ?? FONT_LIST[0];
  return {
    family: f.font.family,
    weight: f.font.weight,
    cjk: f.data.cjk,
    stack: stackOf(f.font.family, f.data.cjk),
  };
}

/** 規則帶的字樣：襯線（底線）、無襯線（前面一顆菱形）、標籤（前面一條直槓） */
export const RULE_FONTS: Record<RuleStyle, { spec: FontSpec; trackEm: number; cap: number }> = {
  serif: {
    spec: {
      family: 'Cormorant Garamond',
      weight: 600,
      cjk: 'Noto Serif TC',
      stack: stackOf('Cormorant Garamond', 'Noto Serif TC'),
    },
    trackEm: 0.2,
    cap: 0.42,
  },
  sans: {
    spec: {
      family: 'Inter',
      weight: 600,
      cjk: 'Noto Sans TC',
      stack: stackOf('Inter', 'Noto Sans TC'),
    },
    trackEm: 0.16,
    cap: 0.34,
  },
  tag: {
    spec: {
      family: 'Inter',
      weight: 700,
      cjk: 'Noto Sans TC',
      stack: stackOf('Inter', 'Noto Sans TC'),
    },
    trackEm: 0.1,
    cap: 0.36,
  },
};

/** 介面小字（外框上下的小字、預覽的標示） */
export const UI_FONT: FontSpec = {
  family: 'Inter',
  weight: 500,
  cjk: 'Noto Sans TC',
  stack: stackOf('Inter', 'Noto Sans TC'),
};

export const fontOf = (spec: FontSpec, size: number, weight = spec.weight): string =>
  faceFont(`${weight} ${Math.max(1, size).toFixed(2)}px ${spec.stack}`);

/** 逐字加字距的寬度 */
export function trackedWidth(ctx: Ctx, chars: readonly string[], tracking: number): number {
  let w = 0;
  for (const c of chars) w += ctx.measureText(c).width;
  return w + tracking * Math.max(0, chars.length - 1);
}

/**
 * 一行字（逐字加字距），x 依 align 是左端、中央或右端，y 是字的中線（textBaseline middle）。
 * 回傳畫出來的寬度。
 */
export function drawTracked(
  ctx: Ctx,
  textValue: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'center' | 'right' = 'center',
  mode: 'fill' | 'stroke' = 'fill',
): number {
  const chars = Array.from(textValue);
  const w = trackedWidth(ctx, chars, tracking);
  let cx = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const c of chars) {
    if (mode === 'stroke') ctx.strokeText(c, cx, y);
    else ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + tracking;
  }
  return w;
}

/**
 * 找放得下的字級：從 size 開始，寬度超過 maxWidth 時等比縮小（字距跟著縮）；最小 minSize。
 * 回傳字級與縮放後的字距。
 */
export function fitTracked(
  ctx: Ctx,
  textValue: string,
  spec: FontSpec,
  size: number,
  tracking: number,
  maxWidth: number,
  minSize = 6,
): { size: number; tracking: number } {
  const chars = Array.from(textValue);
  let s = size;
  let t = tracking;
  for (let i = 0; i < 3; i++) {
    ctx.font = fontOf(spec, s);
    const w = trackedWidth(ctx, chars, t);
    if (w <= maxWidth || s <= minSize) break;
    const k = maxWidth / w;
    s = Math.max(minSize, s * k * 0.98);
    t = tracking * (s / size);
  }
  ctx.font = fontOf(spec, s);
  return { size: s, tracking: t };
}

/** 直書：一字一格由上往下，x 是中線，y 是第一個字的上緣；回傳總高 */
export function drawVertical(
  ctx: Ctx,
  textValue: string,
  x: number,
  y: number,
  size: number,
  tracking: number,
  mode: 'fill' | 'stroke' = 'fill',
): number {
  const chars = Array.from(textValue);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let cy = y + size / 2;
  for (const c of chars) {
    if (c === ' ') {
      cy += size * 0.5 + tracking;
      continue;
    }
    if (mode === 'stroke') ctx.strokeText(c, x, cy);
    else ctx.fillText(c, x, cy);
    cy += size + tracking;
  }
  return cy - y - size / 2;
}

/** 直書的總高（字級 size、字距 tracking） */
export function verticalHeight(textValue: string, size: number, tracking: number): number {
  const chars = Array.from(textValue);
  let h = 0;
  for (const c of chars) h += (c === ' ' ? size * 0.5 : size) + tracking;
  return Math.max(0, h - tracking);
}
