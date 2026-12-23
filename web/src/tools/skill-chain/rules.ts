/** 技能鏈：抽技能、排成一串、算共鳴（純計算；2026-12-23，本站原創） */
import { createRandom } from '@/core/timeline/random';
import { shuffled } from '@/core/vector/kit';

export const SINS = 7;
/** 0、1：用手上的第幾招；2：防守（用掉第一招） */
export type Pick = 0 | 1 | 2;
export interface Deck {
  /** 每一招在牌堆裡有幾張 */
  copies: readonly number[];
}
/** 牌堆的第 at 張是第幾招：一堆抽完重新洗；沒有牌是 −1 */
export function cardAt(deck: Deck, key: string, at: number): number {
  const cards = deck.copies.flatMap((n, i) => Array.from({ length: n }, () => i));
  if (!cards.length) return -1;
  const round = Math.floor(at / cards.length);
  return shuffled(cards, createRandom(`chain-${key}-${round}`))[at % cards.length]!;
}
export interface Hand {
  /** 手上的兩招（第幾招；−1 是沒有） */
  now: [number, number];
  /** 這一堆還剩幾張沒抽 */
  left: number;
}
/** 照以前每回合的選擇，現在手上是哪兩招 */
export function handOf(deck: Deck, key: string, past: readonly Pick[]): Hand {
  const size = deck.copies.reduce((a, b) => a + b, 0);
  const now: [number, number] = [cardAt(deck, key, 0), cardAt(deck, key, 1)];
  let next = 2;
  for (const p of past) {
    now[p === 1 ? 1 : 0] = cardAt(deck, key, next);
    next++;
  }
  return { now, left: size ? (size - (next % size)) % size : 0 };
}
export interface Resonance {
  /** 每一種用了幾次 */
  counts: number[];
  /** 每一種最長連續幾個 */
  runs: number[];
}
/** 一串的共鳴；−1 是防守，會打斷連續 */
export function resonate(chain: readonly number[]): Resonance {
  const counts = Array.from({ length: SINS }, () => 0);
  const runs = Array.from({ length: SINS }, () => 0);
  let run = 0;
  chain.forEach((s, i) => {
    run = s >= 0 && s === chain[i - 1] ? run + 1 : 1;
    if (s < 0) return;
    counts[s]!++;
    runs[s] = Math.max(runs[s]!, run);
  });
  return { counts, runs };
}
/** 3 個以上才算 */
export const RESONATE = 3;
/** 每個人從兩招裡選一招，讓連續最長、再讓同一種最多 */
export function bestPicks(hands: readonly (readonly [number, number])[]): Pick[] {
  let best: Pick[] = hands.map(() => 0);
  let score = -1;
  for (let m = 0; m < 1 << hands.length; m++) {
    const picks = hands.map((_, i) => ((m >> i) & 1) as Pick);
    const r = resonate(hands.map((h, i) => h[picks[i]! as 0 | 1]));
    const v =
      Math.max(...r.runs) * 100 + Math.max(...r.counts) * 10 - picks.filter(Boolean).length * 0.1;
    if (v > score) {
      score = v;
      best = picks;
    }
  }
  return best;
}
export const canPay = (pool: readonly number[], cost: readonly number[]): boolean =>
  cost.every((c, i) => (pool[i] ?? 0) >= c);
