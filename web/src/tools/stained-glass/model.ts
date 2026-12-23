import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { LAYOUTS, type LayoutId, WINDOWS, type WindowId } from './geometry';

export const LEADS = ['plain', 'wavy', 'thick', 'gold'] as const;
export type LeadId = (typeof LEADS)[number];
export const TEXTURES = ['clear', 'streak', 'hammered', 'bubble', 'old'] as const;
export type TextureId = (typeof TEXTURES)[number];
export const MEDALS = ['none', 'round', 'rays', 'plain'] as const;
export type MedalId = (typeof MEDALS)[number];
export const ROOMS = ['stone', 'dark', 'wood', 'marble'] as const;
export type RoomId = (typeof ROOMS)[number];
export const MAX_COLORS = 8;

export interface GlassDoc {
  window: WindowId;
  layout: LayoutId;
  width: number;
  height: number;
  pieces: number;
  petals: number;
  rings: number;
  even: number;
  band: number;
  seed: number;
  /** 前面幾個是玻璃，最後一個給外圈 */
  colors: string[];
  bandColors: [string, string];
  /** 顏色怎麼排 */
  flow: 'random' | 'order';
  /** 每片深淺不一 */
  vary: number;
  /** 換一種配色的分配 */
  mixSeed: number;
  /** 手動換的顏色：第幾片 → 顏色 */
  paint: Record<string, string>;
  lead: LeadId;
  leadColor: string;
  leadWidth: number;
  texture: TextureId;
  /** 後面的光 0～100 */
  light: number;
  /** 光在哪裡 % */
  lightX: number;
  lightY: number;
  emblem: EmblemId | null;
  medal: MedalId;
  emblemSize: number;
  emblemY: number;
  emblemColor: string;
  medalColor: string;
  text: string;
  textColor: string;
  /** 破掉的比例 */
  broken: number;
  cracks: number;
  image: AssetImageRef | null;
  room: RoomId;
  /** 背景透明（只有窗戶） */
  clear: boolean;
}
export interface Palette {
  name: string;
  colors: string[];
  band: [string, string];
  lead?: string;
}
export const PALETTES = {
  cathedral: {
    name: '大教堂',
    colors: ['#1d4fb8', '#2f7bd6', '#b3202c', '#e0a52a', '#2f8a5b', '#6a2c91'],
    band: ['#b3202c', '#e0a52a'],
  },
  moon: {
    name: '月夜',
    colors: ['#14265c', '#233f8f', '#3d63b8', '#7a9ae0', '#c8d6f5', '#f2e6b0'],
    band: ['#233f8f', '#c8d6f5'],
  },
  rose: {
    name: '薔薇',
    colors: ['#7d1230', '#b81f45', '#e0567a', '#f3a6b8', '#3f7a4c', '#f3dfae'],
    band: ['#3f7a4c', '#e0567a'],
  },
  abyss: {
    name: '深海',
    colors: ['#06302f', '#0b5350', '#12807a', '#38b39f', '#1d3f6b', '#b9e8c9'],
    band: ['#0b5350', '#8ad3b4'],
  },
  blood: {
    name: '血月',
    colors: ['#2b060c', '#5c0b16', '#96121f', '#cf2b2b', '#e8732f', '#1c1626'],
    band: ['#1c1626', '#96121f'],
  },
  amber: {
    name: '琥珀',
    colors: ['#7a3b0e', '#b5651a', '#dd8f25', '#f1bb52', '#fae0a0', '#5f6f2c'],
    band: ['#7a3b0e', '#f1bb52'],
  },
  magical: {
    name: '魔法少女',
    colors: ['#ff8fbf', '#ffc1dc', '#b99bff', '#8fd0ff', '#fff0a8', '#ffffff'],
    band: ['#ff8fbf', '#fff0a8'],
    lead: '#5b3a6e',
  },
  forest: {
    name: '森林',
    colors: ['#1f4a2c', '#3b7a3f', '#79a84a', '#c3d079', '#2d6a78', '#e6c36a'],
    band: ['#1f4a2c', '#c3d079'],
  },
  witch: {
    name: '魔女',
    colors: ['#21103a', '#46206e', '#7b35a8', '#c04fb0', '#2f9a8a', '#d8e04a'],
    band: ['#21103a', '#c04fb0'],
  },
  frost: {
    name: '霜',
    colors: ['#e9f4fa', '#c6e0ee', '#93bfd9', '#6b93b8', '#b9b8dd', '#ffffff'],
    band: ['#93bfd9', '#e9f4fa'],
    lead: '#3a4658',
  },
  dusk: {
    name: '黃昏',
    colors: ['#2c1b4d', '#6a2a6b', '#b13d66', '#e6664a', '#f7a34a', '#fcdc82'],
    band: ['#2c1b4d', '#f7a34a'],
  },
  grisaille: {
    name: '灰白',
    colors: ['#e6e2d3', '#cfcab8', '#b6b3a4', '#d9d0ae', '#9ea69a', '#f1eee2'],
    band: ['#8b2a30', '#cfcab8'],
  },
} as const satisfies Record<string, Palette>;
export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];

