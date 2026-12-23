/** 誰在說謊：出題與解題（純計算） */
import { createRandom, type Random } from '@/core/vector/kit';

/**
 * kinds：每個人不是老實人（說的都是真的）就是騙子（說的都是假的），找出誰是誰；
 * culprit：其中一個人做的，剛好 lies 個人說謊，找出是誰做的
 */
export const MODES = ['kinds', 'culprit'] as const;
export type Mode = (typeof MODES)[number];
export const LEVEL_IDS = ['easy', 'hard'] as const;
export type LevelId = (typeof LEVEL_IDS)[number];
export const MIN_PEOPLE = 3;
export const MAX_PEOPLE = 8;

export type Claim =
  /** a 是騙子（yes）或老實人 */
  | { kind: 'liar'; a: number; yes: boolean }
  /** a 和 b 是同一種人（yes）或不同種 */
  | { kind: 'same'; a: number; b: number; yes: boolean }
  /** 剛好有 n 個騙子 */
  | { kind: 'count'; n: number }
  /** a、b 至少有一個是騙子（yes）或老實人 */
  | { kind: 'some'; a: number; b: number; yes: boolean }
  /** 是 a 做的（yes）或不是；a 等於說話的人就是「不是我」 */
  | { kind: 'did'; a: number; yes: boolean }
  /** 是 a 或 b 做的 */
  | { kind: 'either'; a: number; b: number };

/** 一種可能：誰是騙子、是誰做的（kinds 沒有，是 -1） */
export interface World {
  liars: boolean[];
  who: number;
}
export const holds = (c: Claim, w: World): boolean => {
  const L = w.liars;
  switch (c.kind) {
    case 'liar':
      return L[c.a] === c.yes;
    case 'same':
      return (L[c.a] === L[c.b]) === c.yes;
    case 'count':
      return L.filter(Boolean).length === c.n;
    case 'some':
      return L[c.a] === c.yes || L[c.b] === c.yes;
    case 'did':
      return (w.who === c.a) === c.yes;
    case 'either':
      return w.who === c.a || w.who === c.b;
  }
};
/** 所有的可能（culprit：剛好 lies 個騙子） */
function worlds(mode: Mode, n: number, lies: number): World[] {
  const out: World[] = [];
  for (let m = 0; m < 1 << n; m++) {
    const liars = Array.from({ length: n }, (_, i) => !!((m >> i) & 1));
    if (mode === 'kinds') out.push({ liars, who: -1 });
    else if (liars.filter(Boolean).length === lies)
      for (let who = 0; who < n; who++) out.push({ liars, who });
  }
  return out;
}
/** 說的話都對得起來的可能 */
export const solve = (mode: Mode, claims: readonly Claim[], lies = 0): World[] =>
  worlds(mode, claims.length, lies).filter((w) =>
    claims.every((c, i) => holds(c, w) !== w.liars[i]),
  );

export interface Truth {
  mode: Mode;
  claims: Claim[];
  /** 幾個人說謊（culprit 會告訴玩家） */
  lies: number;
  answer: World;
}
function randomClaim(r: Random, mode: Mode, level: LevelId, me: number, n: number): Claim {
  const other = (skip: number[] = []) => {
    const list = Array.from({ length: n }, (_, i) => i).filter(
      (i) => i !== me && !skip.includes(i),
    );
    return r.pick(list);
  };
  const a = other();
  const yes = r.next() < 0.5;
  if (mode === 'culprit') {
    const kinds =
      level === 'easy' ? ['me', 'did', 'did', 'either'] : ['me', 'did', 'either', 'liar'];
    const k = r.pick(kinds);
    if (k === 'me') return { kind: 'did', a: me, yes: false };
    if (k === 'did') return { kind: 'did', a, yes };
    if (k === 'liar') return { kind: 'liar', a, yes };
    return { kind: 'either', a, b: other([a]) };
  }
  const kinds =
    level === 'easy'
      ? ['liar', 'liar', 'same', 'count']
      : ['liar', 'same', 'some', 'some', 'count'];
  const k = r.pick(kinds);
  if (k === 'liar') return { kind: 'liar', a, yes };
  if (k === 'count') return { kind: 'count', n: r.int(1, n - 1) };
  /* 和自己比：「我和某人是同一種人」 */
  if (k === 'same') return { kind: 'same', a: r.next() < 0.5 ? me : other([a]), b: a, yes };
  return { kind: 'some', a, b: other([a]), yes };
}
const same = (a: Claim, b: Claim) => JSON.stringify(a) === JSON.stringify(b);
/** 出一題：答案只有一個，同一組設定每次都一樣 */
export function makeTruth(o: {
  mode: Mode;
  level: LevelId;
  people: number;
  lies: number;
  seed: number;
}): Truth {
  const n = Math.min(MAX_PEOPLE, Math.max(MIN_PEOPLE, o.people));
  const lies = o.mode === 'culprit' ? Math.min(n - 1, Math.max(1, o.lies)) : 0;
  const r = createRandom(`truth-${o.mode}-${o.level}-${n}-${lies}-${o.seed}`);
  const all = worlds(o.mode, n, lies);
  /* 不要全部都是同一種人 */
  const pool = all.filter((w) => {
    const k = w.liars.filter(Boolean).length;
    return k > 0 && k < n;
  });
  for (let round = 0; round < 4000; round++) {
    const answer = r.pick(pool);
    const claims: Claim[] = [];
    let counts = 0;
    for (let i = 0; i < n; i++) {
      let c = randomClaim(r, o.mode, o.level, i, n);
      for (
        let k = 0;
        k < 60 &&
        (holds(c, answer) === answer.liars[i] ||
          claims.some((x) => same(x, c)) ||
          (c.kind === 'count' && counts > 0));
        k++
      )
        c = randomClaim(r, o.mode, o.level, i, n);
      if (c.kind === 'count') counts++;
      claims.push(c);
    }
    const found = all.filter((w) => claims.every((c, i) => holds(c, w) !== w.liars[i]));
    /* 找兇手的題目只要是誰做的確定就好，但主持人的解答也要說得出誰說謊，所以要求完全一種 */
    if (found.length === 1) return { mode: o.mode, claims, lies, answer };
  }
  /* 幾乎不會走到：一定有解的保底題 */
  const liars = Array.from({ length: n }, (_, i) => i === 0);
  if (o.mode === 'kinds')
    return {
      mode: 'kinds',
      claims: liars.map((_, i) =>
        i ? { kind: 'count', n: 1 } : { kind: 'liar', a: 1, yes: true },
      ),
      lies,
      answer: { liars, who: -1 },
    };
  return {
    mode: 'culprit',
    claims: liars.map((_, i) => ({ kind: 'did', a: 0, yes: i >= lies })),
    lies,
    answer: { liars: liars.map((_, i) => i < lies), who: 0 },
  };
}
/** 玩家的答案寫成一串字（當成鎖住結尾的密碼） */
export const answerCode = (t: Truth): string =>
  t.mode === 'kinds' ? t.answer.liars.map((v) => (v ? 'L' : 'T')).join('') : `W${t.answer.who}`;
