/**
 * 產生器的決定性亂數：同一個種子（字串）一定得到同一張地圖。
 * 底層是共用的 `createRandom`（mulberry32，字串種子用 FNV-1a 雜湊）；這裡補上產生器要用的
 * 小數範圍、機率、洗牌、加權抽選。
 */
import { createRandom, type Random } from '@/core/timeline/random';

export class Rng {
  private r: Random;
  constructor(seed: string) {
    this.r = createRandom(seed);
  }
  /** [0, 1) */
  next(): number {
    return this.r.next();
  }
  /** [a, b) 的小數 */
  float(a: number, b: number): number {
    return a + (b - a) * this.r.next();
  }
  /** [a, b] 的整數（兩端都含） */
  int(a: number, b: number): number {
    return a + Math.floor((b - a + 1) * this.r.next());
  }
  /** 機率 p 為真 */
  chance(p: number): boolean {
    return this.r.next() < p;
  }
  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.r.next() * list.length)] as T;
  }
  /** 就地洗牌（Fisher–Yates），回傳同一個陣列 */
  shuffle<T>(list: T[]): T[] {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.r.next() * (i + 1));
      const t = list[i] as T;
      list[i] = list[j] as T;
      list[j] = t;
    }
    return list;
  }
  /** 加權抽選：[值, 權重] */
  weighted<T>(items: readonly (readonly [T, number])[]): T {
    let total = 0;
    for (const [, w] of items) total += w;
    let r = this.r.next() * total;
    for (const [v, w] of items) {
      r -= w;
      if (r <= 0) return v;
    }
    return (items[items.length - 1] as readonly [T, number])[0];
  }
}

/** 隨機的種子（「換一個種子」；不必重現，用 Math.random） */
export function randomSeed(words: readonly string[], random = Math.random): string {
  const w = words[Math.floor(random() * words.length)] ?? '地圖';
  return `${w}-${Math.floor(random() * 9000 + 1000)}`;
}
