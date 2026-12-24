import { ANGLES } from '@/core/doll/angles';
import { type Staged, stagedOf } from '@/core/doll/share';
import { CROPS, type Crop } from '@/core/doll/stage';
import { withPolish } from '@/core/polish';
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
import { asImageRef } from '@/ui/DocImage';
import {
  AGE,
  type AgeId,
  AIM,
  type AimId,
  BACKDROP,
  type BackdropId,
  keysOf,
  LAYOUT,
  type LayoutId,
  LIGHT,
  type LightId,
  RATIO,
  type RatioId,
  STUFF,
  STYLE,
  type StuffId,
  type StyleId,
  TONE,
  type ToneId,
} from './catalog';
import { BUILDS, type Build, PATTERNS, type PatternId, type Sex } from './figure/body';
import { GARMENT_BY_ID, SLOTS, type Slot } from './figure/clothes';
import { EXTRA_BY_ID } from './figure/extras';
import type { Person } from './figure/figure';
import {
  BANGS,
  type BangId,
  EYES,
  type EyeId,
  HAIR_BY_ID,
  MOODS,
  type MoodId,
  RACE_BY_ID,
} from './figure/head';

import { MAX_REFS, OWN, type Picks, REF_KINDS, type Ref } from './refs';

export const TOOL_ID = 'chara-prompt';
export const MAX_KEPT = 40;
export const MAX_EXTRAS = 14;
export const MAX_FACTS = 8;
/** 公分 */
export const MAX_HEIGHT = 300;

/** 一件衣服 */
export interface Piece {
  id: string;
  c: string;
  c2: string;
  pattern: PatternId;
  stuff: StuffId;
}
export interface Extra {
  id: string;
  c: string;
  c2: string;
}
/** 個人資料的一列 */
export interface Fact {
  k: string;
  v: string;
}
export interface Chara {
  name: string;
  sex: Sex;
  age: AgeId;
  build: Build;
  /** 公分；0＝不指定 */
  height: number;
  race: string;
  skin: string;
  hair: string;
  bangs: BangId;
  hairColor: string;
  /** 髮尾，'' ＝不分 */
  hairTip: string;
  eyeShape: EyeId;
  eye: string;
  /** 另一隻眼睛，'' ＝一樣 */
  eye2: string;
  mood: MoodId;
  wear: Record<Slot, Piece | null>;
  extras: Extra[];
  /** 自己補的：中文、英文分開寫 */
  moreZh: string;
  moreEn: string;
  /** 個人資料：職業、個性…，寫在經典設定表上 */
  facts: Fact[];
}

export const ANGLE_CHOICES = ['pose', ...ANGLES.map((a) => a.id)] as const;
/** pose＝那個姿勢看得最清楚的角度 */
export type AngleChoice = (typeof ANGLE_CHOICES)[number];
export const CROP_CHOICES = ['auto', ...CROPS] as const;
export type CropChoice = 'auto' | Crop;

export interface Shot {
  /** 姿勢庫的編號；'' ＝不指定 */
  pose: string;
  staged: Staged | null;
  angle: AngleChoice;
  flip: boolean;
  crop: CropChoice;
  aim: AimId;
  style: StyleId;
  backdrop: BackdropId;
  light: LightId;
  tone: ToneId;
  ratio: RatioId;
  /** 最後面加上「不要」的東西 */
  avoid: boolean;
  /** 還有什麼要求 */
  keep: string;
}
export interface Sheet {
  layout: LayoutId;
  tall: boolean;
  /** 三視圖要不要側面 */
  side: boolean;
  /** 頭部放大 */
  heads: boolean;
  items: boolean;
  /** 每件衣服加上背面與細節 */
  detail: boolean;
  colors: boolean;
  english: boolean;
  pose: boolean;
  paper: string;
  accent: string;
}
export const LOCKS = ['person', 'hair', 'face', 'wear', 'extras', 'shot'] as const;
export type LockId = (typeof LOCKS)[number];

export interface CharaDoc {
  now: Chara;
  shot: Shot;
  sheet: Sheet;
  kept: Chara[];
  refs: Ref[];
  picks: Picks;
  /** 參考圖拼成一張貼 */
  board: boolean;
  locks: LockId[];
}

export const piece = (id: string, v: Partial<Piece> = {}): Piece => {
  const g = GARMENT_BY_ID.get(id);
  if (!g) throw new Error(`沒有這件衣服：${id}`);
  return { id, c: g.c, c2: g.c2, pattern: g.pattern ?? 'plain', stuff: 'none', ...v };
};
export const extra = (id: string, v: Partial<Extra> = {}): Extra => {
  const e = EXTRA_BY_ID.get(id);
  if (!e) throw new Error(`沒有這個配件：${id}`);
  return { id, c: e.c, c2: e.c2, ...v };
};
export const noWear = (): Chara['wear'] =>
  Object.fromEntries(SLOTS.map((s) => [s, null])) as Chara['wear'];

