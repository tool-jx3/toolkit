/** 一個角色的全部設定：身體、臉、頭髮、衣服、配件、顏色。滑桿的範圍也在這裡，介面與讀檔共用。 */
import { asArray, asBool, asHex, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import { plainSizes, type Sizes, sizesOf } from './anime/sizes';
import type { Figure, FigureKey } from './body';
import {
  BROW_KINDS,
  type Expression,
  EYE_SHAPES,
  type Face,
  LASHES,
  MARKS,
  type MarkKind,
  MOUTHS,
  NEUTRAL,
  NOSES,
  plainFace,
} from './face';
import {
  BEAST_EARS,
  EARRINGS,
  FACEWEAR,
  GLASSES,
  HALOS,
  HATS,
  HORNS,
  PINS,
  TAILS_GEAR,
  TRINKETS,
  WINGS,
} from './gear';
import type { Lock, LockEdit, V3 } from './hair';
import { EARS, type EarKind, type HeadShape, plainHead } from './head';
import { KITS } from './kit';
import type { HairOrder } from './pieces/hair';
import { PIN_AT, type Pin, type WearOrder } from './pieces/wear';
import { plainReal, type RealSizes, realOf } from './real/sizes';
import {
  DYES,
  type Dye,
  MAX_TIES,
  MAX_TRINKETS,
  plainDye,
  plainTie,
  TIE_KINDS,
  TIE_LIMITS,
  type Tie,
  type Trinket,
} from './salon';
import {
  AHOGES,
  BACKS_HAIR,
  BEARDS,
  FRONTS,
  type HairStyle,
  plainHair,
  SIDES_HAIR,
  TAILS,
} from './strands';
import { IRISES, type IrisKind, PATTERNS, type PatternKind } from './textures';
import { GLEAMS, type Gleam } from './toon';
import { plainVroid, type VroidBody, vroidOf } from './vroid/sizes';
import {
  BOTTOMS,
  COLLARS,
  FRONTS_CLOTH,
  GLOVES,
  HEMS,
  NECKS,
  OUTERS,
  type Outfit,
  plainOutfit,
  SHOES,
  SLEEVES,
  SOCKS,
  TIES,
  WAISTS,
} from './wear';

export const CLOTH_SLOTS = [
  'top',
  'bottom',
  'outer',
  'socks',
  'shoes',
  'gloves',
  'tie',
  'waist',
  'kit',
] as const;
export type ClothSlot = (typeof CLOTH_SLOTS)[number];
/** 一件衣服的布：三個顏色、印花 */
export interface Fabric {
  main: string;
  sub: string;
  trim: string;
  pattern: PatternKind;
  ink: string;
}
export const GEAR_KINDS = {
  hat: HATS,
  pin: PINS,
  glasses: GLASSES,
  mask: FACEWEAR,
  ears: BEAST_EARS,
  horns: HORNS,
  halo: HALOS,
  earring: EARRINGS,
  wings: WINGS,
  tail: TAILS_GEAR,
} as const;
export type GearSlot = keyof typeof GEAR_KINDS;
export const GEAR_SLOTS = Object.keys(GEAR_KINDS) as GearSlot[];
export interface Gear {
  kind: string;
  a: string;
  b: string;
  /** 百分比 */
  size: number;
}
export interface Hues {
  skin: string;
  eyeTop: string;
  eyeLow: string;
  /** 另一隻眼睛（異色瞳）；'' ＝一樣 */
  oddTop: string;
  oddLow: string;
  /** 鬍子；空的＝和頭髮一樣 */
  beard: string;
  white: string;
  lash: string;
  lip: string;
  blush: string;
  /** 臉上的彩繪 */
  paint: string;
  hair: string;
  tip: string;
  /** 漸層從哪裡開始 */
  fade: number;
  brow: string;
  band: string;
  /** 打底的衣服 */
  suit: string;
  metal: string;
}
/** 寫實人體的眉毛、睫毛（素材包裡的編號） */
export const REAL_BROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => `brow${i}`);
export const REAL_LASHES = ['none', 'lash1', 'lash2'] as const;
export interface RealBody {
  sizes: RealSizes;
  brow: string;
  lash: string;
}
/** 不用內建的身體：動漫人體（模型檔在使用者的瀏覽器裡，這裡只記尺寸）、寫實人體、VRoid 素體 */
export interface LoadedBody {
  on: boolean;
  kind: 'anime' | 'real' | 'vroid';
  real: RealBody;
  vroid: VroidBody;
  sizes: Sizes;
  /** 皮膚、眼睛用模型原本的顏色 */
  ownSkin: boolean;
  ownEyes: boolean;
}
export const plainLoaded = (): LoadedBody => ({
  on: false,
  kind: 'anime',
  real: { sizes: plainReal(), brow: 'brow1', lash: 'lash1' },
  vroid: plainVroid(),
  sizes: plainSizes(),
  ownSkin: true,
  ownEyes: false,
});
/** 載入的髮型檔（檔案在使用者的瀏覽器裡，這裡只記用哪一個、怎麼調） */
export interface OwnHair extends HairOrder {
  file: string;
  name: string;
  parts: string[];
  /** 換成「髮色」那個顏色 */
  dye: boolean;
  /** 內建的頭髮也留著 */
  both: boolean;
}
/** 載入的服裝檔 */
export interface OwnWear extends WearOrder {
  name: string;
  /** 換成這個顏色；'' ＝檔案原本的 */
  dye: string;
  /** 穿上時脫掉內建的哪幾件 */
  off: ClothSlot[];
}
/** 頭髮的光圈 */
export const SHINES = ['soft', 'cut'] as const;
export type ShineKind = (typeof SHINES)[number];
export const MAX_OWN = 6;
export const plainPin = (): Pin => ({ at: 'chest', size: 30, x: 0, y: 0, z: 0, turn: 0 });
export interface Avatar {
  name: string;
  loaded: LoadedBody;
  own: { hair: OwnHair | null; wear: OwnWear[] };
  body: Figure;
  head: HeadShape;
  ear: EarKind;
  face: Face;
  iris: IrisKind;
  /** 眼睛裡的亮點 */
  gleam: Gleam;
  /** 頭髮的光圈：柔柔的、一塊一塊的；多亮（%） */
  shine: { kind: ShineKind; power: number };
  hair: HairStyle;
  /** 自己改過的髮束 */
  edits: Record<string, LockEdit>;
  /** 自己加的髮束 */
  extra: Lock[];
  /** 自己綁的 */
  ties: Tie[];
  /** 整頭的染法 */
  dye: Dye;
  /** 別在頭髮上的髮飾 */
  trinkets: Trinket[];
  outfit: Outfit;
  cloth: Record<ClothSlot, Fabric>;
  gear: Record<GearSlot, Gear>;
  hue: Hues;
}

