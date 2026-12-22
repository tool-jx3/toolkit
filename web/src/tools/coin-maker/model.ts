import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'coin-maker';
/** 亮、中、暗、最暗 */
export const METALS = {
  gold: ['#fff0b0', '#e0b13c', '#a06f16', '#5d3c08'],
  silver: ['#ffffff', '#c3c9cf', '#80888f', '#41474d'],
  copper: ['#ffd3ae', '#c9773f', '#8b4720', '#4b230d'],
  iron: ['#b9bab8', '#74767a', '#494b4f', '#232427'],
  green: ['#d6e2bf', '#86a487', '#4d7362', '#253b33'],
} as const;
export const SHAPES = ['round', 'hole', 'octagon', 'scallop', 'square'] as const;
export const CENTERS = ['emblem', 'value', 'image'] as const;
export interface CoinFace {
  top: string;
  bottom: string;
  center: (typeof CENTERS)[number];
  emblem: EmblemId;
  image: AssetImageRef | null;
}
export interface MoneyDoc {
  mode: 'coin' | 'note';
  coin: {
    metal: keyof typeof METALS;
    shape: (typeof SHAPES)[number];
    front: CoinFace;
    back: CoinFace;
    value: string;
    /** 整套面額，逗號隔開 */
    set: string;
    beads: boolean;
    wear: number;
    seed: number;
  };
  note: {
    country: string;
    name: string;
    value: string;
    words: string;
    motto: string;
    sign: string;
    color: string;
    color2: string;
    paper: string;
    emblem: EmblemId;
    image: AssetImageRef | null;
    pattern: 'rosette' | 'waves' | 'net';
    prefix: string;
    serial: number;
    count: number;
    wear: number;
    seed: number;
  };
}
export const initialDoc = (): MoneyDoc => ({
  mode: 'coin',
  coin: {
    metal: 'gold',
    shape: 'round',
    front: { top: '北谷王國', bottom: '曆三一二年', center: 'emblem', emblem: 'lion', image: null },
    back: { top: '願海平靜', bottom: '王立鑄幣局', center: 'value', emblem: 'ship', image: null },
    value: '10',
    set: '1, 5, 10, 50',
    beads: true,
    wear: 25,
    seed: 1,
  },
  note: {
    country: '北谷王國',
    name: '王立銀行券',
    value: '100',
    words: '壹佰圓',
    motto: '見票即付黃金',
    sign: '銀行總裁',
    color: '#2f5d50',
    color2: '#9c4a2f',
    paper: '#efe8d2',
    emblem: 'crown',
    image: null,
    pattern: 'rosette',
    prefix: 'NK',
    serial: 204817,
    count: 6,
    wear: 25,
    seed: 1,
  },
});
const face = (v: unknown, f: CoinFace): CoinFace => {
  const d = asRecord(v);
  return {
    top: asText(d.top, f.top, 24),
    bottom: asText(d.bottom, f.bottom, 24),
    center: asOneOf(d.center, CENTERS, f.center),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    image: asImageRef(d.image),
  };
};
export function normalize(raw: unknown): MoneyDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const c = asRecord(d.coin);
  const n = asRecord(d.note);
  return {
    mode: asOneOf(d.mode, ['coin', 'note'] as const, 'coin'),
    coin: {
      metal: asOneOf(c.metal, Object.keys(METALS) as (keyof typeof METALS)[], f.coin.metal),
      shape: asOneOf(c.shape, SHAPES, f.coin.shape),
      front: face(c.front, f.coin.front),
      back: face(c.back, f.coin.back),
      value: asText(c.value, f.coin.value, 8),
      set: asText(c.set, f.coin.set, 60),
      beads: asBool(c.beads, f.coin.beads),
      wear: asInt(c.wear, f.coin.wear, 0, 100),
      seed: asInt(c.seed, 1, 1, 9999),
    },
    note: {
      country: asText(n.country, f.note.country, 20),
      name: asText(n.name, f.note.name, 24),
      value: asText(n.value, f.note.value, 10),
      words: asText(n.words, f.note.words, 14),
      motto: asText(n.motto, f.note.motto, 40),
      sign: asText(n.sign, f.note.sign, 16),
      color: asHex(n.color, f.note.color),
      color2: asHex(n.color2, f.note.color2),
      paper: asHex(n.paper, f.note.paper),
      emblem: asOneOf(n.emblem, EMBLEM_IDS, f.note.emblem),
      image: asImageRef(n.image),
      pattern: asOneOf(n.pattern, ['rosette', 'waves', 'net'] as const, f.note.pattern),
      prefix: asText(n.prefix, f.note.prefix, 6),
      serial: asInt(n.serial, f.note.serial, 0, 99999999),
      count: asInt(n.count, f.note.count, 1, 50),
      wear: asInt(n.wear, f.note.wear, 0, 100),
      seed: asInt(n.seed, 1, 1, 9999),
    },
  };
}
export const tool = createDocTool<MoneyDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: MoneyDoc) => [
  d.coin.front.image?.id,
  d.coin.back.image?.id,
  d.note.image?.id,
];
/** 整套面額（最多 12 種，不重複） */
export const coinSet = (d: MoneyDoc): string[] =>
  [...new Set(d.coin.set.split(/[,，、]/).map((v) => v.trim().slice(0, 8)))]
    .filter(Boolean)
    .slice(0, 12);
export const serialText = (d: MoneyDoc, i = 0): string =>
  `${d.note.prefix.trim()}${String((d.note.serial + i) % 100000000).padStart(8, '0')}`;
