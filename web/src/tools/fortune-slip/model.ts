import { asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { itemsFor, LOTS } from './lots';

export const TOOL_ID = 'fortune-slip';
export interface FortuneDoc {
  kind: 'temple' | 'shrine' | 'charm';
  place: string;
  number: number;
  rank: string;
  /** 四句，一行一句 */
  poem: string;
  say: string;
  items: string;
  paper: 'pink' | 'yellow' | 'white';
  charm: {
    head: string;
    words: string;
    foot: string;
    seal: string;
    /** 筆畫多複雜 */
    busy: number;
    seed: number;
  };
  /** 舊化 */
  wear: number;
}
export const initialDoc = (): FortuneDoc => ({
  kind: 'temple',
  place: '北谷鎮 靜海宮',
  number: 7,
  rank: LOTS[6]!.rank,
  poem: LOTS[6]!.lines.join('\n'),
  say: LOTS[6]!.say,
  items: itemsFor(LOTS[6]!.rank),
  paper: 'pink',
  charm: { head: '敕令', words: '鎮宅平安', foot: '罡', seal: '靜海宮印', busy: 60, seed: 1 },
  wear: 20,
});
export function normalize(raw: unknown): FortuneDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const c = asRecord(d.charm);
  return {
    kind: asOneOf(d.kind, ['temple', 'shrine', 'charm'] as const, f.kind),
    place: asText(d.place, f.place, 20),
    number: asInt(d.number, f.number, 1, 999),
    rank: asText(d.rank, f.rank, 6),
    poem: asText(d.poem, f.poem, 80),
    say: asText(d.say, f.say, 80),
    items: asText(d.items, f.items, 300),
    paper: asOneOf(d.paper, ['pink', 'yellow', 'white'] as const, f.paper),
    charm: {
      head: asText(c.head, f.charm.head, 4),
      words: asText(c.words, f.charm.words, 10),
      foot: asText(c.foot, f.charm.foot, 2),
      seal: asText(c.seal, f.charm.seal, 4),
      busy: asInt(c.busy, f.charm.busy, 0, 100),
      seed: asInt(c.seed, 1, 1, 99999),
    },
    wear: asInt(d.wear, f.wear, 0, 100),
  };
}
export const tool = createDocTool<FortuneDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
/** 把第 i 支填進去 */
export function applyLot(d: FortuneDoc, i: number): void {
  const l = LOTS[i]!;
  d.number = i + 1;
  d.rank = l.rank;
  d.poem = l.lines.join('\n');
  d.say = l.say;
  d.items = itemsFor(l.rank);
}
