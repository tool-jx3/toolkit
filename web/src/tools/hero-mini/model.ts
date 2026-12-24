/** 文件：人物、顏色、底座、尺寸、畫面、留下來的棋子 */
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
import { BASES, type BaseShape, GROUNDS, type Ground } from './base';
import type { Hero, MiniSpec } from './figure';
import { EMBLEMS, ITEMS } from './gear';
import { BEARDS, HAIRS } from './head';
import { POSES } from './poses';
import { COLORS, type Colors, SAMPLES } from './presets';
import { BUILDS, RACES } from './races';
import { BACKS, BELTS, BOTTOMS, GLOVES, HATS, SHOES, SHOULDERS, TOPS } from './wear';

export const TOOL_ID = 'hero-mini';
export interface Piece {
  name: string;
  hero: Hero;
  colors: Colors;
  /** 頭髮、石頭的排法 */
  seed: number;
}
export interface BaseDoc {
  shape: BaseShape;
  ground: Ground;
  /** mm */
  size: number;
  magnet: number;
  depth: number;
  /** 把名字刻在底座前面 */
  engrave: boolean;
}
export const FINISHES = ['paint', 'resin', 'bronze'] as const;
export type Finish = (typeof FINISHES)[number];
export const ASPECTS = ['3:4', '1:1', '4:3', '9:16'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const FINE = ['draft', 'normal', 'fine'] as const;
export type Fine = (typeof FINE)[number];
/** 32 mm 的人用幾 mm 的格子；放大時照比例 */
export const CELL: Record<Fine, number> = { draft: 0.18, normal: 0.12, fine: 0.085 };
export interface MiniDoc {
  now: Piece;
  base: BaseDoc;
  /** 172 公分的人站直是幾 mm */
  human: number;
  fine: Fine;
  finish: Finish;
  aspect: Aspect;
  backdrop: boolean;
  back: string;
  /** 光從哪個方向（度） */
  sun: number;
  seconds: number;
  kept: Piece[];
}
export const MAX_KEPT = 24;
export const samplePiece = (i: number): Piece => {
  const s = SAMPLES[i] ?? (SAMPLES[0] as (typeof SAMPLES)[number]);
  return { name: s.name, hero: { ...s.hero }, colors: { ...s.colors }, seed: i + 1 };
};
export const initialDoc = (): MiniDoc => ({
  now: samplePiece(0),
  base: { shape: 'round', ground: 'slab', size: 28, magnet: 0, depth: 2, engrave: false },
  human: 32,
  fine: 'normal',
  finish: 'paint',
  aspect: '3:4',
  backdrop: false,
  back: '#d8dde4',
  sun: -35,
  seconds: 5,
  kept: [],
});

function normalPiece(raw: unknown, f: Piece): Piece {
  const d = asRecord(raw);
  const h = asRecord(d.hero);
  const c = asRecord(d.colors);
  const hero: Hero = {
    race: asOneOf(h.race, RACES, f.hero.race),
    form: asOneOf(h.form, ['m', 'f'] as const, f.hero.form),
    build: asOneOf(h.build, BUILDS, f.hero.build),
    pose: POSES.some((p) => p.id === h.pose) ? (h.pose as string) : f.hero.pose,
    hair: asOneOf(h.hair, HAIRS, f.hero.hair),
    beard: asOneOf(h.beard, BEARDS, f.hero.beard),
    hat: asOneOf(h.hat, HATS, f.hero.hat),
    top: asOneOf(h.top, TOPS, f.hero.top),
    bottom: asOneOf(h.bottom, BOTTOMS, f.hero.bottom),
    shoes: asOneOf(h.shoes, SHOES, f.hero.shoes),
    gloves: asOneOf(h.gloves, GLOVES, f.hero.gloves),
    shoulders: asOneOf(h.shoulders, SHOULDERS, f.hero.shoulders),
    belt: asOneOf(h.belt, BELTS, f.hero.belt),
    back: asOneOf(h.back, BACKS, f.hero.back),
    right: asOneOf(h.right, ITEMS, f.hero.right),
    left: asOneOf(h.left, ITEMS, f.hero.left),
    emblem: asOneOf(h.emblem, EMBLEMS, f.hero.emblem),
  };
  if (hero.form === 'f' && hero.top === 'bare') hero.top = 'wrap';
  return {
    name: asText(d.name, f.name, 24),
    hero,
    colors: Object.fromEntries(COLORS.map((k) => [k, asHex(c[k], f.colors[k])])) as Colors,
    seed: asInt(d.seed, 1, 0, 1e9),
  };
}
export function normalize(raw: unknown): MiniDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const b = asRecord(d.base);
  return {
    now: normalPiece(d.now, f.now),
    base: {
      shape: asOneOf(b.shape, BASES, f.base.shape),
      ground: asOneOf(b.ground, GROUNDS, f.base.ground),
      size: asNumber(b.size, f.base.size, 15, 120),
      magnet: asNumber(b.magnet, f.base.magnet, 0, 12),
      depth: asNumber(b.depth, f.base.depth, 0.5, 5),
      engrave: asBool(b.engrave, f.base.engrave),
    },
    human: asNumber(d.human, f.human, 20, 120),
    fine: asOneOf(d.fine, FINE, f.fine),
    finish: asOneOf(d.finish, FINISHES, f.finish),
    aspect: asOneOf(d.aspect, ASPECTS, f.aspect),
    backdrop: asBool(d.backdrop, f.backdrop),
    back: asHex(d.back, f.back),
    sun: asNumber(d.sun, f.sun, -180, 180),
    seconds: asNumber(d.seconds, f.seconds, 2, 12),
    kept: asArray(d.kept)
      .slice(0, MAX_KEPT)
      .map((v) => normalPiece(v, f.now)),
  };
}
export const tool = createDocTool<MiniDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 做模型要的東西（顏色不影響形狀） */
export const specOf = (d: Pick<MiniDoc, 'base' | 'human'>, p: Piece): MiniSpec => ({
  hero: p.hero,
  base: {
    shape: d.base.shape,
    ground: d.base.ground,
    size: d.base.size,
    magnet: d.base.magnet,
    depth: d.base.depth,
    seed: p.seed,
  },
  human: d.human,
});
