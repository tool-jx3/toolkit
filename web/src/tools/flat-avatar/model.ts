import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  BACKS,
  BANGS,
  BEHINDS,
  BROWS,
  CLOTHES,
  COLORS,
  type Colors,
  EARRINGS,
  EARS,
  EYES,
  FACES,
  FACEWEAR,
  GEARS,
  HANDS,
  HATS,
  type HandId,
  HORNS,
  LASHES,
  type Look,
  MARKS,
  MOUTHS,
  NECKS,
  PUPILS,
  SHAPES,
  type ShapeId,
  SIDES,
  STICKERS,
  type StickerId,
  TOPS,
} from '@/core/flat/parts';
import { type SharedHead, withHead } from '@/core/flat/share';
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
import { asImageRef } from '@/ui/DocImage';
import { PALETTES, SAMPLES } from './presets';

export const TOOL_ID = 'flat-avatar';
/** 成品的邊長 */
export const SIZE = 900;
export const MAX_STICKERS = 12;
export const MAX_KEPT = 24;

/** 構圖：放大（%）、位置（px，圖的座標）、歪頭與轉頭 */
export interface Frame {
  zoom: number;
  x: number;
  y: number;
  tilt: number;
  turn: number;
  mirror: boolean;
  /** 眼睛大小，% */
  eyeSize: number;
}
export interface Hand {
  kind: HandId;
  x: number;
  y: number;
  size: number;
  rotate: number;
  mirror: boolean;
  /** 戴手套（用配件的顏色） */
  glove: boolean;
}
export interface Sticker {
  id: string;
  kind: StickerId;
  x: number;
  y: number;
  size: number;
  rotate: number;
  color: string;
  /** 放在人物後面 */
  behind: boolean;
  emblem: EmblemId;
  text: string;
  image: AssetImageRef | null;
}
export interface Avatar {
  name: string;
  look: Look;
  colors: Colors;
  frame: Frame;
  hand: Hand;
  stickers: Sticker[];
}
export interface Style {
  shape: ShapeId;
  /** 外框的粗細、貼紙白邊的粗細（px，圖的座標） */
  ring: number;
  edge: number;
  dots: boolean;
  /** 沒有底色（只有人物） */
  clear: boolean;
}
export const LOCKS = ['face', 'hair', 'wear', 'colors', 'frame', 'stickers'] as const;
export type LockId = (typeof LOCKS)[number];
export interface AvatarDoc {
  now: Avatar;
  style: Style;
  /** 隨機時留著不換的 */
  locks: LockId[];
  kept: Avatar[];
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const makeSticker = (kind: StickerId, over: Partial<Sticker> = {}): Sticker => ({
  id: uid(),
  kind,
  x: 720,
  y: 640,
  size: 110,
  rotate: 0,
  color: '#ff5c86',
  behind: false,
  emblem: 'star5',
  text: '！？',
  image: null,
  ...over,
});
export const makeHand = (over: Partial<Hand> = {}): Hand => ({
  kind: 'none',
  x: 200,
  y: 640,
  size: 100,
  rotate: 0,
  mirror: false,
  glove: false,
  ...over,
});
export const makeFrame = (over: Partial<Frame> = {}): Frame => ({
  zoom: 128,
  x: 450,
  y: 480,
  tilt: 0,
  turn: 0,
  mirror: false,
  eyeSize: 100,
  ...over,
});
export const makeLook = (over: Partial<Look> = {}): Look => ({
  face: 'round',
  ear: 'none',
  lash: 'soft',
  eyeL: 'open',
  eyeR: 'open',
  pupil: 'oval',
  brow: 'soft',
  mouth: 'open',
  marks: [],
  bangs: 'full',
  side: 'long',
  backHair: 'bob',
  top: 'none',
  streak: false,
  hat: 'none',
  horn: 'none',
  gear: 'none',
  wear: 'none',
  clothes: 'hoodie',
  neck: 'none',
  earring: 'none',
  behind: 'none',
  ...over,
});

/* ---------- 隨機 ---------- */

/** 大多時候什麼都不戴 */
const maybe = <T extends string>(r: Random, list: readonly T[], chance: number): T =>
  r.next() < chance ? r.pick(list.slice(1)) : list[0]!;

export function rollLook(r: Random): Look {
  const mood = r.next();
  const lash = r.pick(LASHES);
  const both =
    mood < 0.62
      ? 'open'
      : mood < 0.74
        ? 'half'
        : mood < 0.82
          ? 'glare'
          : mood < 0.88
            ? 'wide'
            : mood < 0.94
              ? 'happy'
              : r.pick(['sleepy', 'teary', 'cross', 'spiral', 'blank'] as const);
  const wink = mood < 0.62 && r.next() < 0.16;
  const hat = maybe(r, HATS, 0.34);
  const covered = hat !== 'none';
  return {
    face: r.pick(FACES),
    ear: r.next() < 0.18 ? r.pick(['elf', 'elf', 'droop', 'fin'] as const) : 'none',
    lash,
    eyeL: both,
    eyeR: wink ? r.pick(['closed', 'happy', 'squeeze'] as const) : both,
    pupil: r.next() < 0.7 ? 'oval' : r.pick(PUPILS.slice(1, -1)),
    brow: both === 'glare' ? 'angry' : r.pick(BROWS),
    mouth: r.pick(MOUTHS.slice(1)),
    marks: MARKS.filter((m) => r.next() < (m === 'blush' ? 0.36 : 0.03)),
    bangs: r.pick(BANGS.slice(0, -1)),
    side: r.next() < 0.22 ? 'none' : r.pick(SIDES.slice(1)),
    backHair: r.pick(BACKS.slice(1)),
    top: covered ? 'none' : maybe(r, TOPS, 0.3),
    streak: r.next() < 0.3,
    hat,
    horn: covered ? 'none' : maybe(r, HORNS, 0.28),
    gear: covered ? 'none' : maybe(r, GEARS, 0.36),
    wear: maybe(r, FACEWEAR, 0.22),
    clothes: r.pick(CLOTHES),
    neck: maybe(r, NECKS, 0.4),
    earring: maybe(r, EARRINGS, 0.2),
    behind: maybe(r, BEHINDS, 0.14),
  };
}
export function rollFrame(r: Random): Frame {
  const side = r.pick([-1, 1]);
  return makeFrame({
    zoom: r.int(112, 158),
    x: 450 + side * r.int(0, 70),
    y: r.int(455, 520),
    tilt: r.int(-16, 16),
    turn: -side * r.int(0, 70),
  });
}
/** 貼圖放在圓圈邊上、人臉的外面 */
export function rollStickers(r: Random, colors: Colors): Sticker[] {
  if (r.next() < 0.4) return [];
  const kind = r.pick([
    'star',
    'heart',
    'butterfly',
    'fire',
    'sparkle',
    'flower',
    'bolt',
    'note',
    'dash',
    'stitch',
    'snow',
    'leaf',
    'rose',
    'feather',
    'paw',
    'candy',
    'ghost',
    'd20',
  ] as const);
  const at = r.pick([-1, 1]) > 0 ? 0 : 180;
  return Array.from({ length: r.int(1, 3) }, (_, i) => {
    const a = ((at + 14 + i * 21) * Math.PI) / 180;
    return makeSticker(kind, {
      id: `r${i + 1}`,
      x: Math.round(450 + Math.cos(a) * 345),
      y: Math.round(450 + Math.abs(Math.sin(a)) * 345),
      size: r.int(80, 130),
      rotate: r.int(-24, 24),
      color: r.pick([colors.accent, colors.accent, colors.streak]),
    });
  });
}
export function rollAvatar(
  seed: string | number,
  keep?: { now: Avatar; locks: readonly LockId[] },
): Avatar {
  const r = createRandom(`avatar-${seed}`);
  const held = (k: LockId): boolean => !!keep?.locks.includes(k);
  const look = rollLook(r);
  const colors = { ...r.pick(PALETTES).colors };
  const frame = rollFrame(r);
  const stickers = rollStickers(r, colors);
  const hand: Hand =
    r.next() < 0.2
      ? makeHand({
          kind: r.pick(HANDS.slice(1)),
          x: r.int(170, 260),
          y: r.int(610, 700),
          rotate: r.int(-10, 30),
          glove: r.next() < 0.5,
        })
      : makeHand();
  if (!keep) return { name: '', look, colors, frame, hand, stickers };
  const { now } = keep;
  const take = (keys: readonly (keyof Look)[]): Partial<Look> =>
    Object.fromEntries(keys.map((k) => [k, now.look[k]]));
  return {
    /* 範例的名字不跟著抽出來的人 */
    name: SAMPLES.some((s) => s.name === now.name) ? '' : now.name,
    look: {
      ...look,
      ...(held('face') ? take(FACE_KEYS) : {}),
      ...(held('hair') ? take(HAIR_KEYS) : {}),
      ...(held('wear') ? take(WEAR_KEYS) : {}),
    },
    colors: held('colors') ? now.colors : colors,
    frame: held('frame') ? now.frame : { ...frame, eyeSize: now.frame.eyeSize },
    hand: held('wear') ? now.hand : hand,
    stickers: held('stickers') ? now.stickers : stickers,
  };
}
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
export const WEAR_KEYS = [
  'hat',
  'horn',
  'gear',
  'wear',
  'clothes',
  'neck',
  'earring',
  'behind',
] as const;

/* ---------- 範例與讀回 ---------- */

export function sampleAvatar(index: number): Avatar {
  const s = SAMPLES[index] ?? SAMPLES[0]!;
  return {
    name: s.name,
    look: makeLook(s.look),
    colors: { ...PALETTES.find((p) => p.id === s.palette)!.colors, ...s.colors },
    frame: makeFrame(s.frame),
    hand: makeHand(s.hand),
    stickers: (s.stickers ?? []).map((x, i) => makeSticker(x.kind, { ...x, id: `s${i + 1}` })),
  };
}
export const initialDoc = (): AvatarDoc => ({
  now: sampleAvatar(0),
  style: { shape: 'circle', ring: 28, edge: 17, dots: true, clear: false },
  locks: [],
  kept: [],
});

function asLook(raw: unknown): Look {
  const l = asRecord(raw);
  const f = makeLook();
  return {
    face: asOneOf(l.face, FACES, f.face),
    ear: asOneOf(l.ear, EARS, f.ear),
    lash: asOneOf(l.lash, LASHES, f.lash),
    eyeL: asOneOf(l.eyeL, EYES, f.eyeL),
    eyeR: asOneOf(l.eyeR, EYES, f.eyeR),
    pupil: asOneOf(l.pupil, PUPILS, f.pupil),
    brow: asOneOf(l.brow, BROWS, f.brow),
    mouth: asOneOf(l.mouth, MOUTHS, f.mouth),
    marks: MARKS.filter((m) => asArray(l.marks).includes(m)),
    bangs: asOneOf(l.bangs, BANGS, f.bangs),
    side: asOneOf(l.side, SIDES, f.side),
    backHair: asOneOf(l.backHair, BACKS, f.backHair),
    top: asOneOf(l.top, TOPS, f.top),
    streak: asBool(l.streak, f.streak),
    hat: asOneOf(l.hat, HATS, f.hat),
    horn: asOneOf(l.horn, HORNS, f.horn),
    gear: asOneOf(l.gear, GEARS, f.gear),
    wear: asOneOf(l.wear, FACEWEAR, f.wear),
    clothes: asOneOf(l.clothes, CLOTHES, f.clothes),
    neck: asOneOf(l.neck, NECKS, f.neck),
    earring: asOneOf(l.earring, EARRINGS, f.earring),
    behind: asOneOf(l.behind, BEHINDS, f.behind),
  };
}
function asStickers(raw: unknown): Sticker[] {
  const ids = new Set<string>();
  return asArray(raw)
    .slice(0, MAX_STICKERS)
    .map((v, i) => {
      const s = asRecord(v);
      const f = makeSticker('star');
      let id = asText(s.id, '', 40);
      for (let n = i + 1; !id || ids.has(id); n++) id = `s${n}`;
      ids.add(id);
      return {
        id,
        kind: asOneOf(s.kind, STICKERS, 'star'),
        x: asInt(s.x, f.x, 0, SIZE),
        y: asInt(s.y, f.y, 0, SIZE),
        size: asInt(s.size, f.size, 30, 500),
        rotate: asInt(s.rotate, 0, -180, 180),
        color: asHex(s.color, f.color),
        behind: asBool(s.behind, false),
        emblem: asOneOf(s.emblem, EMBLEM_IDS, f.emblem),
        text: asText(s.text, f.text, 12),
        image: asImageRef(s.image),
      };
    });
}
function asAvatar(raw: unknown): Avatar {
  const a = asRecord(raw);
  const f = sampleAvatar(0);
  const c = asRecord(a.colors);
  const fr = asRecord(a.frame);
  const h = asRecord(a.hand);
  const [df, dh] = [makeFrame(), makeHand()];
  return {
    name: asText(a.name, '', 40),
    look: asLook(a.look),
    colors: Object.fromEntries(COLORS.map((k) => [k, asHex(c[k], f.colors[k])])) as Colors,
    frame: {
      zoom: asInt(fr.zoom, df.zoom, 50, 260),
      x: asInt(fr.x, df.x, 0, SIZE),
      y: asInt(fr.y, df.y, 0, SIZE),
      tilt: asInt(fr.tilt, df.tilt, -60, 60),
      turn: asInt(fr.turn, df.turn, -100, 100),
      mirror: asBool(fr.mirror, df.mirror),
      eyeSize: asInt(fr.eyeSize, df.eyeSize, 70, 130),
    },
    hand: {
      kind: asOneOf(h.kind, HANDS, 'none'),
      x: asInt(h.x, dh.x, 0, SIZE),
      y: asInt(h.y, dh.y, 0, SIZE),
      size: asInt(h.size, dh.size, 40, 220),
      rotate: asInt(h.rotate, dh.rotate, -180, 180),
      mirror: asBool(h.mirror, dh.mirror),
      glove: asBool(h.glove, dh.glove),
    },
    stickers: asStickers(a.stickers),
  };
}
export function normalize(raw: unknown): AvatarDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.style);
  return {
    now: d.now === undefined ? f.now : asAvatar(d.now),
    style: {
      shape: asOneOf(s.shape, SHAPES, f.style.shape),
      ring: asInt(s.ring, f.style.ring, 0, 80),
      edge: asInt(s.edge, f.style.edge, 0, 40),
      dots: asBool(s.dots, f.style.dots),
      clear: asBool(s.clear, f.style.clear),
    },
    locks: LOCKS.filter((k) => asArray(d.locks).includes(k)),
    kept: asArray(d.kept).slice(0, MAX_KEPT).map(asAvatar),
  };
}
/** 全身立繪的長髮（畫到腰以下）在頭像裡最接近的後髮 */
const LONG_HAIR: Record<string, Look['backHair']> = {
  twinlong: 'twin',
  ponylong: 'pony',
  braidlong: 'braids',
  wavylong: 'wavy',
};
/** 換上全身立繪的頭 */
export function fromFigure(h: SharedHead): Avatar {
  const a = withHead(tool.now().now, h);
  if (h.hairLength !== 'none') a.look.backHair = LONG_HAIR[h.hairLength] ?? 'long';
  return normalize({ now: { ...a, frame: { ...a.frame, eyeSize: h.eyeSize } } }).now;
}
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: AvatarDoc): (string | null | undefined)[] =>
  [d.now, ...d.kept].flatMap((a) =>
    a.stickers.map((s) => (s.kind === 'image' ? s.image?.id : null)),
  );
export const tool = createDocTool<AvatarDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
