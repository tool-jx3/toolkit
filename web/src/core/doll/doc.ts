/** 立體人偶的資料：幾個人、家具、人偶圖的畫法。規格 docs/refactor/specs/pose-doll.md */
import { asArray, asBool, asHex, asInt, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import { hand } from './hands';
import { HELD, type Held, SCENERY, type Scenery } from './props';
import {
  BODY_KEYS,
  type Body,
  FINGER_KEYS,
  type Fingers,
  JOINTS,
  type Joints,
  SIDES,
  type Side,
  STANDARD,
  type V3,
  zeroJoints,
} from './skeleton';

export const MAX_FIGURES = 4;
export const MAX_THINGS = 12;

export interface Hold {
  kind: Held | 'none';
  /** 百分比 */
  size: number;
  /** 沿著握把上下移（公分） */
  slide: number;
  turn: V3;
  /** 弓拉開多少 */
  pull: number;
}
export const EMPTY: Hold = { kind: 'none', size: 100, slide: 0, turn: [0, 0, 0], pull: 0 };

/** 另一隻手跟著這隻手（雙手握同一把）：在握著的那隻手的座標裡 */
export interface Bond {
  side: Side;
  p: V3;
  q: [number, number, number, number];
}
export interface Figure {
  id: string;
  /** 從哪一個姿勢來的（給提示詞用）；'' ＝自己調的 */
  pose: string;
  /** 站在哪裡（公分）、面向哪裡（度，往自己的左邊轉是正的） */
  x: number;
  z: number;
  turn: number;
  /** 最低的地方離地多高 */
  lift: number;
  /** 骨盆離中心多遠 */
  hip: [number, number];
  joints: Joints;
  hands: Record<Side, Fingers>;
  held: Record<Side, Hold>;
  bond: Bond | null;
  body: Body;
  color: string;
  propColor: string;
}
export interface Thing {
  id: string;
  kind: Scenery;
  x: number;
  z: number;
  turn: number;
  size: number;
  /** 高度另外調（百分比） */
  tall: number;
  raise: number;
  color: string;
}

export const SHADES = ['clay', 'flat', 'paper'] as const;
export type Shade = (typeof SHADES)[number];
export const DETAILS = ['all', 'body', 'outline'] as const;
export type Detail = (typeof DETAILS)[number];
export const ASPECTS = ['1:1', '3:4', '2:3', '9:16', '4:3', '3:2', '16:9'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number);
  return w! / h!;
};

/** 人偶的樣子：木頭關節人偶、人體 */
export const FLESHES = ['wood', 'human'] as const;
export type Flesh = (typeof FLESHES)[number];

export interface DollDoc {
  title: string;
  figures: Figure[];
  things: Thing[];
  flesh: Flesh;
  /** 人偶圖：陰影、單色、白底紙；線條 */
  shade: Shade;
  lines: boolean;
  lineWidth: number;
  detail: Detail;
  cross: boolean;
  ink: string;
  /** 光從哪裡來（度） */
  sun: number;
  sunHeight: number;
  sunPower: number;
  shadow: boolean;
  grid: boolean;
  backdrop: boolean;
  background: string;
  /** 深度圖 */
  depthFloor: boolean;
  depthFar: number;
  /** 骨架 */
  boneWidth: number;
  boneHands: boolean;
  boneHidden: boolean;
  /** 線稿：黑底白線或白底黑線 */
  lineart: 'white' | 'black';
  /** 道具與家具要不要畫進深度圖、線稿 */
  props: boolean;
  aspect: Aspect;
  /** 長邊（px） */
  long: number;
}