export const baseChara = (): Chara => ({
  name: '',
  sex: 'f',
  age: 'young',
  build: 'standard',
  height: 0,
  race: 'human',
  skin: '#f3d3bd',
  hair: 'finger',
  bangs: 'side',
  hairColor: '#4b352d',
  hairTip: '',
  eyeShape: 'almond',
  eye: '#6b4a34',
  eye2: '',
  mood: 'calm',
  wear: noWear(),
  extras: [],
  moreZh: '',
  moreEn: '',
  facts: [],
});
export const baseShot = (): Shot => ({
  pose: 'contrapposto',
  staged: null,
  angle: 'pose',
  flip: false,
  crop: 'auto',
  aim: 'sprite',
  style: 'anime',
  backdrop: 'white',
  light: 'none',
  tone: 'none',
  ratio: 'none',
  avoid: true,
  keep: '',
});
const baseSheet = (): Sheet => ({
  layout: 'outfit',
  tall: false,
  side: true,
  heads: true,
  items: true,
  detail: true,
  colors: true,
  english: true,
  pose: true,
  paper: '#fbf8f1',
  accent: '#7c5238',
});
/** 一打開看到的：1920 年代的私家偵探 */
const start = (): Chara => ({
  ...baseChara(),
  name: '私家偵探',
  wear: {
    ...noWear(),
    top: piece('shirt'),
    bottom: piece('slacks', { c: '#4b3225', c2: '#4b3225' }),
    outer: piece('trench'),
    shoes: piece('oxford'),
  },
  extras: [extra('fedora'), extra('tie', { c: '#7f2636' })],
});
export const initialDoc = (): CharaDoc => ({
  now: start(),
  shot: baseShot(),
  sheet: baseSheet(),
  kept: [],
  refs: [],
  picks: {},
  board: false,
  locks: [],
});

const optionalHex = (v: unknown): string => (v ? asHex(v, '') : '');
const known = (v: unknown, map: ReadonlyMap<string, unknown>, fallback: string): string =>
  typeof v === 'string' && map.has(v) ? v : fallback;

