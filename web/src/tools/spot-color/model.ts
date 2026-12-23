import { findArt } from '@/core/artlib/arts';
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asArray, asBool, asHex, asInt, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { FIGURE_IDS, FIGURES, type FigureId } from './figure';
import {
  DEFAULTS,
  type Item,
  type ItemInk,
  KIND_IDS,
  type KindId,
  type LayerId,
  stylesOf,
} from './items';
import { INK_KEYS, type Inks, PALETTES } from './palettes';
import { PATTERN_IDS, type PatternId } from './patterns';
import {
  FADE_STYLES,
  FADES,
  type FadeId,
  type FadeStyle,
  FILLS,
  type FillId,
  type ToneParams,
} from './tone';

export const TOOL_ID = 'spot-color';
const keys = <K extends string>(o: Record<K, unknown>): K[] => Object.keys(o) as K[];

export const SIZES = {
  poster: ['直式插圖', 1200, 1700],
  feed: ['4:5 貼文', 1080, 1350],
  square: ['1:1 頭像', 1200, 1200],
  story: ['9:16 限時動態', 1080, 1920],
  wide: ['16:9 橫式', 1920, 1080],
  header: ['3:1 橫幅', 1500, 500],
} as const;
export type SizeId = keyof typeof SIZES;
export const SIZE_IDS = keys(SIZES);
export const MIN_SIDE = 200;
export const MAX_SIDE = 3000;
export const MAX_ITEMS = 60;

/** 內建的人：本站畫的六位，加上素材庫裡的雕像與面具 */
export const STATUES = [
  'veiled',
  'marble',
  'maskwoman',
  'buddha',
  'doll',
  'cherub',
  'angel',
] as const;
export type SampleId = FigureId | `art:${(typeof STATUES)[number]}`;
export const SAMPLES: readonly { id: SampleId; name: string }[] = [
  ...FIGURE_IDS.map((id) => ({ id, name: FIGURES[id].name })),
  ...STATUES.map((a) => ({ id: `art:${a}` as const, name: findArt(a)?.label ?? a })),
];

/** 立繪放在哪裡（中心，設計尺寸的 px）、寬多少、度 */
export interface Place {
  x: number;
  y: number;
  w: number;
  turn: number;
  flip: boolean;
}
export interface SpotDoc extends Omit<ToneParams, 'pattern'> {
  name: string;
  size: SizeId | 'custom';
  width: number;
  height: number;
  /** 背景透明 */
  clear: boolean;
  image: AssetImageRef | null;
  sample: SampleId;
  /** 上傳的圖是單色背景時去掉 */
  cut: boolean;
  place: Place;
  /** 立繪不要畫（只要裝飾） */
  solo: boolean;
  inks: Inks;
  pattern: PatternId;
  patternAmount: number;
  patternSize: number;
  items: Item[];
}

let count = 0;
export const newId = (): string => `i${Date.now().toString(36)}${(count++).toString(36)}`;
export const sizeOf = (d: Pick<SpotDoc, 'size' | 'width' | 'height'>): [number, number] =>
  d.size === 'custom' ? [d.width, d.height] : [SIZES[d.size][1], SIZES[d.size][2]];

export const BASE_TONE: ToneParams = {
  white: 42,
  dark: 45,
  flat: 35,
  stroke: 45,
  line: 60,
  lineWidth: 100,
  broken: 25,
  hot: 12,
  warm: 90,
  grain: 35,
  pattern: 60,
  fill: 'dark',
  gild: 25,
  fade: 'bottom',
  fadeStyle: 'both',
  fadeAmount: 34,
  seed: 3,
};
export const toneOf = (d: SpotDoc): ToneParams => ({
  ...(Object.fromEntries(
    keys(BASE_TONE).map((k) => [k, d[k as keyof SpotDoc]]),
  ) as unknown as ToneParams),
  pattern: d.pattern === 'none' ? 0 : d.patternAmount,
});