export const plainBody = (): Figure => ({
  height: 162,
  head: 112,
  shoulder: 80,
  chest: 92,
  waist: 92,
  hip: 96,
  arm: 98,
  leg: 104,
  limb: 88,
  hand: 90,
  bust: 35,
  frame: 0,
});
const fabric = (main: string, sub: string, trim: string, ink = '#ffffff'): Fabric => ({
  main,
  sub,
  trim,
  pattern: 'plain',
  ink,
});
const gear = (a: string, b: string): Gear => ({ kind: 'none', a, b, size: 100 });
export const plainAvatar = (): Avatar => ({
  name: '',
  loaded: plainLoaded(),
  own: { hair: null, wear: [] },
  body: plainBody(),
  head: plainHead(),
  ear: 'human',
  face: plainFace(),
  iris: 'clear',
  gleam: 'dot',
  shine: { kind: 'soft', power: 50 },
  hair: plainHair(),
  edits: {},
  extra: [],
  ties: [],
  dye: plainDye(),
  trinkets: [],
  outfit: plainOutfit(),
  cloth: {
    top: fabric('#fbfaf7', '#33466f', '#ffffff', '#c7d2e4'),
    bottom: fabric('#33466f', '#2a3a5e', '#ffffff', '#51659a'),
    outer: fabric('#38436a', '#2c3555', '#e8dfc8', '#51659a'),
    socks: fabric('#2e3140', '#2e3140', '#ffffff', '#5a6078'),
    shoes: fabric('#5a3b30', '#3b2a26', '#f4efe6'),
    gloves: fabric('#f6f3ee', '#e2dccf', '#ffffff'),
    tie: fabric('#b9343f', '#b9343f', '#ffffff'),
    waist: fabric('#6b4634', '#f2ead9', '#ffffff'),
    kit: fabric('#30333d', '#4a4e5b', '#f0a03c'),
  },
  gear: {
    hat: gear('#2f3a5f', '#e9e2cf'),
    pin: gear('#c8404c', '#f3d9a4'),
    glasses: gear('#3a3440', '#7aa7c7'),
    mask: gear('#f7f5f2', '#c8404c'),
    ears: gear('#8a6a5a', '#f2b8b0'),
    horns: gear('#5b4a55', '#5b4a55'),
    halo: gear('#ffe08a', '#ffffff'),
    earring: gear('#e2b64f', '#ffffff'),
    wings: gear('#fbfaf6', '#c9cfe0'),
    tail: gear('#8a6a5a', '#fbf3ea'),
  },
  hue: {
    skin: '#fde3d3',
    eyeTop: '#3f78c9',
    eyeLow: '#8fd6f2',
    oddTop: '',
    oddLow: '',
    beard: '',
    white: '#fffdfb',
    lash: '#33262e',
    lip: '#e58a8c',
    blush: '#ff8f86',
    paint: '#d8304a',
    hair: '#8a6a5a',
    tip: '#8a6a5a',
    fade: 55,
    brow: '#6b4a45',
    band: '#c03a4a',
    suit: '#eceef3',
    metal: '#dcb45c',
  },
});

