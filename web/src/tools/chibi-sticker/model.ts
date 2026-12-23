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
  POSES,
  type PoseId,
  PROPS,
  type PropId,
} from './parts';
import {
  CHARACTERS,
  PALETTES,
  type PaletteId,
  STARTERS,
  TEMPLATES,
  type Template,
} from './presets';
import { PROP_COLOR } from './props';

export const TOOL_ID = 'chibi-sticker';
/** 每一張的邊長；一半剛好是 Discord 貼圖要的 320 */
export const SIZE = 640;
export const MAX_CARDS = 40;
export const MAX_PROPS = 8;

export const CAPTION_STYLES = ['double', 'outline', 'bubble', 'plain'] as const;
export const MOTIONS = [
  'none',
  'breathe',
  'bounce',
  'sway',
  'shake',
  'nod',
  'zoom',
  'float',
  'squash',
  'tilt',
  'peek',
] as const;
export const SCENES = [
  'none',
  'solid',
  'circle',
  'rays',
  'dots',
  'check',
  'stripes',
  'stars',
] as const;
export const FRAMES = {
  close: { zoom: 96, x: 326, y: 346 },
  head: { zoom: 74, x: 320, y: 338 },
  bust: { zoom: 62, x: 320, y: 318 },
  full: { zoom: 52, x: 320, y: 312 },
} as const;
export type MotionId = (typeof MOTIONS)[number];
export type FrameId = keyof typeof FRAMES;

