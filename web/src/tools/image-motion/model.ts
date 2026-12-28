import { type AssetImageRef, createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { POP_SHAPES, type PopShape } from '@/core/popfx';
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
import { EASE } from '@/core/timeline';
import { CHARM_IDS, type CharmId, METALS, type Metal } from '@/core/vector/charms';
import { asImageRef } from '@/ui/DocImage';
import {
  type EaseKey,
  EFFECT_IDS,
  EFFECTS,
  type EffectId,
  ENTRY_COLOR,
  type EntryId,
  IN_IDS,
  MOTION_IDS,
  MOTIONS,
  type MotionId,
  type MotionItem,
  type MoveSettings,
  OUT_IDS,
  PATH_FACES,
  PATH_WAYS,
  PHASES,
  type Phase,
  PIVOTS,
  type Timing,
} from './rules';

export const TOOL_ID = 'image-motion';
export const SOURCES = ['image', 'charm', 'text'] as const;
export type Source = (typeof SOURCES)[number];
export const FITS = ['auto', 'image', 'custom'] as const;
export type Fit = (typeof FITS)[number];
export const SPOTS = ['above', 'center', 'below'] as const;
export type Spot = (typeof SPOTS)[number];
export const EASES = [
  'linear',
  'smooth',
  'out',
  'in',
  'back',
  'bounce',
  'snap',
  'slam',
  'spring',
] as const satisfies readonly EaseKey[];
export type EaseId = (typeof EASES)[number];
export const BACKGROUNDS = ['none', 'color', 'image'] as const;
export type Background = (typeof BACKGROUNDS)[number];
/** 自訂移動中間最多幾個點 */
export const MAX_BENDS = 6;
export const MAX_TIMES = 40;
export const MAX_EFFECT_TIMES = 12;

export interface EffectItem {
  id: EffectId;
  on: boolean;
  /** % */
  strength: number;
  times: number;
  /** 不規則（%） */
  random: number;
  color: string;
  /** 用在哪幾段（至少一段） */
  phases: Phase[];
}
export interface MotionDoc extends Timing, MoveSettings {
  source: Source;
  image: AssetImageRef | null;
  /** 翻到背面時的圖；沒有就用正面的鏡像 */
  back: AssetImageRef | null;
  charm: CharmId;
  metal: Metal;
  /** 圖的長邊（像素） */
  side: number;
  fit: Fit;
  width: number;
  height: number;
  /** 圖在固定大小的畫面裡往右、往下移（畫面的 %） */
  shiftX: number;
  shiftY: number;
  /** 跟著匯出的背景 */
  backdrop: Background;
  backdropColor: string;
  backdropImage: AssetImageRef | null;
  inEase: EaseId;
  outEase: EaseId;
  ease: EaseId;
  /** 登場、退場的顏色（空的＝那一種預設的顏色）與「圖案聚攏」用的圖案 */
  inColor: string;
  outColor: string;
  inMotif: PopShape;
  outMotif: PopShape;
  pathBends: [number, number][];
  effects: EffectItem[];
  motions: MotionItem[];
  text: string;
  font: FontValue;
  /** 圖的長邊的 % */
  textSize: number;
  textGap: number;
  textColor: string;
  textStroke: string;
  textStrokeWidth: number;
  textSpot: Spot;
  textMoves: boolean;
}
export const newMotion = (id: MotionId): MotionItem => ({
  id,
  amount: MOTIONS[id].amount,
  times: MOTIONS[id].times,
});
export const newEffect = (id: EffectId): EffectItem => {
  const s = EFFECTS[id];
  return {
    id,
    on: true,
    strength: s.strength,
    times: s.times,
    random: s.random ?? 0,
    color: s.color ?? '#ffffff',
    phases: [...PHASES],
  };
};
const FONT: FontValue = { source: 'google', family: 'Noto Sans TC', weight: 700 };
export const initialDoc = (): MotionDoc => ({
  source: 'charm',
  image: null,
  back: null,
  charm: 'key',
  metal: 'gold',
  side: 480,
  fit: 'auto',
  width: 640,
  height: 640,
  shiftX: 0,
  shiftY: 0,
  backdrop: 'none',
  backdropColor: '#1b2430',
  backdropImage: null,
  inKind: 'none',
  inSeconds: 0.8,
  inEase: 'out',
  main: 3,
  outKind: 'none',
  outSeconds: 0.8,
  outEase: 'in',
  inColor: '',
  outColor: '',
  inMotif: 'flower',
  outMotif: 'flower',
  inMoves: true,
  outMoves: true,
  holdIn: 0,
  holdOut: 0,
  gap: 0,
  loop: true,
  seam: true,
  seamSeconds: 0.4,
  motions: [newMotion('updown')],
  ease: 'linear',
  pathX: 40,
  pathY: 0,
  pathBends: [],
  pathCurve: true,
  pathWay: 'back',
  pathFace: 'keep',
  pivot: 'center',
  reverse: false,
  effects: [newEffect('shine')],
  text: '',
  font: FONT,
  textSize: 16,
  textGap: 4,
  textColor: '#ffffff',
  textStroke: '#1d1a2b',
  textStrokeWidth: 12,
  textSpot: 'below',
  textMoves: false,
  seed: 1,
});
/** 秒數取到 0.05 */
const seconds = (v: unknown, f: number, min: number, max: number): number =>
  Math.round(asNumber(v, f, min, max) * 20) / 20;
const unique = <T extends { id: string }>(list: T[]): T[] =>
  list.filter((v, i) => list.findIndex((o) => o.id === v.id) === i);

const asPhases = (v: unknown): Phase[] => {
  const on = Array.isArray(v) ? PHASES.filter((p) => v.includes(p)) : [];
  return on.length ? on : [...PHASES];
};
const asBends = (v: unknown): [number, number][] =>
  Array.isArray(v)
    ? v
        .filter((p): p is unknown[] => Array.isArray(p))
        .slice(0, MAX_BENDS)
        .map((p) => [asInt(p[0], 0, -150, 150), asInt(p[1], 0, -150, 150)])
    : [];
/** 這一種登場、退場現在用的顏色；沒有顏色可以選的是 null */
export const entryColor = (id: EntryId, own: string): string | null =>
  ENTRY_COLOR[id] ? own || ENTRY_COLOR[id] : null;

export function normalize(raw: unknown): MotionDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const font = asRecord(d.font);
  const motions = Array.isArray(d.motions)
    ? asArray(d.motions).flatMap((v): MotionItem[] => {
        const r = asRecord(v);
        const id = r.id as MotionId;
        if (!MOTION_IDS.includes(id)) return [];
        const s = MOTIONS[id];
        return [
          {
            id,
            amount: s.unit ? Math.round(asNumber(r.amount, s.amount, 0, s.max) * 10) / 10 : 0,
            times: asInt(r.times, s.times, 1, MAX_TIMES),
          },
        ];
      })
    : f.motions;
  const effects = Array.isArray(d.effects)
    ? asArray(d.effects).flatMap((v): EffectItem[] => {
        const r = asRecord(v);
        const id = r.id as EffectId;
        if (!EFFECT_IDS.includes(id)) return [];
        const n = newEffect(id);
        return [
          {
            id,
            on: asBool(r.on, true),
            strength: asInt(r.strength, n.strength, 0, 100),
            times: asInt(r.times, n.times, 1, MAX_EFFECT_TIMES),
            random: asInt(r.random, n.random, 0, 100),
            color: asHex(r.color, n.color),
            phases: asPhases(r.phases),
          },
        ];
      })
    : f.effects;
  return {
    source: asOneOf(d.source, SOURCES, f.source),
    image: asImageRef(d.image),
    back: asImageRef(d.back),
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    metal: asOneOf(d.metal, METALS, f.metal),
    side: asInt(d.side, f.side, 48, 1280),
    fit: asOneOf(d.fit, FITS, f.fit),
    width: asInt(d.width, f.width, 32, 1920),
    height: asInt(d.height, f.height, 32, 1920),
    shiftX: asInt(d.shiftX, f.shiftX, -100, 100),
    shiftY: asInt(d.shiftY, f.shiftY, -100, 100),
    backdrop: asOneOf(d.backdrop, BACKGROUNDS, f.backdrop),
    backdropColor: asHex(d.backdropColor, f.backdropColor),
    backdropImage: asImageRef(d.backdropImage),
    inKind: asOneOf<EntryId>(d.inKind as EntryId, IN_IDS, f.inKind),
    inSeconds: seconds(d.inSeconds, f.inSeconds, 0.1, 5),
    inEase: asOneOf(d.inEase, EASES, f.inEase),
    main: seconds(d.main, f.main, 0.2, 12),
    outKind: asOneOf<EntryId>(d.outKind as EntryId, OUT_IDS, f.outKind),
    outSeconds: seconds(d.outSeconds, f.outSeconds, 0.1, 5),
    outEase: asOneOf(d.outEase, EASES, f.outEase),
    inColor: asHex(d.inColor, ''),
    outColor: asHex(d.outColor, ''),
    inMotif: asOneOf<PopShape>(d.inMotif, POP_SHAPES, f.inMotif),
    outMotif: asOneOf<PopShape>(d.outMotif, POP_SHAPES, f.outMotif),
    inMoves: asBool(d.inMoves, f.inMoves),
    outMoves: asBool(d.outMoves, f.outMoves),
    holdIn: seconds(d.holdIn, f.holdIn, 0, 5),
    holdOut: seconds(d.holdOut, f.holdOut, 0, 5),
    gap: seconds(d.gap, f.gap, 0, 5),
    loop: asBool(d.loop, f.loop),
    seam: asBool(d.seam, f.seam),
    seamSeconds: seconds(d.seamSeconds, f.seamSeconds, 0.1, 2),
    motions: unique(motions),
    ease: asOneOf(d.ease, EASES, f.ease),
    pathX: asInt(d.pathX, f.pathX, -150, 150),
    pathY: asInt(d.pathY, f.pathY, -150, 150),
    pathBends: asBends(d.pathBends),
    pathCurve: asBool(d.pathCurve, f.pathCurve),
    /* 以前只有「走過去再走回來」的開關 */
    pathWay: asOneOf(d.pathWay, PATH_WAYS, d.pathBack === false ? 'once' : f.pathWay),
    pathFace: asOneOf(d.pathFace, PATH_FACES, f.pathFace),
    pivot: asOneOf(d.pivot, PIVOTS, f.pivot),
    reverse: asBool(d.reverse, f.reverse),
    effects: unique(effects),
    text: asText(d.text, f.text, 80),
    font: {
      source: asOneOf(font.source, ['google', 'local', 'upload'] as const, FONT.source),
      family: asText(font.family, FONT.family, 200) || FONT.family,
      weight: asInt(font.weight, FONT.weight, 100, 900),
    },
    textSize: asInt(d.textSize, f.textSize, 4, 60),
    textGap: asInt(d.textGap, f.textGap, -40, 60),
    textColor: asHex(d.textColor, f.textColor),
    textStroke: asHex(d.textStroke, f.textStroke),
    textStrokeWidth: asInt(d.textStrokeWidth, f.textStrokeWidth, 0, 40),
    textSpot: asOneOf(d.textSpot, SPOTS, f.textSpot),
    textMoves: asBool(d.textMoves, f.textMoves),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const easeOf = (id: EaseId) => EASE[id];
export const tool = createDocTool<MotionDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: MotionDoc) => [d.image?.id, d.back?.id, d.backdropImage?.id];
