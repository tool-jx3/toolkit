import { withPolish } from '@/core/polish';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { castLines, type Drawn, drawRunes, type Line, RUNES, TOSSES, type Toss } from './rules';
import { KINDS, type Kind } from './strings';

export const TOOL_ID = 'divination';
export const MAX_TOSS = 9;
export const RUNE_COUNTS = [1, 3, 5] as const;
export interface DivinationDoc {
  kind: Kind;
  question: string;
  tosses: Toss[];
  /** 由下往上六爻 */
  lines: Line[];
  runes: Drawn[];
  /** 把意思寫在圖上 */
  explain: boolean;
  blockColor: string;
  stoneColor: string;
  clothColor: string;
  /** 第幾次（同一個數字同一個結果） */
  seed: number;
}
export const initialDoc = (): DivinationDoc => ({
  kind: 'blocks',
  question: '那天晚上，廟裡是不是有別人？',
  tosses: ['yes'],
  lines: castLines(4),
  runes: drawRunes(3, 3),
  explain: true,
  blockColor: '#b3261e',
  stoneColor: '#8d8f88',
  clothColor: '#3b2342',
  seed: 1,
});
export const runeIds = RUNES.map((r) => r.id);
export function normalize(raw: unknown): DivinationDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const used = new Set<string>();
  const runes = asArray(d.runes)
    .slice(0, 5)
    .map((v): Drawn => {
      const r = asRecord(v);
      const id = asOneOf(r.id, runeIds, runeIds.find((x) => !used.has(x))!);
      used.add(id);
      const same = RUNES.find((x) => x.id === id)?.same;
      return { id, turned: !same && asBool(r.turned, false) };
    });
  const lines = asArray(d.lines).map((v) => asInt(v, 7, 6, 9) as Line);
  return {
    kind: asOneOf(d.kind, KINDS, f.kind),
    question: asText(d.question, f.question, 60),
    tosses: asArray(d.tosses)
      .slice(-MAX_TOSS)
      .map((v) => asOneOf(v, TOSSES, 'yes')),
    lines: lines.length === 6 ? lines : f.lines,
    runes: runes.length === 1 || runes.length === 3 || runes.length === 5 ? runes : f.runes,
    explain: asBool(d.explain, f.explain),
    blockColor: asHex(d.blockColor, f.blockColor),
    stoneColor: asHex(d.stoneColor, f.stoneColor),
    clothColor: asHex(d.clothColor, f.clothColor),
    seed: asInt(d.seed, f.seed, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<DivinationDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
