import type { AssetImageRef } from '@/core/assets';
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
import type { Mood } from '@/core/chibi/parts';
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
import { FURS, type Fur } from './critters';
import { ITEM_COLOR } from './items';
import { asTrigger } from './keys';
import {
  CRITTERS,
  type CritterId,
  DESKS,
  DEVICES,
  type DeskId,
  type DeviceId,
  FXS,
  type FxId,
  HANDS,
  type HandId,
  ITEMS,
  type ItemId,
  PET_POSES,
  type PetPose,
  SOURCES,
} from './parts';
import {
  type ActTemplate,
  DEFAULT_REACTIONS,
  REACTIONS,
  type Sample,
  SETS,
  type SetTemplate,
} from './presets';

export const TOOL_ID = 'typing-pet';
/** Typing Pet 建議的大小 */
export const W = 800;
export const H = 500;
/** Typing Pet 最多 20 個反應 */
export const MAX_REACTIONS = 20;
export const FPS: readonly number[] = [8, 12, 15, 20];
export const MAX_PROPS = 6;
export const MAX_ITEMS = 10;
export const STATES = ['base', 'left', 'right'] as const;
export type StateId = (typeof STATES)[number];
export const isState = (id: string): id is StateId => (STATES as readonly string[]).includes(id);

/** 一張反應圖：平常、左手、右手，或按了某個鍵 */
export interface Act {
  id: string;
  name: string;
  trigger: string;
  mood: Mood;
  pose: PetPose;
  /** 手勢左右對調 */
  flip: boolean;
  fx: FxId;
  /** 空的＝照特效原本的顏色 */
  fxColor: string;
  props: Prop[];
  caption: Caption;
  motion: MotionId;
  tilt: number;
  turn: number;
  /** 往旁邊、往下移（人物的座標） */
  dx: number;
  dy: number;
  /** 自己的圖：這一張要換的圖 */
  image: AssetImageRef | null;
}
export interface Item {
  id: string;
  kind: ItemId;
  x: number;
  y: number;
  size: number;
  rotate: number;
  color: string;
  mirror: boolean;
}
export interface PetDoc extends Character {
  source: (typeof SOURCES)[number];
  critter: Fur & { kind: CritterId /** 戴著人物的帽子、眼鏡 */; wear: boolean };
  /** 自己的圖：位置是人物的座標，size 是高度 % */
  picture: {
    ref: AssetImageRef | null;
    x: number;
    y: number;
    size: number;
    mirror: boolean;
    /** 手從哪裡伸出來 */
    armX: number;
    armY: number;
  };
  hands: { kind: HandId; color: string; sleeve: string; lift: number };
  desk: { kind: DeskId; color: string; trim: string; width: number };
  device: { kind: DeviceId; color: string; trim: string };
  items: Item[];
  view: { zoom: number; x: number; y: number };
  style: {
    line: number;
    edge: number;
    edgeColor: string;
    eyeSize: number;
    /** 空的＝透明 */
    back: string;
    speed: number;
    power: number;
    /** 每按一下跳多高（0＝不跳；Typing Pet 自己會跳，這裡是預覽、網頁版、動圖用的） */
    hop: number;
  };
  /** 網頁版、OBS 版 */
  play: {
    /** 反應停幾秒（十分之一秒） */
    stay: number;
    /** 顯示打了幾下 */
    count: boolean;
    /** 沒有接上時自己打字（OBS 版） */
    auto: boolean;
    port: number;
  };
  pack: { moving: boolean; fps: number };
  /** 前三張固定是平常、左手、右手 */
  acts: Act[];
}