export function makeItem(kind: KindId, patch: Partial<Item> = {}): Item {
  const d = DEFAULTS[kind];
  return {
    id: newId(),
    kind,
    layer: 'front',
    x: 0,
    y: 0,
    w: 300,
    h: 300,
    turn: 0,
    flip: false,
    ink: 'main',
    amount: 50,
    thick: 100,
    opacity: 100,
    seed: 1,
    text: '',
    art: '',
    hide: false,
    ...d,
    ...patch,
  };
}

const blank = (): SpotDoc => {
  const { pattern: _, ...tone } = BASE_TONE;
  return {
    name: '限定色立繪',
    size: 'poster',
    width: 1200,
    height: 1700,
    clear: false,
    image: null,
    sample: 'ribbon',
    cut: true,
    place: { x: 600, y: 899.3, w: 1242, turn: 0, flip: false },
    solo: false,
    inks: PALETTES[0]![1],
    ...tone,
    pattern: 'scroll',
    patternAmount: 60,
    patternSize: 100,
    items: [],
  };
};

const INK_VALUES = ['auto', ...INK_KEYS] as const;
function asItem(raw: unknown): Item | null {
  const r = asRecord(raw);
  const kind = r.kind as KindId;
  if (!KIND_IDS.includes(kind)) return null;
  const f = makeItem(kind);
  const styles = Object.keys(stylesOf(kind));
  return {
    id: asText(r.id, f.id, 40) || f.id,
    kind,
    style: asOneOf(r.style, styles, styles[0]!),
    layer: asOneOf<LayerId>(r.layer, ['back', 'front'], f.layer),
    x: asNumber(r.x, 0, -4000, 7000),
    y: asNumber(r.y, 0, -4000, 7000),
    w: asNumber(r.w, f.w, 8, 6000),
    h: asNumber(r.h, f.h, 8, 6000),
    turn: asNumber(r.turn, 0, -3600, 3600),
    flip: asBool(r.flip, false),
    ink: asOneOf<ItemInk>(r.ink, INK_VALUES, f.ink),
    amount: asInt(r.amount, f.amount, 0, 100),
    thick: asInt(r.thick, f.thick, 20, 300),
    opacity: asInt(r.opacity, f.opacity, 5, 100),
    seed: asInt(r.seed, 1, 1, 99999),
    text: asText(r.text, f.text, 60),
    art: asText(r.art, f.art, 60),
    hide: asBool(r.hide, false),
  };
}
export function normalize(raw: unknown): SpotDoc {
  const d = asRecord(raw);
  const f = starter.make();
  const p = asRecord(d.place);
  const inks = asRecord(d.inks);
  const pct = (v: unknown, or: number) => asInt(v, or, 0, 100);
  const seen = new Set<string>();
  return {
    name: asText(d.name, f.name, 40),
    size: asOneOf(d.size, [...SIZE_IDS, 'custom'] as const, f.size),
    width: asInt(d.width, f.width, MIN_SIDE, MAX_SIDE),
    height: asInt(d.height, f.height, MIN_SIDE, MAX_SIDE),
    clear: asBool(d.clear, false),
    image: asImageRef(d.image),
    sample: asOneOf(
      d.sample,
      SAMPLES.map((s) => s.id),
      f.sample,
    ),
    cut: asBool(d.cut, true),
    place: {
      x: asNumber(p.x, f.place.x, -4000, 7000),
      y: asNumber(p.y, f.place.y, -4000, 7000),
      w: asNumber(p.w, f.place.w, 20, 9000),
      turn: asNumber(p.turn, 0, -3600, 3600),
      flip: asBool(p.flip, false),
    },
    solo: asBool(d.solo, false),
    inks: Object.fromEntries(INK_KEYS.map((k) => [k, asHex(inks[k], f.inks[k])])) as Inks,
    white: pct(d.white, f.white),
    dark: pct(d.dark, f.dark),
    flat: pct(d.flat, f.flat),
    stroke: pct(d.stroke, f.stroke),
    line: pct(d.line, f.line),
    lineWidth: asInt(d.lineWidth, f.lineWidth, 50, 300),
    broken: pct(d.broken, f.broken),
    hot: pct(d.hot, f.hot),
    warm: pct(d.warm, f.warm),
    grain: pct(d.grain, f.grain),
    fill: asOneOf<FillId>(d.fill, keys(FILLS), f.fill),
    gild: pct(d.gild, f.gild),
    fade: asOneOf<FadeId>(d.fade, keys(FADES), f.fade),
    fadeStyle: asOneOf<FadeStyle>(d.fadeStyle, keys(FADE_STYLES), f.fadeStyle),
    fadeAmount: pct(d.fadeAmount, f.fadeAmount),
    seed: asInt(d.seed, f.seed, 1, 99999),
    pattern: asOneOf(d.pattern, PATTERN_IDS, f.pattern),
    patternAmount: pct(d.patternAmount, f.patternAmount),
    patternSize: asInt(d.patternSize, 100, 30, 300),
    items: ('items' in d ? asArray(d.items).map(asItem) : f.items)
      .filter((i): i is Item => !!i)
      .slice(0, MAX_ITEMS)
      .map((i) => {
        if (seen.has(i.id)) i.id = newId();
        seen.add(i.id);
        return i;
      }),
  };
}
/** 一開始的樣子由 presets.ts 給（它要用這裡的東西，不能反過來 import） */
export const starter: { make: () => SpotDoc } = { make: blank };
export const blankDoc = blank;

