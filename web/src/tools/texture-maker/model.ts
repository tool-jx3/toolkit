import type { AssetImageRef } from '@/core/assets';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { KIND, KIND_IDS, type KindId } from './kinds';
import { MAPS, type MapId, type Recipe } from './make';
import { PRESETS, type Preset } from './presets';

export const TOOL_ID = 'texture-maker';
export const SIZES = [256, 512, 1024, 2048] as const;
export const PIXELS = [0, 32, 48, 64, 96, 128] as const;
export const SHAPES = ['ball', 'cube', 'floor'] as const;
export type ShapeId = (typeof SHAPES)[number];
export interface TextureDoc extends Omit<Recipe, 'colors'> {
  title: string;
  colors: [string, string, string];
  /** 自己的圖 */
  image: AssetImageRef | null;
  /** 邊緣疊多寬（%） */
  overlap: number;
  /** 光線拉平（%） */
  even: number;
  size: (typeof SIZES)[number];
  /** 「鋪開看」一邊幾張 */
  tiles: number;
  shape: ShapeId;
  seconds: number;
  map: MapId;
}
const kindPart = (id: KindId): Partial<TextureDoc> => {
  const k = KIND[id];
  return { kind: id, colors: [...k.colors], count: k.count, depth: k.depth, rough: k.rough };
};
const FRESH = {
  wear: 0,
  crack: 0,
  dirt: 0,
  dirtColor: '#4a3a2a',
  moss: 0,
  mossColor: '#6f8a3c',
  wet: 0,
} satisfies Partial<TextureDoc>;
export const initialDoc = (): TextureDoc => {
  const d: TextureDoc = {
    title: '',
    kind: 'flagstone',
    colors: ['#a59c8c', '#857c6f', '#3f3a35'],
    seed: 7,
    count: 6,
    depth: 50,
    rough: 45,
    ...FRESH,
    light: 135,
    high: 45,
    shade: 80,
    bright: 0,
    contrast: 0,
    vivid: 0,
    steps: 0,
    pixels: 0,
    flip: false,
    image: null,
    overlap: 25,
    even: 60,
    size: 1024,
    tiles: 3,
    shape: 'ball',
    seconds: 5,
    map: 'normal',
  };
  applyPreset(d, PRESETS[0]!);
  return d;
};
/** 換材質：顏色、數量、起伏換成它的；老舊的程度留著 */
export function applyKind(d: TextureDoc, id: KindId): void {
  Object.assign(d, kindPart(id));
}
export function applyPreset(d: TextureDoc, p: Preset): void {
  Object.assign(d, kindPart(p.kind), FRESH, p.set);
  d.colors = [...d.colors];
}
export const presetIs = (d: TextureDoc, p: Preset): boolean => {
  const want = { ...FRESH, ...kindPart(p.kind), ...p.set } as Record<string, unknown>;
  return Object.entries(want).every(
    ([k, v]) => String((d as unknown as Record<string, unknown>)[k]) === String(v),
  );
};
export function normalize(raw: unknown): TextureDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const pc = (k: keyof TextureDoc, min = 0, max = 100) => asInt(d[k], b[k] as number, min, max);
  const c = Array.isArray(d.colors) ? d.colors : [];
  const kind = asOneOf(d.kind as TextureDoc['kind'], [...KIND_IDS, 'photo'] as const, b.kind);
  const own = kind === 'photo' ? b.colors : KIND[kind].colors;
  return {
    title: asText(d.title, '', 60),
    kind,
    colors: [asHex(c[0], own[0]), asHex(c[1], own[1]), asHex(c[2], own[2])],
    seed: pc('seed', 1, 99999),
    count: pc('count', 1, 60),
    depth: pc('depth'),
    rough: pc('rough'),
    wear: pc('wear'),
    crack: pc('crack'),
    dirt: pc('dirt'),
    dirtColor: asHex(d.dirtColor, b.dirtColor),
    moss: pc('moss'),
    mossColor: asHex(d.mossColor, b.mossColor),
    wet: pc('wet'),
    light: pc('light', 0, 360),
    high: pc('high', 15, 90),
    shade: pc('shade'),
    bright: pc('bright', -60, 60),
    contrast: pc('contrast', -60, 100),
    vivid: pc('vivid', -100, 100),
    steps: pc('steps', 0, 12),
    pixels: asOneOf(d.pixels as (typeof PIXELS)[number], PIXELS, 0),
    flip: asBool(d.flip, b.flip),
    image: asImageRef(d.image),
    overlap: pc('overlap', 5, 60),
    even: pc('even'),
    size: asOneOf(d.size as TextureDoc['size'], SIZES, b.size),
    tiles: pc('tiles', 2, 6),
    shape: asOneOf(d.shape as ShapeId, SHAPES, b.shape),
    seconds: pc('seconds', 2, 10),
    map: asOneOf(d.map as MapId, MAPS, b.map),
  };
}
export const tool = createDocTool<TextureDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const recipeOf = (d: TextureDoc): Recipe => ({
  kind: d.kind,
  colors: d.colors,
  seed: d.seed,
  count: d.count,
  depth: d.depth,
  rough: d.rough,
  wear: d.wear,
  crack: d.crack,
  dirt: d.dirt,
  dirtColor: d.dirtColor,
  moss: d.moss,
  mossColor: d.mossColor,
  wet: d.wet,
  light: d.light,
  high: d.high,
  shade: d.shade,
  bright: d.bright,
  contrast: d.contrast,
  vivid: d.vivid,
  steps: d.steps,
  pixels: d.pixels,
  flip: d.flip,
});
