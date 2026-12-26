import type { FontValue } from '@/core/fonts';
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
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import type { HemId, OutfitId } from './body';
import type { GearId } from './gear';
import type { BangsId, ManeId } from './hair';
import type { BrowId, EyeId, MouthId, View } from './head';
import type { Tone } from './ink';
import * as N from './names';
import { type Colors, PALETTE_IDS, PALETTES } from './palettes';
import type { BitId, PowerId } from './power';
import { SAMPLES } from './samples';
import type { BackdropId, BaseId, MarkId } from './stage';

export const TOOL_ID = 'chara-totem';
export const MAX_KEPT = 24;
export const MAX_BITS = 12;

export interface Totem {
  name: string;
  face: {
    view: View;
    eye: EyeId;
    brow: BrowId;
    mouth: MouthId;
    skin: Tone;
    iris: Tone;
    tilt: number;
  };
  hair: {
    bangs: BangsId;
    mane: ManeId;
    tone: Tone;
    streak: keyof typeof N.STREAK;
    streakTone: Tone;
  };
  head: { id: N.HeadId; main: Tone; trim: Tone };
  extra: { id: N.ExtraId; main: Tone; trim: Tone };
  cloth: { id: OutfitId; hem: HemId; main: Tone; trim: Tone };
  gear: {
    id: GearId | 'none';
    place: keyof typeof N.PLACE;
    main: Tone;
    trim: Tone;
    size: number;
    x: number;
    y: number;
    turn: number;
  };
  back: { id: BackdropId; mark: MarkId; main: Tone; trim: Tone };
  power: { id: PowerId; main: Tone; trim: Tone };
  bits: { id: BitId; count: number; tone: Tone };
  base: {
    id: BaseId;
    motif: keyof typeof N.MOTIF;
    emblem: EmblemId;
    char: string;
    main: Tone;
    trim: Tone;
    size: number;
    x: number;
    y: number;
  };
  /** 位置的單位是「直式海報 900 × 1600」的 px，換尺寸時照比例走 */
  frame: { zoom: number; x: number; y: number; mirror: boolean };
  colors: Colors;
}
export type Part = Exclude<keyof Totem, 'name' | 'colors' | 'frame'>;
type Deep<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };
export type Sketch = Deep<Totem>;

const PLAIN: Totem = {
  name: '',
  face: {
    view: 'side',
    eye: 'open',
    brow: 'soft',
    mouth: 'calm',
    skin: 'paper',
    iris: 'a',
    tilt: 0,
  },
  hair: { bangs: 'soft', mane: 'flow', tone: 'ink', streak: 'none', streakTone: 'a' },
  head: { id: 'none', main: 'ink', trim: 'a' },
  extra: { id: 'none', main: 'ink', trim: 'a' },
  cloth: { id: 'coat', hem: 'point', main: 'ink', trim: 'a' },
  gear: { id: 'none', place: 'slant', main: 'ink', trim: 'b', size: 100, x: 0, y: 0, turn: 0 },
  back: { id: 'ring', mark: 'none', main: 'ink', trim: 'a' },
  power: { id: 'none', main: 'ink', trim: 'a' },
  bits: { id: 'none', count: 6, tone: 'b' },
  base: {
    id: 'medal',
    motif: 'emblem',
    emblem: 'rose',
    char: '',
    main: 'ink',
    trim: 'a',
    size: 100,
    x: 0,
    y: 0,
  },
  frame: { zoom: 92, x: 0, y: 0, mirror: false },
  colors: PALETTES.墨與青,
};
const PARTS = Object.keys(PLAIN).filter((k) => k !== 'name') as Exclude<keyof Totem, 'name'>[];
export const makeTotem = (o: Sketch = {}): Totem => {
  const out = structuredClone(PLAIN);
  out.name = o.name ?? '';
  for (const k of PARTS) Object.assign(out[k], o[k]);
  return out;
};

