/** 手部動作參考的資料。規格 docs/refactor/specs/hand-motion.md */
import { ASPECTS, type Aspect, type DollDoc, initialDoc as dollInitial } from '@/core/doll/doc';
import {
  asArray,
  asBool,
  asHex,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { type Clip, clipAt, clipOf, FIRST, swapsOf } from './clips';
import { mirrorFrame } from './gestures';
import { HAND_TYPES, type HandType } from './hands';
import type { Frame } from './moves';
import { FAMILY, type FamilyId, type PropId } from './props';
import { offsetsOf } from './reach';
import { addBend, type Bend, FINGERS, STRAIGHT, wristTurn } from './rig';
import type { Shot } from './stage';

export { ASPECTS, aspectOf, frameSize } from '@/core/doll/doc';
export const TOOL_ID = 'hand-motion';

/** 自己調的：每根手指多彎多少、手腕多轉多少（度）、全部一起收緊或放鬆 */
export interface Tweak {
  fingers: Bend[];
  /** 往掌心彎、往小指歪、扭轉 */
  wrist: [number, number, number];
  curl: number;
}
export const LEADS = ['r', 'l'] as const;
export const SHADES = ['clay', 'flat', 'paper'] as const;

export interface HandDoc {
  title: string;
  clip: string;
  /** 停在第幾秒 */
  at: number;
  type: HandType;
  /** 主角是哪一隻手 */
  lead: (typeof LEADS)[number];
  /** 要不要畫另一隻手、手上的東西 */
  second: boolean;
  props: boolean;
  swap: Partial<Record<FamilyId, PropId>>;
  /** 主角、另一隻手 */
  tweak: [Tweak, Tweak];
  /** 胖瘦（−100～100） */
  plump: number;
  colors: { skin: string; nail: string; shell: string; joint: string; accent: string };
  shade: (typeof SHADES)[number];
  lines: boolean;
  lineWidth: number;
  folds: number;
  ink: string;
  sun: number;
  sunHeight: number;
  sunPower: number;
  shadow: boolean;
  backdrop: boolean;
  background: string;
  lineart: 'white' | 'black';
  depthFar: number;
  boneWidth: number;
  aspect: Aspect;
  long: number;
  /** 播放速度（百分比） */
  speed: number;
}
export const noTweak = (): Tweak => ({
  fingers: FINGERS.map(() => ({ ...STRAIGHT })),
  wrist: [0, 0, 0],
  curl: 0,
});
export const isTweaked = (t: Tweak): boolean =>
  t.curl !== 0 ||
  t.wrist.some((v) => v !== 0) ||
  t.fingers.some((f) => Object.values(f).some((v) => v !== 0));

export const SKINS = ['#f2d3bd', '#e6bfa2', '#c9966f', '#9a6a48', '#6b452f'] as const;
export const initialDoc = (): HandDoc => ({
  title: '',
  clip: FIRST,
  at: clipOf(FIRST)!.best,
  type: 'human',
  lead: 'r',
  second: true,
  props: true,
  swap: {},
  tweak: [noTweak(), noTweak()],
  plump: 0,
  colors: {
    skin: SKINS[1],
    nail: '#f0cfc0',
    shell: '#e9e6e0',
    joint: '#3a3f46',
    accent: '#e0662f',
  },
  shade: 'clay',
  lines: true,
  lineWidth: 100,
  folds: 60,
  ink: '#2b2622',
  sun: -35,
  sunHeight: 50,
  sunPower: 100,
  shadow: true,
  backdrop: false,
  background: '#ffffff',
  lineart: 'black',
  depthFar: 25,
  boneWidth: 100,
  aspect: '1:1',
  long: 1024,
  speed: 100,
});

/** 手腕三個方向最多多轉幾度 */
export const WRIST = [70, 35, 80] as const;
export function bendOf(raw: unknown, finger: number): Bend {
  const r = asRecord(raw);
  const range = offsetsOf(finger);
  const get = (k: keyof Bend) => Math.round(asNumber(r[k], 0, ...range[k]) * 10) / 10 || 0;
  return {
    root: get('root'),
    spread: get('spread'),
    mid: get('mid'),
    tip: get('tip'),
    roll: get('roll'),
  };
}
function tweakOf(raw: unknown): Tweak {
  const r = asRecord(raw);
  const list = asArray(r.fingers);
  const wrist = asArray(r.wrist);
  return {
    fingers: FINGERS.map((_, i) => bendOf(list[i], i)),
    wrist: WRIST.map((m, i) => asNumber(wrist[i], 0, -m, m)) as [number, number, number],
    curl: asNumber(r.curl, 0, -100, 100),
  };
}
export function normalize(raw: unknown): HandDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const colors = asRecord(r.colors);
  const swap = asRecord(r.swap);
  const tweak = asArray(r.tweak);
  const clip = clipOf(asText(r.clip, '', 40)) ?? clipOf(FIRST)!;
  return {
    title: asText(r.title, '', 40),
    clip: clip.id,
    at: asNumber(r.at, clip.best, 0, clip.seconds),
    type: asOneOf(r.type, HAND_TYPES, d.type),
    lead: asOneOf(r.lead, LEADS, d.lead),
    second: asBool(r.second, d.second),
    props: asBool(r.props, d.props),
    swap: Object.fromEntries(
      (Object.keys(FAMILY) as FamilyId[]).flatMap((f) => {
        const v = swap[f];
        const ok = swapsOf(f).find((id) => id === v);
        return ok ? [[f, ok]] : [];
      }),
    ),
    tweak: [tweakOf(tweak[0]), tweakOf(tweak[1])],
    plump: asNumber(r.plump, 0, -100, 100),
    colors: {
      skin: asHex(colors.skin, d.colors.skin),
      nail: asHex(colors.nail, d.colors.nail),
      shell: asHex(colors.shell, d.colors.shell),
      joint: asHex(colors.joint, d.colors.joint),
      accent: asHex(colors.accent, d.colors.accent),
    },
    shade: asOneOf(r.shade, SHADES, d.shade),
    lines: asBool(r.lines, d.lines),
    lineWidth: asNumber(r.lineWidth, d.lineWidth, 40, 300),
    folds: asNumber(r.folds, d.folds, 0, 100),
    ink: asHex(r.ink, d.ink),
    sun: asNumber(r.sun, d.sun, -180, 180),
    sunHeight: asNumber(r.sunHeight, d.sunHeight, -30, 90),
    sunPower: asNumber(r.sunPower, d.sunPower, 20, 200),
    shadow: asBool(r.shadow, d.shadow),
    backdrop: asBool(r.backdrop, d.backdrop),
    background: asHex(r.background, d.background),
    lineart: asOneOf(r.lineart, ['white', 'black'] as const, d.lineart),
    depthFar: asNumber(r.depthFar, d.depthFar, 0, 80),
    boneWidth: asNumber(r.boneWidth, d.boneWidth, 40, 250),
    aspect: asOneOf(r.aspect, ASPECTS, d.aspect),
    long: asNumber(r.long, d.long, 256, 4096),
    speed: asNumber(r.speed, d.speed, 20, 200),
  };
}
export const tool = createDocTool<HandDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const clipNow = (d: Pick<HandDoc, 'clip'>): Clip => clipOf(d.clip) ?? clipOf(FIRST)!;

