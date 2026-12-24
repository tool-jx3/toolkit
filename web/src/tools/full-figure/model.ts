import * as P from '@/core/flat/parts';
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
import { createRandom, type Random } from '@/core/timeline/random';
import type { Person, Wear } from './art';
import { BODIES } from './body';
import { BOTTOMS } from './bottoms';
import { BELTS, GLOVES, HAIR_LENGTHS, PACKS } from './extras';
import { fits } from './fits';
import { ITEMS } from './items';
import type { Colors } from './kit';
import { OUTERS } from './outers';
import { ARMS, LEGS, PALMS } from './pose';
import {
  EXPRESSION_IDS,
  type ExpressionId,
  HEAD_COLORS,
  HEADS,
  OUTFITS,
  SAMPLES,
  WARDROBES,
  WEAR_COLORS,
} from './presets';
import { SHOES, SOCKS } from './shoes';
import { TOPS } from './tops';

export const TOOL_ID = 'full-figure';
export const MAX_KEPT = 24;

export interface Character extends Person {
  name: string;
}
export interface Style {
  /** 背景透明；不透明時用 back */
  clear: boolean;
  back: string;
  /** 白邊（px，人的座標）與顏色 */
  edge: number;
  edgeColor: string;
  /** 腳下的影子 */
  shadow: boolean;
  /** 放大（%）與位置 */
  zoom: number;
  x: number;
  y: number;
  mirror: boolean;
}
export const LOCKS = [
  'body',
  'face',
  'hair',
  'clothes',
  'gear',
  'pose',
  'headColors',
  'wearColors',
] as const;
export type LockId = (typeof LOCKS)[number];
export interface FigureDoc {
  now: Character;
  style: Style;
  locks: LockId[];
  kept: Character[];
  /** 差分要存哪幾種表情 */
  faces: ExpressionId[];
}

export const makeLook = (over: Partial<P.Look> = {}): P.Look => ({
  face: 'round',
  ear: 'none',
  lash: 'soft',
  eyeL: 'open',
  eyeR: 'open',
  pupil: 'oval',
  brow: 'soft',
  mouth: 'smile',
  marks: [],
  bangs: 'full',
  side: 'short',
  backHair: 'bob',
  top: 'none',
  streak: false,
  hat: 'none',
  horn: 'none',
  gear: 'none',
  wear: 'none',
  clothes: 'tee',
  neck: 'none',
  earring: 'none',
  behind: 'none',
  ...over,
});
export const makeWear = (over: Partial<Wear> = {}): Wear => ({
  body: 'woman',
  armL: 'relax',
  armR: 'relax',
  palmL: 'auto',
  palmR: 'auto',
  legs: 'stand',
  top: 'tee',
  tucked: false,
  outer: 'none',
  bottom: 'jeans',
  belt: 'none',
  socks: 'none',
  shoes: 'sneakers',
  gloves: 'none',
  pack: 'none',
  hairLength: 'none',
  itemL: 'none',
  itemR: 'none',
  ...over,
});
export const colorsOf = (head: string, clothes: string): Colors =>
  ({
    ...(HEADS.find((p) => p.id === head) ?? HEADS[0]!).colors,
    ...(WARDROBES.find((p) => p.id === clothes) ?? WARDROBES[0]!).colors,
    /* 頭像才用得到的三個 */
    back: '#dfe5ee',
    ring: '#dfe5ee',
    edge: '#fffbf8',
  }) as Colors;

/* ---------- 隨機 ---------- */
const maybe = <T extends string>(r: Random, list: readonly T[], chance: number): T =>
  r.next() < chance ? r.pick(list.slice(1)) : list[0]!;

/** 手上的東西配哪些姿勢才自然 */
const HOLDING = ['hold', 'carry', 'relax', 'raise'] as const;
const EMPTY = [
  'relax',
  'relax',
  'down',
  'hip',
  'hip',
  'pocket',
  'behind',
  'raise',
  'chest',
  'chin',
  'out',
  'cross',
] as const;
export const FACE_KEYS = [
  'face',
  'ear',
  'lash',
  'eyeL',
  'eyeR',
  'pupil',
  'brow',
  'mouth',
  'marks',
] as const;
export const HAIR_KEYS = ['bangs', 'side', 'backHair', 'top', 'streak'] as const;
export const HEADGEAR_KEYS = ['hat', 'horn', 'gear', 'wear', 'neck', 'earring', 'behind'] as const;
export const CLOTHES_KEYS = [
  'top',
  'tucked',
  'outer',
  'bottom',
  'belt',
  'socks',
  'shoes',
  'gloves',
] as const;
export const POSE_KEYS = ['armL', 'armR', 'palmL', 'palmR', 'legs', 'itemL', 'itemR'] as const;

