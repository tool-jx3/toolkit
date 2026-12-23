/** 什麼時候從哪個數字變到哪個數字（純計算） */
import { countSteps, halfWidth } from './values';

export const MODES = ['once', 'count', 'list'] as const;
export type Mode = (typeof MODES)[number];
/** 一次最多變幾次 */
export const MAX_STEPS = 60;
export const MAX_LIST = 24;

export interface Timing {
  mode: Mode;
  from: string;
  to: string;
  list: string;
  /** 變完再變回一開始的數字 */
  back: boolean;
  /** 以下都是秒 */
  lead: number;
  change: number;
  hold: number;
  tick: number;
  tail: number;
}
export interface Plan {
  values: string[];
  lead: number;
  /** 變一次花幾秒 */
  change: number;
  /** 變完到下一次開始變 */
  hold: number;
  tail: number;
  duration: number;
}
export function valuesOf(d: Timing): string[] {
  const list = d.list
    .split('\n')
    .map((s) => halfWidth(s.trim()))
    .filter(Boolean)
    .slice(0, MAX_LIST);
  const [from, to] = [halfWidth(d.from.trim()) || '0', halfWidth(d.to.trim()) || '0'];
  const out =
    d.mode === 'list' && list.length
      ? list
      : d.mode === 'count'
        ? countSteps(from, to, MAX_STEPS)
        : [from, to];
  if (out.length < 2) out.push(out[0]!);
  if (d.back && d.mode !== 'count' && out.at(-1) !== out[0]) out.push(out[0]!);
  return out;
}
export function planOf(d: Timing): Plan {
  const values = valuesOf(d);
  const counting = d.mode === 'count';
  const change = counting ? Math.min(d.change, d.tick) : d.change;
  const hold = counting ? d.tick - change : d.hold;
  const n = values.length - 1;
  return {
    values,
    lead: d.lead,
    change,
    hold,
    tail: d.tail,
    duration: d.lead + n * change + (n - 1) * hold + d.tail,
  };
}

export interface Moment {
  /** 第幾次變化（0 起） */
  index: number;
  from: string;
  to: string;
  /** 這次變化的進度 0～1（還沒加曲線） */
  p: number;
  /** 變完之後過了幾秒；還沒變完是 -1 */
  since: number;
  /** 這個數字還會停留多久：1＝剛出現、0＝下一個來了（倒數圓環用） */
  stay: number;
  /** 全部變完了 */
  done: boolean;
  t: number;
}
export function momentAt(plan: Plan, t: number): Moment {
  const n = plan.values.length - 1;
  const cycle = plan.change + plan.hold;
  const u = t - plan.lead;
  const index = Math.min(n - 1, Math.max(0, Math.floor(u / cycle + 1e-9)));
  const local = u - index * cycle;
  const p = Math.min(1, Math.max(0, local / plan.change));
  const after = local - plan.change;
  const last = index === n - 1;
  const stay =
    p < 1
      ? index
        ? (1 - p) * (plan.change / cycle)
        : /* 第一個數字：開頭那段也算進去 */
          1 - Math.max(0, t) / (plan.lead + plan.change)
      : last
        ? 0
        : 1 - Math.max(0, after) / cycle;
  return {
    index,
    from: plan.values[index]!,
    to: plan.values[index + 1]!,
    p,
    since: p >= 1 ? Math.max(0, after) : -1,
    stay: Math.min(1, Math.max(0, stay)),
    done: last && p >= 1,
    t,
  };
}