/* ---------- 滑桿的範圍 ---------- */
type Range = readonly [min: number, max: number];
export const BODY_LIMITS: Record<FigureKey, Range> = {
  height: [90, 210],
  head: [90, 220],
  shoulder: [66, 130],
  chest: [75, 130],
  waist: [70, 135],
  hip: [75, 130],
  arm: [80, 120],
  leg: [70, 125],
  limb: [70, 135],
  hand: [75, 130],
  bust: [0, 100],
  frame: [0, 100],
};
export const HEAD_LIMIT: Range = [-100, 100];
export const FACE_LIMITS = {
  eyeSize: [60, 140],
  eyeWidth: [70, 130],
  eyeHeight: [50, 135],
  eyeGap: [-100, 100],
  eyeY: [-100, 100],
  eyeTilt: [-100, 100],
  iris: [50, 140],
  lashSize: [0, 200],
  browSize: [40, 180],
  browY: [-100, 100],
  browTilt: [-100, 100],
  mouthSize: [50, 170],
  mouthY: [-100, 100],
  lips: [0, 100],
  blush: [0, 100],
  shadow: [0, 100],
} as const satisfies Partial<Record<keyof Face, Range>>;
/** 載入的檔案能調多少 */
export const OWN_LIMITS = {
  size: [60, 160],
  move: [-10, 10],
  fit: [70, 150],
  pin: [3, 200],
  place: [-60, 60],
} as const satisfies Record<string, Range>;
export const HAIR_LIMITS = {
  frontLength: [50, 160],
  sideLength: [30, 200],
  backLength: [30, 200],
  tailLength: [40, 200],
  beardLength: [40, 220],
  volume: [60, 170],
  lock: [50, 180],
  wave: [0, 100],
  messy: [0, 100],
  part: [-100, 100],
} as const satisfies Partial<Record<keyof HairStyle, Range>>;
export const EXPRESSION_LIMITS = {
  openL: [0, 1.35],
  openR: [0, 1.35],
  joy: [0, 1],
  browY: [-1, 1],
  browTilt: [-1, 1],
  browBend: [-1, 1],
  browOdd: [-1, 1],
  gazeX: [-1, 1],
  gazeY: [-1, 1],
  pupil: [0.3, 1.4],
  open: [0, 1],
  width: [0.4, 1.7],
  smile: [-1, 1],
  round: [0, 1],
  teeth: [0, 1],
  tongue: [0, 1],
  skew: [-1, 1],
  blush: [0, 1],
  gloom: [0, 1],
  tears: [0, 1],
  sweat: [0, 1],
  anger: [0, 1],
} as const satisfies Partial<Record<keyof Expression, Range>>;