export const initialDoc = (): GlassDoc => ({
  window: 'gothic',
  layout: 'rose',
  width: 900,
  height: 1350,
  pieces: 90,
  petals: 12,
  rings: 4,
  even: 60,
  band: 45,
  seed: 7,
  colors: [...PALETTES.cathedral.colors],
  bandColors: [...PALETTES.cathedral.band],
  flow: 'order',
  vary: 45,
  mixSeed: 1,
  paint: {},
  lead: 'plain',
  leadColor: '#17151a',
  leadWidth: 100,
  texture: 'streak',
  light: 60,
  lightX: 50,
  lightY: 35,
  emblem: null,
  medal: 'round',
  emblemSize: 100,
  emblemY: 0,
  emblemColor: '#f3d57a',
  medalColor: '#1b2f6b',
  text: '',
  textColor: '#2a1c10',
  broken: 0,
  cracks: 0,
  image: null,
  room: 'stone',
  clear: false,
});
export function normalize(raw: unknown): GlassDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const colors = asArray(d.colors)
    .slice(0, MAX_COLORS)
    .map((c) => asHex(c, '#888888'));
  const band = asArray(d.bandColors);
  const paint: Record<string, string> = {};
  for (const [k, v] of Object.entries(asRecord(d.paint)).slice(0, 2000)) {
    const c = asHex(v, '');
    if (/^\d{1,4}$/.test(k) && c) paint[k] = c;
  }
  return {
    window: asOneOf(d.window, WINDOWS, f.window),
    layout: asOneOf(d.layout, LAYOUTS, f.layout),
    width: asInt(d.width, f.width, 300, 2400),
    height: asInt(d.height, f.height, 300, 2400),
    pieces: asInt(d.pieces, f.pieces, 10, 600),
    petals: asInt(d.petals, f.petals, 4, 32),
    rings: asInt(d.rings, f.rings, 1, 7),
    even: asInt(d.even, f.even, 0, 100),
    band: asInt(d.band, f.band, 0, 100),
    seed: asInt(d.seed, f.seed, 1, 999_999),
    colors: colors.length ? colors : f.colors,
    bandColors: [asHex(band[0], f.bandColors[0]), asHex(band[1], f.bandColors[1])],
    flow: asOneOf(d.flow, ['random', 'order'] as const, f.flow),
    vary: asInt(d.vary, f.vary, 0, 100),
    mixSeed: asInt(d.mixSeed, f.mixSeed, 1, 999_999),
    paint,
    lead: asOneOf(d.lead, LEADS, f.lead),
    leadColor: asHex(d.leadColor, f.leadColor),
    leadWidth: asInt(d.leadWidth, f.leadWidth, 20, 300),
    texture: asOneOf(d.texture, TEXTURES, f.texture),
    light: asInt(d.light, f.light, 0, 100),
    lightX: asInt(d.lightX, f.lightX, 0, 100),
    lightY: asInt(d.lightY, f.lightY, 0, 100),
    emblem: d.emblem ? asOneOf(d.emblem, EMBLEM_IDS, 'moth') : null,
    medal: asOneOf(d.medal, MEDALS, f.medal),
    emblemSize: asInt(d.emblemSize, f.emblemSize, 30, 250),
    emblemY: asInt(d.emblemY, f.emblemY, -100, 100),
    emblemColor: asHex(d.emblemColor, f.emblemColor),
    medalColor: asHex(d.medalColor, f.medalColor),
    text: asText(d.text, f.text, 24),
    textColor: asHex(d.textColor, f.textColor),
    broken: asInt(d.broken, f.broken, 0, 100),
    cracks: asInt(d.cracks, f.cracks, 0, 100),
    image: asImageRef(d.image),
    room: asOneOf(d.room, ROOMS, f.room),
    clear: asBool(d.clear, f.clear),
  };
}
export const assets = createAssetStore('stained-glass');
export const imageIds = (d: GlassDoc) => [d.image?.id];
export const tool = createDocTool({ id: 'stained-glass', initial: initialDoc, normalize });

