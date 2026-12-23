/** 一頁的共用設定：單位、字級、顏色、字型 */
import type { Shape } from '@/core/vector';
import { alpha, mix } from '@/core/vector/kit';
import type { Fonts, Measure, Run } from './flow';
import type { Colors, Look, RuleDoc } from './model';

/** 1 mm 是幾 px（192 dpi） */
export const MM = 192 / 25.4;
export const PT = 192 / 72;

export interface Env {
  d: RuleDoc;
  look: Look;
  c: Colors;
  fonts: Fonts;
  measure: Measure;
  /** 內文字級、行高 */
  em: number;
  lead: number;
}
export const envOf = (d: RuleDoc, fonts: Fonts, measure: Measure): Env => {
  const em = d.size * PT;
  const { look } = d;
  return { d, look, c: look.colors, fonts, measure, em, lead: (em * d.leading) / 100 };
};
/** 畫好的一塊：下面是圖形，runs 是一般的字（PDF 裡是真的文字） */
export interface Ink {
  under: Shape[];
  runs: Run[];
}
export const ink = (): Ink => ({ under: [], runs: [] });
export const merge = (to: Ink, ...from: Ink[]): Ink => {
  for (const f of from) {
    to.under.push(...f.under);
    to.runs.push(...f.runs);
  }
  return to;
};
export const muted = (c: Colors, t = 0.3): string => mix(c.ink, c.paper, t);
export { alpha, mix };
/** 一格一格的小圓點（網點底）；用一條路徑畫完 */
export function dotted(
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  r: number,
): string {
  let d = '';
  let row = 0;
  for (let v = y + step / 2; v < y + h; v += step * 0.75, row++)
    for (let u = x + (row % 2 ? step : step / 2); u < x + w; u += step)
      d += `M${(u - r).toFixed(1)} ${v.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  return d;
}
/** 圓角框的路徑 */
export const roundPath = (x: number, y: number, w: number, h: number, r0: number): string => {
  const r = Math.max(0, Math.min(r0, w / 2, h / 2));
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
};
