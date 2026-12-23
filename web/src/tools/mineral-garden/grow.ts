/**
 * 種礦石的規則：選一顆種子，每天給一種養分，天數到了看長成什麼。同樣的種子與養分一定長成同一種。
 * `growKit` 是自給自足的函式（玩家的 HTML 也用同一份），裡面不可以用到函式外面的東西；型別除外。
 */
import type { FeedId, Need, SeedId } from './species';

/** 種得出來的東西 */
export interface Sprout {
  id: string;
  seed: SeedId | null;
  need: Need;
  rarity: number;
  /** 自己做的礦石優先 */
  own?: boolean;
}

export function growKit() {
  const total = (n: Need) => Object.values(n).reduce((a, b) => a + (b ?? 0), 0);
  const count = (feeds: readonly FeedId[]) => {
    const c: Record<string, number> = {};
    for (const f of feeds) c[f] = (c[f] ?? 0) + 1;
    return c;
  };
  /**
   * 養分都夠的裡面，要求最多的那一種；一樣多時先看是不是自己做的，再看稀有度，最後照順序。
   * 一種都不符合（只放了幾種礦石時可能發生）就是 null。
   */
  const grown = <T extends Sprout>(
    list: readonly T[],
    seed: SeedId,
    feeds: readonly FeedId[],
  ): T | null => {
    const have = count(feeds);
    let best: T | null = null;
    let score = -1;
    for (const s of list) {
      if (s.seed && s.seed !== seed) continue;
      if (Object.entries(s.need).some(([k, n]) => (have[k] ?? 0) < (n ?? 0))) continue;
      const v = total(s.need) * 100 + (s.own ? 50 : 0) + s.rarity;
      if (v > score) {
        best = s;
        score = v;
      }
    }
    return best;
  };
  /** 這一顆多高：水多一點長得高一點 */
  const height = (cm: number, roll: number, feeds: readonly FeedId[]) =>
    Math.max(
      0.3,
      Math.round(cm * (0.7 + (roll % 97) / 160 + (count(feeds).water ?? 0) * 0.06) * 10) / 10,
    );
  return { total, count, grown, height };
}
export type GrowKit = ReturnType<typeof growKit>;
