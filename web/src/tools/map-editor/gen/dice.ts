/**
 * 產生器的骰子：同一個種子（文字）丟出同一串結果，地圖因此可以重現。
 * 只是共用 `createRandom` 的薄包裝，補上產生器常用的幾種丟法。
 */
import { createRandom, type Random } from '@/core/timeline/random';

/** 加權表的一列 */
export interface Weighted<T> {
  value: T;
  weight: number;
}

export class Dice {
  private readonly source: Random;

  constructor(seed: string) {
    this.source = createRandom(seed);
  }

  /** 0（含）到 1（不含） */
  unit(): number {
    return this.source.next();
  }

  /** lo（含）到 hi（不含）之間的小數 */
  span(lo: number, hi: number): number {
    return lo + this.unit() * (hi - lo);
  }

  /** lo 到 hi 的整數，兩端都可能 */
  roll(lo: number, hi: number): number {
    return lo + Math.floor(this.unit() * (hi - lo + 1));
  }

  /** 機率 p 成立 */
  odds(p: number): boolean {
    return this.unit() < p;
  }

  /** 從清單挑一個 */
  choose<T>(options: readonly T[]): T {
    return options[Math.floor(this.unit() * options.length)] as T;
  }

  /** 打亂（就地）：從前面開始，每一格和它後面隨機的一格交換 */
  shuffled<T>(items: T[]): T[] {
    for (let i = 0; i + 1 < items.length; i++) {
      const j = i + Math.floor(this.unit() * (items.length - i));
      if (j !== i) [items[i], items[j]] = [items[j] as T, items[i] as T];
    }
    return items;
  }

  /** 依權重挑 */
  byWeight<T>(table: readonly Weighted<T>[]): T {
    const sum = table.reduce((acc, row) => acc + row.weight, 0);
    let ticket = this.unit() * sum;
    for (const row of table) {
      ticket -= row.weight;
      if (ticket <= 0) return row.value;
    }
    return (table.at(-1) as Weighted<T>).value;
  }
}

/** 「換一個種子」：詞＋四位數（不需要重現，用一般的亂數） */
export function freshSeed(words: readonly string[], random: () => number = Math.random): string {
  const word = words[Math.floor(random() * words.length)] ?? '地圖';
  return `${word}-${1000 + Math.floor(random() * 9000)}`;
}
