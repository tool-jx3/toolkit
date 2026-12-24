import {
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  type DocTool,
} from '@/core/storage';
import { KIND, KINDS, type Kind } from './kinds';
import type { PlanetSpec } from './render';

export const TOOL_ID = 'pixel-planet';
export const BACKS = ['clear', 'stars', 'nebula', 'color'] as const;
export const FRAMES = ['fit', 'square', 'wide'] as const;
export const CARDS = ['console', 'paper'] as const;
export interface PlanetDoc {
  kind: Kind;
  seed: number;
  size: number;
  amount: number;
  clouds: number;
  tilt: number;
  pitch: number;
  light: number;
  phase: number;
  dither: boolean;
  /** 環：跟著種類、一定有、一定沒有 */
  ring: 'auto' | 'yes' | 'no';
  ringColor: string;
  moons: number;
  outline: boolean;
  lamps: boolean;
  /** 改過的顏色；沒改的用種類預設的 */
  colors: Partial<Record<Kind, string[]>>;
  shade: string;
  back: (typeof BACKS)[number];
  backColor: string;
  frame: (typeof FRAMES)[number];
  /** 轉一圈幾秒 */
  seconds: number;
  fps: number;
  reverse: boolean;
  /** 一格畫成幾個像素 */
  dot: number;
  /** 連續圖：幾格、一排幾格 */
  shots: number;
  columns: number;
  /** 資料卡：空著就用自動寫的 */
  name: string;
  facts: string;
  note: string;
  card: (typeof CARDS)[number];
}
export const initialDoc = (): PlanetDoc => ({
  kind: 'terran',
  seed: 7,
  size: 96,
  amount: 50,
  clouds: 45,
  tilt: -14,
  pitch: 12,
  light: -140,
  phase: 52,
  dither: true,
  ring: 'auto',
  ringColor: '#e6d3a8',
  moons: 0,
  outline: false,
  lamps: true,
  colors: {},
  shade: '',
  back: 'clear',
  backColor: '#0b0b1a',
  frame: 'fit',
  seconds: 6,
  fps: 12,
  reverse: false,
  dot: 4,
  shots: 24,
  columns: 6,
  name: '',
  facts: '',
  note: '',
  card: 'console',
});
const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export function normalize(raw: unknown): PlanetDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const own = asRecord(d.colors);
  const colors: PlanetDoc['colors'] = {};
  for (const k of KINDS) {
    const list = own[k];
    if (Array.isArray(list))
      colors[k] = KIND[k].colors.map(([, c], i) => (isHex(list[i]) ? list[i] : c));
  }
  return {
    kind: asOneOf(d.kind, KINDS, b.kind),
    seed: asInt(d.seed, b.seed, 1, 99999),
    size: asInt(d.size, b.size, 16, 200),
    amount: asInt(d.amount, b.amount, 0, 100),
    clouds: asInt(d.clouds, b.clouds, 0, 100),
    tilt: asInt(d.tilt, b.tilt, -90, 90),
    pitch: asInt(d.pitch, b.pitch, 0, 80),
    light: asInt(d.light, b.light, -180, 180),
    phase: asInt(d.phase, b.phase, 0, 150),
    dither: asBool(d.dither, b.dither),
    ring: asOneOf(d.ring, ['auto', 'yes', 'no'] as const, b.ring),
    ringColor: asHex(d.ringColor, b.ringColor),
    moons: asInt(d.moons, b.moons, 0, 3),
    outline: asBool(d.outline, b.outline),
    lamps: asBool(d.lamps, b.lamps),
    colors,
    shade: isHex(d.shade) ? d.shade : '',
    back: asOneOf(d.back, BACKS, b.back),
    backColor: asHex(d.backColor, b.backColor),
    frame: asOneOf(d.frame, FRAMES, b.frame),
    seconds: asInt(d.seconds, b.seconds, 2, 20),
    fps: asInt(d.fps, b.fps, 6, 24),
    reverse: asBool(d.reverse, b.reverse),
    dot: asInt(d.dot, b.dot, 1, 10),
    shots: asInt(d.shots, b.shots, 4, 60),
    columns: asInt(d.columns, b.columns, 1, 12),
    name: asText(d.name, '', 30),
    facts: asText(d.facts, '', 400),
    note: asText(d.note, '', 300),
    card: asOneOf(d.card, CARDS, b.card),
  };
}
export const tool: DocTool<PlanetDoc> = createDocTool<PlanetDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize,
});
export const colorsOf = (d: Pick<PlanetDoc, 'kind' | 'colors'>): string[] =>
  d.colors[d.kind] ?? KIND[d.kind].colors.map(([, c]) => c);
export const shadeOf = (d: Pick<PlanetDoc, 'kind' | 'shade'>): string =>
  d.shade || KIND[d.kind].shade;
export const hasRing = (d: Pick<PlanetDoc, 'kind' | 'ring'>): boolean =>
  KIND[d.kind].ball && (d.ring === 'yes' || (d.ring === 'auto' && KIND[d.kind].ring));
export const specOf = (d: PlanetDoc): PlanetSpec => ({
  kind: d.kind,
  seed: d.seed,
  size: d.size,
  amount: d.amount,
  clouds: d.clouds,
  tilt: d.tilt,
  pitch: d.pitch,
  light: d.light,
  phase: d.phase,
  dither: d.dither,
  ring: hasRing(d),
  moons: KIND[d.kind].ball ? d.moons : 0,
  outline: d.outline,
  lamps: d.lamps,
  colors: colorsOf(d),
  shade: shadeOf(d),
  ringColor: d.ringColor,
  back: d.back,
  backColor: d.backColor,
  frame: d.frame,
});
/** 換一種：角度跟著換成那一種好看的 */
export function setKind(d: PlanetDoc, kind: Kind): void {
  d.kind = kind;
  d.pitch = kind === 'galaxy' ? 32 : kind === 'ringed' ? 17 : kind === 'hole' ? 22 : 12;
}