export const SIZES = {
  poster: { name: '直式海報（9:16）', w: 1080, h: 1920 },
  card: { name: '卡片（3:4）', w: 1080, h: 1440 },
  square: { name: '正方形', w: 1200, h: 1200 },
  badge: { name: '圓形徽章', w: 1200, h: 1200 },
} as const;
export type SizeId = keyof typeof SIZES;
export const PAPERS = { solid: '單色', sticker: '透明，外圍留邊', clear: '透明' } as const;
export const TEXT_PLACES = {
  none: '不寫',
  corner: '右下角',
  bottom: '下面置中',
  side: '左邊直排',
} as const;
/** 取景：放大倍率與上下位置 */
export const SHOTS = {
  full: { name: '整個圖騰', zoom: 92, y: 0 },
  bust: { name: '半身', zoom: 142, y: 170 },
  head: { name: '大頭', zoom: 214, y: 500 },
} as const;

export interface Style {
  size: SizeId;
  paper: keyof typeof PAPERS;
  /** 透明時外圍的邊（px） */
  edge: number;
  line: number;
  gap: number;
  text: keyof typeof TEXT_PLACES;
  font: FontValue;
}
export const LOCKS = ['face', 'hair', 'wear', 'gear', 'power', 'stage', 'colors'] as const;
export type LockId = (typeof LOCKS)[number];
export const LOCK_PARTS: Record<LockId, readonly (Part | 'colors')[]> = {
  face: ['face'],
  hair: ['hair'],
  wear: ['head', 'extra', 'cloth'],
  gear: ['gear'],
  power: ['power', 'bits'],
  stage: ['back', 'base'],
  colors: ['colors'],
};
export interface TotemDoc {
  now: Totem;
  style: Style;
  locks: LockId[];
  kept: Totem[];
}

/* ---------- 隨機 ---------- */

const keys = <T extends string>(o: Record<T, unknown>): T[] => Object.keys(o) as T[];
/** 大面積深色的底：淺色頭髮要襯在上面 */
const DARK_BACKS: readonly BackdropId[] = [
  'disc',
  'eight',
  'sun',
  'gate',
  'diamond',
  'hex',
  'window',
];
const SMALL_GEAR: readonly GearId[] = [
  'book',
  'lantern',
  'dice',
  'tarot',
  'revolver',
  'shield',
  'fan',
  'candle',
];
export function rollTotem(
  seed: string | number,
  keep?: { now: Totem; locks: readonly LockId[] },
): Totem {
  const r: Random = createRandom(`totem-${seed}`);
  const some = <T extends string>(list: Record<T, string>, chance: number, none: NoInfer<T>): T =>
    r.next() < chance ? r.pick(keys(list).filter((k) => k !== none)) : none;
  const hairTone: Tone = r.pick(['ink', 'ink', 'ink', 'paper', 'paper', 'a']);
  const view: View = r.next() < 0.62 ? 'side' : 'front';
  const light = hairTone === 'paper';
  const back = light
    ? r.pick(DARK_BACKS)
    : r.pick(keys(N.BACK).filter((k) => k !== 'none' && (k === 'sun' || !DARK_BACKS.includes(k))));
  const cloth: Tone = light ? r.pick(['ink', 'ink', 'a']) : r.pick(['ink', 'a', 'ink', 'paper']);
  const gear = some(N.GEAR, 0.78, 'none');
  const power = some(N.POWER, 0.62, 'none');
  const winged = power === 'wings' || power === 'batwings' || power === 'butterfly';
  const small = SMALL_GEAR.includes(gear as GearId);
  const spread = r.pick(['a', 'b'] as const);
  const out = makeTotem({
    face: {
      view,
      eye:
        r.next() < 0.7 ? r.pick(['open', 'sharp', 'half', 'closed'] as const) : r.pick(keys(N.EYE)),
      brow: r.pick(['soft', 'soft', 'angry', 'sad', 'dot'] as const),
      mouth: r.pick(keys(N.MOUTH)),
      iris: r.pick(['a', 'b'] as const),
      tilt: view === 'side' ? -r.int(0, 8) : 0,
    },
    hair: {
      bangs: r.pick(keys(N.BANGS).filter((k) => k !== 'none')),
      mane: r.pick(keys(N.MANE).filter((k) => k !== 'none')),
      tone: hairTone,
      streak: r.pick(['none', 'none', 'tips', 'inner'] as const),
      streakTone: hairTone === 'a' ? 'ink' : 'a',
    },
    head: { id: some(N.HEAD, 0.55, 'none'), trim: r.pick(['a', 'b'] as const) },
    extra: { id: some(N.EXTRA, 0.3, 'none'), trim: r.pick(['a', 'b'] as const) },
    cloth: {
      id: r.pick(keys(N.CLOTH)),
      hem: r.pick(['point', 'point', 'round', 'tips', 'bars'] as const),
      main: cloth,
      trim: cloth === 'a' ? 'ink' : r.pick(['a', 'a', 'b'] as const),
    },
    gear: {
      id: gear,
      place: small
        ? 'slant'
        : r.pick(
            winged
              ? (['slant', 'slant', 'upright'] as const)
              : (['slant', 'slant', 'behind', 'cross', 'low'] as const),
          ),
      trim: 'b',
    },
    back: {
      id: back,
      mark: some(N.MARK, 0.5, 'none'),
      main: 'ink',
      trim: r.pick(['a', 'b'] as const),
    },
    power: { id: power, main: light && winged ? 'paper' : 'ink', trim: spread },
    bits: {
      id: some(N.BIT, power === 'none' ? 0.7 : 0.25, 'none'),
      count: r.int(3, 8),
      tone: spread === 'a' ? 'b' : 'a',
    },
    base: {
      id: small ? r.pick(['none', 'sash', 'swirl'] as const) : some(N.BASE, 0.85, 'none'),
      emblem: r.pick(EMBLEM_IDS),
      trim: r.pick(['a', 'b'] as const),
    },
    frame: { mirror: r.next() < 0.4 },
    colors: PALETTES[r.pick(PALETTE_IDS)],
  });
  if (!keep) return out;
  for (const lock of keep.locks)
    for (const k of LOCK_PARTS[lock]) Object.assign(out[k], keep.now[k]);
  /* 範例的名字不跟著抽出來的人；取景不變 */
  out.name = SAMPLES.some((s) => s.name === keep.now.name) ? '' : keep.now.name;
  out.frame = { ...keep.now.frame, mirror: out.frame.mirror };
  return out;
}

