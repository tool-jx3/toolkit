/**
 * 出題與解題（純函式）。每一類東西在各個位置上的排法是一個排列；一條線索只牽涉一類或兩類，
 * 所以先算好「這個排列配得上哪些排列」的位元表，剩最少的一類先排、排一類就把其他類縮小，數到 2 個答案就停。
 *
 * 出題：從「不合正確答案以外那個答案」的線索裡挑一條加進去，一直到只剩一個答案，再一條一條試著拿掉
 * ——最後每一條都少不了。
 */
import { createRandom, type Random } from '@/core/timeline/random';
import type { Level } from './model';

/** [第幾類, 第幾個] */
export type Item = readonly [cat: number, item: number];
export type Clue =
  | { kind: 'at' | 'notAt'; a: Item; pos: number }
  | {
      kind: 'same' | 'notSame' | 'left' | 'leftOf' | 'beside' | 'between' | 'end';
      a: Item;
      b: Item;
    }
  /** a 在最旁邊 */
  | { kind: 'edge'; a: Item };

/** 每一類：第 i 個東西在哪個位置 */
export type Solution = readonly (readonly number[])[];

export function permutations(n: number): number[][] {
  const out: number[][] = [];
  const go = (used: number[]) => {
    if (used.length === n) {
      out.push(used);
      return;
    }
    for (let i = 0; i < n; i++) if (!used.includes(i)) go([...used, i]);
  };
  go([]);
  return out;
}

const catsOf = (c: Clue): number[] => ('b' in c ? [c.a[0], c.b[0]] : [c.a[0]]);

export function holds(c: Clue, pos: (x: Item) => number, n: number): boolean {
  const a = pos(c.a);
  switch (c.kind) {
    case 'at':
      return a === c.pos;
    case 'notAt':
      return a !== c.pos;
    case 'edge':
      return a === 0 || a === n - 1;
    default: {
      const b = pos(c.b);
      switch (c.kind) {
        case 'same':
          return a === b;
        case 'notSame':
          return a !== b;
        case 'left':
          return a + 1 === b;
        case 'leftOf':
          return a < b;
        case 'beside':
          return Math.abs(a - b) === 1;
        case 'between':
          return Math.abs(a - b) === 2;
        default:
          return Math.abs(a - b) === n - 1;
      }
    }
  }
}

/* ---------- 解題：排列編號的位元集合（最多 120 個排列＝4 個 32 位元的字） ---------- */