export interface Character {
  name: string;
  look: Look;
  colors: Colors;
}
export interface Frame {
  /** 100 時臉寬約 500 px */
  zoom: number;
  x: number;
  y: number;
  tilt: number;
  turn: number;
  mirror: boolean;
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
export interface Card {
  id: string;
  name: string;
  mood: Mood;
  pose: PoseId;
  /** 手勢左右對調 */
  flip: boolean;
  props: Prop[];
  caption: Caption;
  frame: Frame;
  motion: (typeof MOTIONS)[number];
}
export interface Style {
  /** 外框粗細、貼紙白邊 */
  line: number;
  edge: number;
  edgeColor: string;
  eyeSize: number;
  scene: (typeof SCENES)[number];
  back: string;
  back2: string;
  /** 一覽圖的底色；空的＝透明 */
  sheetBack: string;
  /** 動作的快慢、幅度，% */
  speed: number;
  power: number;
}
export interface ChibiDoc extends Character {
  style: Style;
  cards: Card[];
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
export const makeFrame = (over: Partial<Frame> = {}): Frame => ({
  ...FRAMES.head,
  tilt: 0,
  turn: 0,
  mirror: false,
  ...over,
});

/** 照範本做一張（id 給固定的：範例與測試要每次一樣） */
export function makeCard(t: Template, id = uid()): Card {
  return {
    id,
    name: t.name,
    mood: makeMood(t.mood),
    pose: t.pose ?? 'down',
    flip: t.flip ?? false,
    props: (t.props ?? []).map(([kind, x, y, size, over], i) =>
      makeProp(kind, { id: `${id}-${i + 1}`, x, y, size, ...over }),
    ),
    caption: makeCaption(t.caption),
    frame: makeFrame({ ...FRAMES[t.frame ?? 'head'], ...t.at }),
    motion: t.motion ?? 'breathe',
  };
}
export const colorsOf = (id: PaletteId, over: Partial<Colors> = {}): Colors => ({
  ...PALETTES[id].colors,
  ...over,
});
export function sampleCharacter(index: number): Character {
  const s = CHARACTERS[index] ?? CHARACTERS[0]!;
  return { name: s.name, look: makeLook(s.look), colors: colorsOf(s.palette, s.colors) };
}
export const initialDoc = (): ChibiDoc => ({
  ...sampleCharacter(0),
  style: {
    line: 16,
    edge: 0,
    edgeColor: '#ffffff',
    eyeSize: 100,
    scene: 'none',
    back: '#ffe3ec',
    back2: '#ffd0de',
    sheetBack: '',
    speed: 100,
    power: 100,
  },
  cards: STARTERS.map((name, i) => makeCard(TEMPLATES.find((t) => t.name === name)!, `c${i + 1}`)),
});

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
function asLook(raw: unknown): Look {
  const l = asRecord(raw);
  const f = makeLook();
  return {
    ...(Object.fromEntries(
      PART_KEYS.map((k) => [k, asOneOf(l[k], LISTS[k] as readonly string[], f[k])]),
    ) as unknown as Look),
    details: DETAILS.filter((v) => asArray(l.details).includes(v)),
  };
}
const asSpot = (v: unknown, f: number): number => asInt(v, f, 0, SIZE);
/** 清單裡的 id 不重複 */
const makeIds = (prefix: string): ((raw: unknown) => string) => {
  const seen = new Set<string>();
  return (raw) => {
    let id = asText(raw, '', 40);
    for (let n = seen.size + 1; !id || seen.has(id); n++) id = `${prefix}${n}`;
    seen.add(id);
    return id;
  };
};
function asCard(raw: unknown, id: string): Card {
  const c = asRecord(raw);
  const m = asRecord(c.mood);
  const fm = makeMood();
  const t = asRecord(c.caption);
  const ft = makeCaption();
  const fr = asRecord(c.frame);
  const ff = makeFrame();
  const propId = makeIds('p');
  return {
    id,
    name: asText(c.name, '', 20),
    mood: {
      eyeL: asOneOf(m.eyeL, EYES, fm.eyeL),
      eyeR: asOneOf(m.eyeR, EYES, fm.eyeR),
      brow: asOneOf(m.brow, BROWS, fm.brow),
      mouth: asOneOf(m.mouth, MOUTHS, fm.mouth),
      blush: asOneOf(m.blush, BLUSHES, fm.blush),
      marks: MARKS.filter((v) => asArray(m.marks).includes(v)),
    },
    pose: asOneOf(c.pose, POSES, 'down'),
    flip: asBool(c.flip, false),
    props: asArray(c.props)
      .slice(0, MAX_PROPS)
      .map((v) => {
        const p = asRecord(v);
        const kind = asOneOf(p.kind, PROPS, 'sweat');
        const f = makeProp(kind);
        return {
          id: propId(p.id),
          kind,
          x: asSpot(p.x, f.x),
          y: asSpot(p.y, f.y),
          size: asInt(p.size, f.size, 30, 400),
          rotate: asInt(p.rotate, 0, -180, 180),
          color: asHex(p.color, f.color),
          mirror: asBool(p.mirror, false),
          behind: asBool(p.behind, false),
        };
      }),
    caption: {
      text: asText(t.text, '', 40),
      style: asOneOf(t.style, CAPTION_STYLES, ft.style),
      x: asSpot(t.x, ft.x),
      y: asSpot(t.y, ft.y),
      size: asInt(t.size, ft.size, 24, 200),
      rotate: asInt(t.rotate, 0, -180, 180),
      color: asHex(t.color, ft.color),
      vertical: asBool(t.vertical, false),
    },
    frame: {
      zoom: asInt(fr.zoom, ff.zoom, 30, 220),
      x: asSpot(fr.x, ff.x),
      y: asSpot(fr.y, ff.y),
      tilt: asInt(fr.tilt, 0, -60, 60),
      turn: asInt(fr.turn, 0, -100, 100),
      mirror: asBool(fr.mirror, false),
    },
    motion: asOneOf(c.motion, MOTIONS, 'breathe'),
  };
}
export function normalize(raw: unknown): ChibiDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.style);
  const c = asRecord(d.colors);
  const cardId = makeIds('c');
  const cards = Array.isArray(d.cards)
    ? d.cards.slice(0, MAX_CARDS).map((v) => asCard(v, cardId(asRecord(v).id)))
    : [];
  return {
    name: asText(d.name, f.name, 40),
    look: d.look === undefined ? f.look : asLook(d.look),
    colors: Object.fromEntries(COLORS.map((k) => [k, asHex(c[k], f.colors[k])])) as Colors,
    style: {
      line: asInt(s.line, f.style.line, 6, 28),
      edge: asInt(s.edge, f.style.edge, 0, 30),
      edgeColor: asHex(s.edgeColor, f.style.edgeColor),
      eyeSize: asInt(s.eyeSize, f.style.eyeSize, 70, 125),
      scene: asOneOf(s.scene, SCENES, f.style.scene),
      back: asHex(s.back, f.style.back),
      back2: asHex(s.back2, f.style.back2),
      sheetBack: asHex(s.sheetBack, f.style.sheetBack),
      speed: asInt(s.speed, f.style.speed, 50, 200),
      power: asInt(s.power, f.style.power, 0, 200),
    },
    /* 至少要有一張 */
    cards: cards.length ? cards : f.cards,
  };
}
export const tool = createDocTool<ChibiDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
