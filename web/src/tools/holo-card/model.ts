import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import {
  asBool,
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

export const TOOL_ID = 'holo-card';
export const assets = createAssetStore(TOOL_ID);
export const FRAMES = ['classic', 'full', 'royal', 'tech', 'retro', 'idol'] as const;
export type Frame = (typeof FRAMES)[number];
export const FOILS = [
  'rainbow',
  'stardust',
  'ice',
  'stripe',
  'ring',
  'leaf',
  'grid',
  'aurora',
  'none',
] as const;
export type Foil = (typeof FOILS)[number];
export const AREAS = ['all', 'art', 'frame'] as const;
export type Area = (typeof AREAS)[number];
export const HUES = ['rainbow', 'gold', 'silver', 'pink'] as const;
export type Hue = (typeof HUES)[number];
export interface Move {
  name: string;
  power: string;
  text: string;
}
export interface CardDoc {
  name: string;
  sub: string;
  rarity: string;
  stars: number;
  mark: EmblemId;
  hp: string;
  moves: [Move, Move];
  flavor: string;
  serial: string;
  image: AssetImageRef | null;
  zoom: number;
  /** 圖往左右、上下移（-100～100） */
  px: number;
  py: number;
  frame: Frame;
  color: string;
  sub2: string;
  foil: Foil;
  hue: Hue;
  area: Area;
  power: number;
  size: number;
  seed: number;
  /** 靜止的圖從哪個角度看（-100～100） */
  angle: number;
  tilt: number;
  time: number;
  backTitle: string;
  text: boolean;
}
export const initialDoc = (): CardDoc => ({
  name: '霧原澪',
  sub: '末班車的目擊者',
  rarity: 'SSR',
  stars: 5,
  mark: 'crescent',
  hp: '62',
  moves: [
    { name: '夜間採訪', power: '70', text: '看一張對手蓋著的牌，問出一句真話。' },
    { name: '關掉的錄音機', power: '120', text: '理智減 10。對手下一回合不能說謊。' },
  ],
  flavor: '她說那天晚上車上只有七個人。照片裡有八個。',
  serial: '001／120',
  image: null,
  zoom: 100,
  px: 0,
  py: 0,
  frame: 'royal',
  color: '#3b2a6b',
  sub2: '#e6c15a',
  foil: 'stardust',
  hue: 'rainbow',
  area: 'all',
  power: 70,
  size: 100,
  seed: 6,
  angle: -35,
  tilt: 60,
  time: 4,
  backTitle: '探索者收藏卡',
  text: true,
});
const move = (raw: unknown, f: Move): Move => {
  const m = asRecord(raw);
  return {
    name: asText(m.name, f.name, 16),
    power: asText(m.power, f.power, 6),
    text: asText(m.text, f.text, 60),
  };
};
export function normalize(raw: unknown): CardDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const m = Array.isArray(d.moves) ? d.moves : [];
  return {
    name: asText(d.name, f.name, 20),
    sub: asText(d.sub, f.sub, 24),
    rarity: asText(d.rarity, f.rarity, 5),
    stars: asInt(d.stars, f.stars, 0, 8),
    mark: asOneOf(d.mark, EMBLEM_IDS, f.mark),
    hp: asText(d.hp, f.hp, 6),
    moves: [move(m[0], f.moves[0]), move(m[1], f.moves[1])],
    flavor: asText(d.flavor, f.flavor, 80),
    serial: asText(d.serial, f.serial, 16),
    image: asImageRef(d.image),
    zoom: asNumber(d.zoom, f.zoom, 30, 400),
    px: asNumber(d.px, f.px, -100, 100),
    py: asNumber(d.py, f.py, -100, 100),
    frame: asOneOf(d.frame, FRAMES, f.frame),
    color: asHex(d.color, f.color),
    sub2: asHex(d.sub2, f.sub2),
    foil: asOneOf(d.foil, FOILS, f.foil),
    hue: asOneOf(d.hue, HUES, f.hue),
    area: asOneOf(d.area, AREAS, f.area),
    power: asNumber(d.power, f.power, 0, 100),
    size: asNumber(d.size, f.size, 40, 250),
    seed: asInt(d.seed, f.seed, 1, 99999),
    angle: asNumber(d.angle, f.angle, -100, 100),
    tilt: asNumber(d.tilt, f.tilt, 10, 100),
    time: asNumber(d.time, f.time, 1.5, 10),
    backTitle: asText(d.backTitle, f.backTitle, 20),
    text: asBool(d.text, f.text),
  };
}
export const tool = createDocTool(
  withPolish<CardDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: CardDoc) => [d.image?.id];