export function rollCharacter(
  seed: string | number,
  keep?: { now: Character; locks: readonly LockId[] },
): Character {
  const r = createRandom(`figure-${seed}`);
  const outfit = r.pick(OUTFITS);
  const mood = r.next();
  const eyes: P.EyeId =
    mood < 0.68
      ? 'open'
      : mood < 0.82
        ? 'half'
        : mood < 0.9
          ? 'glare'
          : mood < 0.96
            ? 'happy'
            : 'wide';
  const long = r.next() < 0.4;
  const hat = maybe(r, P.HATS, 0.24);
  const covered = hat !== 'none';
  const look: P.Look = {
    face: r.pick(P.FACES),
    ear: r.next() < 0.16 ? r.pick(['elf', 'elf', 'droop', 'fin'] as const) : 'none',
    lash: r.pick(P.LASHES),
    eyeL: eyes,
    eyeR: eyes,
    pupil: r.next() < 0.78 ? 'oval' : r.pick(P.PUPILS.slice(1, -1)),
    brow: eyes === 'glare' ? 'angry' : r.pick(P.BROWS.slice(1)),
    mouth: r.pick([
      'smile',
      'smile',
      'open',
      'small',
      'flat',
      'smirk',
      'grin',
      'cat',
      'fang',
      'laugh',
      'pout',
    ] as const),
    marks: P.MARKS.filter((m) => r.next() < (m === 'blush' ? 0.3 : 0.025)),
    bangs: r.pick(P.BANGS.slice(0, -1)),
    side: r.next() < 0.2 ? 'none' : r.pick(P.SIDES.slice(1)),
    backHair: long ? 'none' : r.pick(P.BACKS.slice(1)),
    top: covered ? 'none' : maybe(r, P.TOPS, 0.2),
    streak: r.next() < 0.2,
    hat,
    horn: covered ? 'none' : maybe(r, P.HORNS, 0.2),
    gear: covered ? 'none' : maybe(r, P.GEARS, 0.26),
    wear: maybe(r, P.FACEWEAR, 0.14),
    clothes: 'tee',
    neck: maybe(r, P.NECKS, 0.24),
    earring: maybe(r, P.EARRINGS, 0.18),
    behind: maybe(r, P.BEHINDS, 0.1),
  };
  const itemR = maybe(r, ITEMS, 0.6);
  const itemL = maybe(r, ITEMS, itemR === 'none' ? 0.2 : 0.12);
  let armL = itemL === 'none' ? r.pick(EMPTY) : r.pick(HOLDING);
  let armR = itemR === 'none' ? r.pick(EMPTY) : r.pick(HOLDING);
  /* 抱胸要兩隻手一起 */
  if (armL === 'cross' || armR === 'cross') {
    const both = itemL === 'none' && itemR === 'none';
    if (both) armL = armR = 'cross';
    else if (armL === 'cross') armL = 'relax';
    else armR = 'relax';
  }
  const wear: Wear = {
    ...makeWear(),
    ...outfit.wear,
    body: r.pick(BODIES),
    armL,
    armR,
    legs: r.pick(LEGS),
    pack: maybe(r, PACKS, 0.14),
    hairLength: long ? r.pick(HAIR_LENGTHS.slice(1)) : 'none',
    itemL,
    itemR,
  };
  const colors = colorsOf(r.pick(HEADS).id, r.pick(outfit.palettes));
  const turn = r.int(-30, 30);
  if (!keep) return { name: '', look, wear: fits(wear), colors, turn, eyeSize: 100 };
  const { now, locks } = keep;
  const held = (k: LockId): boolean => locks.includes(k);
  const pickFrom = <T extends object>(from: T, keys: readonly (keyof T)[]): Partial<T> =>
    Object.fromEntries(keys.map((k) => [k, from[k]])) as Partial<T>;
  return {
    name: SAMPLES.some((s) => s.name === now.name) ? '' : now.name,
    look: {
      ...look,
      ...(held('face') ? pickFrom(now.look, FACE_KEYS) : {}),
      ...(held('hair') ? pickFrom(now.look, HAIR_KEYS) : {}),
      ...(held('gear') ? pickFrom(now.look, HEADGEAR_KEYS) : {}),
    },
    wear: fits({
      ...wear,
      ...(held('body') ? { body: now.wear.body } : {}),
      ...(held('hair') ? { hairLength: now.wear.hairLength } : {}),
      ...(held('clothes') ? pickFrom(now.wear, CLOTHES_KEYS) : {}),
      ...(held('gear') ? { pack: now.wear.pack } : {}),
      ...(held('pose') ? pickFrom(now.wear, POSE_KEYS) : {}),
    }),
    colors: {
      ...colors,
      ...(held('headColors') ? pickFrom(now.colors, HEAD_COLORS) : {}),
      ...(held('wearColors') ? pickFrom(now.colors, WEAR_COLORS) : {}),
    },
    turn: held('pose') ? now.turn : turn,
    eyeSize: now.eyeSize,
  };
}

