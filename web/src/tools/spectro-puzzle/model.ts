import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { ambienceSound } from '@/core/audio/ambience';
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
import { SCALES, type Scale } from './dsp';

export const TOOL_ID = 'spectro-puzzle';
export const SOURCES = ['text', 'emblem', 'image'] as const;
export const FONTS = ['sans', 'serif', 'mono'] as const;
export const COVERS = ['none', 'ambience', 'file'] as const;
export const VIEWS = ['live', 'button', 'none'] as const;

export interface SpectroDoc {
  source: (typeof SOURCES)[number];
  text: string;
  font: (typeof FONTS)[number];
  emblem: EmblemId;
  image: AssetImageRef | null;
  invert: boolean;
  /** 圖佔幾秒 */
  seconds: number;
  low: number;
  high: number;
  scale: Scale;
  /** 圖有幾列（越多越細，聲音越厚） */
  rows: number;
  level: number;
  lead: number;
  tail: number;
  cover: (typeof COVERS)[number];
  ambience: string;
  coverFile: { id: string; name: string } | null;
  coverLevel: number;
  /** 玩家的 HTML */
  title: string;
  intro: string;
  view: (typeof VIEWS)[number];
  accent: string;
  format: 'mp3' | 'wav';
}

export const LIMITS = {
  seconds: [2, 30],
  low: [100, 8000],
  high: [1500, 15500],
  rows: [48, 256],
  level: [5, 100],
  lead: [0, 30],
  tail: [0, 30],
  coverLevel: [0, 100],
} as const;
/** 上下至少差這麼多 Hz，圖才看得出形狀 */
export const MIN_SPAN = 1000;
/** 蓋在上面的音檔只用前面這麼久 */
export const MAX_COVER = 180;
export const TEXT_MAX = 80;

export const initialDoc = (): SpectroDoc => ({
  source: 'text',
  text: '別開地下室',
  font: 'sans',
  emblem: 'eye',
  image: null,
  invert: false,
  seconds: 7,
  low: 2000,
  high: 9000,
  scale: 'linear',
  rows: 128,
  level: 45,
  lead: 1.5,
  tail: 1.5,
  cover: 'ambience',
  ambience: 'drone',
  coverFile: null,
  coverLevel: 35,
  title: '最後一卷錄音帶',
  intro: '答錄機裡只剩這一段。聽起來像機器壞掉的雜音。',
  view: 'button',
  accent: '#ffb454',
  format: 'mp3',
});

/** 圖的頻率範圍：上面一定比下面高 MIN_SPAN 以上 */
export const bandOf = (d: Pick<SpectroDoc, 'low' | 'high' | 'scale'>) => ({
  low: Math.min(d.low, LIMITS.high[1] - MIN_SPAN),
  high: Math.max(d.high, Math.min(d.low, LIMITS.high[1] - MIN_SPAN) + MIN_SPAN),
  scale: d.scale,
});

const ID = /^[\w-]{1,80}$/;

export function normalize(raw: unknown): SpectroDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const num = (k: keyof typeof LIMITS) => asNumber(d[k], f[k], LIMITS[k][0], LIMITS[k][1]);
  const i = asRecord(d.image);
  const image =
    typeof i.id === 'string' && ID.test(i.id)
      ? {
          id: i.id,
          name: asText(i.name, '', 200),
          width: asInt(i.width, 1, 1, 20000),
          height: asInt(i.height, 1, 1, 20000),
        }
      : null;
  const c = asRecord(d.coverFile);
  const coverFile =
    typeof c.id === 'string' && ID.test(c.id) ? { id: c.id, name: asText(c.name, '', 200) } : null;
  const source = asOneOf(d.source, SOURCES, f.source);
  const cover = asOneOf(d.cover, COVERS, f.cover);
  const ambience = asText(d.ambience, f.ambience, 60);
  return {
    source: source === 'image' && !image ? 'text' : source,
    text: asText(d.text, f.text, TEXT_MAX),
    font: asOneOf(d.font, FONTS, f.font),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    image,
    invert: asBool(d.invert, f.invert),
    seconds: num('seconds'),
    low: num('low'),
    high: num('high'),
    scale: asOneOf(d.scale, SCALES, f.scale),
    rows: Math.round(num('rows')),
    level: num('level'),
    lead: num('lead'),
    tail: num('tail'),
    cover: cover === 'file' && !coverFile ? 'none' : cover,
    ambience: ambienceSound(ambience) ? ambience : f.ambience,
    coverFile,
    coverLevel: num('coverLevel'),
    title: asText(d.title, f.title, 60),
    intro: asText(d.intro, f.intro, 300),
    view: asOneOf(d.view, VIEWS, f.view),
    accent: asHex(d.accent, f.accent),
    format: asOneOf(d.format, ['mp3', 'wav'] as const, f.format),
  };
}

export const tool = createDocTool<SpectroDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