export const FIGURE_COLORS = ['#e4c9ae', '#a9c1d9', '#c9b6dc', '#b4d0b0'] as const;
export const PROP_COLOR = '#8f8a86';
export const THING_COLOR = '#b9b2a8';
export const newId = (prefix: string): string =>
  `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;

export const plainFigure = (id: string, color: string = FIGURE_COLORS[0]): Figure => ({
  id,
  pose: '',
  x: 0,
  z: 0,
  turn: 0,
  lift: 0,
  hip: [0, 0],
  joints: zeroJoints(),
  hands: { L: hand('relax'), R: hand('relax') },
  held: { L: { ...EMPTY }, R: { ...EMPTY } },
  bond: null,
  body: { ...STANDARD },
  color,
  propColor: PROP_COLOR,
});

/** 一打開就看到的姿勢：姿勢庫的「三七步」算好的角度（這裡不能引用姿勢庫，會繞回來） */
const START: Partial<Joints> = {
  hips: [0, -6, 5],
  waist: [0, 2, -4.5],
  chest: [0, 2, -4.5],
  neck: [1.4, 3.6, 1.8],
  head: [1.7, 4.4, 2.2],
  armL: [2, 0, 9],
  foreL: [-14, 0, 0],
  thighL: [-5.3, 7, -8],
  shinL: [14.5, 0, 0],
  footL: [-9.6, 7.8, 3.6],
  armR: [-8, 0, 13],
  foreR: [-22, 0, 0],
  thighR: [-18, 6.6, 11.4],
  shinR: [21.2, 0, 0],
  footR: [-2.7, 12.2, -3.8],
};
export const START_POSE = 'contrapposto';
const startFigure = (): Figure => ({
  ...plainFigure('f1'),
  pose: START_POSE,
  hip: [4, 0],
  joints: { ...zeroJoints(), ...structuredClone(START) },
});

export const initialDoc = (): DollDoc => ({
  title: '',
  figures: [startFigure()],
  things: [],
  flesh: 'wood',
  shade: 'clay',
  lines: true,
  lineWidth: 100,
  detail: 'all',
  cross: true,
  ink: '#2b2622',
  sun: 325,
  sunHeight: 50,
  sunPower: 100,
  shadow: true,
  grid: false,
  backdrop: true,
  background: '#ffffff',
  depthFloor: false,
  depthFar: 25,
  boneWidth: 100,
  boneHands: true,
  boneHidden: false,
  lineart: 'white',
  props: true,
  aspect: '3:4',
  long: 1536,
});

const triple = (v: unknown, limit: number): V3 =>
  [0, 1, 2].map((i) => asNumber(asArray(v)[i], 0, -limit, limit)) as V3;
export const jointsOf = (raw: unknown): Joints => {
  const r = asRecord(raw);
  return Object.fromEntries(JOINTS.map((j) => [j, triple(r[j], 360)])) as unknown as Joints;
};
export const fingersOf = (raw: unknown): Fingers => {
  const r = asRecord(raw);
  const d = hand('relax');
  return Object.fromEntries(
    FINGER_KEYS.map((k) => [k, asNumber(r[k], d[k], k === 'thumb' ? -100 : 0, 100)]),
  ) as unknown as Fingers;
};
export const holdOf = (raw: unknown): Hold => {
  const r = asRecord(raw);
  return {
    kind: asOneOf(r.kind, ['none', ...HELD] as const, 'none'),
    size: asNumber(r.size, 100, 30, 250),
    slide: asNumber(r.slide, 0, -60, 60),
    turn: triple(r.turn, 180),
    pull: asNumber(r.pull, 0, 0, 100),
  };
};
export const BODY_RANGE: Record<keyof Body, readonly [number, number]> = {
  height: [60, 260],
  head: [60, 300],
  shoulder: [60, 170],
  chest: [60, 180],
  waist: [50, 220],
  hip: [60, 180],
  arm: [50, 150],
  leg: [30, 150],
  limb: [50, 200],
  hand: [60, 200],
  muscle: [0, 200],
  fat: [0, 200],
  bust: [0, 100],
};
export const bodyOf = (raw: unknown): Body => {
  const r = asRecord(raw);
  return Object.fromEntries(
    BODY_KEYS.map((k) => [k, asNumber(r[k], STANDARD[k], ...BODY_RANGE[k])]),
  ) as unknown as Body;
};
const bondOf = (raw: unknown): Bond | null => {
  const r = asRecord(raw);
  const q = asArray(r.q).map((v) => asNumber(v, 0, -1, 1));
  if ((r.side !== 'L' && r.side !== 'R') || q.length !== 4 || Math.hypot(...q) < 0.5) return null;
  return { side: r.side, p: triple(r.p, 400), q: q as Bond['q'] };
};
export const SPREAD = 400;
export function figureOf(raw: unknown, i = 0): Figure {
  const r = asRecord(raw);
  const hands = asRecord(r.hands);
  const held = asRecord(r.held);
  const hip = asArray(r.hip);
  return {
    id: asText(r.id, '', 40),
    pose: asText(r.pose, '', 40),
    x: asNumber(r.x, 0, -SPREAD, SPREAD),
    z: asNumber(r.z, 0, -SPREAD, SPREAD),
    turn: asNumber(r.turn, 0, -360, 360),
    lift: asNumber(r.lift, 0, 0, 200),
    hip: [asNumber(hip[0], 0, -200, 200), asNumber(hip[1], 0, -200, 200)],
    joints: jointsOf(r.joints),
    hands: Object.fromEntries(SIDES.map((s) => [s, fingersOf(hands[s])])) as Figure['hands'],
    held: Object.fromEntries(SIDES.map((s) => [s, holdOf(held[s])])) as Figure['held'],
    bond: bondOf(r.bond),
    body: bodyOf(r.body),
    color: asHex(r.color, FIGURE_COLORS[i % FIGURE_COLORS.length]!),
    propColor: asHex(r.propColor, PROP_COLOR),
  };
}
/** 編號重複或缺的補新的 */
function withIds<T extends { id: string }>(list: T[], prefix: string): T[] {
  const seen = new Set<string>();
  return list.map((v, i) => {
    let id = v.id;
    while (!id || seen.has(id)) id = `${prefix}${i}-${seen.size}`;
    seen.add(id);
    return { ...v, id };
  });
}

export function normalizeDoc(raw: unknown): DollDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const num = (key: keyof DollDoc, min: number, max: number) =>
    asNumber(r[key], d[key] as number, min, max);
  const yes = (key: keyof DollDoc) => asBool(r[key], d[key] as boolean);
  const figures = withIds(asArray(r.figures).slice(0, MAX_FIGURES).map(figureOf), 'f');
  return {
    title: asText(r.title, '', 40),
    figures: figures.length ? figures : d.figures,
    things: withIds(
      asArray(r.things)
        .slice(0, MAX_THINGS)
        .map((v) => {
          const t = asRecord(v);
          return {
            id: asText(t.id, '', 40),
            kind: asOneOf(t.kind, SCENERY, 'box'),
            x: asNumber(t.x, 0, -SPREAD, SPREAD),
            z: asNumber(t.z, 0, -SPREAD, SPREAD),
            turn: asNumber(t.turn, 0, -360, 360),
            size: asNumber(t.size, 100, 30, 300),
            tall: asNumber(t.tall, 100, 10, 300),
            raise: asNumber(t.raise, 0, 0, 200),
            color: asHex(t.color, THING_COLOR),
          };
        }),
      't',
    ),
    flesh: asOneOf(r.flesh, FLESHES, d.flesh),
    shade: asOneOf(r.shade, SHADES, d.shade),
    lines: yes('lines'),
    lineWidth: num('lineWidth', 40, 300),
    detail: asOneOf(r.detail, DETAILS, d.detail),
    cross: yes('cross'),
    ink: asHex(r.ink, d.ink),
    sun: num('sun', 0, 360),
    sunHeight: num('sunHeight', 5, 90),
    sunPower: num('sunPower', 20, 200),
    shadow: yes('shadow'),
    grid: yes('grid'),
    backdrop: yes('backdrop'),
    background: asHex(r.background, d.background),
    depthFloor: yes('depthFloor'),
    depthFar: num('depthFar', 0, 80),
    boneWidth: num('boneWidth', 40, 250),
    boneHands: yes('boneHands'),
    boneHidden: yes('boneHidden'),
    lineart: asOneOf(r.lineart, ['white', 'black'] as const, d.lineart),
    props: yes('props'),
    aspect: asOneOf(r.aspect, ASPECTS, d.aspect),
    long: asInt(r.long, d.long, 256, 4096),
  };
}

export function frameSize(d: Pick<DollDoc, 'aspect' | 'long'>): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  /* 8 的倍數：畫圖 AI 的尺寸多半要求這樣 */
  const round = (v: number) => Math.max(8, Math.round(v / 8) * 8);
  return a >= 1
    ? { width: round(d.long), height: round(d.long / a) }
    : { width: round(d.long * a), height: round(d.long) };
}
