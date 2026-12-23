/** Q 版人物的資料：零件、配色、表情、小東西、台詞；隨機一個、讀回存檔 */
import { asArray, asBool, asHex, asInt, asOneOf, asRecord, asText } from '@/core/storage';
import { createRandom, type Random } from '@/core/timeline/random';
import { CHARACTERS, PALETTES, type PaletteId } from './cast';
import {
  BLUSHES,
  BROWS,
  COLORS,
  type Colors,
  DETAILS,
  EYES,
  LISTS,
  type Look,
  MARKS,
  MOUTHS,
  type Mood,
  PART_KEYS,
  PROPS,
  type PropId,
} from './parts';
import { PROP_COLOR } from './props';

export const CAPTION_STYLES = ['double', 'outline', 'bubble', 'plain'] as const;
export interface Character {
  name: string;
  look: Look;
  colors: Colors;
}
export interface Prop {
  id: string;
  kind: PropId;
  x: number;
  y: number;
  size: number;
  rotate: number;
  color: string;
  mirror: boolean;
  behind: boolean;
}
export interface Caption {
  text: string;
  style: (typeof CAPTION_STYLES)[number];
  x: number;
  y: number;
  size: number;
  rotate: number;
  color: string;
  vertical: boolean;
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const makeLook = (over: Partial<Look> = {}): Look => ({
  face: 'round',
  ear: 'none',
  shape: 'round',
  iris: 'duo',
  lash: 'crease',
  details: [],
  bangs: 'center',
  side: 'long',
  backHair: 'bob',
  top: 'none',
  shine: 'none',
  hat: 'none',
  horn: 'none',
  gear: 'none',
  glasses: 'none',
  clothes: 'vest',
  neck: 'none',
  behind: 'none',
  ...over,
});
export const makeMood = (over: Partial<Mood> = {}): Mood => ({
  eyeL: 'open',
  eyeR: 'open',
  brow: 'soft',
  mouth: 'cat',
  blush: 'soft',
  marks: [],
  ...over,
});
export const makeProp = (kind: PropId, over: Partial<Prop> = {}): Prop => ({
  id: uid(),
  kind,
  x: 520,
  y: 120,
  size: 110,
  rotate: 0,
  color: PROP_COLOR[kind],
  mirror: false,
  behind: false,
  ...over,
});
export const makeCaption = (over: Partial<Caption> = {}): Caption => ({
  text: '',
  style: 'double',
  x: 320,
  y: 566,
  size: 84,
  rotate: 0,
  color: '#ff6b8f',
  vertical: false,
  ...over,
});
export const colorsOf = (id: PaletteId, over: Partial<Colors> = {}): Colors => ({
  ...PALETTES[id].colors,
  ...over,
});
export function sampleCharacter(index: number): Character {
  const s = CHARACTERS[index] ?? CHARACTERS[0]!;
  return { name: s.name, look: makeLook(s.look), colors: colorsOf(s.palette, s.colors) };
}

/* ---------- 隨機 ---------- */
export const ROLLS = ['all', 'face', 'hair', 'wear', 'colors'] as const;
export type RollId = (typeof ROLLS)[number];
export const FACE_KEYS = ['face', 'ear', 'shape', 'iris', 'lash', 'details'] as const;
export const HAIR_KEYS = ['bangs', 'side', 'backHair', 'top', 'shine'] as const;
export const WEAR_KEYS = ['hat', 'horn', 'gear', 'glasses', 'clothes', 'neck', 'behind'] as const;

function rollLook(r: Random): Look {
  const maybe = <K extends (typeof PART_KEYS)[number]>(k: K, chance: number): Look[K] =>
    r.next() < chance ? r.pick(LISTS[k].slice(1)) : LISTS[k][0]!;
  const hat = maybe('hat', 0.35);
  const bare = hat === 'none';
  return {
    face: r.pick(LISTS.face),
    ear: r.next() < 0.2 ? 'elf' : r.next() < 0.3 ? 'human' : 'none',
    shape: r.pick(LISTS.shape),
    iris: r.next() < 0.45 ? 'duo' : r.pick(LISTS.iris),
    lash: r.pick(LISTS.lash),
    details: DETAILS.filter(() => r.next() < 0.04),
    bangs: r.pick(LISTS.bangs.filter((b) => b !== 'none')),
    side: r.pick(LISTS.side),
    backHair: r.pick(LISTS.backHair),
    top: bare ? maybe('top', 0.3) : 'none',
    shine: maybe('shine', 0.35),
    hat,
    horn: bare ? maybe('horn', 0.35) : 'none',
    gear: bare ? maybe('gear', 0.4) : 'none',
    glasses: maybe('glasses', 0.2),
    clothes: r.pick(LISTS.clothes),
    neck: maybe('neck', 0.2),
    behind: maybe('behind', 0.18),
  };
}
/** 抽一個角色；what 只換那一部分，其他照舊 */
export function rollCharacter(
  seed: string | number,
  now: Character,
  what: RollId = 'all',
): Character {
  const r = createRandom(`chibi-${seed}`);
  const look = rollLook(r);
  const colors = { ...r.pick(Object.values(PALETTES)).colors };
  const keep = (keys: readonly (keyof Look)[]): Look =>
    ({ ...now.look, ...Object.fromEntries(keys.map((k) => [k, look[k]])) }) as Look;
  switch (what) {
    case 'face':
      return { ...now, look: keep(FACE_KEYS) };
    case 'hair':
      return { ...now, look: keep(HAIR_KEYS) };
    case 'wear':
      return { ...now, look: keep(WEAR_KEYS) };
    case 'colors':
      return { ...now, colors };
    default:
      /* 範例的名字不跟著抽出來的人 */
      return { name: CHARACTERS.some((c) => c.name === now.name) ? '' : now.name, look, colors };
  }
}

/* ---------- 讀回 ---------- */
/** 清單裡的 id 不重複 */
export const makeIds = (prefix: string): ((raw: unknown) => string) => {
  const seen = new Set<string>();
  return (raw) => {
    let id = asText(raw, '', 40);
    for (let n = seen.size + 1; !id || seen.has(id); n++) id = `${prefix}${n}`;
    seen.add(id);
    return id;
  };
};
export function asLook(raw: unknown): Look {
  const l = asRecord(raw);
  const f = makeLook();
  return {
    ...(Object.fromEntries(
      PART_KEYS.map((k) => [k, asOneOf(l[k], LISTS[k] as readonly string[], f[k])]),
    ) as unknown as Look),
    details: DETAILS.filter((v) => asArray(l.details).includes(v)),
  };
}
export const asColors = (raw: unknown, f: Colors): Colors => {
  const c = asRecord(raw);
  return Object.fromEntries(COLORS.map((k) => [k, asHex(c[k], f[k])])) as Colors;
};
export function asMood(raw: unknown, f: Mood = makeMood()): Mood {
  const m = asRecord(raw);
  return {
    eyeL: asOneOf(m.eyeL, EYES, f.eyeL),
    eyeR: asOneOf(m.eyeR, EYES, f.eyeR),
    brow: asOneOf(m.brow, BROWS, f.brow),
    mouth: asOneOf(m.mouth, MOUTHS, f.mouth),
    blush: asOneOf(m.blush, BLUSHES, f.blush),
    marks: MARKS.filter((v) => asArray(m.marks).includes(v)),
  };
}
/** 圖的大小：小東西和字的位置不會跑到外面 */
export interface Area {
  width: number;
  height: number;
}
export function asProps(raw: unknown, max: number, area: Area): Prop[] {
  const id = makeIds('p');
  return asArray(raw)
    .slice(0, max)
    .map((v) => {
      const p = asRecord(v);
      const kind = asOneOf(p.kind, PROPS, 'sweat');
      const f = makeProp(kind);
      return {
        id: id(p.id),
        kind,
        x: asInt(p.x, f.x, 0, area.width),
        y: asInt(p.y, f.y, 0, area.height),
        size: asInt(p.size, f.size, 30, 400),
        rotate: asInt(p.rotate, 0, -180, 180),
        color: asHex(p.color, f.color),
        mirror: asBool(p.mirror, false),
        behind: asBool(p.behind, false),
      };
    });
}
export function asCaption(raw: unknown, area: Area, f: Caption = makeCaption()): Caption {
  const t = asRecord(raw);
  return {
    text: asText(t.text, '', 40),
    style: asOneOf(t.style, CAPTION_STYLES, f.style),
    x: asInt(t.x, f.x, 0, area.width),
    y: asInt(t.y, f.y, 0, area.height),
    size: asInt(t.size, f.size, 24, 200),
    rotate: asInt(t.rotate, 0, -180, 180),
    color: asHex(t.color, f.color),
    vertical: asBool(t.vertical, false),
  };
}