const WORDS = 4;
type Bits = Uint32Array;
const empty = (b: Bits) => !(b[0]! | b[1]! | b[2]! | b[3]!);
const popcount = (v: number): number => {
  let x = v - ((v >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
};
const size = (b: Bits) => popcount(b[0]!) + popcount(b[1]!) + popcount(b[2]!) + popcount(b[3]!);

const PERMS = new Map<number, number[][]>();
const permsOf = (n: number): number[][] => {
  let p = PERMS.get(n);
  if (!p) {
    p = permutations(n);
    PERMS.set(n, p);
  }
  return p;
};

/** 兩類之間的線索：rows[前一類的排列 × 4 …]＝後一類可以用的排列。同一條線索只算一次 */
const TABLES = new WeakMap<Clue, { forward: Bits; back: Bits }>();
function tableOf(c: Clue & { b: Item }, n: number): { forward: Bits; back: Bits } {
  const known = TABLES.get(c);
  if (known) return known;
  const perms = permsOf(n);
  const forward = new Uint32Array(perms.length * WORDS);
  const back = new Uint32Array(perms.length * WORDS);
  /* 只看 a、b 各在哪個位置，先算好 n × n 種 */
  const ok = Array.from({ length: n }, (_, x) =>
    Array.from({ length: n }, (_, y) => holds(c, (i) => (i === c.a ? x : y), n)),
  );
  for (const [i, p] of perms.entries())
    for (const [j, q] of perms.entries())
      if (ok[p[c.a[1]]!]![q[c.b[1]]!]) {
        forward[i * WORDS + (j >> 5)]! |= 1 << (j & 31);
        back[j * WORDS + (i >> 5)]! |= 1 << (i & 31);
      }
  const t = { forward, back };
  TABLES.set(c, t);
  return t;
}

/** 找出最多 limit 個答案 */
export function solve(clues: readonly Clue[], cats: number, n: number, limit = 2): Solution[] {
  const perms = permsOf(n);
  const domains: Bits[] = Array.from({ length: cats }, (_, k) => {
    const own = clues.filter((c) => catsOf(c).every((x) => x === k));
    const b = new Uint32Array(WORDS);
    for (const [i, p] of perms.entries())
      if (own.every((c) => holds(c, (x) => p[x[1]]!, n))) b[i >> 5]! |= 1 << (i & 31);
    return b;
  });
  /* links[a][b]：a 的每個排列配得上 b 的哪些排列（好幾條線索就取交集） */
  const links: (Bits | undefined)[][] = Array.from({ length: cats }, () => []);
  const join = (a: number, b: number, t: Bits) => {
    const cur = links[a]![b];
    links[a]![b] = cur ? cur.map((v, i) => v & t[i]!) : t;
  };
  for (const c of clues) {
    if (!('b' in c) || c.a[0] === c.b[0]) continue;
    const t = tableOf(c, n);
    join(c.a[0], c.b[0], t.forward);
    join(c.b[0], c.a[0], t.back);
  }
  const out: Solution[] = [];
  const chosen: number[] = [];
  const go = (doms: (Bits | null)[]): void => {
    /* 剩最少的那一類先排 */
    let k = -1;
    let least = 999;
    for (let i = 0; i < cats; i++) {
      const b = doms[i];
      if (b && size(b) < least) {
        least = size(b);
        k = i;
      }
    }
    if (k < 0) {
      out.push(chosen.map((i) => [...perms[i]!]));
      return;
    }
    const dom = doms[k]!;
    for (let i = 0; i < perms.length; i++) {
      if (!(dom[i >> 5]! & (1 << (i & 31)))) continue;
      const next = doms.map((b, j) => {
        const t = links[k]![j];
        return b && j !== k && t ? b.map((v, w) => v & t[i * WORDS + w]!) : b;
      });
      next[k] = null;
      if (next.some((b) => b && empty(b))) continue;
      chosen[k] = i;
      go(next);
      if (out.length >= limit) return;
    }
  };
  go(domains);
  return out;
}

/** 難度：每一種線索出現的比重（0＝不出） */
const WEIGHT: Record<Level, Partial<Record<Clue['kind'], number>>> = {
  easy: { at: 5, same: 7, left: 3, notAt: 2, beside: 1 },
  normal: { at: 1.2, same: 4, left: 3, beside: 3, leftOf: 2, notSame: 2, notAt: 1, edge: 1 },
  hard: { same: 1.6, beside: 4, leftOf: 3, between: 3, notSame: 3, left: 1, edge: 1.5, end: 1 },
};

function allClues(s: Solution, n: number, r: Random): Clue[] {
  const items: Item[] = s.flatMap((_, k) => Array.from({ length: n }, (_, i) => [k, i] as const));
  const pos = (x: Item) => s[x[0]]![x[1]]!;
  const out: Clue[] = [];
  for (const a of items) {
    out.push({ kind: 'at', a, pos: pos(a) });
    for (let p = 0; p < n; p++) if (p !== pos(a)) out.push({ kind: 'notAt', a, pos: p });
    out.push({ kind: 'edge', a });
    for (const b of items) {
      if (a === b) continue;
      const first = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
      /* 左右對稱的關係只列一次，誰寫在前面隨機 */
      const pair = first === r.next() < 0.5 ? { a, b } : { a: b, b: a };
      if (first && a[0] !== b[0]) out.push({ kind: 'same', ...pair }, { kind: 'notSame', ...pair });
      if (first) {
        out.push({ kind: 'beside', ...pair });
        if (n > 3) out.push({ kind: 'between', ...pair });
        out.push({ kind: 'end', ...pair });
      }
      out.push({ kind: 'left', a, b }, { kind: 'leftOf', a, b });
    }
  }
  return out.filter((c) => holds(c, pos, n));
}

export interface Puzzle {
  solution: Solution;
  clues: Clue[];
}

export function makePuzzle(cats: number, n: number, level: Level, seed: number): Puzzle {
  const r = createRandom(`logic-${seed}-${cats}-${n}-${level}`);
  const shuffle = <T>(v: T[]): T[] => {
    for (let i = v.length - 1; i > 0; i--) {
      const j = r.int(0, i);
      [v[i], v[j]] = [v[j]!, v[i]!];
    }
    return v;
  };
  const solution = Array.from({ length: cats }, () =>
    shuffle(Array.from({ length: n }, (_, i) => i)),
  );
  const weight = WEIGHT[level];
  let pool = allClues(solution, n, r).filter((c) => weight[c.kind]);
  const clues: Clue[] = [];
  const isAnswer = (s: Solution) => s.every((p, k) => p.every((v, i) => v === solution[k]![i]));
  /* 左右對稱的關係分不出頭尾：困難題可能要多給一條講位置的 */
  const anchors = () => {
    const a: Item = [r.int(0, cats - 1), r.int(0, n - 1)];
    return { kind: 'at', a, pos: solution[a[0]]![a[1]]! } as const;
  };
  for (let guard = 0; guard < 400; guard++) {
    const other = solve(clues, cats, n).find((s) => !isAnswer(s));
    if (!other) break;
    const useful = pool.filter((c) => !holds(c, (x) => other[x[0]]![x[1]]!, n));
    if (!useful.length) {
      clues.push(anchors());
      continue;
    }
    const total = useful.reduce((t, c) => t + weight[c.kind]!, 0);
    let pick = r.next() * total;
    const chosen =
      useful.find((c) => {
        pick -= weight[c.kind]!;
        return pick <= 0;
      }) ?? useful[0]!;
    clues.push(chosen);
    pool = pool.filter((c) => c !== chosen);
  }
  /* 拿掉多餘的：先試直接講答案的那幾種 */
  const blunt = (c: Clue) => (c.kind === 'at' ? 0 : c.kind === 'same' ? 1 : 2);
  for (const c of shuffle([...clues]).sort((a, b) => blunt(a) - blunt(b))) {
    const rest = clues.filter((x) => x !== c);
    if (solve(rest, cats, n).length === 1) clues.splice(clues.indexOf(c), 1);
  }
  return { solution, clues: shuffle(clues) };
}
