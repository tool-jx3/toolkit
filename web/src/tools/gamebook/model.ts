import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  type DocTool,
} from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { asImageRef } from '@/ui/DocImage';
import { asPuzzleRef, type PuzzleRef } from '@/ui/puzzleRef';
import { sampleBook } from './sample';

export const TOOL_ID = 'gamebook';
export const LOOKS = ['parchment', 'night', 'paper', 'terminal', 'crimson'] as const;
export type Look = (typeof LOOKS)[number];
/** 選了之後要不要擲骰：合計要到多少以上、或 1D100 要在多少以下 */
export const ROLLS = ['none', 'sum', 'under'] as const;
export type Roll = (typeof ROLLS)[number];
/** 什麼時候才能選 */
export const NEEDS = ['none', 'has', 'lacks', 'stat'] as const;
export type Need = (typeof NEEDS)[number];
export const ENDINGS = ['', 'good', 'normal', 'bad'] as const;
export type Ending = (typeof ENDINGS)[number];

export interface Choice {
  id: string;
  text: string;
  /** 前往的段落 id；空字串＝還沒接 */
  to: string;
  need: Need;
  /** 需要（或不能有）的東西 */
  item: string;
  /** need＝stat：哪一個數值、至少多少；擲骰加上（或比較）哪一個數值 */
  stat: string;
  least: number;
  roll: Roll;
  /** 幾顆幾面（合計用） */
  dice: number;
  sides: number;
  /** 加上（合計）或比較（1D100）的數值；空字串＝不加、比固定的數字 */
  bonus: string;
  target: number;
  /** 擲骰失敗時前往 */
  fail: string;
  /** 這一段有謎題時，不用解開也能選（放棄、求助） */
  early: boolean;
}
export interface Part {
  id: string;
  /** 作者自己認的名字，玩家看不到 */
  name: string;
  text: string;
  image: AssetImageRef | null;
  puzzle: PuzzleRef | null;
  /** 走到這裡拿到、失去的東西（用頓號分開） */
  gain: string;
  lose: string;
  /** 走到這裡數值加減多少 */
  change: Record<string, number>;
  /** 拿東西、加減只算第一次 */
  once: boolean;
  ending: Ending;
  choices: Choice[];
}
export interface Stat {
  id: string;
  name: string;
  start: number;
  max: number;
  /** 變成 0 時直接前往的段落；空字串＝不做事 */
  zero: string;
}
export interface BookDoc {
  title: string;
  author: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  look: Look;
  stats: Stat[];
  /** 一開始就有的東西 */
  bag: string;
  /** 第一段＝開頭 */
  parts: Part[];
  /** 不能選的選項也列出來（變灰） */
  showLocked: boolean;
  /** 可以退回上一段 */
  back: boolean;
  /** 給人印的書：段落號碼怎麼打散 */
  seed: number;
  shuffle: boolean;
}
/** 抉擇事件寫滿時長出來是 220 段，要放得下 */
export const MAX_PARTS = 240;
export const MAX_CHOICES = 6;
export const MAX_STATS = 5;
let count = 0;
export const freshId = (p: string): string =>
  `${p}${Date.now().toString(36)}${(count++).toString(36)}`;
export const newChoice = (to = '', text = '', more: Partial<Choice> = {}): Choice => ({
  id: freshId('c'),
  text,
  to,
  need: 'none',
  item: '',
  stat: '',
  least: 1,
  roll: 'none',
  dice: 2,
  sides: 6,
  bonus: '',
  target: 7,
  fail: '',
  early: false,
  ...more,
});
export const newPart = (name = '', more: Partial<Part> = {}): Part => ({
  id: freshId('p'),
  name,
  text: '',
  image: null,
  puzzle: null,
  gain: '',
  lose: '',
  change: {},
  once: true,
  ending: '',
  choices: [],
  ...more,
});
export const initialDoc = (): BookDoc => sampleBook();
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: BookDoc) => d.parts.map((p) => p.image?.id);
export const puzzleIds = (d: BookDoc) => d.parts.map((p) => p.puzzle?.id);
export const fileIds = (d: BookDoc) => [...imageIds(d), ...puzzleIds(d)];

