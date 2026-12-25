/** 頭髮轉髮絲的資料。規格 docs/refactor/specs/hair-strands.md */
import { createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import type { Style } from './finish';
import { ROLES, type Role, UPS, type Up } from './load';
import { MOTIONS, type MotionId } from './motion';
import { SAMPLES } from './samples';
import { SHELLS, type ShellKind } from './shell';
import { PARTS, type Parting } from './solve/flow';
import { type GrowOptions, KINDS, type Kind } from './solve/groom';
import { FRONTS, type Front } from './solve/head';
import { BACKS, type Back, type Paint } from './stage';

export const TOOL_ID = 'hair-strands';
/** 一根幾個點 */
export const POINTS = 28;
export const ASPECTS = ['3:4', '1:1', '4:3', '9:16', '16:9'] as const;
export type Aspect = (typeof ASPECTS)[number];

/** 頭：畫出來、只擋住後面的頭髮（圖上是透明的）、不要 */
export const HEADS = ['show', 'mask', 'none'] as const;
export type HeadShow = (typeof HEADS)[number];

export interface FileRef {
  id: string;
  name: string;
}
export interface HairDoc {
  title: string;
  /** null＝用內建的頭髮 */
  file: FileRef | null;
  sample: string;
  /** 自己的檔案：每一塊是什麼（空的＝照猜的） */
  roles: Role[];
  up: Up;
  kind: Kind;
  front: Front;
  /* 長髮絲 */
  count: number;
  parting: Parting;
  smooth: number;
  depth: number;
  loft: number;
  /** 鬍子一根多長 */
  length: number;
  seed: number;
  /* 造型（百分比；children 是幾根） */
  children: number;
  spread: number;
  clump: number;
  frizz: number;
  wave: number;
  curl: number;
  stray: number;
  keep: number;
  ragged: number;
  /* 顏色 */
  source: number;
  root: string;
  mid: string;
  tip: string;
  saturation: number;
  vary: number;
  rootDark: number;
  /* 光澤與粗細 */
  toon: boolean;
  width: number;
  taper: number;
  gloss: number;
  shine: number;
  shadow: number;
  deep: number;
  sun: number;
  sunHeight: number;
  sunPower: number;
  ambient: number;
  sunColor: string;
  /* 頭與背景 */
  head: HeadShow;
  headColor: string;
  back: Back;
  backColor: string;
  /* 晃動 */
  motion: MotionId;
  power: number;
  soft: number;
  from: number;
  seconds: number;
  /* 髮片 */
  shell: ShellKind;
  cards: number;
  rows: number;
  /* 輸出 */
  aspect: Aspect;
  long: number;
}

export const initialDoc = (): HairDoc => ({
  title: '',
  file: null,
  sample: SAMPLES[0]!.id,
  roles: [],
  up: 'y',
  kind: 'hair',
  front: 'auto',
  count: 8000,
  parting: 'auto',
  smooth: 40,
  depth: 100,
  loft: 0,
  length: 30,
  seed: 1,
  children: 3,
  spread: 100,
  clump: 35,
  frizz: 25,
  wave: 0,
  curl: 0,
  stray: 50,
  keep: 100,
  ragged: 30,
  source: 100,
  root: '#3b2a22',
  mid: '#6b4a36',
  tip: '#a57a55',
  saturation: 100,
  vary: 40,
  rootDark: 40,
  toon: false,
  width: 9,
  taper: 80,
  gloss: 45,
  shine: 100,
  shadow: 85,
  deep: 100,
  sun: 30,
  sunHeight: 45,
  sunPower: 115,
  ambient: 55,
  sunColor: '#fff6ea',
  head: 'show',
  headColor: '#e2d3c8',
  back: 'studio',
  backColor: '#8f959f',
  motion: 'breeze',
  power: 100,
  soft: 60,
  from: 60,
  seconds: 4,
  shell: 'card',
  cards: 260,
  rows: 12,
  aspect: '3:4',
  long: 1200,
});

/** 每個數字的範圍：滑桿與讀檔都用這一份 */
export const RANGE = {
  count: [1000, 30000],
  smooth: [0, 100],
  depth: [0, 150],
  loft: [-100, 200],
  length: [8, 200],
  seed: [1, 999],
  children: [1, 8],
  spread: [0, 300],
  clump: [0, 100],
  frizz: [0, 200],
  wave: [0, 200],
  curl: [0, 100],
  stray: [0, 200],
  keep: [15, 100],
  ragged: [0, 100],
  source: [0, 100],
  saturation: [0, 200],
  vary: [0, 100],
  rootDark: [0, 100],
  width: [3, 30],
  taper: [0, 100],
  gloss: [0, 100],
  shine: [0, 250],
  shadow: [0, 100],
  deep: [0, 100],
  sun: [-180, 180],
  sunHeight: [-20, 90],
  sunPower: [20, 250],
  ambient: [10, 150],
  power: [20, 200],
  soft: [0, 100],
  from: [-180, 180],
  seconds: [1, 10],
  cards: [40, 420],
  rows: [5, 24],
  long: [400, 4096],
} as const satisfies Partial<Record<keyof HairDoc, readonly [number, number]>>;
export type NumberKey = keyof typeof RANGE;

export function normalize(raw: unknown): HairDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const f = asRecord(r.file);
  const numbers = Object.fromEntries(
    (Object.keys(RANGE) as NumberKey[]).map((k) => {
      const [min, max] = RANGE[k];
      return [k, asNumber(r[k], d[k], min, max)];
    }),
  ) as Record<NumberKey, number>;
  for (const k of ['count', 'seed', 'children', 'cards', 'rows', 'long'] as const)
    numbers[k] = Math.round(numbers[k]);
  return {
    ...d,
    ...numbers,
    title: asText(r.title, '', 40),
    file:
      typeof f.id === 'string' && f.id
        ? { id: f.id.slice(0, 80), name: asText(f.name, '', 120) }
        : null,
    sample: asOneOf(r.sample, SAMPLES.map((s) => s.id) as [string, ...string[]], d.sample),
    roles: asArray(r.roles)
      .slice(0, 400)
      .map((v) => asOneOf(v, ROLES, 'skip')),
    up: asOneOf(r.up, UPS, d.up),
    kind: asOneOf(r.kind, KINDS, d.kind),
    front: asOneOf(r.front, FRONTS, d.front),
    parting: asOneOf(r.parting, PARTS, d.parting),
    root: asHex(r.root, d.root),
    mid: asHex(r.mid, d.mid),
    tip: asHex(r.tip, d.tip),
    toon: asBool(r.toon, d.toon),
    sunColor: asHex(r.sunColor, d.sunColor),
    head: asOneOf(r.head, HEADS, d.head),
    headColor: asHex(r.headColor, d.headColor),
    back: asOneOf(r.back, BACKS, d.back),
    backColor: asHex(r.backColor, d.backColor),
    motion: asOneOf(r.motion, MOTIONS, d.motion),
    shell: asOneOf(r.shell, SHELLS, d.shell),
    aspect: asOneOf(r.aspect, ASPECTS, d.aspect),
  };
}
export const tool = createDocTool<HairDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const fileIds = (d: HairDoc): string[] => (d.file ? [d.file.id] : []);