/* ---------- 範例與讀回 ---------- */

export const SAMPLE_TOTEMS: readonly Totem[] = SAMPLES.map((s) =>
  makeTotem({ ...s, colors: PALETTES[s.palette] }),
);
const NAME_FONT: FontValue = { source: 'google', family: 'Noto Serif TC', weight: 700 };
export const initialDoc = (): TotemDoc => ({
  now: structuredClone(SAMPLE_TOTEMS[0]!),
  style: {
    size: 'poster',
    paper: 'solid',
    edge: 26,
    line: 9,
    gap: 9,
    text: 'none',
    font: NAME_FONT,
  },
  locks: [],
  kept: [],
});

const TONES = keys(N.TONE);
function asFont(raw: unknown, f: FontValue): FontValue {
  const v = asRecord(raw);
  const family = asText(v.family, '', 120).trim();
  if (!family) return f;
  return {
    source: asOneOf(v.source, ['google', 'local'] as const, 'google'),
    family,
    weight: asInt(v.weight, 700, 100, 1000),
  };
}
function asTotem(raw: unknown): Totem {
  const t = asRecord(raw);
  const f = PLAIN;
  const of = (k: keyof Totem) => asRecord(t[k]);
  const [face, hair, head, extra] = [of('face'), of('hair'), of('head'), of('extra')];
  const [cloth, gear, back, power] = [of('cloth'), of('gear'), of('back'), of('power')];
  const [bits, base, frame, colors] = [of('bits'), of('base'), of('frame'), of('colors')];
  const pick = <T extends string>(v: unknown, names: Record<T, string>, d: T): T =>
    asOneOf(v, keys(names), d);
  const paint = <T extends { main: Tone; trim: Tone }>(v: Record<string, unknown>, d: T) => ({
    main: asOneOf(v.main, TONES, d.main),
    trim: asOneOf(v.trim, TONES, d.trim),
  });
  return {
    name: asText(t.name, '', 40),
    face: {
      view: pick(face.view, N.VIEW, f.face.view),
      eye: pick(face.eye, N.EYE, f.face.eye),
      brow: pick(face.brow, N.BROW, f.face.brow),
      mouth: pick(face.mouth, N.MOUTH, f.face.mouth),
      skin: asOneOf(face.skin, TONES, f.face.skin),
      iris: asOneOf(face.iris, TONES, f.face.iris),
      tilt: asInt(face.tilt, 0, -16, 16),
    },
    hair: {
      bangs: pick(hair.bangs, N.BANGS, f.hair.bangs),
      mane: pick(hair.mane, N.MANE, f.hair.mane),
      tone: asOneOf(hair.tone, TONES, f.hair.tone),
      streak: pick(hair.streak, N.STREAK, 'none'),
      streakTone: asOneOf(hair.streakTone, TONES, f.hair.streakTone),
    },
    head: { id: pick(head.id, N.HEAD, 'none'), ...paint(head, f.head) },
    extra: { id: pick(extra.id, N.EXTRA, 'none'), ...paint(extra, f.extra) },
    cloth: {
      id: pick(cloth.id, N.CLOTH, f.cloth.id),
      hem: pick(cloth.hem, N.HEM, f.cloth.hem),
      ...paint(cloth, f.cloth),
    },
    gear: {
      id: pick(gear.id, N.GEAR, 'none'),
      place: pick(gear.place, N.PLACE, f.gear.place),
      ...paint(gear, f.gear),
      size: asInt(gear.size, 100, 40, 200),
      x: asInt(gear.x, 0, -500, 500),
      y: asInt(gear.y, 0, -900, 700),
      turn: asInt(gear.turn, 0, -180, 180),
    },
    back: {
      id: pick(back.id, N.BACK, f.back.id),
      mark: pick(back.mark, N.MARK, 'none'),
      ...paint(back, f.back),
    },
    power: { id: pick(power.id, N.POWER, 'none'), ...paint(power, f.power) },
    bits: {
      id: pick(bits.id, N.BIT, 'none'),
      count: asInt(bits.count, f.bits.count, 1, MAX_BITS),
      tone: asOneOf(bits.tone, TONES, f.bits.tone),
    },
    base: {
      id: pick(base.id, N.BASE, f.base.id),
      motif: pick(base.motif, N.MOTIF, f.base.motif),
      emblem: asOneOf(base.emblem, EMBLEM_IDS, f.base.emblem),
      char: [...asText(base.char, '', 4)].slice(0, 1).join(''),
      ...paint(base, f.base),
      size: asInt(base.size, 100, 40, 180),
      x: asInt(base.x, 0, -500, 500),
      y: asInt(base.y, 0, -900, 500),
    },
    frame: {
      zoom: asInt(frame.zoom, f.frame.zoom, 40, 320),
      x: asInt(frame.x, 0, -900, 900),
      y: asInt(frame.y, 0, -1200, 1200),
      mirror: asBool(frame.mirror, false),
    },
    colors: {
      ink: asHex(colors.ink, f.colors.ink),
      a: asHex(colors.a, f.colors.a),
      b: asHex(colors.b, f.colors.b),
      paper: asHex(colors.paper, f.colors.paper),
    },
  };
}
export function normalize(raw: unknown): TotemDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.style);
  return {
    now: d.now === undefined ? f.now : asTotem(d.now),
    style: {
      size: asOneOf(s.size, keys(SIZES), f.style.size),
      paper: asOneOf(s.paper, keys(PAPERS), f.style.paper),
      edge: asInt(s.edge, f.style.edge, 0, 80),
      line: asInt(s.line, f.style.line, 3, 18),
      gap: asInt(s.gap, f.style.gap, 3, 18),
      text: asOneOf(s.text, keys(TEXT_PLACES), f.style.text),
      font: asFont(s.font, f.style.font),
    },
    locks: LOCKS.filter((k) => asArray(d.locks).includes(k)),
    kept: asArray(d.kept).slice(0, MAX_KEPT).map(asTotem),
  };
}
export const tool = createDocTool<TotemDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