/** 用頓號、逗號分開的東西 */
export const itemsOf = (t: string): string[] => [
  ...new Set(
    t
      .split(/[、,，;；\n]/)
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];
const ident = (v: unknown, fallback: string) =>
  typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : fallback;
/** 重複的 id 換成新的（前往的地方照第一個） */
function unique<T extends { id: string }>(list: T[], p: string): T[] {
  const seen = new Set<string>();
  return list.map((x) => {
    const id = seen.has(x.id) ? freshId(p) : x.id;
    seen.add(id);
    return id === x.id ? x : { ...x, id };
  });
}
export function normalize(raw: unknown): BookDoc {
  const d = asRecord(raw);
  if (!Array.isArray(d.parts)) return sampleBook();
  const stats = unique(
    asArray(d.stats)
      .slice(0, MAX_STATS)
      .map((v): Stat => {
        const s = asRecord(v);
        return {
          id: ident(s.id, freshId('s')),
          name: asText(s.name, '數值', 10),
          start: asInt(s.start, 5, 0, 999),
          max: asInt(s.max, 10, 1, 999),
          zero: asText(s.zero, '', 40),
        };
      }),
    's',
  );
  const known = new Set(stats.map((s) => s.id));
  const stat = (v: unknown) => (typeof v === 'string' && known.has(v) ? v : '');
  const parts = unique(
    asArray(d.parts)
      .slice(0, MAX_PARTS)
      .map((v): Part => {
        const p = asRecord(v);
        return {
          id: ident(p.id, freshId('p')),
          name: asText(p.name, '', 30),
          text: asText(p.text, '', 4000),
          image: asImageRef(p.image),
          puzzle: asPuzzleRef(p.puzzle),
          gain: asText(p.gain, '', 200),
          lose: asText(p.lose, '', 200),
          change: Object.fromEntries(
            Object.entries(asRecord(p.change))
              .filter(([k, n]) => known.has(k) && typeof n === 'number' && Number.isFinite(n) && n)
              .map(([k, n]) => [k, asInt(n, 0, -999, 999)]),
          ),
          once: asBool(p.once, true),
          ending: asOneOf(p.ending, ENDINGS, ''),
          choices: unique(
            asArray(p.choices)
              .slice(0, MAX_CHOICES)
              .map((w): Choice => {
                const c = asRecord(w);
                return {
                  id: ident(c.id, freshId('c')),
                  text: asText(c.text, '', 120),
                  to: asText(c.to, '', 40),
                  need: asOneOf(c.need, NEEDS, 'none'),
                  item: asText(c.item, '', 30),
                  stat: stat(c.stat),
                  least: asInt(c.least, 1, 0, 999),
                  roll: asOneOf(c.roll, ROLLS, 'none'),
                  dice: asInt(c.dice, 2, 1, 10),
                  sides: asInt(c.sides, 6, 2, 100),
                  bonus: stat(c.bonus),
                  target: asInt(c.target, 7, 1, 999),
                  fail: asText(c.fail, '', 40),
                  early: asBool(c.early, false),
                };
              }),
            'c',
          ),
        };
      }),
    'p',
  );
  if (!parts.length) parts.push(newPart('開頭'));
  const ids = new Set(parts.map((p) => p.id));
  const link = (v: string) => (ids.has(v) ? v : '');
  for (const p of parts)
    for (const c of p.choices) {
      c.to = link(c.to);
      c.fail = link(c.fail);
    }
  for (const s of stats) s.zero = link(s.zero);
  return {
    title: asText(d.title, '', 60),
    author: asText(d.author, '', 40),
    intro: asText(d.intro, '', 1000),
    opening: asOneOf(d.opening, OPENING_PICKS, 'none'),
    look: asOneOf(d.look, LOOKS, 'parchment'),
    stats,
    bag: asText(d.bag, '', 200),
    parts,
    showLocked: asBool(d.showLocked, true),
    back: asBool(d.back, false),
    seed: asInt(d.seed, 1, 1, 9999),
    shuffle: asBool(d.shuffle, true),
  };
}
export const tool: DocTool<BookDoc> = createDocTool<BookDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize,
});
/** 段落的稱呼：沒取名字就用內文的開頭 */
export const partName = (p: Part, i?: number): string =>
  p.name.trim() ||
  p.text.trim().split('\n')[0]!.slice(0, 12) ||
  (i === undefined ? '空白的段落' : `段落 ${i + 1}`);
/** 段落刪掉之後：接到它的地方變成還沒接 */
export function unlinkPart(d: BookDoc, id: string): void {
  for (const p of d.parts)
    for (const c of p.choices) {
      if (c.to === id) c.to = '';
      if (c.fail === id) c.fail = '';
    }
  for (const s of d.stats) if (s.zero === id) s.zero = '';
}
/** 數值刪掉之後：用到它的地方一起清掉 */
export function unlinkStat(d: BookDoc, id: string): void {
  for (const p of d.parts) {
    delete p.change[id];
    for (const c of p.choices) {
      if (c.stat === id) {
        c.stat = '';
        if (c.need === 'stat') c.need = 'none';
      }
      if (c.bonus === id) c.bonus = '';
    }
  }
}
