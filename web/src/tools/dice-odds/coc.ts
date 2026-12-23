/** CoC 7 版的對抗檢定 */
import { type LevelOdds, SUCCESS_LEVELS, type SuccessLevel } from '@/core/coc';

/** 對抗：成功程度高的贏；一樣時技能高的贏；都失敗或完全一樣就平手 */
export function opposed(
  a: LevelOdds,
  b: LevelOdds,
  skillA: number,
  skillB: number,
): [win: number, tie: number, lose: number] {
  /* 失敗和大失敗在對抗時都是沒成功 */
  const rank: Record<SuccessLevel, number> = {
    critical: 4,
    extreme: 3,
    hard: 2,
    regular: 1,
    failure: 0,
    fumble: 0,
  };
  let [win, tie, lose] = [0, 0, 0];
  for (const x of SUCCESS_LEVELS)
    for (const y of SUCCESS_LEVELS) {
      const p = a[x] * b[y];
      const d = rank[x] - rank[y] || (rank[x] > 0 ? skillA - skillB : 0);
      if (d > 0) win += p;
      else if (d < 0) lose += p;
      else tie += p;
    }
  return [win, tie, lose];
}
