/** 立體地形沙盤的資料：規格 docs/refactor/specs/terrain-block.md */
import { formatHex, parseColor } from '@/core/color';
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
import type { GroundColors } from './ground';
import { BRUSHES, FORMS, type LandSettings, OUTLINES, type Outline, type Stroke } from './land';

export const TOOL_ID = 'terrain-block';

export const LIQUIDS = ['none', 'water', 'ice', 'lava', 'swamp'] as const;
export type Liquid = (typeof LIQUIDS)[number];
export const PLANTS = [
  'mixed',
  'conifer',
  'broad',
  'palm',
  'dead',
  'cactus',
  'bamboo',
  'mushroom',
  'crystal',
] as const;
export type Plant = (typeof PLANTS)[number];
export const TOWNS = [
  'none',
  'village',
  'north',
  'japan',
  'desert',
  'stone',
  'camp',
  'ruins',
] as const;
export type Town = (typeof TOWNS)[number];
export const THINGS = [
  'castle',
  'tower',
  'church',
  'lighthouse',
  'windmill',
  'house',
  'well',
  'bridge',
  'torii',
  'pagoda',
  'pyramid',
  'obelisk',
  'stones',
  'temple',
  'graves',
  'tent',
  'campfire',
  'flag',
  'boat',
  'ship',
  'cave',
  'portal',
  'crystal',
  'bigtree',
  'bones',
  'witchhut',
] as const;
export type ThingKind = (typeof THINGS)[number];
export const TIMES = ['dawn', 'day', 'dusk', 'night'] as const;
export type Time = (typeof TIMES)[number];
export const FALLS = ['none', 'rain', 'snow', 'petal', 'leaf', 'ash', 'spark'] as const;
export type Fall = (typeof FALLS)[number];
export const LABEL_LOOKS = ['sign', 'flag', 'pin', 'plain'] as const;
export type LabelLook = (typeof LABEL_LOOKS)[number];
export const ASPECTS = ['1:1', '4:3', '16:9', '3:4', '9:16'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number);
  return w / h;
};
export const MOVES = ['still', 'turn', 'sway'] as const;
export type Move = (typeof MOVES)[number];

export interface Thing {
  id: string;
  kind: ThingKind;
  x: number;
  z: number;
  /** % */
  size: number;
  /** 度 */
  turn: number;
  /** 離地多高（邊長的 %） */
  raise: number;
  color: string;
}
export interface Label {
  id: string;
  text: string;
  x: number;
  z: number;
  look: LabelLook;
  color: string;
}
export interface Colors extends GroundColors {
  water: string;
  tree: string;
  sky: string;
}
export interface TerrainDoc extends LandSettings {
  title: string;
  outline: Outline;
  layers: number;
  /** 最高有多高、底座多厚（邊長的 %） */
  tall: number;
  base: number;
  strokes: Stroke[];
  liquid: Liquid;
  sea: number;
  foam: number;
  cover: number;
  snow: number;
  plant: Plant;
  plants: number;
  plantSize: number;
  rocks: number;
  town: Town;
  people: number;
  townSize: number;
  things: Thing[];
  labels: Label[];
  labelSize: number;
  labelFont: FontValue;
  colors: Colors;
  time: Time;
  sun: number;
  clouds: number;
  mist: number;
  fall: Fall;
  falling: number;
  aspect: Aspect;
  backdrop: boolean;
  move: Move;
  seconds: number;
  mapCells: number;
  mapCell: number;
  mapGrid: boolean;
  mapGridColor: string;
  mapLabels: boolean;
  /** 3D 檔的邊長 */
  modelMm: number;
}

export const MAX_THINGS = 80;
export const MAX_LABELS = 40;
export const MAX_STROKES = 400;
/** 所有筆畫加起來的點數上限（存檔的大小、重做的時間） */
export const MAX_POINTS = 24_000;
export const strokePoints = (list: readonly Stroke[]): number =>
  list.reduce((n, s) => n + s.path.length / 2, 0);

export const DEFAULT_COLORS: Colors = {
  grass: '#7ba33f',
  sand: '#e0c78f',
  rock: '#b39a74',
  base: '#2c3440',
  snow: '#f6f8fb',
  road: '#d2b27c',
  water: '#1f7f86',
  tree: '#4c8a3c',
  sky: '#f7dfc0',
};
const FONT: FontValue = { source: 'google', family: 'Noto Sans TC', weight: 700 };