export function applyPalette(d: GlassDoc, id: PaletteId) {
  const p: Palette = PALETTES[id];
  d.colors = [...p.colors];
  d.bandColors = [...p.band];
  d.leadColor = p.lead ?? '#17151a';
  d.medalColor = p.colors[0]!;
  d.emblemColor = p.colors.at(-1)!;
  d.paint = {};
}
export const SIZES: Record<WindowId, [number, number]> = {
  gothic: [900, 1350],
  arch: [900, 1300],
  rect: [1200, 900],
  round: [1100, 1100],
  oval: [900, 1200],
  double: [1200, 1400],
  triple: [1300, 1400],
  diamond: [1000, 1000],
};
export function setWindow(d: GlassDoc, w: WindowId) {
  d.window = w;
  [d.width, d.height] = SIZES[w];
  d.paint = {};
}
export interface Scene {
  id: string;
  name: string;
  palette: PaletteId;
  patch: Partial<GlassDoc>;
}
export const SCENES: readonly Scene[] = [
  {
    id: 'cathedral',
    name: '大教堂的玫瑰窗',
    palette: 'cathedral',
    patch: { window: 'round', petals: 12, rings: 5 },
  },
  {
    id: 'lancet',
    name: '尖拱窗',
    palette: 'cathedral',
    patch: { emblem: 'chalice', emblemColor: '#f0c755' },
  },
  {
    id: 'moon',
    name: '月之教團',
    palette: 'moon',
    patch: {
      window: 'arch',
      layout: 'rays',
      petals: 20,
      pieces: 100,
      emblem: 'crescent',
      medal: 'rays',
    },
  },
  {
    id: 'deep',
    name: '深海的信仰',
    palette: 'abyss',
    patch: { window: 'gothic', layout: 'scale', pieces: 110, emblem: 'octopus', texture: 'bubble' },
  },
  {
    id: 'dawn',
    name: '山上的日出',
    palette: 'dusk',
    patch: { window: 'rect', layout: 'dawn', pieces: 90, flow: 'order' },
  },
  {
    id: 'sea',
    name: '海',
    palette: 'abyss',
    patch: { window: 'arch', layout: 'sea', pieces: 100, texture: 'streak' },
  },
  {
    id: 'witch',
    name: '魔女的結界',
    palette: 'witch',
    patch: {
      window: 'round',
      layout: 'shard',
      pieces: 150,
      emblem: 'eye',
      medal: 'rays',
      lead: 'wavy',
    },
  },
  {
    id: 'magical',
    name: '魔法少女的窗',
    palette: 'magical',
    patch: {
      window: 'double',
      flow: 'random',
      petals: 10,
      rings: 3,
      emblem: 'star5',
      medal: 'round',
      lead: 'gold',
      leadColor: '#c79a3a',
    },
  },
  {
    id: 'ruin',
    name: '廢棄禮拜堂',
    palette: 'grisaille',
    patch: {
      window: 'triple',
      layout: 'lattice',
      pieces: 170,
      broken: 22,
      cracks: 45,
      texture: 'old',
      light: 35,
      emblem: 'fleur',
      medal: 'round',
    },
  },
  {
    id: 'blood',
    name: '血月',
    palette: 'blood',
    patch: {
      window: 'gothic',
      layout: 'dawn',
      pieces: 110,
      emblem: 'raven',
      medal: 'none',
      emblemY: 40,
      emblemColor: '#130c16',
    },
  },
  {
    id: 'crest',
    name: '家徽窗',
    palette: 'amber',
    patch: {
      window: 'rect',
      width: 900,
      height: 1100,
      layout: 'lattice',
      pieces: 120,
      emblem: 'lion',
      medal: 'round',
      text: 'FIDES ET VERITAS',
    },
  },
  {
    id: 'frost',
    name: '冬之宮殿',
    palette: 'frost',
    patch: { window: 'oval', layout: 'mosaic', pieces: 160, emblem: 'star8', medal: 'rays' },
  },
];
export function applyScene(d: GlassDoc, s: Scene) {
  const { image, room } = d;
  Object.assign(d, initialDoc(), { image, room });
  if (s.patch.window) setWindow(d, s.patch.window);
  applyPalette(d, s.palette);
  Object.assign(d, structuredClone(s.patch));
}