/* ---------- 讀檔：缺的補預設、超過的拉回來 ---------- */
type Rec = Record<string, unknown>;
const numbers = <T extends object>(
  raw: unknown,
  base: T,
  limits: Partial<Record<keyof T, Range>>,
): Partial<T> => {
  const r = asRecord(raw);
  return Object.fromEntries(
    Object.entries(limits).map(([k, v]) => [
      k,
      asNumber(r[k], (base as Rec)[k] as number, ...(v as [number, number])),
    ]),
  ) as Partial<T>;
};
const v3 = (raw: unknown, max: number): V3 => {
  const a = asArray(raw);
  return [0, 1, 2].map((i) => asNumber(a[i], 0, -max, max)) as V3;
};
const hexOr = (raw: unknown, base: string): string => (raw === '' ? '' : asHex(raw, base));
const editOf = (raw: unknown): LockEdit => {
  const r = asRecord(raw);
  const out: LockEdit = {};
  const move = asArray(r.move);
  if (move.length) out.move = [0, 1, 2, 3, 4].map((i) => v3(move[i], 60));
  if (r.cut !== undefined) out.cut = asNumber(r.cut, 1, 0.05, 2.5);
  if (r.width !== undefined) out.width = asNumber(r.width, 1, 0.2, 3);
  if (typeof r.color === 'string') out.color = asHex(r.color, '#ffffff');
  if (r.gone === true) out.gone = true;
  if (r.blunt === true) out.blunt = true;
  return out;
};
export const MAX_EXTRA = 80;
const lockOf = (raw: unknown, i: number): Lock | null => {
  const r = asRecord(raw);
  const path = asArray(r.path)
    .slice(0, 24)
    .map((v) => v3(v, 160));
  if (path.length < 3) return null;
  return {
    id: `my${i}`,
    path,
    width: asNumber(r.width, 3, 0.4, 14),
    thick: asNumber(r.thick, 1.2, 0.2, 5),
    tip: asNumber(r.tip, 0.8, 0, 1),
    root: asNumber(r.root, 0.5, 0, 1),
    belly: asNumber(r.belly, 0.4, 0.05, 0.95),
    ...(typeof r.color === 'string' ? { color: asHex(r.color, '#ffffff') } : {}),
  };
};
const lockId = (k: unknown): k is string => typeof k === 'string' && /^[\w:-]{1,24}$/.test(k);
const tieOf = (raw: unknown, i: number): Tie | [] => {
  const r = asRecord(raw);
  const locks = [...new Set(asArray(r.locks).filter(lockId))].slice(0, 200);
  const at = v3(r.at, 1);
  if (!locks.length || Math.hypot(...at) < 0.2) return [];
  const f = plainTie();
  return {
    id: typeof r.id === 'string' && /^t\d{1,3}$/.test(r.id) ? r.id : `t${i}`,
    at,
    locks,
    kind: asOneOf(r.kind, TIE_KINDS, f.kind),
    tight: asNumber(r.tight, f.tight, ...TIE_LIMITS.tight),
    length: asNumber(r.length, f.length, ...TIE_LIMITS.length),
    size: asNumber(r.size, f.size, ...TIE_LIMITS.size),
    ring: asBool(r.ring, true),
    color: hexOr(r.color ?? '', ''),
    pair: typeof r.pair === 'string' && /^t\d{1,3}$/.test(r.pair) ? r.pair : '',
  };
};
const trinketOf = (raw: unknown, i: number): Trinket => {
  const r = asRecord(raw);
  const pair = r.pair;
  return {
    id: typeof r.id === 'string' && /^p\d{1,3}$/.test(r.id) ? r.id : `p${i}`,
    kind: asOneOf(r.kind, TRINKETS, 'flower'),
    lock: lockId(r.lock) ? r.lock : '',
    t: asNumber(r.t, 0.5, 0, 1),
    at: v3(r.at, 160),
    out: v3(r.out, 1),
    turn: asNumber(r.turn, 0, -180, 180),
    size: asNumber(r.size, 100, 30, 250),
    a: asHex(r.a, '#c8404c'),
    b: asHex(r.b, '#f3d9a4'),
    pair: typeof pair === 'string' && /^p\d{1,3}$/.test(pair) ? pair : '',
  };
};
const dyeOf = (raw: unknown): Dye => {
  const r = asRecord(raw);
  const f = plainDye();
  return {
    kind: asOneOf(r.kind, DYES, f.kind),
    color: asHex(r.color, f.color),
    amount: asNumber(r.amount, f.amount, 5, 80),
  };
};
export function expressionOf(raw: unknown): Expression {
  const r = asRecord(raw);
  return {
    ...NEUTRAL,
    ...numbers(raw, NEUTRAL, EXPRESSION_LIMITS),
    shine: asBool(r.shine, true),
    mouth: asOneOf(r.mouth, MOUTHS, NEUTRAL.mouth),
  };
}
const idOf = (v: unknown): string => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : '');
const idsOf = (v: unknown): string[] =>
  [...new Set(asArray(v).map(idOf).filter(Boolean))].slice(0, 200);