export const makeAct = (t: ActTemplate, id = uid()): Act => ({
  id,
  name: t.name,
  trigger: t.key ?? '',
  mood: makeMood(t.mood),
  pose: t.pose ?? 'rest',
  flip: t.flip ?? false,
  fx: t.fx ?? 'none',
  fxColor: t.fxColor ?? '',
  props: (t.props ?? []).map(([kind, x, y, size, over], i) =>
    makeProp(kind, { id: `${id}-${i + 1}`, x, y, size, ...over }),
  ),
  caption: makeCaption({ x: 400, y: 70, size: 76, ...t.caption }),
  motion: t.motion ?? 'breathe',
  tilt: t.tilt ?? 0,
  turn: t.turn ?? 0,
  dx: 0,
  dy: 0,
  image: null,
});
export const makeItem = (kind: ItemId, over: Partial<Item> = {}): Item => ({
  id: uid(),
  kind,
  x: 660,
  y: 400,
  size: 100,
  rotate: 0,
  color: ITEM_COLOR[kind],
  mirror: false,
  ...over,
});
export const baseActs = (): Act[] => [
  makeAct({ name: '平常', mood: { mouth: 'cat' }, motion: 'breathe' }, 'base'),
  makeAct(
    { name: '左手', mood: { mouth: 'open' }, pose: 'left', fx: 'tap', motion: 'none' },
    'left',
  ),
  makeAct(
    { name: '右手', mood: { mouth: 'open' }, pose: 'right', fx: 'tap', motion: 'none' },
    'right',
  ),
];
export const initialDoc = (): PetDoc => ({
  ...sampleCharacter(0),
  source: 'chibi',
  critter: { kind: 'cat', ...furOf('cat'), wear: true },
  picture: { ref: null, x: 0, y: 40, size: 100, mirror: false, armX: 112, armY: 238 },
  hands: { kind: 'auto', color: '', sleeve: '', lift: 45 },
  desk: { kind: 'plain', color: '#ffffff', trim: '#cfd6e4', width: 580 },
  device: { kind: 'keyboard', color: '#eef1f7', trim: '#ffffff' },
  items: [
    makeItem('mug', { id: 'i1', x: 162, y: 396, size: 96 }),
    makeItem('dice', { id: 'i2', x: 640, y: 400, size: 92 }),
  ],
  view: { zoom: 100, x: 0, y: 0 },
  style: {
    line: 14,
    edge: 0,
    edgeColor: '#ffffff',
    eyeSize: 100,
    back: '',
    speed: 100,
    power: 100,
    hop: 2,
  },
  play: { stay: 14, count: true, auto: true, port: 16899 },
  pack: { moving: true, fps: 12 },
  acts: [
    ...baseActs(),
    ...DEFAULT_REACTIONS.map((name, i) =>
      makeAct(REACTIONS.find((r) => r.name === name)!, `r${i + 1}`),
    ),
  ],
});
export function furOf(id: CritterId): Fur {
  const { fur, belly, patch, nose } = FURS[id];
  return { fur, belly, patch, nose };
}
/** 平常、左手、右手以外的 */
export const reactionsOf = (d: Pick<PetDoc, 'acts'>): Act[] => d.acts.slice(STATES.length);
/** 用到的圖 */
export const imageIds = (d: PetDoc): (string | undefined)[] => [
  d.picture.ref?.id,
  ...d.acts.map((a) => a.image?.id),
];
/** 重複的按鍵（Typing Pet 不收） */
export function sameKeys(d: Pick<PetDoc, 'acts'>): string[] {
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const { trigger } of reactionsOf(d)) {
    if (trigger && seen.has(trigger)) twice.add(trigger);
    seen.add(trigger);
  }
  return [...twice];
}

/** 整套場景：桌子、桌上的東西、擺設 */
export function applySet(d: PetDoc, s: SetTemplate): void {
  const [kind, color, trim] = s.desk;
  d.desk = { kind, color, trim, width: d.desk.width };
  d.device = { kind: s.device[0], color: s.device[1], trim: s.device[2] };
  d.items = s.items.map(([k, x, y, size, c]) =>
    makeItem(k, { x, y, size, color: c ?? ITEM_COLOR[k] }),
  );
}
/** 整套範例：換人物（或小動物）與場景，反應不動 */
export function applySample(d: PetDoc, s: Sample): void {
  if (s.critter) {
    d.source = 'critter';
    d.critter = { kind: s.critter, ...furOf(s.critter), wear: false };
  } else {
    d.source = 'chibi';
    Object.assign(d, sampleCharacter(s.who ?? 0));
  }
  d.name = s.name;
  applySet(d, SETS.find((x) => x.name === s.set)!);
}

