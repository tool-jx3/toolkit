/** 範圍、選項與時間的算法（不畫圖，測試也會用到） */
import { type Plan, SETTLE } from './plan';
import type { Staging } from './staging';

export const TOOL_ID = 'game-vfx';

export const KINDS = [
  ['shot', '投射物'],
  ['beam', '光束'],
  ['area', '範圍招式'],
  ['burst', '爆發與斬擊'],
  ['vortex', '漩渦'],
  ['shield', '護盾'],
  ['smoke', '煙霧'],
  ['field', '場景物件'],
  ['screen', '整個畫面'],
] as const;
export type Kind = (typeof KINDS)[number][0];
export const ELEMENTS = [
  ['fire', '火焰'],
  ['ice', '冰霜'],
  ['storm', '雷電'],
  ['arcane', '奧術'],
  ['light', '聖光'],
  ['dark', '黑暗'],
  ['shadow', '暗影'],
  ['nature', '自然'],
  ['water', '水流'],
  ['wind', '風'],
  ['sand', '沙塵'],
  ['poison', '劇毒'],
  ['astral', '星界'],
] as const;
export type Element = (typeof ELEMENTS)[number][0];

export const SIZES = [
  '800x800',
  '1280x720',
  '1920x1080',
  '720x1280',
  '960x540',
  '400x400',
] as const;
export const FPS_CHOICES = [12, 15, 20, 24, 30] as const;
export const MAX_SPIN = 3;
/** 同一種特效可以換幾種排法 */
export const TAKES = 20;
export const LIMITS = {
  hold: [0.5, 12],
  reach: [1, 24],
  speed: [0.25, 3],
  saturation: [0, 2],
  bright: [0.3, 2],
} as const;

/* ---------- 時間 ---------- */
/** 播哪一段、多長（特效自己的秒數）；循環時最後 fade 秒和前面疊在一起，頭尾就接得起來 */
export interface Cut {
  plan: Plan;
  from: number;
  length: number;
  fade: number;
}
export const canLoop = (s: Staging): boolean =>
  s.act !== 'screen' && (s.act !== 'once' || !!s.steady);
/** 要維持多久由使用者決定（自己演完的特效、固定長度的循環用不到） */
export const canHold = (s: Staging, loop: boolean): boolean =>
  s.act !== 'once' && s.act !== 'screen' && (loop || s.act !== 'fly');

/** 一下一下揮劍的週期：循環要剛好是整數次 */
export const SWING = 1.8;

/** 循環的那一段；longer 是「維持多久」之類的設定比原本多幾秒 */
export function loopCut(s: Staging, plan: Plan, longer = 0): Cut {
  if (s.act === 'once') {
    const [a, b] = s.steady ?? [0, s.seconds];
    const fade = Math.min(0.6, (b - a) * 0.3);
    return { plan, from: a + fade, length: Math.max(fade, b + longer - a - fade), fade };
  }
  const beats = Math.max(1, Math.round(plan.hold / SWING));
  const length = s.act === 'swing' ? beats * SWING : plan.hold;
  const fade = Math.min(0.6, length * 0.4);
  const start = (s.act === 'fly' ? (s.form ?? 0) + SETTLE : (s.rise ?? 0)) + fade;
  const until = start + length + 0.2;
  return {
    plan:
      s.act === 'fly'
        ? { ...plan, follow: true, reach: (until - (s.form ?? 0)) * (s.speed ?? 1) }
        : { ...plan, hold: until - (s.rise ?? 0) },
    from: start,
    length,
    fade,
  };
}
/** 循環的第 t 秒（0～length）：主要的那一格在哪裡，疊上去的在哪裡、占多少 */
export function seamAt({ from, length, fade }: Cut, t: number) {
  const over = t - (length - fade);
  return {
    at: from + t,
    under: over > 0 ? { at: from + t - length, part: Math.min(1, over / fade) } : null,
  };
}
