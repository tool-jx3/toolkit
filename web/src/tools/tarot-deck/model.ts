import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom, shuffled } from '@/core/vector/kit';
import { asImageRef } from '@/ui/DocImage';
import { MAJORS } from './strings';

export const TOOL_ID = 'tarot-deck';
export const STYLES = ['woodcut', 'gilded', 'painted'] as const;
export type Style = (typeof STYLES)[number];
export const SPREADS = { one: 1, three: 3, choice: 5, cross: 5 } as const;
export type Spread = keyof typeof SPREADS;
export const SPREAD_IDS = Object.keys(SPREADS) as Spread[];
export interface TarotCard {
  /** 固定是大牌的順序（'0'～'21'） */
  id: string;
  name: string;
  /** 上面的編號 */
  number: string;
  up: string;
  down: string;
  /** 換掉本站畫的圖 */
  image: AssetImageRef | null;
}
export interface Drawn {
  card: number;
  reversed: boolean;
}
export interface TarotDoc {
  title: string;
  style: Style;
  accent: string;
  cards: TarotCard[];
  spread: Spread;
  /** 每個位置的意思，一行一個 */
  places: Record<Spread, string>;
  drawn: Drawn[];
  /** 逆位的機會（%） */
  reverse: number;
}
export const initialCards = (): TarotCard[] =>
  MAJORS.map(([number, name, up, down], i) => ({
    id: String(i),
    number,
    name,
    up,
    down,
    image: null,
  }));
/** 抽五張（牌陣用幾張就看前幾張） */
export function draw(seed: string | number, reverse: number): Drawn[] {
  const r = createRandom(`tarot-${seed}`);
  return shuffled(
    MAJORS.map((_, i) => i),
    r,
  )
    .slice(0, 5)
    .map((card) => ({ card, reversed: r.next() * 100 < reverse }));
}
export const initialDoc = (): TarotDoc => ({
  title: '霧港的占卜師',
  style: 'gilded',
  accent: '#d9b45b',
  cards: initialCards(),
  spread: 'three',
  places: {
    one: '現在的你',
    three: '過去\n現在\n未來',
    choice: '現在\n選了左邊，接著會\n左邊的結局\n選了右邊，接著會\n右邊的結局',
    cross: '核心\n阻礙\n根源\n可能\n建議',
  },
  drawn: [
    { card: 9, reversed: false },
    { card: 16, reversed: true },
    { card: 18, reversed: false },
    { card: 13, reversed: false },
    { card: 17, reversed: true },
  ],
  reverse: 35,
});
export function normalize(raw: unknown): TarotDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const cards = asArray(d.cards);
  const p = asRecord(d.places);
  const used = new Set<number>();
  const drawn = f.drawn.map((x, i): Drawn => {
    const v = asRecord(asArray(d.drawn)[i]);
    let card = asInt(v.card, x.card, 0, 21);
    /* 一副牌裡每張只有一張 */
    while (used.has(card)) card = (card + 1) % 22;
    used.add(card);
    return { card, reversed: typeof v.reversed === 'boolean' ? v.reversed : x.reversed };
  });
  return {
    title: asText(d.title, f.title, 40),
    style: asOneOf(d.style, STYLES, f.style),
    accent: asHex(d.accent, f.accent),
    cards: f.cards.map((c, i) => {
      const v = asRecord(cards[i]);
      return {
        id: c.id,
        number: asText(v.number, c.number, 8),
        name: asText(v.name, c.name, 16),
        up: asText(v.up, c.up, 60),
        down: asText(v.down, c.down, 60),
        image: asImageRef(v.image),
      };
    }),
    spread: asOneOf(d.spread, SPREAD_IDS, f.spread),
    places: {
      one: asText(p.one, f.places.one, 200),
      three: asText(p.three, f.places.three, 200),
      choice: asText(p.choice, f.places.choice, 200),
      cross: asText(p.cross, f.places.cross, 200),
    },
    drawn,
    reverse: asInt(d.reverse, f.reverse, 0, 100),
  };
}
export const tool = createDocTool(
  withPolish<TarotDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: TarotDoc): (string | null | undefined)[] =>
  d.cards.map((c) => c.image?.id);

/** 占卜結果的文字 */
export function readingText(d: TarotDoc): string {
  const places = d.places[d.spread].split('\n');
  return d.drawn
    .slice(0, SPREADS[d.spread])
    .map(({ card, reversed }, i) => {
      const c = d.cards[card]!;
      const where = places[i]?.trim() || `第 ${i + 1} 張`;
      return `${where}：${c.name}（${reversed ? '逆位' : '正位'}）\n${reversed ? c.down : c.up}`;
    })
    .join('\n\n');
}