export function charaOf(raw: unknown): Chara {
  const r = asRecord(raw);
  const d = baseChara();
  const wear = asRecord(r.wear);
  const seen = new Set<string>();
  return {
    name: asText(r.name, '', 40),
    sex: asOneOf(r.sex, ['f', 'm', 'n'] as const, d.sex),
    age: asOneOf(r.age, keysOf(AGE), d.age),
    build: asOneOf(r.build, BUILDS, d.build),
    height: asInt(r.height, d.height, 0, MAX_HEIGHT),
    race: known(r.race, RACE_BY_ID, d.race),
    skin: asHex(r.skin, d.skin),
    hair: known(r.hair, HAIR_BY_ID, d.hair),
    bangs: asOneOf(r.bangs, BANGS, d.bangs),
    hairColor: asHex(r.hairColor, d.hairColor),
    hairTip: optionalHex(r.hairTip),
    eyeShape: asOneOf(r.eyeShape, EYES, d.eyeShape),
    eye: asHex(r.eye, d.eye),
    eye2: optionalHex(r.eye2),
    mood: asOneOf(r.mood, MOODS, d.mood),
    wear: Object.fromEntries(
      SLOTS.map((slot) => {
        const p = asRecord(wear[slot]);
        const g = GARMENT_BY_ID.get(asText(p.id, '', 40));
        if (!g || g.slot !== slot) return [slot, null];
        return [
          slot,
          {
            id: g.id,
            c: asHex(p.c, g.c),
            c2: asHex(p.c2, g.c2),
            pattern: asOneOf(p.pattern, PATTERNS, g.pattern ?? 'plain'),
            stuff: asOneOf(p.stuff, keysOf(STUFF), 'none'),
          } satisfies Piece,
        ];
      }),
    ) as Chara['wear'],
    extras: asArray(r.extras)
      .flatMap((v): Extra[] => {
        const p = asRecord(v);
        const e = EXTRA_BY_ID.get(asText(p.id, '', 40));
        if (!e || seen.has(e.id)) return [];
        seen.add(e.id);
        return [{ id: e.id, c: asHex(p.c, e.c), c2: asHex(p.c2, e.c2) }];
      })
      .slice(0, MAX_EXTRAS),
    moreZh: asText(r.moreZh, '', 200),
    moreEn: asText(r.moreEn, '', 300),
    facts: asArray(r.facts)
      .slice(0, MAX_FACTS)
      .map((v) => {
        const f = asRecord(v);
        return { k: asText(f.k, '', 12), v: asText(f.v, '', 60) };
      }),
  };
}
export function shotOf(raw: unknown): Shot {
  const r = asRecord(raw);
  const d = baseShot();
  return {
    pose: asText(r.pose, d.pose, 40),
    staged: stagedOf(r.staged),
    angle: asOneOf(r.angle, ANGLE_CHOICES, d.angle),
    flip: asBool(r.flip, d.flip),
    crop: asOneOf(r.crop, CROP_CHOICES, d.crop),
    aim: asOneOf(r.aim, keysOf(AIM), d.aim),
    style: asOneOf(r.style, keysOf(STYLE), d.style),
    backdrop: asOneOf(r.backdrop, keysOf(BACKDROP), d.backdrop),
    light: asOneOf(r.light, keysOf(LIGHT), d.light),
    tone: asOneOf(r.tone, keysOf(TONE), d.tone),
    ratio: asOneOf(r.ratio, keysOf(RATIO), d.ratio),
    avoid: asBool(r.avoid, d.avoid),
    keep: asText(r.keep, '', 300),
  };
}
export function refsOf(raw: unknown): Ref[] {
  const seen = new Set<string>();
  return asArray(raw)
    .flatMap((v): Ref[] => {
      const r = asRecord(v);
      const image = asImageRef(r.image);
      const id = asText(r.id, '', 40);
      if (!image || !id || id === OWN || seen.has(id)) return [];
      seen.add(id);
      return [
        {
          id,
          kind: asOneOf(r.kind, REF_KINDS, 'chara'),
          image,
          name: asText(r.name, '', 40),
          tags: asText(r.tags, '', 120),
          note: asText(r.note, '', 120),
        },
      ];
    })
    .slice(0, MAX_REFS);
}
/** 只留找得到、分類對得上的 */
function picksOf(raw: unknown, refs: readonly Ref[]): Picks {
  const r = asRecord(raw);
  return Object.fromEntries(
    REF_KINDS.flatMap((kind) => {
      const id = r[kind];
      const own = id === OWN && (kind === 'chara' || kind === 'pose');
      return own || refs.some((v) => v.id === id && v.kind === kind) ? [[kind, id]] : [];
    }),
  );
}
export function normalizeDoc(raw: unknown): CharaDoc {
  const r = asRecord(raw);
  const s = asRecord(r.sheet);
  const d = initialDoc();
  const refs = refsOf(r.refs);
  const yes = (k: Exclude<keyof Sheet, 'layout' | 'paper' | 'accent'>) => asBool(s[k], d.sheet[k]);
  return {
    now: r.now ? charaOf(r.now) : d.now,
    shot: shotOf(r.shot),
    sheet: {
      layout: asOneOf(s.layout, keysOf(LAYOUT), d.sheet.layout),
      tall: yes('tall'),
      side: yes('side'),
      heads: yes('heads'),
      items: yes('items'),
      detail: yes('detail'),
      colors: yes('colors'),
      english: yes('english'),
      pose: yes('pose'),
      paper: asHex(s.paper, d.sheet.paper),
      accent: asHex(s.accent, d.sheet.accent),
    },
    kept: asArray(r.kept).slice(0, MAX_KEPT).map(charaOf),
    refs,
    picks: picksOf(r.picks, refs),
    board: asBool(r.board, d.board),
    locks: LOCKS.filter((k) => asArray(r.locks).includes(k)),
  };
}
export const tool = createDocTool(
  withPolish<CharaDoc>({ id: TOOL_ID, initial: initialDoc, normalize: normalizeDoc }),
);

/** 畫圖要的樣子 */
export const personOf = (c: Chara): Person => ({
  ...c,
  old: c.age === 'old',
  child: c.age === 'child',
});

/* ---------- 從別的角色拿一部分 ---------- */

export const PARTS = ['all', 'look', 'wear', 'shot'] as const;
export type PartId = (typeof PARTS)[number];
/** 拿整個人、只拿頭髮與臉、只拿衣服與配件。姿勢與場景不在角色裡，由呼叫的地方處理 */
export function takeFrom(now: Chara, from: Chara, part: Exclude<PartId, 'shot'>): Chara {
  const c = structuredClone(from);
  if (part === 'all') return c;
  if (part === 'wear') return { ...now, wear: c.wear, extras: c.extras };
  const { hair, bangs, hairColor, hairTip, eyeShape, eye, eye2, mood } = c;
  return { ...now, hair, bangs, hairColor, hairTip, eyeShape, eye, eye2, mood };
}

/* ---------- 改一件衣服 ---------- */

/** 穿上（連身的和上衣、下身互相取代）；null ＝脫掉 */
export function putOn(c: Chara, slot: Slot, p: Piece | null): void {
  c.wear[slot] = p;
  if (!p) return;
  if (slot === 'dress') {
    c.wear.top = null;
    c.wear.bottom = null;
  } else if (slot === 'top' || slot === 'bottom') c.wear.dress = null;
}
export function toggleExtra(c: Chara, id: string): void {
  const i = c.extras.findIndex((e) => e.id === id);
  if (i >= 0) c.extras.splice(i, 1);
  else if (c.extras.length < MAX_EXTRAS) c.extras.push(extra(id));
}
