import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { CHARM_IDS, METALS } from '@/core/vector/charms';
import { DRESS_PICKS, type DressPick, HAIRS, type HairId } from '@/core/vector/heroine';
import { createRandom } from '@/core/vector/kit';
import {
  ITEM_FRAMES,
  ITEM_KINDS,
  ITEM_PALETTES,
  ITEM_WINGS,
  type ItemLook,
} from '@/core/vector/magicItems';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'toy-box';
export const FORMS = ['box', 'card'] as const;
export type Form = (typeof FORMS)[number];
export const SOURCES = ['item', 'image'] as const;
export type Source = (typeof SOURCES)[number];
export const HEROES = ['none', 'builtin', 'image'] as const;
export type Hero = (typeof HEROES)[number];
export interface ToyDoc extends Omit<ItemLook, 'lit'> {
  form: Form;
  source: Source;
  itemImage: AssetImageRef | null;
  /** 盒子裡是空的 */
  empty: boolean;
  hero: Hero;
  heroImage: AssetImageRef | null;
  hair: HairId;
  hairColor: string;
  dress: DressPick;
  brand: string;
  series: string;
  name: string;
  slogan: string;
  burst: string;
  /** 一行一個，最多 3 個 */
  points: string;
  age: string;
  note: string;
  price: string;
  contents: string;
  /** 背面：一行一步、一行一則 */
  steps: string;
  warns: string;
  seed: number;
}
export const initialDoc = (): ToyDoc => ({
  form: 'box',
  source: 'item',
  itemImage: null,
  empty: false,
  kind: 'wand',
  frame: 'star',
  main: '#f2719f',
  sub: '#8b5fd6',
  gem: '#ff4f8b',
  metal: 'gold',
  charm: 'star',
  wings: 'feather',
  crown: true,
  ribbon: true,
  hero: 'builtin',
  heroImage: null,
  hair: 'twin',
  hairColor: '#ffc7d9',
  dress: 'auto',
  brand: '願望玩具',
  series: '星光少女史黛拉',
  name: '流星權杖',
  slogan: '唸出口令，今天就變身！',
  burst: '會發光！',
  points: '按下寶石就會亮\n七種變身音效\n附願望登記卡',
  age: '6 歲以上',
  note: '電池另售',
  price: '願望 1 個',
  contents: '流星權杖 1 支、願望登記卡 1 張、說明書 1 份',
  steps: '把寶石轉到正面，等它亮起來。\n舉高，大聲唸出口令。\n說出你的願望。',
  warns: '簽了登記卡就不能退貨。\n寶石變黑時請立刻停止使用。\n請勿讓吉祥物離開視線。',
  seed: 1,
});
/** 一行一則：空行不算 */
export const linesOf = (s: string, max: number): string[] =>
  s
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, max);
export function normalize(raw: unknown): ToyDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    form: asOneOf(d.form, FORMS, f.form),
    source: asOneOf(d.source, SOURCES, f.source),
    itemImage: asImageRef(d.itemImage),
    empty: asBool(d.empty, f.empty),
    kind: asOneOf(d.kind, ITEM_KINDS, f.kind),
    frame: asOneOf(d.frame, ITEM_FRAMES, f.frame),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    gem: asHex(d.gem, f.gem),
    metal: asOneOf(d.metal, METALS, f.metal),
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    wings: asOneOf(d.wings, ITEM_WINGS, f.wings),
    crown: asBool(d.crown, f.crown),
    ribbon: asBool(d.ribbon, f.ribbon),
    hero: asOneOf(d.hero, HEROES, f.hero),
    heroImage: asImageRef(d.heroImage),
    hair: asOneOf(d.hair, HAIRS, f.hair),
    hairColor: asHex(d.hairColor, f.hairColor),
    dress: asOneOf(d.dress, DRESS_PICKS, f.dress),
    brand: asText(d.brand, f.brand, 12),
    series: asText(d.series, f.series, 18),
    name: asText(d.name, f.name, 12),
    slogan: asText(d.slogan, f.slogan, 24),
    burst: asText(d.burst, f.burst, 8),
    points: asText(d.points, f.points, 60),
    age: asText(d.age, f.age, 8),
    note: asText(d.note, f.note, 16),
    price: asText(d.price, f.price, 10),
    contents: asText(d.contents, f.contents, 60),
    steps: asText(d.steps, f.steps, 160),
    warns: asText(d.warns, f.warns, 200),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<ToyDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: ToyDoc) => [d.itemImage?.id, d.heroImage?.id];

/** 隨機配一個道具（種類與文字不動） */
export function shuffle(d: ToyDoc): void {
  d.seed = (d.seed % 99999) + 1;
  const r = createRandom(`toy-${d.seed}`);
  const [, main, sub, gem, metal] = r.pick(ITEM_PALETTES);
  Object.assign(d, { main, sub, gem, metal });
  d.frame = r.pick(ITEM_FRAMES);
  d.charm = r.pick(CHARM_IDS);
  d.wings = r.pick(ITEM_WINGS);
  d.crown = r.next() < 0.6;
  d.ribbon = r.next() < 0.75;
  d.hair = r.pick(HAIRS);
  d.dress = r.pick(DRESS_PICKS);
}
