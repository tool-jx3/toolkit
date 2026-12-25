/**
 * 戰鬥書頁的逐骰拼點（純計算；2026-12-23，本站自己寫）：兩張卡的骰子照順序一顆對一顆。
 * - 攻擊對攻擊：大的贏，造成等於點數的傷害。
 * - 攻擊對防禦：攻擊大，傷害是差值；防禦大，差值變成對方的震退。
 * - 攻擊對迴避：攻擊大，造成傷害；迴避大，躲開，而且這顆迴避骰留著對下一顆。
 * - 平手，或兩邊都不是攻擊：兩顆都用掉，沒事。
 * - 有一邊的骰子用完：剩下的攻擊骰直接打中，剩下的防禦、迴避骰沒有用。
 */
import { createRandom } from '@/core/timeline/random';

export const KINDS = ['slash', 'pierce', 'blunt', 'block', 'evade'] as const;
export type Kind = (typeof KINDS)[number];
export const MAX_DICE = 5;
export const MAX_FACE = 40;
export interface Die {
  kind: Kind;
  min: number;
  max: number;
}
export type Side = 'a' | 'b';
export const isAttack = (k: Kind): boolean => k !== 'block' && k !== 'evade';
export interface Hit {
  winner: Side | 'tie' | null;
  /** 打在哪一邊身上的傷害、震退 */
  hurt: { a: number; b: number };
  push: { a: number; b: number };
  /** 這顆骰子留著（迴避成功） */
  keep: Side | null;
}
const low = (d: Die) => Math.min(d.min, d.max);
const high = (d: Die) => Math.max(d.min, d.max);
/** 兩顆骰子擲出 x、y */
export function resolve(a: Die, b: Die, x: number, y: number): Hit {
  const out: Hit = { winner: null, hurt: { a: 0, b: 0 }, push: { a: 0, b: 0 }, keep: null };
  const [p, q] = [isAttack(a.kind), isAttack(b.kind)];
  if (!p && !q) return out;
  if (x === y) return { ...out, winner: 'tie' };
  const win: Side = x > y ? 'a' : 'b';
  const lose: Side = win === 'a' ? 'b' : 'a';
  const [die, other] = win === 'a' ? [a, b] : [b, a];
  const [v, w] = win === 'a' ? [x, y] : [y, x];
  out.winner = win;
  if (isAttack(die.kind)) out.hurt[lose] = other.kind === 'block' ? v - w : v;
  else if (die.kind === 'block') out.push[lose] = v - w;
  else out.keep = win;
  return out;
}
export interface PairOdds {
  /** 第幾顆對第幾顆（0 起算） */
  i: number;
  j: number;
  /** 會不會輪到這一組 */
  reach: number;
  a: number;
  b: number;
  tie: number;
}
export interface PageOdds {
  /** 造成的傷害比較多的機率 */
  a: number;
  b: number;
  even: number;
  hurt: { a: number; b: number };
  push: { a: number; b: number };
  pairs: PairOdds[];
}
export function pageOdds(a: readonly Die[], b: readonly Die[]): PageOdds {
  const sum = (l: readonly Die[]) => l.reduce((s, d) => s + (isAttack(d.kind) ? high(d) : 0), 0);
  const [up, down] = [sum(a), sum(b)];
  const size = up + down + 1;
  /* 每個狀態記「打出的傷害差」的分布，中間是 down */
  const state = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => new Float64Array(size)),
  );
  state[0]![0]![down] = 1;
  const out: PageOdds = {
    a: 0,
    b: 0,
    even: 0,
    hurt: { a: 0, b: 0 },
    push: { a: 0, b: 0 },
    pairs: [],
  };
  const shift = (from: Float64Array, to: Float64Array, by: number, p: number) => {
    for (let k = 0; k < size; k++) {
      const v = from[k]!;
      if (v) to[k + by]! += v * p;
    }
  };
  const total = (l: Float64Array) => l.reduce((x, y) => x + y, 0);
  for (let i = 0; i <= a.length; i++)
    for (let j = 0; j <= b.length; j++) {
      const now = state[i]![j]!;
      const reach = total(now);
      if (!reach) continue;
      if (i === a.length && j === b.length) {
        now.forEach((p, k) => {
          out[k > down ? 'a' : k < down ? 'b' : 'even'] += p;
        });
        continue;
      }
      if (i === a.length || j === b.length) {
        /* 沒有對手的骰子 */
        const left = j === b.length;
        const d = left ? a[i]! : b[j]!;
        const next = left ? state[i + 1]![j]! : state[i]![j + 1]!;
        if (!isAttack(d.kind)) {
          shift(now, next, 0, 1);
          continue;
        }
        const n = high(d) - low(d) + 1;
        for (let v = low(d); v <= high(d); v++) {
          shift(now, next, left ? v : -v, 1 / n);
          out.hurt[left ? 'b' : 'a'] += (reach * v) / n;
        }
        continue;
      }
      const [x, y] = [a[i]!, b[j]!];
      const p = 1 / ((high(x) - low(x) + 1) * (high(y) - low(y) + 1));
      const pair: PairOdds = { i, j, reach, a: 0, b: 0, tie: 0 };
      /* 結果一樣的先加起來 */
      const moves = new Map<string, { to: Float64Array; by: number; p: number }>();
      for (let u = low(x); u <= high(x); u++)
        for (let v = low(y); v <= high(y); v++) {
          const r = resolve(x, y, u, v);
          pair[r.winner === null ? 'tie' : r.winner] += p;
          const [ni, nj] = [r.keep === 'a' ? i : i + 1, r.keep === 'b' ? j : j + 1];
          const by = r.hurt.b - r.hurt.a;
          const key = `${ni},${nj},${by}`;
          const m = moves.get(key);
          if (m) m.p += p;
          else moves.set(key, { to: state[ni]![nj]!, by, p });
          for (const s of ['a', 'b'] as const) {
            out.hurt[s] += reach * p * r.hurt[s];
            out.push[s] += reach * p * r.push[s];
          }
        }
      for (const m of moves.values()) shift(now, m.to, m.by, m.p);
      out.pairs.push(pair);
    }
  return out;
}
export interface Step {
  /** 沒有對手時是 −1 */
  i: number;
  j: number;
  x: number;
  y: number;
  hit: Hit;
}
export interface Duel {
  steps: Step[];
  hurt: { a: number; b: number };
  push: { a: number; b: number };
  winner: Side | null;
}
/** 照號碼打一次 */
export function playPages(a: readonly Die[], b: readonly Die[], seed: number): Duel {
  const r = createRandom(`page-${seed}`);
  const roll = (d: Die) => r.int(low(d), high(d));
  const steps: Step[] = [];
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    const [x, y] = [a[i], b[j]];
    if (x && y) {
      const [u, v] = [roll(x), roll(y)];
      const hit = resolve(x, y, u, v);
      steps.push({ i, j, x: u, y: v, hit });
      if (hit.keep !== 'a') i++;
      if (hit.keep !== 'b') j++;
      continue;
    }
    const left = !!x;
    const d = (x ?? y)!;
    if (isAttack(d.kind)) {
      const v = roll(d);
      steps.push({
        i: left ? i : -1,
        j: left ? -1 : j,
        x: left ? v : 0,
        y: left ? 0 : v,
        hit: {
          winner: left ? 'a' : 'b',
          hurt: { a: left ? 0 : v, b: left ? v : 0 },
          push: { a: 0, b: 0 },
          keep: null,
        },
      });
    }
    if (left) i++;
    else j++;
  }
  const add = (k: 'hurt' | 'push', s: Side) => steps.reduce((t, v) => t + v.hit[k][s], 0);
  const hurt = { a: add('hurt', 'a'), b: add('hurt', 'b') };
  return {
    steps,
    hurt,
    push: { a: add('push', 'a'), b: add('push', 'b') },
    winner: hurt.b > hurt.a ? 'a' : hurt.a > hurt.b ? 'b' : null,
  };
}
export type Want = 'any' | Side;
export function findDuel(a: readonly Die[], b: readonly Die[], seed: number, want: Want): Duel {
  const first = playPages(a, b, seed);
  if (want === 'any' || first.winner === want) return first;
  for (let i = 1; i < 400; i++) {
    const d = playPages(a, b, seed + i * 100003);
    if (d.winner === want) return d;
  }
  return first;
}
export function percent(p: number): string {
  const v = p * 100;
  if (v > 1e-9 && v < 0.05) return '<0.1%';
  if (v < 100 - 1e-9 && v >= 99.95) return '>99.9%';
  return `${Math.round(v * 10) / 10}%`;
}
