/**
 * 硬幣拼點的機率（純計算；2026-12-23）。規則參考 SyxP/LimComClashCalc（MIT）與 dhnam/limbusclashcalc_web（Unlicense）的計算，
 * 本站改成「剩幾枚硬幣」的遞迴，多算剩下的枚數、回合數與傷害，並且可以用種子重播同一次對決。
 *
 * 一回合：兩邊把剩下的硬幣全部丟出，威力＝基礎威力（加、減、乘）正面的枚數再加修正；大的贏，輸的碎一枚硬幣，平手重丟。
 * 有一邊沒有硬幣就結束。
 */
import { createRandom } from '@/core/timeline/random';

export const OPS = ['+', '-', '×'] as const;
export type Op = (typeof OPS)[number];
export const MAX_COINS = 10;
export interface Fighter {
  base: number;
  op: Op;
  coin: number;
  coins: number;
  /** 理智：正面的機率是 50＋理智（％） */
  sanity: number;
  /** 拼點時才算的修正（等級差…） */
  bonus: number;
}
export type Side = 'a' | 'b';

/** 正面的機率：最低 5%、最高 95% */
export const headsChance = (sanity: number): number => Math.min(95, Math.max(5, 50 + sanity)) / 100;
/** 出現 h 枚正面的威力；不會小於 0，乘的取整數 */
export function powerOf(f: Fighter, h: number, clash = true): number {
  const p =
    f.op === '+' ? f.base + f.coin * h : f.op === '-' ? f.base - f.coin * h : f.base * f.coin ** h;
  return Math.max(0, Math.floor(p + 1e-9) + (clash ? f.bonus : 0));
}
/** n 枚裡正好 h 枚正面的機率（h＝0～n） */
export function headsOdds(p: number, n: number): number[] {
  let row = [1];
  for (let i = 0; i < n; i++) {
    const next = Array.from({ length: row.length + 1 }, () => 0);
    row.forEach((v, h) => {
      next[h]! += v * (1 - p);
      next[h + 1]! += v * p;
    });
    row = next;
  }
  return row;
}
export interface RoundOdds {
  a: number;
  b: number;
  tie: number;
}
/** 剩 n、m 枚時，一回合誰贏 */
export function roundOdds(a: Fighter, b: Fighter, n: number, m: number): RoundOdds {
  const out = { a: 0, b: 0, tie: 0 };
  const pb = headsOdds(headsChance(b.sanity), m);
  headsOdds(headsChance(a.sanity), n).forEach((p, h) => {
    const x = powerOf(a, h);
    pb.forEach((q, k) => {
      const y = powerOf(b, k);
      out[x > y ? 'a' : x < y ? 'b' : 'tie'] += p * q;
    });
  });
  return out;
}
/** 剩 k 枚硬幣一枚一枚打下去的平均總傷害：第 i 下的威力算到第 i 枚硬幣（修正不算） */
export function hitDamage(f: Fighter, k: number): number {
  let sum = 0;
  for (let i = 1; i <= k; i++)
    headsOdds(headsChance(f.sanity), i).forEach((p, h) => {
      sum += p * powerOf(f, h, false);
    });
  return sum;
}
export interface ClashOdds {
  /** 贏的機率 */
  a: number;
  b: number;
  /** 怎麼丟都平手、分不出勝負的機率 */
  stuck: number;
  /** 贏的時候剩幾枚的機率（索引是枚數；加起來是贏的機率） */
  leftA: number[];
  leftB: number[];
  /** 第一回合 */
  first: RoundOdds;
  /** 分出勝負平均要幾回合（分不出來時是 null） */
  rounds: number | null;
  /** 贏了之後打出的平均傷害（沒有贏的可能時是 0） */
  damageA: number;
  damageB: number;
}
export function clashOdds(a: Fighter, b: Fighter): ClashOdds {
  const [n, m] = [a.coins, b.coins];
  /* reach[i][j]：走到「剩 i 對 j」的機率 */
  const reach = Array.from({ length: n + 1 }, () => Array.from({ length: m + 1 }, () => 0));
  reach[n]![m] = 1;
  let stuck = 0;
  let rounds: number | null = 0;
  for (let i = n; i > 0; i--)
    for (let j = m; j > 0; j--) {
      const p = reach[i]![j]!;
      if (!p) continue;
      const r = roundOdds(a, b, i, j);
      const go = r.a + r.b;
      if (go < 1e-12) {
        stuck += p;
        rounds = null;
        continue;
      }
      reach[i]![j - 1]! += (p * r.a) / go;
      reach[i - 1]![j]! += (p * r.b) / go;
      if (rounds !== null) rounds += p / go;
    }
  const leftA = Array.from({ length: n + 1 }, (_, i) => (i ? reach[i]![0]! : 0));
  const leftB = Array.from({ length: m + 1 }, (_, j) => (j ? reach[0]![j]! : 0));
  const sum = (l: number[]) => l.reduce((x, y) => x + y, 0);
  const [wa, wb] = [sum(leftA), sum(leftB)];
  const hurt = (f: Fighter, l: number[], w: number) =>
    w ? l.reduce((s, p, k) => s + p * hitDamage(f, k), 0) / w : 0;
  return {
    a: wa,
    b: wb,
    stuck,
    leftA,
    leftB,
    first: roundOdds(a, b, n, m),
    rounds,
    damageA: hurt(a, leftA, wa),
    damageB: hurt(b, leftB, wb),
  };
}

