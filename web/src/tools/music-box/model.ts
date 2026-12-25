/** 音樂盒的文件：曲子、聲音、盒子的樣子、鏡頭、給玩家的網頁。 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { asImageRef } from '@/ui/DocImage';
import { COMB_IDS, type CombId, MAX_BEATS, type Note, tidy } from './music';
import type { PlanSet } from './plan';
import { SONGS, songTune } from './songs';
import type { BoxKind, RoomKind, SoundSet } from './sound';

export const TOOL_ID = 'music-box';
export const KINDS = ['modern', 'vintage', 'antique', 'eternal'] as const satisfies BoxKind[];
export const ROOMS = ['none', 'small', 'hall'] as const satisfies RoomKind[];
export const ENDS = ['stop', 'slow', 'loop'] as const;
export const WOODS = [
  'walnut',
  'cherry',
  'ebony',
  'white',
  'navy',
  'red',
  'mint',
  'silver',
  'glass',
  'burnt',
] as const;
export type WoodId = (typeof WOODS)[number];
export const SHAPES = ['rect', 'octagon', 'round', 'heart'] as const;
export type ShapeId = (typeof SHAPES)[number];
export const METALS = ['gold', 'silver', 'rose', 'bronze'] as const;
export type MetalId = (typeof METALS)[number];
export const LIDS = ['velvet', 'mirror', 'stars', 'roses', 'own'] as const;
export type LidId = (typeof LIDS)[number];
export const FIGURES = [
  'none',
  'dancer',
  'rabbit',
  'cat',
  'swan',
  'tree',
  'castle',
  'moon',
  'rose',
  'skull',
  'own',
] as const;
export type FigureId = (typeof FIGURES)[number];
export const HANDLES = ['key', 'crank'] as const;
export const BACKS = [
  'night',
  'snow',
  'dusk',
  'forest',
  'room',
  'attic',
  'plain',
  'clear',
] as const;
export type BackId = (typeof BACKS)[number];
export const STARS = ['meteor', 'note', 'firefly', 'petal', 'none'] as const;
export type StarId = (typeof STARS)[number];
export const ASPECTS = ['16:9', '4:3', '1:1', '3:4', '9:16'] as const;
export type AspectId = (typeof ASPECTS)[number];
export const aspectOf = (a: AspectId): number => {
  const [w = 1, h = 1] = a.split(':').map(Number);
  return w / h;
};
export const MIN_BPM = 30;
export const MAX_BPM = 240;
export const MAX_LAPS = 8;

export interface MusicBoxDoc {
  title: string;
  notes: Note[];
  beats: number;
  /** 一小節幾拍 */
  bar: number;
  bpm: number;
  comb: CombId;
  sound: SoundSet;
  end: (typeof ENDS)[number];
  laps: number;
  stopAt: number;
  /** 先上發條再開始 */
  wind: boolean;

  shape: ShapeId;
  wood: WoodId;
  metal: MetalId;
  velvet: string;
  lid: LidId;
  lidText: string;
  lidImage: AssetImageRef | null;
  figure: FigureId;
  figureImage: AssetImageRef | null;
  handle: (typeof HANDLES)[number];
  back: BackId;
  backColor: string;
  star: StarId;
  starColor: string;
  yaw: number;
  pitch: number;
  /** 100 是剛好看到整個盒子 */
  zoom: number;
  aspect: AspectId;

  /** 當道具的打洞紙帶 */
  strip: { paper: string; bars: number; names: boolean; grid: boolean; heading: boolean };
  /** 照實際大小印出來打洞（公釐） */
  print: { gap: number; edge: number; beat: number; hole: number; flip: boolean };

  play: { mode: 'auto' | 'crank'; intro: string; done: string };
}
export const initialDoc = (): MusicBoxDoc => {
  const t = songTune(SONGS[0]!);
  return {
    title: t.title,
    notes: t.notes,
    beats: t.beats,
    bar: t.bar,
    bpm: t.bpm,
    comb: 'full',
    sound: {
      kind: 'modern',
      room: 'small',
      reverb: 45,
      ring: 100,
      vibrato: 0,
      gears: 25,
      volume: 80,
      broken: [],
    },
    end: 'slow',
    laps: 1,
    stopAt: 100,
    wind: true,
    shape: 'rect',
    wood: 'walnut',
    metal: 'gold',
    velvet: '#7a1f33',
    lid: 'velvet',
    lidText: '',
    lidImage: null,
    figure: 'dancer',
    figureImage: null,
    handle: 'key',
    back: 'night',
    backColor: '#e9e2d6',
    star: 'meteor',
    starColor: '#ffd98a',
    yaw: 24,
    pitch: 27,
    zoom: 100,
    aspect: '16:9',
    strip: { paper: '#efe2c4', bars: 8, names: true, grid: true, heading: true },
    print: { gap: 2, edge: 6, beat: 8, hole: 2, flip: false },
    play: { mode: 'crank', intro: '', done: '' },
  };
};
/** 存成 [格, 音, 格, 音…] 也認得（分享連結用） */
function readNotes(v: unknown, beats: number): Note[] {
  const list = asArray(v);
  const out: Note[] = [];
  const ok = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);
  if (typeof list[0] === 'number') {
    for (let i = 0; i + 1 < list.length; i += 2)
      if (ok(list[i]) && ok(list[i + 1]))
        out.push({ t: list[i] as number, p: list[i + 1] as number });
  } else
    for (const x of list) {
      const { t, p } = asRecord(x);
      if (ok(t) && ok(p)) out.push({ t, p });
    }
  return tidy(out, beats);
}
export function normalize(raw: unknown): MusicBoxDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.sound);
  const g = f.sound;
  const play = asRecord(d.play);
  const strip = asRecord(d.strip);
  const print = asRecord(d.print);
  const beats = asInt(d.beats, f.beats, 1, MAX_BEATS);
  return {
    title: asText(d.title, f.title, 60),
    notes: Array.isArray(d.notes) ? readNotes(d.notes, beats) : f.notes,
    beats,
    bar: asInt(d.bar, f.bar, 1, 12),
    bpm: asInt(d.bpm, f.bpm, MIN_BPM, MAX_BPM),
    comb: asOneOf(d.comb, COMB_IDS, f.comb),
    sound: {
      kind: asOneOf(s.kind, KINDS, g.kind),
      room: asOneOf(s.room, ROOMS, g.room),
      reverb: asInt(s.reverb, g.reverb, 0, 100),
      ring: asInt(s.ring, g.ring, 0, 100),
      vibrato: asInt(s.vibrato, g.vibrato, 0, 100),
      gears: asInt(s.gears, g.gears, 0, 100),
      volume: asInt(s.volume, g.volume, 0, 100),
      broken: [...new Set(asArray(s.broken).map((x) => asInt(x, 0, 0, 127)))]
        .filter((x) => x > 0)
        .sort((a, b) => a - b),
    },
    end: asOneOf(d.end, ENDS, f.end),
    laps: asInt(d.laps, f.laps, 1, MAX_LAPS),
    stopAt: asInt(d.stopAt, f.stopAt, 10, 100),
    wind: asBool(d.wind, f.wind),
    shape: asOneOf(d.shape, SHAPES, f.shape),
    wood: asOneOf(d.wood, WOODS, f.wood),
    metal: asOneOf(d.metal, METALS, f.metal),
    velvet: asHex(d.velvet, f.velvet),
    lid: asOneOf(d.lid, LIDS, f.lid),
    lidText: asText(d.lidText, '', 40),
    lidImage: asImageRef(d.lidImage),
    figure: asOneOf(d.figure, FIGURES, f.figure),
    figureImage: asImageRef(d.figureImage),
    handle: asOneOf(d.handle, HANDLES, f.handle),
    back: asOneOf(d.back, BACKS, f.back),
    backColor: asHex(d.backColor, f.backColor),
    star: asOneOf(d.star, STARS, f.star),
    starColor: asHex(d.starColor, f.starColor),
    yaw: asInt(d.yaw, f.yaw, -180, 180),
    pitch: asInt(d.pitch, f.pitch, 5, 80),
    zoom: asInt(d.zoom, f.zoom, 50, 260),
    aspect: asOneOf(d.aspect, ASPECTS, f.aspect),
    strip: {
      paper: asHex(strip.paper, f.strip.paper),
      bars: asInt(strip.bars, f.strip.bars, 1, 32),
      names: asBool(strip.names, f.strip.names),
      grid: asBool(strip.grid, f.strip.grid),
      heading: asBool(strip.heading, f.strip.heading),
    },
    print: {
      gap: asNumber(print.gap, f.print.gap, 1, 6),
      edge: asNumber(print.edge, f.print.edge, 2, 20),
      beat: asNumber(print.beat, f.print.beat, 3, 30),
      hole: asNumber(print.hole, f.print.hole, 1, 5),
      flip: asBool(print.flip, f.print.flip),
    },
    play: {
      mode: asOneOf(play.mode, ['auto', 'crank'] as const, f.play.mode),
      intro: asText(play.intro, '', 300),
      done: asText(play.done, '', 600),
    },
  };
}
export const tool = createDocTool<MusicBoxDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: MusicBoxDoc): string[] =>
  [d.lidImage?.id, d.figureImage?.id].filter((x): x is string => !!x);

/** 上發條與開場的秒數 */
export const WIND_SECONDS = 2.4;
export const leadOf = (d: Pick<MusicBoxDoc, 'wind' | 'end' | 'sound'>): number =>
  d.end === 'loop' ? 0 : d.wind ? WIND_SECONDS : d.sound.kind === 'eternal' ? 1.6 : 0.5;
export const planSet = (d: MusicBoxDoc): PlanSet => ({
  notes: d.notes,
  beats: d.beats,
  bpm: d.bpm,
  end: d.end,
  laps: d.laps,
  stopAt: d.stopAt,
  lead: leadOf(d),
  tail: d.sound.room === 'hall' && d.sound.reverb > 30 ? 4 : 3,
});
