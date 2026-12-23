/** 排序演算法（純計算）：每一步記下比較、交換或寫入，之後照時間重播 */
import type { Random } from '@/core/vector/kit';

export const SORTS = [
  'bubble',
  'cocktail',
  'insertion',
  'selection',
  'shell',
  'oddeven',
  'quick',
  'merge',
  'heap',
  'radix',
  'monkey',
] as const;
export type Sort = (typeof SORTS)[number];
/** [比較 a, b]、[交換 a, b]、[把 a 換成值 b]、[整排換掉] */
export type Op =
  | readonly ['c', number, number]
  | readonly ['s', number, number]
  | readonly ['w', number, number]
  | readonly ['a', readonly number[]];
export const SHUFFLES = ['random', 'reverse', 'near', 'halves'] as const;
export type Shuffle = (typeof SHUFFLES)[number];

export function shuffleOps(n: number, kind: Shuffle, r: Random): Op[] {
  const out: Op[] = [];
  if (kind === 'reverse') for (let i = 0; i < n >> 1; i++) out.push(['s', i, n - 1 - i]);
  else if (kind === 'near')
    for (let i = 0; i < n; i++)
      out.push(['s', i, Math.min(n - 1, i + r.int(0, Math.max(1, n >> 4)))]);
  else if (kind === 'halves')
    for (let i = 0; i < n >> 1; i += 2) out.push(['s', i, (i + (n >> 1)) % n]);
  else for (let i = n - 1; i > 0; i--) out.push(['s', i, r.int(0, i)]);
  return out.filter((o) => o[1] !== o[2]);
}
/** 就地套用一步 */
export function apply(a: number[], o: Op): void {
  if (o[0] === 's') [a[o[1]], a[o[2]]] = [a[o[2]]!, a[o[1]]!];
  else if (o[0] === 'w') a[o[1]] = o[2];
  else if (o[0] === 'a') a.splice(0, a.length, ...o[1]);
}