export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number) as [number, number];
  return w / h;
};
export function frameSize(d: Pick<HairDoc, 'aspect' | 'long'>): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const short = Math.round(d.long * Math.min(a, 1 / a));
  return a >= 1 ? { width: d.long, height: short } : { width: short, height: d.long };
}

/* ---------- 給計算與畫面的 ---------- */

export const growOptions = (d: HairDoc): GrowOptions => ({
  kind: d.kind,
  count: d.count,
  points: POINTS,
  front: d.front,
  parting: d.parting,
  smooth: d.smooth / 100,
  depth: d.depth / 100,
  loft: d.loft / 100,
  length: d.length / 100,
  seed: d.seed,
});
export const styleOf = (d: HairDoc): Style => ({
  children: d.children,
  spread: d.spread / 100,
  clump: d.clump / 100,
  frizz: d.frizz / 100,
  wave: d.wave / 100,
  curl: d.curl / 100,
  stray: d.stray / 100,
  keep: d.keep / 100,
  ragged: d.ragged / 100,
});
export const motionOf = (d: HairDoc) => ({
  id: d.motion,
  power: d.power / 100,
  soft: d.soft / 100,
  from: d.from,
  seconds: d.seconds,
});
export const paintOf = (d: HairDoc, density = 1): Paint => ({
  source: d.source / 100,
  root: d.root,
  mid: d.mid,
  tip: d.tip,
  saturation: d.saturation / 100,
  vary: d.vary / 100,
  gloss: d.gloss / 100,
  shine: d.shine / 100,
  shadow: d.shadow / 100,
  deep: d.deep / 100,
  rootDark: d.rootDark / 100,
  toon: d.toon,
  /* 少畫幾根時每根粗一點，看起來才一樣密 */
  width: d.width / Math.sqrt(density),
  taper: d.taper / 100,
  density,
  sun: d.sun,
  sunHeight: d.sunHeight,
  sunPower: d.sunPower / 100,
  ambient: d.ambient / 100,
  sunColor: d.sunColor,
  head: d.head === 'show',
  headColor: d.headColor,
  headMask: d.head === 'mask',
  back: d.back,
  backColor: d.backColor,
});