/* ---------- 給畫面的 ---------- */

/** 畫法沿用人偶的那一套；沒有人偶、沒有家具 */
export const dollOf = (d: HandDoc): DollDoc => ({
  ...dollInitial(),
  figures: [],
  things: [],
  shade: d.shade,
  lines: d.lines,
  lineWidth: d.lineWidth,
  detail: 'all',
  ink: d.ink,
  sun: d.sun,
  sunHeight: d.sunHeight,
  sunPower: d.sunPower,
  shadow: d.shadow,
  grid: false,
  backdrop: d.backdrop,
  background: d.background,
  depthFar: d.depthFar,
  boneWidth: d.boneWidth,
  lineart: d.lineart,
  props: true,
  aspect: d.aspect,
  long: d.long,
});
/** 收緊時每一節多彎幾度（100％） */
export const curlOf = (finger: number, curl: number): Pick<Bend, 'root' | 'mid' | 'tip'> => {
  const k = (curl / 100) * (FINGERS[finger] === 'thumb' ? 0.5 : 1);
  return { root: 45 * k, mid: 55 * k, tip: 35 * k };
};
function tweaked(joints: Frame['hands'][number]['joints'], t: Tweak): void {
  t.fingers.forEach((b, i) => {
    const more = curlOf(i, t.curl);
    addBend(joints, i, {
      ...b,
      root: b.root + more.root,
      mid: b.mid + more.mid,
      tip: b.tip + more.tip,
    });
  });
}
/** 第幾秒的樣子，自己調的也算進去 */
export function frameAt(d: HandDoc, seconds: number): Frame {
  const f = clipAt(d.clip, seconds, d.swap);
  f.hands = f.hands.slice(0, d.second ? 2 : 1).map((h, i) => {
    const t = d.tweak[i as 0 | 1];
    if (!isTweaked(t)) return h;
    const joints = h.joints.map((q) => q.clone());
    tweaked(joints, t);
    return { ...h, joints, fore: h.fore.clone().premultiply(wristTurn(t.wrist)) };
  });
  if (!d.props) f.props = [];
  return d.lead === 'l' ? mirrorFrame(f) : f;
}
export function shotAt(d: HandDoc, seconds: number): Shot {
  const c = d.colors;
  return {
    frame: frameAt(d, seconds),
    type: d.type,
    plump: d.plump < 0 ? (d.plump / 100) * 1.4 : (d.plump / 100) * 2.4,
    folds: d.folds,
    reach: clipNow(d).reach,
    colors:
      d.type === 'human'
        ? { main: c.skin, nail: c.nail, joint: c.joint, accent: c.accent }
        : { main: c.shell, nail: '#9aa0a5', joint: c.joint, accent: c.accent },
  };
}