export function sortOps(start: readonly number[], kind: Sort, r: Random): Op[] {
  const a = [...start];
  const n = a.length;
  const out: Op[] = [];
  /** a[i] 比 a[j] 大嗎 */
  const more = (i: number, j: number) => {
    out.push(['c', i, j]);
    return a[i]! > a[j]!;
  };
  const swap = (i: number, j: number) => {
    const o = ['s', i, j] as const;
    out.push(o);
    apply(a, o);
  };
  const write = (i: number, v: number) => {
    out.push(['w', i, v]);
    a[i] = v;
  };
  const down = (i: number, m: number) => {
    for (let at = i; ; ) {
      let big = at;
      for (const c of [at * 2 + 1, at * 2 + 2]) if (c < m && more(c, big)) big = c;
      if (big === at) return;
      swap(at, big);
      at = big;
    }
  };
  const quick = (lo: number, hi: number): void => {
    if (lo >= hi) return;
    swap((lo + hi) >> 1, hi);
    let k = lo;
    for (let i = lo; i < hi; i++)
      if (more(hi, i)) {
        if (i !== k) swap(i, k);
        k++;
      }
    swap(k, hi);
    quick(lo, k - 1);
    quick(k + 1, hi);
  };
  const merge = (lo: number, hi: number): void => {
    if (hi - lo < 1) return;
    const mid = (lo + hi) >> 1;
    merge(lo, mid);
    merge(mid + 1, hi);
    const [x, y] = [a.slice(lo, mid + 1), a.slice(mid + 1, hi + 1)];
    let [i, j] = [0, 0];
    for (let k = lo; k <= hi; k++) {
      if (i < x.length && j < y.length) out.push(['c', lo + i, mid + 1 + j]);
      write(k, j >= y.length || (i < x.length && x[i]! <= y[j]!) ? x[i++]! : y[j++]!);
    }
  };
  switch (kind) {
    case 'bubble':
      for (let m = n - 1; m > 0; m--) {
        let moved = false;
        for (let i = 0; i < m; i++)
          if (more(i, i + 1)) {
            swap(i, i + 1);
            moved = true;
          }
        if (!moved) break;
      }
      break;
    case 'cocktail':
      for (let lo = 0, hi = n - 1; lo < hi; ) {
        for (let i = lo; i < hi; i++) if (more(i, i + 1)) swap(i, i + 1);
        hi--;
        for (let i = hi; i > lo; i--) if (more(i - 1, i)) swap(i - 1, i);
        lo++;
      }
      break;
    case 'insertion':
      for (let i = 1; i < n; i++) for (let j = i; j > 0 && more(j - 1, j); j--) swap(j - 1, j);
      break;
    case 'selection':
      for (let i = 0; i < n - 1; i++) {
        let low = i;
        for (let j = i + 1; j < n; j++) if (more(low, j)) low = j;
        if (low !== i) swap(i, low);
      }
      break;
    case 'shell':
      for (let g = n >> 1; g > 0; g >>= 1)
        for (let i = g; i < n; i++)
          for (let j = i; j >= g && more(j - g, j); j -= g) swap(j - g, j);
      break;
    case 'oddeven':
      for (let calm = 0, s = 0; calm < 2; s ^= 1) {
        let moved = false;
        for (let i = s; i < n - 1; i += 2)
          if (more(i, i + 1)) {
            swap(i, i + 1);
            moved = true;
          }
        calm = moved ? 0 : calm + 1;
      }
      break;
    case 'quick':
      quick(0, n - 1);
      break;
    case 'merge':
      merge(0, n - 1);
      break;
    case 'heap':
      for (let i = (n >> 1) - 1; i >= 0; i--) down(i, n);
      for (let m = n - 1; m > 0; m--) {
        swap(0, m);
        down(0, m);
      }
      break;
    case 'radix':
      for (let b = 1; b < Math.max(2, n); b *= 4) {
        const next = [0, 1, 2, 3].flatMap((k) => a.filter((v) => Math.floor(v / b) % 4 === k));
        next.forEach((v, i) => {
          write(i, v);
        });
      }
      break;
    default: {
      /* 猴子排序：亂排好幾次，然後不知道為什麼就對了 */
      for (let k = 0; k < 26; k++) {
        for (let i = a.length - 1; i > 0; i--) {
          const j = r.int(0, i);
          [a[i], a[j]] = [a[j]!, a[i]!];
        }
        out.push(['a', [...a]]);
      }
      out.push(['a', [...a].sort((x, y) => x - y)]);
    }
  }
  return out;
}

export interface Replay {
  start: number[];
  ops: readonly Op[];
  /** 每隔一段記一次整排的樣子，跳到哪裡都很快 */
  marks: number[][];
  /** 走到第幾步時總共比了、換了幾次 */
  tally: (step: number) => { compared: number; moved: number };
}
const EVERY = 200;
export function createReplay(start: readonly number[], ops: readonly Op[]): Replay {
  const a = [...start];
  const marks: number[][] = [];
  const sums = new Int32Array(ops.length + 1);
  ops.forEach((o, i) => {
    if (i % EVERY === 0) marks.push([...a]);
    apply(a, o);
    sums[i + 1] = sums[i]! + (o[0] === 'c' ? 1 : 0);
  });
  if (ops.length % EVERY === 0) marks.push([...a]);
  return {
    start: [...start],
    ops,
    marks,
    tally: (step) => ({ compared: sums[step]!, moved: step - sums[step]! }),
  };
}
/** 做完前 step 步之後的樣子 */
export function stateAt(p: Replay, step: number): number[] {
  const s = Math.min(p.ops.length, Math.max(0, Math.floor(step)));
  const m = Math.min(p.marks.length - 1, Math.floor(s / EVERY));
  const a = [...p.marks[m]!];
  for (let i = m * EVERY; i < s; i++) apply(a, p.ops[i]!);
  return a;
}
