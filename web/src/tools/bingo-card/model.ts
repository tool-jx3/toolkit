import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom } from '@/core/vector/kit';
import { linesOf, POOLS } from './pools';

export const TOOL_ID = 'bingo-card';
export const POOL_IDS = ['coc', 'fantasy', 'gm', 'year', 'own'] as const;
export type PoolId = (typeof POOL_IDS)[number];
export const MAX_CARDS = 60;
export interface BingoDoc {
  title: string;
  subtitle: string;
  pool: PoolId;
  /** 自己的題目，一行一題 */
  own: string;
  size: 3 | 4 | 5;
  free: boolean;
  freeText: string;
  count: number;
  seed: number;
  style: 'fresh' | 'horror' | 'parchment' | 'mono';
  accent: string;
  /** 一頁放幾張 */
  perPage: 1 | 2;
  numbered: boolean;
}
export const initialDoc = (): BingoDoc => ({
  title: '今晚的調查賓果',
  subtitle: '發生了就蓋章，先連成一線的人贏',
  pool: 'coc',
  own: '',
  size: 5,
  free: true,
  freeText: '免費',
  count: 6,
  seed: 1,
  style: 'fresh',
  accent: '#c2453d',
  perPage: 1,
  numbered: true,
});
export function normalize(raw: unknown): BingoDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 30),
    subtitle: asText(d.subtitle, f.subtitle, 50),
    pool: asOneOf(d.pool, POOL_IDS, f.pool),
    own: asText(d.own, '', 6000),
    size: asInt(d.size, f.size, 3, 5) as BingoDoc['size'],
    free: asBool(d.free, f.free),
    freeText: asText(d.freeText, f.freeText, 12),
    count: asInt(d.count, f.count, 1, MAX_CARDS),
    seed: asInt(d.seed, f.seed, 1, 2_000_000_000),
    style: asOneOf(d.style, ['fresh', 'horror', 'parchment', 'mono'] as const, f.style),
    accent: asHex(d.accent, f.accent),
    perPage: asInt(d.perPage, f.perPage, 1, 2) as BingoDoc['perPage'],
    numbered: asBool(d.numbered, f.numbered),
  };
}
export const tool = createDocTool<BingoDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const itemsOf = (d: BingoDoc): string[] => linesOf(d.pool === 'own' ? d.own : POOLS[d.pool]);
/** 中間那格只有單數的大小才有 */
export const hasFree = (d: BingoDoc): boolean => d.free && d.size % 2 === 1;
export const needed = (d: BingoDoc): number => d.size ** 2 - (hasFree(d) ? 1 : 0);
export interface Cards {
  /** 每張卡：由左到右、由上到下；null 是免費格 */
  cards: (string | null)[][];
  problem: string | null;
}
/** 抽出全部的卡：同一張裡不重複，任兩張也不會一模一樣 */
export function makeCards(d: BingoDoc): Cards {
  const items = itemsOf(d);
  const need = needed(d);
  if (items.length < need)
    return { cards: [], problem: `題目不夠：這個大小要 ${need} 題，現在有 ${items.length} 題。` };
  const mid = hasFree(d) ? (d.size ** 2 - 1) / 2 : -1;
  const r = createRandom(`bingo-${d.seed}`);
  const seen = new Set<string>();
  const cards: (string | null)[][] = [];
  for (let tries = 0; cards.length < d.count && tries < d.count * 50; tries++) {
    const pool = [...items];
    for (let i = 0; i < need; i++) {
      const j = i + Math.floor(r.next() * (pool.length - i));
      [pool[i], pool[j]] = [pool[j]!, pool[i]!];
    }
    const card: (string | null)[] = pool.slice(0, need);
    if (mid >= 0) card.splice(mid, 0, null);
    const key = card.join('\n');
    if (seen.has(key)) continue;
    seen.add(key);
    cards.push(card);
  }
  return { cards, problem: null };
}
