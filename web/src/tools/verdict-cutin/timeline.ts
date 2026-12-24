/** 一次判定的時間表（純計算）：前段報劇本名，後段亮出結果，最後退場 */
import type { CutinDoc } from './model';

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const span = (u: number, a: number, b: number): number =>
  b <= a ? (u >= b ? 1 : 0) : clamp01((u - a) / (b - a));
export const easeOut = (v: number): number => 1 - (1 - clamp01(v)) ** 3;
export const easeInOut = (v: number): number => {
  const x = clamp01(v);
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
};
/** 衝過頭一點再回來 */
export const overshoot = (v: number): number => {
  const x = clamp01(v) - 1;
  return 1 + 2.4 * x ** 3 + 1.4 * x ** 2;
};

/** 各段的時間（秒） */
export interface Acts {
  total: number;
  /** 一角亮起、劇本名的第一個字與最後一個字、轉成整個形狀 */
  light: number;
  type: [number, number];
  turn: [number, number];
  /** 判定的字、其他小字到位 */
  land: [number, number];
  exit: [number, number];
}
export function acts(d: Pick<CutinDoc, 'seconds' | 'title' | 'exit'>): Acts {
  const total = d.seconds / 10;
  /* 沒有劇本名就直接亮出結果 */
  const intro = d.title.trim() ? Math.min(1.45, total * 0.4) : Math.min(0.35, total * 0.12);
  const turn = Math.min(0.4, total * 0.12);
  const land = Math.min(0.55, total * 0.16);
  const out = d.exit === 'stay' ? total : total - Math.min(0.45, total * 0.12);
  return {
    total,
    light: intro * 0.3,
    type: [intro * 0.12, intro * 0.62],
    turn: [intro, intro + turn],
    land: [intro + turn * 0.45, intro + turn * 0.45 + land],
    exit: [out, d.exit === 'stay' ? total + 1 : total - 0.03],
  };
}
/** 停住看成品的時間點：字都到位、還沒退場 */
export const restTime = (a: Acts): number => (a.land[1] + 0.25 + Math.min(a.exit[0], a.total)) / 2;
