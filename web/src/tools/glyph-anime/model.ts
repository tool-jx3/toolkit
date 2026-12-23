import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { SCENES, type SceneId } from './fields';
import { CHARSET_IDS, type CharsetId } from './glyphs';
import { MOTIONS, type MotionId } from './motion';

export const SOURCES = ['scene', 'image', 'emblem', 'text'] as const;
export type SourceId = (typeof SOURCES)[number];
export const LOOKS = ['chars', 'braille', 'blocks'] as const;
export type LookId = (typeof LOOKS)[number];
export const INKS = ['single', 'gradient', 'original'] as const;
export type InkId = (typeof INKS)[number];
export const RATIOS = ['16:9', '4:3', '1:1', '3:4', '9:16', '3:1'] as const;
export type RatioId = (typeof RATIOS)[number];

export interface GlyphDoc {
  source: SourceId;
  scene: SceneId;
  /** 圖、動圖、影片；width、height 是原檔的尺寸 */
  media: AssetImageRef | null;
  emblem: EmblemId;
  text: string;
  look: LookId;
  charset: CharsetId | 'custom';
  chars: string;
  cols: number;
  ratio: RatioId;
  /** 每一格的高（px） */
  cell: number;
  bright: number;
  contrast: number;
  invert: boolean;
  dither: number;
  /** 暗的地方字也淡 % */
  shade: number;
  ink: InkId;
  color: string;
  color2: string;
  back: string;
  clear: boolean;
  bold: boolean;
  glow: number;
  crt: number;
  motion: MotionId;
  power: number;
  seconds: number;
  title: string;
}
export const initialDoc = (): GlyphDoc => ({
  source: 'scene',
  scene: 'donut',
  media: null,
  emblem: 'moth',
  text: '警告',
  look: 'chars',
  charset: 'standard',
  chars: '',
  cols: 80,
  ratio: '4:3',
  cell: 14,
  bright: 0,
  contrast: 100,
  invert: false,
  dither: 0,
  shade: 30,
  ink: 'gradient',
  color: '#7dffb0',
  color2: '#1fb8a6',
  back: '#07110d',
  clear: false,
  bold: false,
  glow: 40,
  crt: 25,
  motion: 'none',
  power: 100,
  seconds: 6,
  title: '',
});
export function normalize(raw: unknown): GlyphDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    source: asOneOf(d.source, SOURCES, f.source),
    scene: asOneOf(d.scene, SCENES, f.scene),
    media: asImageRef(d.media),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    text: asText(d.text, f.text, 60),
    look: asOneOf(d.look, LOOKS, f.look),
    charset: asOneOf(d.charset, [...CHARSET_IDS, 'custom'] as const, f.charset),
    chars: asText(d.chars, f.chars, 80),
    cols: asInt(d.cols, f.cols, 16, 220),
    ratio: asOneOf(d.ratio, RATIOS, f.ratio),
    cell: asInt(d.cell, f.cell, 6, 32),
    bright: asInt(d.bright, f.bright, -100, 100),
    contrast: asInt(d.contrast, f.contrast, 20, 300),
    invert: asBool(d.invert, f.invert),
    dither: asInt(d.dither, f.dither, 0, 100),
    shade: asInt(d.shade, f.shade, 0, 100),
    ink: asOneOf(d.ink, INKS, f.ink),
    color: asHex(d.color, f.color),
    color2: asHex(d.color2, f.color2),
    back: asHex(d.back, f.back),
    clear: asBool(d.clear, f.clear),
    bold: asBool(d.bold, f.bold),
    glow: asInt(d.glow, f.glow, 0, 100),
    crt: asInt(d.crt, f.crt, 0, 100),
    motion: asOneOf(d.motion, MOTIONS, f.motion),
    power: asInt(d.power, f.power, 10, 200),
    seconds: Math.round(asNumber(d.seconds, f.seconds, 1, 20) * 10) / 10,
    title: asText(d.title, f.title, 40),
  };
}
export const assets = createAssetStore('glyph-anime');
export const imageIds = (d: GlyphDoc) => [d.media?.id];
export const tool = createDocTool({ id: 'glyph-anime', initial: initialDoc, normalize });