function ownHairOf(raw: unknown): OwnHair | null {
  const r = asRecord(raw);
  const file = idOf(r.file);
  if (!file) return null;
  return {
    file,
    name: asText(r.name, '髮型', 80),
    parts: idsOf(r.parts),
    size: asNumber(r.size, 100, ...OWN_LIMITS.size),
    up: asNumber(r.up, 0, ...OWN_LIMITS.move),
    forward: asNumber(r.forward, 0, ...OWN_LIMITS.move),
    bangs: asNumber(r.bangs, 0, 0, 100),
    turn: asNumber(r.turn, 0, -180, 180),
    dye: asBool(r.dye, false),
    both: asBool(r.both, false),
  };
}
function ownWearOf(raw: unknown): OwnWear[] {
  const r = asRecord(raw);
  const file = idOf(r.file);
  if (!file) return [];
  const p = asRecord(r.pin);
  const f = plainPin();
  return [
    {
      file,
      name: asText(r.name, '服裝', 80),
      parts: idsOf(r.parts),
      fit: asNumber(r.fit, 100, ...OWN_LIMITS.fit),
      up: asNumber(r.up, 0, ...OWN_LIMITS.move),
      dye: hexOr(r.dye ?? '', ''),
      off: CLOTH_SLOTS.filter((s) => asArray(r.off).includes(s)),
      pin: {
        at: asOneOf(p.at, PIN_AT, f.at),
        size: asNumber(p.size, f.size, ...OWN_LIMITS.pin),
        x: asNumber(p.x, 0, ...OWN_LIMITS.place),
        y: asNumber(p.y, 0, ...OWN_LIMITS.place),
        z: asNumber(p.z, 0, ...OWN_LIMITS.place),
        turn: asNumber(p.turn, 0, -180, 180),
      },
    },
  ];
}
/** 穿了載入的衣服以後，內建的還穿著哪些；ready＝這個檔案打開了 */
export function wornOutfit(
  a: Pick<Avatar, 'outfit' | 'own'>,
  ready: (file: string) => boolean,
): Outfit {
  const off = new Set(a.own.wear.filter((w) => ready(w.file)).flatMap((w) => w.off));
  if (!off.size) return a.outfit;
  const o = a.outfit;
  const small = <T>(s: ClothSlot, v: T): T | 'none' => (off.has(s) ? 'none' : v);
  return {
    ...o,
    top: off.has('top') ? { ...o.top, on: false } : o.top,
    bottom: off.has('bottom') ? { ...o.bottom, kind: 'none', joined: false } : o.bottom,
    outer: off.has('outer') ? { ...o.outer, kind: 'none' } : o.outer,
    socks: small('socks', o.socks),
    shoes: small('shoes', o.shoes),
    gloves: small('gloves', o.gloves),
    tie: small('tie', o.tie),
    waist: small('waist', o.waist),
    kit: off.has('kit') ? [] : o.kit,
  };
}
export function avatarOf(raw: unknown): Avatar {
  const d = asRecord(raw);
  const shine = asRecord(d.shine);
  const f = plainAvatar();
  const [face, hair, hue, cloth, gears, out] = [
    d.face,
    d.hair,
    d.hue,
    d.cloth,
    d.gear,
    d.outfit,
  ].map(asRecord) as [Rec, Rec, Rec, Rec, Rec, Rec];
  const [top, bottom, outer] = [out.top, out.bottom, out.outer].map(asRecord) as [Rec, Rec, Rec];
  const own = asRecord(d.loaded);
  const real = asRecord(own.real);
  const files = asRecord(d.own);
  const o = f.outfit;
  const pct = (v: unknown, base: number, a = 0, b = 100) => asNumber(v, base, a, b);
  return {
    name: asText(d.name, '', 24),
    loaded: {
      on: asBool(own.on, false),
      kind: asOneOf(own.kind, ['anime', 'real', 'vroid'] as const, 'anime'),
      vroid: vroidOf(own.vroid),
      real: {
        sizes: realOf(real.sizes),
        brow: asOneOf(real.brow, ['none', ...REAL_BROWS], 'brow1'),
        lash: asOneOf(real.lash, REAL_LASHES, 'lash1'),
      },
      sizes: sizesOf(own.sizes),
      ownSkin: asBool(own.ownSkin, true),
      ownEyes: asBool(own.ownEyes, false),
    },
    own: {
      hair: ownHairOf(files.hair),
      wear: asArray(files.wear).slice(0, MAX_OWN).flatMap(ownWearOf),
    },
    body: { ...f.body, ...numbers(d.body, f.body, BODY_LIMITS) },
    head: {
      ...f.head,
      ...numbers(
        d.head,
        f.head,
        Object.fromEntries(Object.keys(f.head).map((k) => [k, HEAD_LIMIT])) as Record<
          keyof HeadShape,
          Range
        >,
      ),
    },
    ear: asOneOf(d.ear, EARS, f.ear),
    face: {
      ...f.face,
      ...numbers(face, f.face, FACE_LIMITS),
      eye: asOneOf(face.eye, EYE_SHAPES, f.face.eye),
      lash: asOneOf(face.lash, LASHES, f.face.lash),
      brow: asOneOf(face.brow, BROW_KINDS, f.face.brow),
      nose: asOneOf(face.nose, NOSES, f.face.nose),
      lowerLash: asBool(face.lowerLash, f.face.lowerLash),
      crease: asBool(face.crease, f.face.crease),
      fang: asBool(face.fang, f.face.fang),
      marks: [...new Set(asArray(face.marks))].filter((m): m is MarkKind =>
        MARKS.includes(m as MarkKind),
      ),
    },
    iris: asOneOf(d.iris, IRISES, f.iris),
    gleam: asOneOf(d.gleam, GLEAMS, f.gleam),
    shine: {
      kind: asOneOf(shine.kind, SHINES, f.shine.kind),
      power: asNumber(shine.power, f.shine.power, 0, 100),
    },
    hair: {
      ...f.hair,
      ...numbers(hair, f.hair, HAIR_LIMITS),
      front: asOneOf(hair.front, FRONTS, f.hair.front),
      side: asOneOf(hair.side, SIDES_HAIR, f.hair.side),
      back: asOneOf(hair.back, BACKS_HAIR, f.hair.back),
      tail: asOneOf(hair.tail, TAILS, f.hair.tail),
      ahoge: asOneOf(hair.ahoge, AHOGES, f.hair.ahoge),
      beard: asOneOf(hair.beard, BEARDS, f.hair.beard),
      seed: asNumber(hair.seed, 1, 0, 1e9),
    },
    edits: Object.fromEntries(
      Object.entries(asRecord(d.edits))
        .slice(0, 400)
        .filter(([k]) => lockId(k) && k !== '__proto__')
        .map(([k, v]) => [k, editOf(v)]),
    ),
    extra: asArray(d.extra)
      .slice(0, MAX_EXTRA)
      .flatMap((v, i) => lockOf(v, i) ?? []),
    ties: asArray(d.ties).slice(0, MAX_TIES).flatMap(tieOf),
    dye: dyeOf(d.dye),
    trinkets: asArray(d.trinkets).slice(0, MAX_TRINKETS).map(trinketOf),
    outfit: {
      top: {
        on: asBool(top.on, o.top.on),
        fit: pct(top.fit, o.top.fit),
        length: pct(top.length, o.top.length),
        sleeve: asOneOf(top.sleeve, SLEEVES, o.top.sleeve),
        sleeveLength: pct(top.sleeveLength, o.top.sleeveLength),
        sleeveFit: pct(top.sleeveFit, o.top.sleeveFit),
        neck: asOneOf(top.neck, NECKS, o.top.neck),
        collar: asOneOf(top.collar, COLLARS, o.top.collar),
        front: asOneOf(top.front, FRONTS_CLOTH, o.top.front),
        hem: asOneOf(top.hem, HEMS, o.top.hem),
        tuck: asBool(top.tuck, o.top.tuck),
        pocket: asBool(top.pocket, o.top.pocket),
      },
      bottom: {
        kind: asOneOf(bottom.kind, BOTTOMS, o.bottom.kind),
        length: pct(bottom.length, o.bottom.length, 40, 170),
        flare: pct(bottom.flare, o.bottom.flare, 20, 180),
        pleats: Math.round(pct(bottom.pleats, o.bottom.pleats, 8, 40)),
        hem: asOneOf(bottom.hem, HEMS, o.bottom.hem),
        joined: asBool(bottom.joined, o.bottom.joined),
      },
      outer: {
        kind: asOneOf(outer.kind, OUTERS, o.outer.kind),
        length: pct(outer.length, o.outer.length, 60, 140),
        sleeveLength: pct(outer.sleeveLength, o.outer.sleeveLength),
        fit: pct(outer.fit, o.outer.fit),
        open: pct(outer.open, o.outer.open),
      },
      socks: asOneOf(out.socks, SOCKS, o.socks),
      shoes: asOneOf(out.shoes, SHOES, o.shoes),
      gloves: asOneOf(out.gloves, GLOVES, o.gloves),
      tie: asOneOf(out.tie, TIES, o.tie),
      waist: asOneOf(out.waist, WAISTS, o.waist),
      kit: KITS.filter((k) => asArray(out.kit).includes(k)),
    },
    cloth: Object.fromEntries(
      CLOTH_SLOTS.map((s) => {
        const [r, b] = [asRecord(cloth[s]), f.cloth[s]];
        return [
          s,
          {
            main: asHex(r.main, b.main),
            sub: asHex(r.sub, b.sub),
            trim: asHex(r.trim, b.trim),
            pattern: asOneOf(r.pattern, PATTERNS, b.pattern),
            ink: asHex(r.ink, b.ink),
          },
        ];
      }),
    ) as Avatar['cloth'],
    gear: Object.fromEntries(
      GEAR_SLOTS.map((s) => {
        const [r, b] = [asRecord(gears[s]), f.gear[s]];
        return [
          s,
          {
            kind: asOneOf(r.kind, GEAR_KINDS[s] as readonly string[], 'none'),
            a: asHex(r.a, b.a),
            b: asHex(r.b, b.b),
            size: asNumber(r.size, 100, 50, 180),
          },
        ];
      }),
    ) as Avatar['gear'],
    hue: Object.fromEntries(
      Object.entries(f.hue).map(([k, v]) => [
        k,
        k === 'fade'
          ? asNumber(hue.fade, v as number, 0, 95)
          : k.startsWith('odd')
            ? hexOr(hue[k] ?? '', v as string)
            : asHex(hue[k], v as string),
      ]),
    ) as unknown as Hues,
  };
}
