/** 撲克牌的規則：讀牌、洗牌、牌型。純計算 */
import { createRandom } from '@/core/timeline/random';

export const SUITS = ['S', 'H', 'D', 'C'] as const;
export type Suit = (typeof SUITS)[number];
/** 一張牌：花色＋1～13；鬼牌 X1、X2；蓋著的是 '?' */
export type Card = string;
export const SUIT_MARK: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAME: Record<Suit, string> = { S: '黑桃', H: '紅心', D: '方塊', C: '梅花' };
export const suitOf = (c: Card): Suit | null =>
  (SUITS as readonly string[]).includes(c[0]!) ? (c[0] as Suit) : null;
export const rankOf = (c: Card): number => Number(c.slice(1)) || 0;
export const RANKS = [
  '',
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
] as const;
export const cardText = (c: Card): string =>
  c === '?'
    ? '蓋著'
    : c[0] === 'X'
      ? c === 'X1'
        ? '大鬼牌'
        : '小鬼牌'
      : `${SUIT_MARK[suitOf(c)!]}${RANKS[rankOf(c)]}`;
export const cardName = (c: Card): string =>
  c === '?' || c[0] === 'X' ? cardText(c) : `${SUIT_NAME[suitOf(c)!]} ${RANKS[rankOf(c)]}`;

const HEAD: Record<string, Suit> = {
  S: 'S',
  '♠': 'S',
  '♤': 'S',
  黑桃: 'S',
  H: 'H',
  '♥': 'H',
  '♡': 'H',
  紅心: 'H',
  紅桃: 'H',
  愛心: 'H',
  D: 'D',
  '♦': 'D',
  '♢': 'D',
  方塊: 'D',
  鑽石: 'D',
  紅磚: 'D',
  C: 'C',
  '♣': 'C',
  '♧': 'C',
  梅花: 'C',
};
/** 「♠A 紅心10 SK 鬼牌 ?」→ 一張一張；看不懂的放進 bad */
export function parseCards(t: string, max = 13): { cards: Card[]; bad: string[] } {
  const cards: Card[] = [];
  const bad: string[] = [];
  const tidy = t
    .normalize('NFKC')
    .replace(/\ufe0f/g, '')
    .toUpperCase();
  /* 花色與數字中間可以有空白 */
  for (const p of tidy
    .replace(/([♠♤♥♡♦♢♣♧桃心塊石花磚])\s+(?=[\dAJQK])/g, '$1')
    .split(/[\s,、，/]+/)) {
    if (!p || cards.length >= max) continue;
    if (p === '?' || p === '蓋') cards.push('?');
    else if (/^(小鬼牌?|小王|X2|JOKER2)$/.test(p)) cards.push('X2');
    else if (/^(大?鬼牌?|大王|X1?|JOKER1?)$/.test(p)) cards.push('X1');
    else {
      const m = /^(\D+?)(A|1[0-3]|[1-9]|J|Q|K|T)$/.exec(p);
      const suit = m ? HEAD[m[1]!] : undefined;
      const r = m
        ? 'AJQKT'.includes(m[2]!)
          ? { A: 1, J: 11, Q: 12, K: 13, T: 10 }[m[2]!]
          : Number(m[2])
        : 0;
      if (suit && r) cards.push(`${suit}${r}`);
      else bad.push(p);
    }
  }
  return { cards, bad };
}
export const fullDeck = (jokers: boolean): Card[] => [
  ...SUITS.flatMap((s) => Array.from({ length: 13 }, (_, i) => `${s}${i + 1}`)),
  ...(jokers ? ['X1', 'X2'] : []),
];
export function shuffledDeck(seed: number, jokers: boolean): Card[] {
  const r = createRandom(`deck-${seed}`);
  const a = fullDeck(jokers);
  for (let i = a.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export interface Deal {
  hands: Card[][];
  /** 桌上大家共用的 */
  table: Card[];
  left: number;
}
/** 一人發幾張：一副不夠時少發 */
export function deal(
  seed: number,
  players: number,
  each: number,
  table: number,
  jokers: boolean,
): Deal {
  const deck = shuffledDeck(seed, jokers);
  const shared = Math.min(table, deck.length);
  const n = Math.min(each, Math.floor((deck.length - shared) / Math.max(1, players)));
  const hands: Card[][] = Array.from({ length: players }, () => []);
  /* 一人一張輪流發 */
  for (let i = 0; i < n; i++) for (const h of hands) h.push(deck.shift()!);
  return { hands, table: deck.splice(0, shared), left: deck.length };
}

export const HANDS = [
  '高牌',
  '一對',
  '兩對',
  '三條',
  '順子',
  '同花',
  '葫蘆',
  '四條',
  '同花順',
  '皇家同花順',
] as const;
export interface Score {
  kind: number;
  /** 同樣牌型時由前往後比 */
  tie: number[];
}
function score5(cards: readonly Card[]): Score {
  const v = cards.map((c) => (rankOf(c) === 1 ? 14 : rankOf(c))).sort((a, b) => b - a);
  const count = new Map<number, number>();
  for (const x of v) count.set(x, (count.get(x) ?? 0) + 1);
  const g = [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const tie = g.map(([x]) => x);
  const flush = cards.every((c) => c[0] === cards[0]![0]);
  const wheel = v.join() === '14,5,4,3,2';
  const straight = g.length === 5 && (v[0]! - v[4]! === 4 || wheel);
  const top = wheel ? [5] : [v[0]!];
  if (straight && flush) return { kind: v[0] === 14 && !wheel ? 9 : 8, tie: top };
  if (g[0]![1] === 4) return { kind: 7, tie };
  if (g[0]![1] === 3 && g[1]?.[1] === 2) return { kind: 6, tie };
  if (flush) return { kind: 5, tie: v };
  if (straight) return { kind: 4, tie: top };
  if (g[0]![1] === 3) return { kind: 3, tie };
  if (g[0]![1] === 2) return { kind: g[1]?.[1] === 2 ? 2 : 1, tie };
  return { kind: 0, tie };
}
export const compare = (a: Score, b: Score): number => {
  if (a.kind !== b.kind) return a.kind - b.kind;
  for (const [i, x] of a.tie.entries()) if (x !== b.tie[i]) return x - (b.tie[i] ?? 0);
  return 0;
};
/** 從 5～7 張裡挑最大的五張；有鬼牌、蓋著的、重複的或張數不對時 null */
export function bestHand(cards: readonly Card[]): Score | null {
  if (cards.length < 5 || cards.length > 7) return null;
  if (cards.some((c) => !suitOf(c)) || new Set(cards).size !== cards.length) return null;
  let best: Score | null = null;
  const pick = (from: number, list: Card[]) => {
    if (list.length === 5) {
      const s = score5(list);
      if (!best || compare(s, best) > 0) best = s;
      return;
    }
    for (let i = from; i < cards.length; i++) pick(i + 1, [...list, cards[i]!]);
  };
  pick(0, []);
  return best;
}
/** 二十一點的點數（A 算 11，超過就改算 1） */
export function blackjack(cards: readonly Card[]): number | null {
  if (!cards.length || cards.some((c) => !suitOf(c))) return null;
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    const r = rankOf(c);
    sum += r === 1 ? 11 : Math.min(10, r);
    if (r === 1) aces++;
  }
  while (sum > 21 && aces-- > 0) sum -= 10;
  return sum;
}
