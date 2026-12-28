import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import {
  asArray,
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
] as const;
export type Foil = (typeof FOILS)[number];
/** 上了膜的樣子 */
export const MATERIALS = ['holo', 'metal', 'brushed', 'glitter', 'pearl', 'gloss'] as const;
export type Material = (typeof MATERIALS)[number];
/** art＝照圖原本的顏色、own＝自己選 */
export const HUES = ['rainbow', 'gold', 'silver', 'pink', 'art', 'own'] as const;
export type Hue = (typeof HUES)[number];
/** 膜貼在哪裡 */
export const SCOPES = [
  'all',
  'art',
  'person',
  'backdrop',
  'frame',
  'light',
  'dark',
  'color',
  'mark',
  'word',
  'map',
  'paint',
] as const;
export type Scope = (typeof SCOPES)[number];
export const WITHINS = ['all', 'art', 'person'] as const;
export type Within = (typeof WITHINS)[number];
export const ROOMS = ['studio', 'window', 'neon', 'sunset'] as const;
export type Room = (typeof ROOMS)[number];
/** 筆畫：座標與粗細是卡片的 px */
export interface Stroke {
  erase: boolean;
  size: number;
  points: number[];
}
export interface FoilLayer {
  id: string;
  on: boolean;
  material: Material;
  foil: Foil;
  hue: Hue;
  own: string;
  power: number;
  size: number;
  seed: number;
  /** 圖原本的明暗留多少 */
  keep: number;
  /** 浮起來多少 */
  raise: number;
  scope: Scope;
  /** 亮處、暗處、顏色：只在哪裡面找 */
  within: Within;
  invert: boolean;
  soft: number;
  /** 亮處、暗處、顏色：挑多少 */
  level: number;
  picks: string[];
  mark: EmblemId;
  word: string;
  x: number;
  y: number;
  /** 圖案的寬、字的大小（卡片的 px） */
  span: number;
  rotate: number;
  map: AssetImageRef | null;
  strokes: Stroke[];
}
export const MAX_LAYERS = 6;
export const MAX_STROKES = 160;
export const MAX_POINTS = 800;
export const MAX_PICKS = 4;
export const newId = (): string => `f${Math.random().toString(36).slice(2, 10)}`;
export const newLayer = (patch: Partial<FoilLayer> = {}): FoilLayer => ({
  id: newId(),
  on: true,
  material: 'holo',
  foil: 'stardust',
  hue: 'rainbow',
  own: '#4fd8ff',
  power: 75,
  size: 100,
  seed: 6,
  keep: 60,
  raise: 0,
  scope: 'art',
  within: 'art',
  invert: false,
  soft: 0,
  level: 50,
  picks: ['#e6c15a'],
  mark: 'star5',
  word: 'SECRET',
  x: 560,
  y: 300,
  span: 200,
  rotate: 0,
  map: null,
  strokes: [],
  ...patch,
});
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
  /** 只拿來當「人物」範圍的去背圖（和 image 一樣大） */
  cut: AssetImageRef | null;
  /** 閃膜，後面的蓋在前面的上面 */
  layers: FoilLayer[];
  /** 卡面自己的反光 */
  gloss: number;
  /** 亮的地方往外暈開多少 */
  glow: number;
  /** 周圍多暗（只剩打在卡上的光） */
  dim: number;
  room: Room;
  /** 圖後面的光點怎麼排 */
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
  cut: null,
  layers: [
    newLayer({ id: 'sample-back', scope: 'backdrop', power: 80 }),
    newLayer({
      id: 'sample-frame',
      material: 'metal',
      hue: 'gold',
      scope: 'frame',
      raise: 35,
      keep: 85,
    }),
  ],
  gloss: 45,
  glow: 30,
  dim: 0,
  room: 'studio',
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
const asStroke = (raw: unknown): Stroke | null => {
  const s = asRecord(raw);
  const points = asArray(s.points)
    .slice(0, MAX_POINTS)
    .map((v) => asNumber(v, 0, -200, 1300));
  if (points.length % 2) points.pop();
  return points.length
    ? { erase: asBool(s.erase, false), size: asNumber(s.size, 60, 2, 400), points }
    : null;
};
const asLayer = (raw: unknown): FoilLayer => {
  const r = asRecord(raw);
  const f = newLayer();
  const picks = asArray(r.picks)
    .slice(0, MAX_PICKS)
    .map((v) => asHex(v, ''))
    .filter(Boolean);
  return {
    id: asText(r.id, f.id, 40) || f.id,
    on: asBool(r.on, true),
    material: asOneOf(r.material, MATERIALS, f.material),
    foil: asOneOf(r.foil, FOILS, f.foil),
    hue: asOneOf(r.hue, HUES, f.hue),
    own: asHex(r.own, f.own),
    power: asNumber(r.power, f.power, 0, 100),
    size: asNumber(r.size, f.size, 40, 250),
    seed: asInt(r.seed, f.seed, 1, 99999),
    keep: asNumber(r.keep, f.keep, 0, 100),
    raise: asNumber(r.raise, f.raise, 0, 100),
    scope: asOneOf(r.scope, SCOPES, f.scope),
    within: asOneOf(r.within, WITHINS, f.within),
    invert: asBool(r.invert, false),
    soft: asNumber(r.soft, f.soft, 0, 100),
    level: asNumber(r.level, f.level, 0, 100),
    picks: picks.length ? picks : f.picks,
    mark: asOneOf(r.mark, EMBLEM_IDS, f.mark),
    word: asText(r.word, f.word, 20),
    x: asNumber(r.x, f.x, 0, 750),
    y: asNumber(r.y, f.y, 0, 1050),
    span: asNumber(r.span, f.span, 20, 900),
    rotate: asNumber(r.rotate, f.rotate, -180, 180),
    map: asImageRef(r.map),
    strokes: asArray(r.strokes)
      .slice(0, MAX_STROKES)
      .map(asStroke)
      .filter((v) => v !== null),
  };
};
/** 2026-12-28 以前的存檔整張卡只有一種閃膜：換成一層 */
function oldLayer(d: Record<string, unknown>): FoilLayer[] {
  if (d.foil === 'none') return [];
  return [
    newLayer({
      id: 'first',
      foil: asOneOf(d.foil, FOILS, 'stardust'),
      hue: asOneOf(d.hue, HUES, 'rainbow'),
      scope: asOneOf(d.area, ['all', 'art', 'frame'] as const, 'all'),
      power: asNumber(d.power, 70, 0, 100),
      size: asNumber(d.size, 100, 40, 250),
      seed: asInt(d.seed, 6, 1, 99999),
    }),
  ];
}
function asLayers(d: Record<string, unknown>): FoilLayer[] {
  if (!Array.isArray(d.layers)) return d.foil === undefined ? initialDoc().layers : oldLayer(d);
  const seen = new Set<string>();
  return d.layers.slice(0, MAX_LAYERS).map((raw) => {
    const layer = asLayer(raw);
    if (seen.has(layer.id)) layer.id = newId();
    seen.add(layer.id);
    return layer;
  });
}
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
    cut: asImageRef(d.cut),
    layers: asLayers(d),
    gloss: asNumber(d.gloss, f.gloss, 0, 100),
    glow: asNumber(d.glow, f.glow, 0, 100),
    dim: asNumber(d.dim, f.dim, 0, 100),
    room: asOneOf(d.room, ROOMS, f.room),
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
export const imageIds = (d: CardDoc) => [d.image?.id, d.cut?.id, ...d.layers.map((l) => l.map?.id)];
