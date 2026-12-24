/** 文件：調製中的一杯（recipe）、光線與場景、圖卡、展示架。 */
import type { AssetImageRef } from '@/core/assets';
import { createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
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
import { CUPS, type CupId } from './cups';
import {
  BIT_COLOR,
  BIT_KINDS,
  type BitKind,
  creamOf,
  FLAVORS,
  type FlavorId,
  flavorName,
  juiceOf,
  LAYER_COLOR,
  LAYER_KINDS,
  type LayerKind,
  layerBody,
  layerName,
  SPRINKLES,
  type SprinkleKind,
  SYRUPS,
  type SyrupKind,
  TOPPING_KINDS,
  type ToppingKind,
  toppingOf,
} from './pantry';

export const TOOL_ID = 'parfait-maker';
export const assets = createAssetStore(TOOL_ID);

export interface Layer {
  id: string;
  kind: LayerKind;
  /** 空的＝自己挑顏色 */
  flavor: FlavorId | '';
  color: string;
  color2: string;
  /** 佔幾份 */
  thick: number;
  /** 圖卡上的名字；空的＝口味加種類 */
  label: string;
  bit: BitKind;
  bits: number;
  bitColor: string;
}
export interface Top {
  id: string;
  kind: ToppingKind;
  flavor: FlavorId | '';
  color: string;
  color2: string;
  label: string;
  size: number;
  /** 在哪個方向（度，0＝正前方，順時針）、離中心多遠（%） */
  angle: number;
  reach: number;
  /** 高低微調（公釐） */
  lift: number;
  /** 左右轉、前後翻、往外倒（度） */
  turn: number;
  tip: number;
  lean: number;
  /** 圍一圈放幾個 */
  count: number;
  seed: number;
  emblem: EmblemId;
  text: string;
  font: FontValue;
  image: AssetImageRef | null;
  /** 自己畫的線：每一筆是 x, y, x, y…（0～100，y 往下） */
  strokes: number[][];
}
export const RIMS = ['none', 'gold', 'silver', 'sugar', 'salt', 'choco'] as const;
export type Rim = (typeof RIMS)[number];
export interface Recipe {
  name: string;
  sub: string;
  note: string;
  from: string;
  price: string;
  cup: CupId;
  tint: string;
  tinted: number;
  rim: Rim;
  fill: number;
  layers: Layer[];
  tops: Top[];
  syrup: SyrupKind;
  syrupColor: string;
  syrupMuch: number;
  sprinkle: SprinkleKind;
  sprinkleColor: string;
  sprinkleMuch: number;
  dust: number;
  dustColor: string;
}
export const LAMPS = ['day', 'cafe', 'sunset', 'candle', 'night', 'moon', 'neon', 'stage'] as const;
export type Lamp = (typeof LAMPS)[number];
export const TABLES = ['none', 'plain', 'wood', 'marble', 'gingham', 'glass', 'magic'] as const;
export type Table = (typeof TABLES)[number];
export const BACKS = ['clear', 'colors', 'window', 'bokeh', 'stripes', 'stars', 'curtain'] as const;
export type Back = (typeof BACKS)[number];
export const MATS_UNDER = ['none', 'doily', 'saucer', 'wood', 'slate'] as const;
export type Under = (typeof MATS_UNDER)[number];
export const ASPECTS = ['1:1', '4:3', '3:4', '16:9', '9:16'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const MOVES = ['turn', 'sway', 'build', 'still'] as const;
export type Move = (typeof MOVES)[number];
export const CARDS = ['guide', 'menu', 'letter', 'night', 'item'] as const;
export type CardStyle = (typeof CARDS)[number];
export const SHELVES = ['glass', 'wood', 'white'] as const;
export type ShelfStyle = (typeof SHELVES)[number];

export interface Cupful extends Recipe {
  id: string;
}
export interface ParfaitDoc {
  recipe: Recipe;
  lamp: Lamp;
  lampTurn: number;
  power: number;
  table: Table;
  back: Back;
  back1: string;
  back2: string;
  shadow: boolean;
  under: Under;
  spoon: boolean;
  sign: boolean;
  aspect: Aspect;
  move: Move;
  seconds: number;
  card: CardStyle;
  cardColor: string;
  cardLabels: boolean;
  hand: FontValue;
  shelf: Cupful[];
  shelfStyle: ShelfStyle;
  shelfColumns: number;
  shelfTitle: string;
  shelfNames: boolean;
}

export const MAX_LAYERS = 12;
export const MAX_TOPS = 30;
export const MAX_SHELF = 24;
export const FACE: FontValue = { source: 'google', family: 'Noto Sans TC', weight: 700 };
export const HAND: FontValue = { source: 'google', family: 'LXGW WenKai TC', weight: 400 };

let serial = 0;
export const newId = (p: string): string =>
  `${p}${Date.now().toString(36)}${(++serial % 1296).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

/* ---------- 做一層、做一個配料 ---------- */

/** 這種材料配這個口味時的兩個顏色 */
export function layerColors(kind: LayerKind, flavor: FlavorId): [string, string] {
  const own = LAYER_COLOR[kind];
  if (own && kind !== 'sponge' && kind !== 'crumb') return [...own];
  const clear = layerBody(kind) === 'clear';
  const a = clear || kind === 'cubes' ? juiceOf(flavor) : creamOf(flavor);
  if (own && flavor === 'milk') return [...own];
  return [a, kind === 'galaxy' ? '#ff7ac8' : own ? juiceOf(flavor) : a];
}
export function makeLayer(kind: LayerKind, flavor: FlavorId, more: Partial<Layer> = {}): Layer {
  const [color, color2] = layerColors(kind, flavor);
  const thick = { sauce: 14, flakes: 22, crumb: 18, sponge: 22, brownie: 22 }[kind as string] ?? 32;
  const bit = more.bit ?? 'none';
  return {
    id: newId('l'),
    kind,
    flavor,
    color,
    color2,
    thick,
    label: '',
    bit,
    bits: 7,
    bitColor: BIT_COLOR[bit][0],
    ...more,
  };
}
export function toppingColors(kind: ToppingKind, flavor: FlavorId | ''): [string, string] {
  const t = toppingOf(kind);
  if (!flavor || !t.tone) return [...t.colors];
  const a = t.tone === 'cream' ? creamOf(flavor) : juiceOf(flavor);
  /* 本來就同色的（擠花）兩個顏色一起換 */
  return [a, t.colors[0] === t.colors[1] ? a : t.colors[1]];
}
export function makeTop(kind: ToppingKind, more: Partial<Top> = {}): Top {
  const t = toppingOf(kind);
  const [color, color2] = toppingColors(kind, more.flavor ?? '');
  return {
    id: newId('t'),
    kind,
    flavor: '',
    color,
    color2,
    label: '',
    size: t.size ?? 100,
    angle: 0,
    reach: 0,
    lift: 0,
    turn: 0,
    tip: t.tip ?? 0,
    lean: t.lean ?? 0,
    count: 1,
    seed: 1,
    emblem: t.emblem ?? 'star5',
    text: t.text ?? '',
    font: FACE,
    image: null,
    strokes: [],
    ...more,
  };
}
export const layerLabel = (l: Layer): string => {
  if (l.label.trim()) return l.label.trim();
  const own = LAYER_COLOR[l.kind];
  const tasty =
    l.flavor && (!own || ((l.kind === 'sponge' || l.kind === 'crumb') && l.flavor !== 'milk'));
  return `${tasty ? flavorName(l.flavor as FlavorId) : ''}${layerName(l.kind)}`;
};
export const topLabel = (t: Top): string => {
  if (t.label.trim()) return t.label.trim();
  const k = toppingOf(t.kind);
  return `${t.flavor && k.tone ? flavorName(t.flavor) : ''}${k.name}`;
};

/* ---------- 讀回來 ---------- */

const asFont = (raw: unknown, f: FontValue): FontValue => {
  const r = asRecord(raw);
  return typeof r.family === 'string' && r.family && typeof r.source === 'string'
    ? ({
        source: r.source,
        family: r.family.slice(0, 120),
        weight: asInt(r.weight, f.weight, 100, 900),
      } as FontValue)
    : { ...f };
};
const flavorOf = (v: unknown): FlavorId | '' =>
  FLAVORS.includes(v as FlavorId) ? (v as FlavorId) : '';
const unique = <T extends { id: string }>(list: T[], prefix: string): T[] => {
  const seen = new Set<string>();
  return list.map((x, i) => {
    let id = x.id || `${prefix}${i}`;
    while (seen.has(id)) id = `${id}_${i}`;
    seen.add(id);
    return id === x.id ? x : { ...x, id };
  });
};
export const MAX_POINTS = 1200;
export function normalStrokes(raw: unknown): number[][] {
  let left = MAX_POINTS;
  const out: number[][] = [];
  for (const s of asArray(raw).slice(0, 60)) {
    const pts = asArray(s)
      .slice(0, left * 2)
      .map((v) => Math.round(asNumber(v, 50, 0, 100) * 10) / 10);
    if (pts.length % 2) pts.pop();
    left -= pts.length / 2;
    if (pts.length) out.push(pts);
  }
  return out;
}
function normalLayer(raw: unknown): Layer {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, LAYER_KINDS, 'whip');
  const flavor = flavorOf(d.flavor);
  const f = makeLayer(kind, flavor || 'milk');
  const bit = asOneOf(d.bit, BIT_KINDS, 'none');
  return {
    id: asText(d.id, '', 40),
    kind,
    flavor,
    color: asHex(d.color, f.color),
    color2: asHex(d.color2, f.color2),
    thick: asNumber(d.thick, f.thick, 4, 100),
    label: asText(d.label, '', 20),
    bit,
    bits: asInt(d.bits, f.bits, 1, 24),
    bitColor: asHex(d.bitColor, BIT_COLOR[bit][0]),
  };
}
function normalTop(raw: unknown): Top {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, TOPPING_KINDS, 'scoop');
  const flavor = flavorOf(d.flavor);
  const f = makeTop(kind, { flavor });
  return {
    id: asText(d.id, '', 40),
    kind,
    flavor,
    color: asHex(d.color, f.color),
    color2: asHex(d.color2, f.color2),
    label: asText(d.label, '', 20),
    size: asNumber(d.size, f.size, 40, 220),
    angle: asNumber(d.angle, 0, -180, 180),
    reach: asNumber(d.reach, 0, 0, 130),
    lift: asNumber(d.lift, 0, -40, 60),
    turn: asNumber(d.turn, 0, -180, 180),
    tip: asNumber(d.tip, f.tip, -180, 180),
    lean: asNumber(d.lean, f.lean, -80, 80),
    count: asInt(d.count, 1, 1, 16),
    seed: asInt(d.seed, 1, 1, 9999),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    text: asText(d.text, f.text, 40),
    font: asFont(d.font, FACE),
    image: asImageRef(d.image),
    strokes: normalStrokes(d.strokes),
  };
}
export const emptyRecipe = (): Recipe => ({
  name: '',
  sub: '',
  note: '',
  from: '',
  price: '',
  cup: 'tulip',
  tint: '#9fd3ea',
  tinted: 0,
  rim: 'none',
  fill: 86,
  layers: [],
  tops: [],
  syrup: 'none',
  syrupColor: '#4a2214',
  syrupMuch: 50,
  sprinkle: 'none',
  sprinkleColor: '#ff8fb0',
  sprinkleMuch: 40,
  dust: 0,
  dustColor: '#ffffff',
});
export function normalRecipe(raw: unknown): Recipe {
  const d = asRecord(raw);
  const f = emptyRecipe();
  return {
    name: asText(d.name, f.name, 24),
    sub: asText(d.sub, f.sub, 48),
    note: asText(d.note, f.note, 200),
    from: asText(d.from, f.from, 24),
    price: asText(d.price, f.price, 20),
    cup: asOneOf(d.cup, CUPS, f.cup),
    tint: asHex(d.tint, f.tint),
    tinted: asNumber(d.tinted, f.tinted, 0, 100),
    rim: asOneOf(d.rim, RIMS, f.rim),
    fill: asNumber(d.fill, f.fill, 20, 100),
    layers: unique(asArray(d.layers).slice(0, MAX_LAYERS).map(normalLayer), 'l'),
    tops: unique(asArray(d.tops).slice(0, MAX_TOPS).map(normalTop), 't'),
    syrup: asOneOf(d.syrup, Object.keys(SYRUPS) as SyrupKind[], f.syrup),
    syrupColor: asHex(d.syrupColor, f.syrupColor),
    syrupMuch: asNumber(d.syrupMuch, f.syrupMuch, 10, 100),
    sprinkle: asOneOf(d.sprinkle, Object.keys(SPRINKLES) as SprinkleKind[], f.sprinkle),
    sprinkleColor: asHex(d.sprinkleColor, f.sprinkleColor),
    sprinkleMuch: asNumber(d.sprinkleMuch, f.sprinkleMuch, 5, 100),
    dust: asNumber(d.dust, f.dust, 0, 100),
    dustColor: asHex(d.dustColor, f.dustColor),
  };
}
export const initialDoc = (): ParfaitDoc => ({
  recipe: {
    ...emptyRecipe(),
    name: '第一次的委託',
    sub: 'The First Case',
    note: '把線索都放進杯子裡了。\n吃完最上面那顆櫻桃之前，先不要打開信封。',
    from: '咖啡廳店主',
    layers: [
      makeLayer('jelly', 'raspberry', { id: 'l1', thick: 30, bit: 'blueberry', bits: 6 }),
      makeLayer('whip', 'milk', { id: 'l2', thick: 20 }),
      makeLayer('flakes', 'milk', { id: 'l3', thick: 20 }),
      makeLayer('mousse', 'strawberry', { id: 'l4', thick: 34, bit: 'berrySlice', bits: 8 }),
      makeLayer('whip', 'vanilla', { id: 'l5', thick: 14 }),
    ],
    tops: [
      makeTop('scoop', { id: 't1', flavor: 'strawberry', reach: 50, angle: -80, size: 88 }),
      makeTop('scoopRipple', { id: 't2', flavor: 'milk', reach: 50, angle: 96, size: 86 }),
      makeTop('creamStar', { id: 't3', reach: 4, angle: 0, size: 86 }),
      makeTop('cherry', { id: 't4' }),
      makeTop('strawberryHalf', { id: 't5', angle: 8, reach: 66 }),
      makeTop('wafer', { id: 't6', angle: 150, reach: 48 }),
      makeTop('emblemCookie', { id: 't7', angle: -140, reach: 46, emblem: 'key', size: 84 }),
      makeTop('mint', { id: 't8', angle: 40, reach: 30, size: 70 }),
    ],
  },
  lamp: 'day',
  lampTurn: -38,
  power: 100,
  table: 'plain',
  back: 'colors',
  back1: '#fffdf9',
  back2: '#f3e9e4',
  shadow: true,
  under: 'none',
  spoon: false,
  sign: false,
  aspect: '3:4',
  move: 'turn',
  seconds: 6,
  card: 'guide',
  cardColor: '#b3344f',
  cardLabels: true,
  hand: { ...HAND },
  shelf: [],
  shelfStyle: 'glass',
  shelfColumns: 3,
  shelfTitle: '今天的芭菲',
  shelfNames: true,
});
export function normalize(raw: unknown): ParfaitDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    recipe: d.recipe ? normalRecipe(d.recipe) : f.recipe,
    lamp: asOneOf(d.lamp, LAMPS, f.lamp),
    lampTurn: asNumber(d.lampTurn, f.lampTurn, -180, 180),
    power: asNumber(d.power, f.power, 30, 200),
    table: asOneOf(d.table, TABLES, f.table),
    back: asOneOf(d.back, BACKS, f.back),
    back1: asHex(d.back1, f.back1),
    back2: asHex(d.back2, f.back2),
    shadow: asBool(d.shadow, f.shadow),
    under: asOneOf(d.under, MATS_UNDER, f.under),
    spoon: asBool(d.spoon, f.spoon),
    sign: asBool(d.sign, f.sign),
    aspect: asOneOf(d.aspect, ASPECTS, f.aspect),
    move: asOneOf(d.move, MOVES, f.move),
    seconds: asNumber(d.seconds, f.seconds, 2, 12),
    card: asOneOf(d.card, CARDS, f.card),
    cardColor: asHex(d.cardColor, f.cardColor),
    cardLabels: asBool(d.cardLabels, f.cardLabels),
    hand: asFont(d.hand, HAND),
    shelf: unique(
      asArray(d.shelf)
        .slice(0, MAX_SHELF)
        .map((v) => ({ ...normalRecipe(v), id: asText(asRecord(v).id, '', 40) })),
      's',
    ),
    shelfStyle: asOneOf(d.shelfStyle, SHELVES, f.shelfStyle),
    shelfColumns: asInt(d.shelfColumns, f.shelfColumns, 1, 6),
    shelfTitle: asText(d.shelfTitle, f.shelfTitle, 30),
    shelfNames: asBool(d.shelfNames, f.shelfNames),
  };
}
export const tool = createDocTool<ParfaitDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 用到的圖片：調製中的與展示架上的 */
export const imageIds = (d: ParfaitDoc): string[] =>
  [d.recipe, ...d.shelf].flatMap((r) => r.tops.flatMap((t) => (t.image ? [t.image.id] : [])));
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number) as [number, number];
  return w / h;
};