/* ---------- 範例與讀回 ---------- */
export function sampleCharacter(index: number): Character {
  const s = SAMPLES[index] ?? SAMPLES[0]!;
  const o = OUTFITS.find((x) => x.id === s.outfit)!;
  return {
    name: s.name,
    look: makeLook(s.look),
    wear: fits(makeWear({ ...o.wear, ...s.wear })),
    colors: { ...colorsOf(s.head, s.clothes), ...s.colors },
    turn: s.turn ?? 0,
    eyeSize: 100,
  };
}
export const makeStyle = (over: Partial<Style> = {}): Style => ({
  clear: true,
  back: '#dfe5ee',
  edge: 0,
  edgeColor: '#fffdfb',
  shadow: false,
  zoom: 100,
  x: 0,
  y: 0,
  mirror: false,
  ...over,
});
export const initialDoc = (): FigureDoc => ({
  now: sampleCharacter(0),
  style: makeStyle(),
  locks: [],
  kept: [],
  faces: ['own', 'laugh', 'angry', 'sad', 'surprised', 'shy'],
});

const from = <T extends Record<string, unknown>>(
  raw: unknown,
  base: T,
  lists: { [K in keyof T]?: readonly unknown[] },
): T => {
  const o = asRecord(raw);
  return Object.fromEntries(
    Object.entries(base).map(([k, v]) => {
      const list = lists[k as keyof T];
      if (typeof v === 'boolean') return [k, asBool(o[k], v)];
      return [k, list ? asOneOf(o[k], list as readonly string[], v as string) : v];
    }),
  ) as T;
};
function asCharacter(raw: unknown): Character {
  const a = asRecord(raw);
  const base = sampleCharacter(0);
  const l = asRecord(a.look);
  const c = asRecord(a.colors);
  const look = from(l, makeLook() as P.Look & Record<string, unknown>, {
    face: P.FACES,
    ear: P.EARS,
    lash: P.LASHES,
    eyeL: P.EYES,
    eyeR: P.EYES,
    pupil: P.PUPILS,
    brow: P.BROWS,
    mouth: P.MOUTHS,
    bangs: P.BANGS,
    side: P.SIDES,
    backHair: P.BACKS,
    top: P.TOPS,
    hat: P.HATS,
    horn: P.HORNS,
    gear: P.GEARS,
    wear: P.FACEWEAR,
    neck: P.NECKS,
    earring: P.EARRINGS,
    behind: P.BEHINDS,
  });
  const wear = from(a.wear, makeWear() as Wear & Record<string, unknown>, {
    body: BODIES,
    armL: ARMS,
    armR: ARMS,
    palmL: ['auto', ...PALMS],
    palmR: ['auto', ...PALMS],
    legs: LEGS,
    top: TOPS,
    outer: OUTERS,
    bottom: BOTTOMS,
    belt: BELTS,
    socks: SOCKS,
    shoes: SHOES,
    gloves: GLOVES,
    pack: PACKS,
    hairLength: HAIR_LENGTHS,
    itemL: ITEMS,
    itemR: ITEMS,
  });
  return {
    name: asText(a.name, '', 40),
    look: { ...look, marks: P.MARKS.filter((m) => asArray(l.marks).includes(m)) },
    wear: fits(wear),
    colors: Object.fromEntries(
      Object.entries(base.colors).map(([k, v]) => [k, asHex(c[k], v)]),
    ) as Colors,
    turn: asInt(a.turn, 0, -100, 100),
    eyeSize: asInt(a.eyeSize, 100, 70, 130),
  };
}
export function normalize(raw: unknown): FigureDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.style);
  const faces = asArray(d.faces);
  return {
    now: d.now === undefined ? f.now : asCharacter(d.now),
    style: {
      clear: asBool(s.clear, f.style.clear),
      back: asHex(s.back, f.style.back),
      edge: asInt(s.edge, 0, 0, 60),
      edgeColor: asHex(s.edgeColor, f.style.edgeColor),
      shadow: asBool(s.shadow, false),
      zoom: asInt(s.zoom, 100, 50, 200),
      x: asInt(s.x, 0, -600, 600),
      y: asInt(s.y, 0, -600, 600),
      mirror: asBool(s.mirror, false),
    },
    locks: LOCKS.filter((k) => asArray(d.locks).includes(k)),
    kept: asArray(d.kept).slice(0, MAX_KEPT).map(asCharacter),
    faces: d.faces === undefined ? f.faces : EXPRESSION_IDS.filter((k) => faces.includes(k)),
  };
}
export const tool = createDocTool<FigureDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
