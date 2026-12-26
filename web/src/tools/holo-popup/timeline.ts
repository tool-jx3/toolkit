/** 一次彈出的時間表（純計算）：一條光亮起 → 展開 → 穩定 → 字打出來 → 停住 → 關掉 */
import type { OpeningId, PopupDoc } from './model';

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const span = (t: number, a: number, b: number): number =>
  b <= a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a));
export const easeOut = (v: number, p = 3): number => 1 - (1 - clamp01(v)) ** p;
export const smooth = (v: number): number => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

/** 展開要多久（秒，1 倍速） */
export const OPEN_SECONDS: Record<OpeningId, number> = {
  beam: 0.5,
  side: 0.5,
  scan: 0.75,
  frame: 0.8,
  blocks: 0.7,
  shutter: 0.6,
  glitch: 0.65,
  project: 0.85,
  iris: 0.55,
  zoom: 0.5,
};
export type PhaseId = 'wait' | 'light' | 'open' | 'settle' | 'type' | 'hold' | 'close' | 'rest';
export interface Plan {
  /** 每一段的開頭；最後一個是全長 */
  light: number;
  open: number;
  settle: number;
  type: number;
  hold: number;
  close: number;
  total: number;
}
export function planOf(
  d: Pick<PopupDoc, 'opening' | 'speed' | 'hold' | 'closing' | 'typing'>,
  /** 要打出來的字有幾行（整張的圖是 0） */
  lines: number,
): Plan {
  const k = 100 / d.speed;
  const light = 0.05 * k;
  const open = light + 0.25 * k;
  const settle = open + OPEN_SECONDS[d.opening] * k;
  const type = settle + 0.35 * k;
  const hold = type + (d.typing && lines ? Math.min(6, Math.max(0.4, lines * 0.16)) * k : 0);
  const close = hold + d.hold / 10;
  const total = close + (d.closing === 'stay' ? 0 : 0.45 * k);
  return { light, open, settle, type, hold, close, total };
}
export interface Moment {
  phase: PhaseId;
  /** 這一段走到哪裡（0～1） */
  u: number;
  /** 這一段開始幾秒了 */
  since: number;
}
export function momentAt(p: Plan, t: number, stays: boolean): Moment {
  const at = (phase: PhaseId, a: number, b: number): Moment => ({
    phase,
    u: span(t, a, b),
    since: t - a,
  });
  if (t < p.light) return at('wait', 0, p.light);
  if (t < p.open) return at('light', p.light, p.open);
  if (t < p.settle) return at('open', p.open, p.settle);
  if (t < p.type) return at('settle', p.settle, p.type);
  if (t < p.hold) return at('type', p.type, p.hold);
  if (t < p.close) return at('hold', p.hold, p.close);
  if (stays) return { phase: 'rest', u: 1, since: 0 };
  return at('close', p.close, p.total);
}
/** 停住看成品的時間點 */
export const restTime = (p: Plan): number => p.hold + (p.close - p.hold) * 0.6;
