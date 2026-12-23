import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import {
  asArray,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { type Die, KINDS, type Kind, MAX_DICE, MAX_FACE, type Side, type Want } from './rules';

export const TOOL_ID = 'combat-page';
export const assets = createAssetStore(TOOL_ID);
export const SIDES: readonly Side[] = ['a', 'b'];
export interface PageDie extends Die {
  id: string;
  note: string;
}
export interface Page {
  who: string;
  name: string;
  cost: number;
  rank: string;
  color: string;
  emblem: EmblemId;
  image: AssetImageRef | null;
  text: string;
  dice: PageDie[];
}
export interface PageDoc {
  title: string;
  a: Page;
  b: Page;
  seed: number;
  want: Want;
  pace: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newDie = (): PageDie => ({ id: uid(), kind: 'slash', min: 2, max: 6, note: '' });
const die = (id: string, kind: Kind, min: number, max: number, note = ''): PageDie => ({
  id,
  kind,
  min,
  max,
  note,
});
export const initialDoc = (): PageDoc => ({
  title: '閉館之後',
  a: {
    who: '夜班館員',
    name: '請勿喧嘩',
    cost: 3,
    rank: '稀有',
    color: '#c79a3b',
    emblem: 'book',
    image: null,
    text: '使用時：抽一張卡。',
    dice: [
      die('d1', 'blunt', 4, 8, '拼點勝利：對方下回合少一顆骰子'),
      die('d2', 'evade', 3, 9),
      die('d3', 'slash', 5, 10, '命中：流血 2'),
    ],
  },
  b: {
    who: '逾期的讀者',
    name: '還差最後一頁',
    cost: 2,
    rank: '一般',
    color: '#7b63b8',
    emblem: 'hand',
    image: null,
    text: '使用時：對方要說出故事的結局，或棄一張卡。',
    dice: [
      die('d4', 'pierce', 3, 7),
      die('d5', 'slash', 4, 8, '命中：恢復 2 點體力'),
      die('d6', 'block', 4, 9),
    ],
  },
  seed: 1,
  want: 'any',
  pace: 1,
});
export function normalize(raw: unknown): PageDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const page = (v: unknown, e: Page): Page => {
    const p = asRecord(v);
    return {
      who: asText(p.who, e.who, 16),
      name: asText(p.name, e.name, 20),
      cost: asInt(p.cost, e.cost, 0, 9),
      rank: asText(p.rank, e.rank, 6),
      color: asHex(p.color, e.color),
      emblem: asOneOf(p.emblem, EMBLEM_IDS, e.emblem),
      image: asImageRef(p.image),
      text: asText(p.text, e.text, 80),
      dice: Array.isArray(p.dice)
        ? asArray(p.dice)
            .slice(0, MAX_DICE)
            .map((w): PageDie => {
              const x = asRecord(w);
              let id = asText(x.id, '', 40);
              if (!id || seen.has(id)) id = uid();
              seen.add(id);
              return {
                id,
                kind: asOneOf(x.kind, KINDS, 'slash'),
                min: asInt(x.min, 1, 0, MAX_FACE),
                max: asInt(x.max, 6, 0, MAX_FACE),
                note: asText(x.note, '', 40),
              };
            })
        : e.dice,
    };
  };
  return {
    title: asText(d.title, f.title, 40),
    a: page(d.a, f.a),
    b: page(d.b, f.b),
    seed: asInt(d.seed, f.seed, 1, 99999),
    want: asOneOf(d.want, ['any', 'a', 'b'] as const, f.want),
    pace: asNumber(d.pace, f.pace, 0.5, 2),
  };
}
export const tool = createDocTool(
  withPolish<PageDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: PageDoc) => [d.a.image?.id, d.b.image?.id];