export interface Throw {
  /** 每一枚是不是正面 */
  coins: boolean[];
  power: number;
}
export interface Round {
  a: Throw;
  b: Throw;
  winner: Side | 'tie';
}
export interface Clash {
  rounds: Round[];
  /** null：到上限還是平手 */
  winner: Side | null;
  left: { a: number; b: number };
  /** 贏家接著打的每一下威力 */
  hits: number[];
}
export const MAX_ROUNDS = 40;
/** 照種子丟一次 */
export function playClash(a: Fighter, b: Fighter, seed: number): Clash {
  const r = createRandom(`clash-${seed}`);
  const toss = (f: Fighter, n: number): Throw => {
    const p = headsChance(f.sanity);
    const coins = Array.from({ length: n }, () => r.next() < p);
    return { coins, power: powerOf(f, coins.filter(Boolean).length) };
  };
  const left = { a: a.coins, b: b.coins };
  const rounds: Round[] = [];
  while (left.a && left.b && rounds.length < MAX_ROUNDS) {
    const x = toss(a, left.a);
    const y = toss(b, left.b);
    const winner = x.power > y.power ? 'a' : x.power < y.power ? 'b' : 'tie';
    rounds.push({ a: x, b: y, winner });
    if (winner !== 'tie') left[winner === 'a' ? 'b' : 'a']--;
  }
  const winner = left.a && left.b ? null : left.a ? 'a' : 'b';
  const hits: number[] = [];
  if (winner) {
    const f = winner === 'a' ? a : b;
    let h = 0;
    for (const heads of toss(f, left[winner]).coins) {
      if (heads) h++;
      hits.push(powerOf(f, h, false));
    }
  }
  return { rounds, winner, left, hits };
}
export type Want = 'any' | Side;
/** 照種子往後找第一次「想要的那邊贏」的；找不到就用原本的 */
export function findClash(a: Fighter, b: Fighter, seed: number, want: Want, tries = 300): Clash {
  const first = playClash(a, b, seed);
  if (want === 'any' || first.winner === want) return first;
  for (let i = 1; i < tries; i++) {
    const c = playClash(a, b, seed + i * 100003);
    if (c.winner === want) return c;
  }
  return first;
}
/** 12.3%；很接近 0 或 100 時不寫成 0 或 100 */
export function percent(p: number): string {
  const v = p * 100;
  if (v > 0 && v < 0.05) return '<0.1%';
  if (v < 100 && v >= 99.95 && 1 - p > 1e-9) return '>99.9%';
  return `${Math.round(v * 10) / 10}%`;
}
