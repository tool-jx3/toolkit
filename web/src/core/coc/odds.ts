/** CoC 7 版檢定的機率：把每一種骰面都算一遍（2026-12-23，骰子機率、日誌擲骰統計） */
import { combinePercentile, SUCCESS_LEVELS, type SuccessLevel, successLevel } from './skill';

export type LevelOdds = Record<SuccessLevel, number>;

/** 獎勵骰（正）或懲罰骰（負）1～2 顆時，每種成功程度的機率 */
export function levelOdds(skill: number, bonus: number): LevelOdds {
  const out = Object.fromEntries(SUCCESS_LEVELS.map((l) => [l, 0])) as LevelOdds;
  const extra = Math.abs(bonus);
  const all = 10 ** (extra + 2);
  for (let i = 0; i < all; i++) {
    const ones = i % 10;
    let k = Math.floor(i / 10);
    const tens: number[] = [];
    for (let j = 0; j <= extra; j++) {
      tens.push((k % 10) * 10);
      k = Math.floor(k / 10);
    }
    out[successLevel(combinePercentile(ones, tens, bonus).result, skill)] += 1 / all;
  }
  return out;
}

/** 成功的機率（大成功＋極限＋困難＋一般） */
export const successOdds = (l: LevelOdds): number => l.critical + l.extreme + l.hard + l.regular;
