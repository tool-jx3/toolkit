import {
  asCaption,
  asColors,
  asLook,
  asMood,
  asProps,
  type Caption,
  type Character,
  makeCaption,
  makeIds,
  makeMood,
  makeProp,
  type Prop,
  sampleCharacter,
  uid,
} from '@/core/chibi/character';
import { MOTIONS, type MotionId } from '@/core/chibi/motion';
import { type Mood, POSES, type PoseId } from '@/core/chibi/parts';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { STARTERS, TEMPLATES, type Template } from './presets';

export const TOOL_ID = 'chibi-sticker';
/** 每一張的邊長；一半剛好是 Discord 貼圖要的 320 */
export const SIZE = 640;
export const MAX_CARDS = 40;
export const MAX_PROPS = 8;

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
export type FrameId = keyof typeof FRAMES;

export interface Frame {
  /** 100 時臉寬約 500 px */
  zoom: number;
  x: number;
  y: number;
  tilt: number;
  turn: number;
  mirror: boolean;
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
  motion: MotionId;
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

/* ---------- 讀回 ---------- */
const AREA = { width: SIZE, height: SIZE };
function asCard(raw: unknown, id: string): Card {
  const c = asRecord(raw);
  const fr = asRecord(c.frame);
  const ff = makeFrame();
  return {
    id,
    name: asText(c.name, '', 20),
    mood: asMood(c.mood),
    pose: asOneOf(c.pose, POSES, 'down'),
    flip: asBool(c.flip, false),
    props: asProps(c.props, MAX_PROPS, AREA),
    caption: asCaption(c.caption, AREA),
    frame: {
      zoom: asInt(fr.zoom, ff.zoom, 30, 220),
      x: asInt(fr.x, ff.x, 0, SIZE),
      y: asInt(fr.y, ff.y, 0, SIZE),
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
  const cardId = makeIds('c');
  const cards = Array.isArray(d.cards)
    ? d.cards.slice(0, MAX_CARDS).map((v) => asCard(v, cardId(asRecord(v).id)))
    : [];
  return {
    name: asText(d.name, f.name, 40),
    look: d.look === undefined ? f.look : asLook(d.look),
    colors: asColors(d.colors, f.colors),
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