export const initialDoc = (): TerrainDoc => ({
  title: '',
  form: 'valley',
  seed: 12,
  relief: 100,
  rough: 45,
  erosion: 50,
  outline: 'square',
  layers: 34,
  tall: 30,
  base: 9,
  strokes: [],
  liquid: 'water',
  sea: 22,
  foam: 60,
  cover: 70,
  snow: 0,
  plant: 'mixed',
  plants: 45,
  plantSize: 100,
  rocks: 25,
  town: 'village',
  people: 35,
  townSize: 100,
  things: [],
  labels: [],
  labelSize: 100,
  labelFont: FONT,
  colors: { ...DEFAULT_COLORS },
  time: 'day',
  sun: 215,
  clouds: 25,
  mist: 0,
  fall: 'none',
  falling: 50,
  aspect: '4:3',
  backdrop: true,
  move: 'turn',
  seconds: 6,
  mapCells: 20,
  mapCell: 70,
  mapGrid: true,
  mapGridColor: '#1f2937',
  mapLabels: true,
  modelMm: 120,
});

const spot = (v: unknown) => Math.round(asNumber(v, 0.5, 0, 1) * 1000) / 1000;
function strokeOf(raw: unknown): Stroke | null {
  const r = asRecord(raw);
  const path = asArray(r.path)
    .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
    .map((n) => Math.round(Math.min(1000, Math.max(0, n))));
  if (path.length < 2) return null;
  return {
    brush: asOneOf(r.brush, BRUSHES, 'up'),
    size: asInt(r.size, 80, 8, 400),
    power: asInt(r.power, 50, 1, 100),
    soft: asInt(r.soft, 60, 0, 100),
    path: path.slice(0, path.length - (path.length % 2)),
  };
}
function strokesOf(raw: unknown): Stroke[] {
  const out: Stroke[] = [];
  let points = 0;
  for (const v of asArray(raw).slice(0, MAX_STROKES)) {
    const s = strokeOf(v);
    if (!s) continue;
    points += s.path.length / 2;
    if (points > MAX_POINTS) break;
    out.push(s);
  }
  return out;
}
/** 編號重複或缺的補新的 */
function withIds<T extends { id: string }>(list: T[], prefix: string): T[] {
  const seen = new Set<string>();
  return list.map((v, i) => {
    let id = v.id;
    while (!id || seen.has(id)) id = `${prefix}${i}-${seen.size}`;
    seen.add(id);
    return { ...v, id };
  });
}
export const THING_COLOR = '#b5533c';
/** 剛放下去的顏色：不是紅色比較像的才列 */
const FIRST_COLOR: Partial<Record<ThingKind, string>> = {
  castle: '#4a6796',
  cave: '#8c8276',
  portal: '#6fc6ee',
  crystal: '#7fd8d2',
  bigtree: '#4c8a3c',
  ship: '#efe6d2',
  obelisk: '#c2a878',
  witchhut: '#5d4a78',
  pyramid: '#d8b25c',
};
export const thingColor = (kind: ThingKind): string => FIRST_COLOR[kind] ?? THING_COLOR;