export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: SpotDoc) => [d.image?.id];
export const artsOf = (d: SpotDoc): string[] => [
  ...(!d.image && d.sample.startsWith('art:') ? [d.sample.slice(4)] : []),
  ...d.items.filter((i) => i.kind === 'art' && i.art).map((i) => i.art),
];
/** 換尺寸：東西的位置照比例移，大小照短邊縮放，不會被拉扁 */
export function resize(d: SpotDoc, change: (d: SpotDoc) => void): void {
  const [w0, h0] = sizeOf(d);
  change(d);
  const [w, h] = sizeOf(d);
  const k = Math.min(w, h) / Math.min(w0, h0);
  for (const i of d.items) {
    i.x = (i.x / w0) * w;
    i.y = (i.y / h0) * h;
    i.w *= k;
    i.h *= k;
  }
  /* 立繪改成一樣高的比例 */
  const q = Math.min(h / h0, (w / w0) * 1.6);
  d.place.x = (d.place.x / w0) * w;
  d.place.y = (d.place.y / h0) * h;
  d.place.w *= q;
}
/** 圖裡真的有東西的範圍（0～1 的比例）；沒給就是整張 */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const SHOTS = { all: '整個人', half: '半身', bust: '胸口以上' } as const;
export type ShotId = keyof typeof SHOTS;
/** 圖放進畫面：整個人剛好放得下、靠下面；半身、胸口以上是放大之後留頭頂 */
export function fitPlace(
  d: SpotDoc,
  img: { width: number; height: number },
  box: Box = { x: 0, y: 0, w: 1, h: 1 },
  shot: ShotId = 'all',
): void {
  const [w, h] = sizeOf(d);
  const [bw, bh] = [img.width * box.w, img.height * box.h];
  const near = shot === 'all' ? 1 : shot === 'half' ? 1.8 : 3;
  const k = Math.min((w * 1.08) / bw, (h * 0.95) / bh) * near;
  const tall = bh * k;
  /* 裁近的留頭頂；扁的圖放中間偏下；直的靠底 */
  const y = near > 1 ? h * 0.07 + tall / 2 : tall < h * 0.72 ? h * 0.56 : h * 1.004 - tall / 2;
  const side = d.place.flip ? -1 : 1;
  Object.assign(d.place, {
    x: w / 2 - side * (box.x + box.w / 2 - 0.5) * img.width * k,
    y: y - (box.y + box.h / 2 - 0.5) * img.height * k,
    w: img.width * k,
    turn: 0,
  });
}