export const COLORS = [
  { name: '磷光綠', color: '#7dffb0', color2: '#1fb8a6', back: '#07110d' },
  { name: '琥珀', color: '#ffc04d', color2: '#d8641a', back: '#140c05' },
  { name: '冰藍', color: '#c9f0ff', color2: '#3d7dff', back: '#060a16' },
  { name: '血紅', color: '#ff6b57', color2: '#8f0f1d', back: '#100406' },
  { name: '紫霧', color: '#f0b8ff', color2: '#6a3bd8', back: '#0d0716' },
  { name: '火焰', color: '#fff0a0', color2: '#e0361a', back: '#0f0503' },
  { name: '粉紅', color: '#fff0f7', color2: '#ff5fa2', back: '#23101d' },
  { name: '白紙黑字', color: '#1b1a1e', color2: '#6b6670', back: '#f4f0e6' },
] as const;
export function applyColors(d: GlyphDoc, c: (typeof COLORS)[number]) {
  d.color = c.color;
  d.color2 = c.color2;
  d.back = c.back;
  if (d.ink === 'original') d.ink = 'gradient';
}
export interface Preset {
  id: string;
  name: string;
  colors: number;
  patch: Partial<GlyphDoc>;
}
export const PRESETS: readonly Preset[] = [
  { id: 'donut', name: '轉動的環', colors: 0, patch: { scene: 'donut', charset: 'standard' } },
  {
    id: 'fire',
    name: '燃燒的字元',
    colors: 5,
    patch: { scene: 'fire', charset: 'fine', cols: 90, seconds: 5 },
  },
  {
    id: 'code',
    name: '掉落的程式碼',
    colors: 0,
    patch: { scene: 'code', charset: 'kana', cols: 84, shade: 80, seconds: 6 },
  },
  {
    id: 'eye',
    name: '螢幕裡的眼睛',
    colors: 3,
    patch: { scene: 'eye', look: 'braille', cols: 80, ratio: '16:9', dither: 60, seconds: 5 },
  },
  {
    id: 'planet',
    name: '星球',
    colors: 2,
    patch: { scene: 'planet', charset: 'fine', cols: 96, ratio: '16:9', seconds: 8 },
  },
  {
    id: 'sea',
    name: '夜晚的海',
    colors: 2,
    patch: { scene: 'sea', charset: 'standard', cols: 100, ratio: '16:9' },
  },
  {
    id: 'heart',
    name: '心跳',
    colors: 6,
    patch: { scene: 'heart', charset: 'love', cols: 40, ratio: '1:1', seconds: 2.4 },
  },
  {
    id: 'spell',
    name: '漢字漩渦',
    colors: 4,
    patch: { scene: 'vortex', charset: 'incant', cols: 48, ratio: '1:1', cell: 16 },
  },
  {
    id: 'warp',
    name: '超光速',
    colors: 2,
    patch: { scene: 'warp', charset: 'dots', cols: 84, ratio: '16:9', seconds: 3 },
  },
  {
    id: 'aurora',
    name: '極光',
    colors: 0,
    patch: { scene: 'aurora', charset: 'standard', cols: 120, ratio: '16:9', seconds: 8 },
  },
  {
    id: 'rain',
    name: '雨夜',
    colors: 2,
    patch: { scene: 'rain', charset: 'slash', cols: 90, ratio: '16:9', seconds: 4 },
  },
  {
    id: 'sigil',
    name: '浮現的標誌',
    colors: 3,
    patch: {
      source: 'emblem',
      emblem: 'skull',
      charset: 'code',
      cols: 72,
      ratio: '1:1',
      motion: 'rain',
      seconds: 6,
    },
  },
  {
    id: 'alarm',
    name: '警告文字',
    colors: 1,
    patch: {
      source: 'text',
      text: 'WARNING',
      look: 'blocks',
      cols: 110,
      ratio: '3:1',
      motion: 'glitch',
      seconds: 3,
    },
  },
];
export function applyPreset(d: GlyphDoc, p: Preset) {
  const { media, title } = d;
  Object.assign(d, initialDoc(), { media, title });
  applyColors(d, COLORS[p.colors]!);
  Object.assign(d, p.patch);
}
/** 換成新的圖：動圖照原本的長度播，靜止的圖給一個動法 */
export function setMedia(d: GlyphDoc, media: AssetImageRef | null, moving: boolean) {
  d.media = media;
  if (!media) return;
  d.source = 'image';
  if (d.motion === 'none' && !moving) d.motion = 'shimmer';
  if (moving) d.motion = 'none';
}