export function normalizeDoc(raw: unknown): TerrainDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const c = asRecord(r.colors);
  const font = asRecord(r.labelFont);
  const num = (key: keyof TerrainDoc, min: number, max: number) =>
    asNumber(r[key], d[key] as number, min, max);
  return {
    title: asText(r.title, d.title, 40),
    form: asOneOf(r.form, FORMS, d.form),
    seed: asInt(r.seed, d.seed, 1, 99999),
    relief: num('relief', 0, 160),
    rough: num('rough', 0, 100),
    erosion: num('erosion', 0, 100),
    outline: asOneOf(r.outline, OUTLINES, d.outline),
    layers: asInt(r.layers, d.layers, 6, 60),
    tall: num('tall', 4, 60),
    base: num('base', 0, 40),
    strokes: strokesOf(r.strokes),
    liquid: asOneOf(r.liquid, LIQUIDS, d.liquid),
    sea: num('sea', 0, 95),
    foam: num('foam', 0, 100),
    cover: num('cover', 0, 100),
    snow: num('snow', 0, 100),
    plant: asOneOf(r.plant, PLANTS, d.plant),
    plants: num('plants', 0, 100),
    plantSize: num('plantSize', 40, 250),
    rocks: num('rocks', 0, 100),
    town: asOneOf(r.town, TOWNS, d.town),
    people: num('people', 0, 100),
    townSize: num('townSize', 40, 250),
    things: withIds(
      asArray(r.things)
        .slice(0, MAX_THINGS)
        .map((v) => {
          const t = asRecord(v);
          return {
            id: asText(t.id, '', 40),
            kind: asOneOf(t.kind, THINGS, 'tower'),
            x: spot(t.x),
            z: spot(t.z),
            size: asNumber(t.size, 100, 30, 500),
            turn: asNumber(t.turn, 0, 0, 360),
            raise: asNumber(t.raise, 0, 0, 60),
            color: asHex(t.color, THING_COLOR),
          };
        }),
      't',
    ),
    labels: withIds(
      asArray(r.labels)
        .slice(0, MAX_LABELS)
        .map((v) => {
          const t = asRecord(v);
          return {
            id: asText(t.id, '', 40),
            text: asText(t.text, '', 24),
            x: spot(t.x),
            z: spot(t.z),
            look: asOneOf(t.look, LABEL_LOOKS, 'sign'),
            color: asHex(t.color, '#ffffff'),
          };
        }),
      'l',
    ),
    labelSize: num('labelSize', 40, 250),
    labelFont:
      typeof font.family === 'string' && typeof font.source === 'string'
        ? ({ ...FONT, ...font } as FontValue)
        : FONT,
    colors: Object.fromEntries(
      Object.entries(d.colors).map(([k, v]) => [k, asHex(c[k], v)]),
    ) as unknown as Colors,
    time: asOneOf(r.time, TIMES, d.time),
    sun: num('sun', 0, 360),
    clouds: num('clouds', 0, 100),
    mist: num('mist', 0, 100),
    fall: asOneOf(r.fall, FALLS, d.fall),
    falling: num('falling', 5, 100),
    aspect: asOneOf(r.aspect, ASPECTS, d.aspect),
    backdrop: asBool(r.backdrop, d.backdrop),
    move: asOneOf(r.move, MOVES, d.move),
    seconds: num('seconds', 2, 12),
    mapCells: asInt(r.mapCells, d.mapCells, 5, 80),
    mapCell: asInt(r.mapCell, d.mapCell, 20, 200),
    mapGrid: asBool(r.mapGrid, d.mapGrid),
    mapGridColor: asHex(r.mapGridColor, d.mapGridColor),
    mapLabels: asBool(r.mapLabels, d.mapLabels),
    modelMm: asInt(r.modelMm, d.modelMm, 30, 400),
  };
}

export const tool = createDocTool<TerrainDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});

/** 背景的顏色跟著時間變（夜晚暗、黃昏偏橘） */
const AIR: Record<Time, { color: string; mix: number }> = {
  dawn: { color: '#f2d3cf', mix: 0.3 },
  day: { color: '#ffffff', mix: 0 },
  dusk: { color: '#f0b08c', mix: 0.3 },
  night: { color: '#232c4a', mix: 0.82 },
};
export function skyColor(d: Pick<TerrainDoc, 'time' | 'colors'>): string {
  const { color, mix } = AIR[d.time];
  const a = parseColor(d.colors.sky);
  const b = parseColor(color);
  if (!a || !b || mix === 0) return d.colors.sky;
  const c = (k: 'r' | 'g' | 'b') => a[k] + (b[k] - a[k]) * mix;
  return formatHex({ r: c('r'), g: c('g'), b: c('b'), a: 1 });
}

/* ---------- 換算成層 ---------- */

/** 水面在第幾層；沒有水時 −1 */
export const seaLayer = (d: Pick<TerrainDoc, 'liquid' | 'sea' | 'layers'>): number =>
  d.liquid === 'none' || d.sea <= 0 ? -1 : Math.floor((d.sea / 100) * d.layers);
/** 水面的高度（剛好在岸邊那一層的線上），0～1 */
export const seaHeight = (d: Pick<TerrainDoc, 'liquid' | 'sea' | 'layers'>): number => {
  const k = seaLayer(d);
  return k < 0 ? -1 : (k + 1) / d.layers;
};
/** 底座幾層（至少 1，切面才有東西） */
export const baseLayers = (d: Pick<TerrainDoc, 'base' | 'tall' | 'layers' | 'outline'>): number =>
  Math.max(
    1,
    Math.round(((d.outline === 'floating' ? Math.min(d.base, 3) : d.base) / d.tall) * d.layers),
  );