/* ---------- 讀回 ---------- */
const AREA = { width: W, height: H };
function asAct(raw: unknown, f: Act): Act {
  const a = asRecord(raw);
  return {
    id: f.id,
    name: isState(f.id) ? f.name : asText(a.name, '', 20),
    trigger: isState(f.id) ? '' : asTrigger(a.trigger),
    mood: asMood(a.mood, f.mood),
    pose: asOneOf(a.pose, PET_POSES, f.pose),
    flip: asBool(a.flip, false),
    fx: asOneOf(a.fx, FXS, f.fx),
    fxColor: asHex(a.fxColor, ''),
    props: asProps(a.props, MAX_PROPS, AREA),
    caption: asCaption(a.caption, AREA, f.caption),
    motion: asOneOf(a.motion, MOTIONS, f.motion),
    tilt: asInt(a.tilt, 0, -45, 45),
    turn: asInt(a.turn, 0, -100, 100),
    dx: asInt(a.dx, 0, -400, 400),
    dy: asInt(a.dy, 0, -300, 400),
    image: asImageRef(a.image),
  };
}
export function normalize(raw: unknown): PetDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const [c, p, h, desk, dev, v, s, play, pack] = [
    d.critter,
    d.picture,
    d.hands,
    d.desk,
    d.device,
    d.view,
    d.style,
    d.play,
    d.pack,
  ].map(asRecord) as Record<string, unknown>[] & { length: 9 };
  const kind = asOneOf(c!.kind, CRITTERS, f.critter.kind);
  const fur = furOf(kind);
  const base = baseActs();
  const list = Array.isArray(d.acts) ? d.acts : f.acts;
  const actId = makeIds('r');
  const itemId = makeIds('i');
  for (const id of STATES) actId(id);
  return {
    name: asText(d.name, f.name, 40),
    look: d.look === undefined ? f.look : asLook(d.look),
    colors: asColors(d.colors, f.colors),
    source: asOneOf(d.source, SOURCES, f.source),
    critter: {
      kind,
      fur: asHex(c!.fur, fur.fur),
      belly: asHex(c!.belly, fur.belly),
      patch: asHex(c!.patch, fur.patch),
      nose: asHex(c!.nose, fur.nose),
      wear: asBool(c!.wear, true),
    },
    picture: {
      ref: asImageRef(p!.ref),
      x: asInt(p!.x, f.picture.x, -700, 700),
      y: asInt(p!.y, f.picture.y, -600, 900),
      size: asInt(p!.size, f.picture.size, 20, 400),
      mirror: asBool(p!.mirror, false),
      armX: asInt(p!.armX, f.picture.armX, 0, 320),
      armY: asInt(p!.armY, f.picture.armY, 80, 360),
    },
    hands: {
      kind: asOneOf(h!.kind, HANDS, 'auto'),
      color: asHex(h!.color, ''),
      sleeve: asHex(h!.sleeve, ''),
      lift: asInt(h!.lift, f.hands.lift, 0, 100),
    },
    desk: {
      kind: asOneOf(desk!.kind, DESKS, f.desk.kind),
      color: asHex(desk!.color, f.desk.color),
      trim: asHex(desk!.trim, f.desk.trim),
      width: asInt(desk!.width, f.desk.width, 340, 780),
    },
    device: {
      kind: asOneOf(dev!.kind, DEVICES, f.device.kind),
      color: asHex(dev!.color, f.device.color),
      trim: asHex(dev!.trim, f.device.trim),
    },
    items: (Array.isArray(d.items) ? d.items : f.items).slice(0, MAX_ITEMS).map((raw) => {
      const i = asRecord(raw);
      const k = asOneOf(i.kind, ITEMS, 'mug');
      const g = makeItem(k);
      return {
        id: itemId(i.id),
        kind: k,
        x: asInt(i.x, g.x, 0, W),
        y: asInt(i.y, g.y, 0, H),
        size: asInt(i.size, g.size, 30, 300),
        rotate: asInt(i.rotate, 0, -180, 180),
        color: asHex(i.color, g.color),
        mirror: asBool(i.mirror, false),
      };
    }),
    view: {
      zoom: asInt(v!.zoom, 100, 50, 200),
      x: asInt(v!.x, 0, -300, 300),
      y: asInt(v!.y, 0, -300, 300),
    },
    style: {
      line: asInt(s!.line, f.style.line, 6, 24),
      edge: asInt(s!.edge, f.style.edge, 0, 24),
      edgeColor: asHex(s!.edgeColor, f.style.edgeColor),
      eyeSize: asInt(s!.eyeSize, f.style.eyeSize, 70, 125),
      back: asHex(s!.back, ''),
      speed: asInt(s!.speed, 100, 50, 200),
      power: asInt(s!.power, 100, 0, 200),
      hop: asInt(s!.hop, f.style.hop, 0, 3),
    },
    play: {
      stay: asInt(play!.stay, f.play.stay, 3, 60),
      count: asBool(play!.count, true),
      auto: asBool(play!.auto, true),
      port: asInt(play!.port, f.play.port, 1, 65535),
    },
    pack: {
      moving: asBool(pack!.moving, true),
      fps: FPS.includes(Number(pack!.fps)) ? Number(pack!.fps) : f.pack.fps,
    },
    acts: [
      ...base.map((b, i) => asAct(list[i], b)),
      ...asArray(list)
        .slice(STATES.length, STATES.length + MAX_REACTIONS)
        .map((a) => asAct(a, makeAct({ name: '' }, actId(asRecord(a).id)))),
    ],
  };
}
export const tool = createDocTool<PetDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
