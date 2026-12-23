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
import { CHARM_IDS, type CharmId } from '@/core/vector/charms';
import { HAIRS, type HairId } from '@/core/vector/heroine';
import { createRandom } from '@/core/vector/kit';

export const TOOL_ID = 'magic-outfit';
export const COLLARS = ['sailor', 'ribbon', 'high', 'off', 'shawl'] as const;
export const SLEEVES = ['puff', 'bell', 'tight', 'wide', 'none'] as const;
export const TOPS = ['panel', 'corset', 'button', 'wrap'] as const;
export const BOTTOMS = ['tier', 'pleat', 'petal', 'long', 'shorts'] as const;
export const LEGS = ['boots', 'socks', 'tights', 'ballet', 'short'] as const;
export const GLOVES = ['none', 'short', 'long'] as const;
export const BACKS = ['bow', 'cape', 'wings', 'tails', 'none'] as const;
export const HEADS = ['bow', 'tiara', 'hat', 'veil', 'ears', 'none'] as const;
export interface OutfitLook {
  hair: HairId;
  hairColor: string;
  collar: (typeof COLLARS)[number];
  sleeve: (typeof SLEEVES)[number];
  top: (typeof TOPS)[number];
  bottom: (typeof BOTTOMS)[number];
  legs: (typeof LEGS)[number];
  gloves: (typeof GLOVES)[number];
  back: (typeof BACKS)[number];
  head: (typeof HEADS)[number];
  charm: CharmId;
  main: string;
  sub: string;
  /** 底色（白、黑…） */
  base: string;
  /** 金屬與滾邊 */
  trim: string;
  /** 背面把長髮撥開、頭紗變淡，才看得到衣服 */
  aside: boolean;
}
export interface OutfitDoc extends OutfitLook {
  title: string;
  name: string;
  notes: string[];
  /** 寫出色碼 */
  codes: boolean;
  seed: number;
}
export const MAX_NOTES = 6;
export const initialDoc = (): OutfitDoc => ({
  hair: 'twin',
  hairColor: '#f7b6cb',
  collar: 'sailor',
  sleeve: 'puff',
  top: 'panel',
  bottom: 'tier',
  legs: 'boots',
  gloves: 'short',
  back: 'bow',
  head: 'bow',
  charm: 'star',
  main: '#f2719f',
  sub: '#8b5fd6',
  base: '#ffffff',
  trim: '#e9bd55',
  aside: true,
  title: '流星的魔法少女',
  name: '史黛拉',
  notes: [
    '裙子一共三層，最裡面那層會發光。',
    '背後的蝴蝶結跑起來會變成翅膀。',
    '胸口的寶石碎掉，變身就會解除。',
  ],
  codes: true,
  seed: 1,
});
export function normalize(raw: unknown): OutfitDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    hair: asOneOf(d.hair, HAIRS, f.hair),
    hairColor: asHex(d.hairColor, f.hairColor),
    collar: asOneOf(d.collar, COLLARS, f.collar),
    sleeve: asOneOf(d.sleeve, SLEEVES, f.sleeve),
    top: asOneOf(d.top, TOPS, f.top),
    bottom: asOneOf(d.bottom, BOTTOMS, f.bottom),
    legs: asOneOf(d.legs, LEGS, f.legs),
    gloves: asOneOf(d.gloves, GLOVES, f.gloves),
    back: asOneOf(d.back, BACKS, f.back),
    head: asOneOf(d.head, HEADS, f.head),
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    base: asHex(d.base, f.base),
    trim: asHex(d.trim, f.trim),
    aside: asBool(d.aside, f.aside),
    title: asText(d.title, f.title, 20),
    name: asText(d.name, f.name, 16),
    notes: Array.isArray(d.notes)
      ? asArray(d.notes)
          .slice(0, MAX_NOTES)
          .map((v) => asText(v, '', 60))
      : f.notes,
    codes: asBool(d.codes, f.codes),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<OutfitDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

type Colors = Pick<OutfitLook, 'main' | 'sub' | 'base' | 'trim' | 'hairColor'>;
const set = (main: string, sub: string, base: string, trim: string, hairColor: string): Colors => ({
  main,
  sub,
  base,
  trim,
  hairColor,
});
/** 現成的配色；「隊伍配色」照順序用前面五組 */
export const PALETTES: readonly (readonly [string, Colors])[] = [
  ['桃紅', set('#f2719f', '#8b5fd6', '#ffffff', '#e9bd55', '#f7b6cb')],
  ['天藍', set('#5fa8e8', '#f6c343', '#ffffff', '#d5dbe6', '#5b6fae')],
  ['暖黃', set('#f5b93d', '#e8743b', '#fffaf0', '#c98a2b', '#c98a4a')],
  ['嫩綠', set('#58b98c', '#f7a6c0', '#ffffff', '#e9bd55', '#7bb58f')],
  ['紫夜', set('#7a5bd0', '#c7a2f0', '#f4eefc', '#cfd3de', '#4b3b78')],
  ['暗黑', set('#3a2f52', '#d02a5a', '#1d1828', '#b9a26a', '#2b2438')],
];
export const paletteOf = (d: Colors): string =>
  PALETTES.find(
    ([, c]) => c.main === d.main && c.sub === d.sub && c.base === d.base && c.trim === d.trim,
  )?.[0] ?? 'custom';
export function shuffle(d: OutfitDoc): void {
  d.seed = (d.seed % 99999) + 1;
  const r = createRandom(`outfit-${d.seed}`);
  d.hair = r.pick(HAIRS);
  d.collar = r.pick(COLLARS);
  d.sleeve = r.pick(SLEEVES);
  d.top = r.pick(TOPS);
  d.bottom = r.pick(BOTTOMS);
  d.legs = r.pick(LEGS);
  d.gloves = r.pick(GLOVES);
  d.back = r.pick(BACKS);
  d.head = r.pick(HEADS);
  d.charm = r.pick(CHARM_IDS);
  Object.assign(d, r.pick(PALETTES)[1]);
}
