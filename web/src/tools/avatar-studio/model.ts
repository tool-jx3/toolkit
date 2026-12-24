/** 文件：角色、表情、姿勢、畫面、留下來的角色 */
import { figureOf, type Figure as Stance } from '@/core/doll/doc';
import { castEntry, poseOf } from '@/core/doll/library';
import { STANDARD } from '@/core/doll/skeleton';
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
import { type Avatar, avatarOf, expressionOf } from './avatar';
import { sampleAvatar } from './characters';
import type { Expression } from './face';
import { faceOf, MOODS } from './moods';

export const TOOL_ID = 'avatar-studio';
export const ASPECTS = ['3:4', '2:3', '9:16', '1:1', '4:3', '16:9'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number) as [number, number];
  return w / h;
};
export const MOTIONS = ['idle', 'turn', 'swing', 'talk'] as const;
export type Motion = (typeof MOTIONS)[number];
export interface Scene {
  aspect: Aspect;
  backdrop: boolean;
  back: string;
  /** 光從哪裡來（度） */
  sun: number;
  sunHeight: number;
  /** 陰影多不多（−100～100）、交界多柔和（0～100）、邊緣光（0～100） */
  shade: number;
  soft: number;
  rim: number;
  lines: boolean;
  /** 百分比 */
  lineWidth: number;
  gray: boolean;
  /** 地上的影子 */
  floor: boolean;
  /** 風（0～100）與吹的方向 */
  wind: number;
  windFrom: number;
  /** 鏡頭的透視（度）：小＝平、大＝誇張 */
  fov: number;
}
export interface AvatarDoc {
  now: Avatar;
  /** 從哪個表情來的；'' ＝自己調的 */
  mood: string;
  x: Expression;
  pose: Stance;
  scene: Scene;
  motion: Motion;
  seconds: number;
  /** 表情差分要存哪幾個 */
  set: string[];
  kept: Avatar[];
  /** 寫進 VRM 的作者 */
  author: string;
}
export const MAX_KEPT = 24;
export const plainScene = (): Scene => ({
  aspect: '3:4',
  backdrop: false,
  back: '#dfe6ee',
  sun: -32,
  sunHeight: 40,
  shade: 0,
  soft: 15,
  rim: 40,
  lines: true,
  lineWidth: 100,
  gray: false,
  floor: false,
  wind: 12,
  windFrom: 90,
  fov: 24,
});
/** 姿勢庫裡的姿勢（只取一個人） */
export function stanceOf(id: string): Stance {
  const e = poseOf(id) ?? poseOf('natural');
  const f = castEntry(e as NonNullable<typeof e>)[0] as Stance;
  return poseFrom(f);
}
/** 只留姿勢：站的位置、方向、體型用角色自己的 */
export const poseFrom = (f: Stance): Stance => ({
  ...f,
  id: 'me',
  x: 0,
  z: 0,
  turn: 0,
  body: { ...STANDARD },
});
export const START_POSE = 'contrapposto';
export const initialDoc = (): AvatarDoc => ({
  now: sampleAvatar('school'),
  mood: 'smile',
  x: faceOf('smile'),
  pose: stanceOf(START_POSE),
  scene: plainScene(),
  motion: 'idle',
  seconds: 3,
  set: ['calm', 'happy', 'angry', 'sad', 'surprise', 'shy'],
  kept: [],
  author: '',
});
export function normalize(raw: unknown): AvatarDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.scene);
  const b = f.scene;
  const num = (k: keyof Scene, lo: number, hi: number) => asNumber(s[k], b[k] as number, lo, hi);
  const set = asArray(d.set).filter((v): v is string => MOODS.some((m) => m.id === v));
  return {
    now: d.now ? avatarOf(d.now) : f.now,
    mood: MOODS.some((m) => m.id === d.mood) ? (d.mood as string) : d.mood === '' ? '' : f.mood,
    x: d.x ? expressionOf(d.x) : f.x,
    pose: d.pose ? poseFrom(figureOf(d.pose)) : f.pose,
    scene: {
      aspect: asOneOf(s.aspect, ASPECTS, b.aspect),
      backdrop: asBool(s.backdrop, b.backdrop),
      back: asHex(s.back, b.back),
      sun: num('sun', -180, 180),
      sunHeight: num('sunHeight', -20, 85),
      shade: num('shade', -100, 100),
      soft: num('soft', 0, 100),
      rim: num('rim', 0, 100),
      lines: asBool(s.lines, b.lines),
      lineWidth: num('lineWidth', 30, 250),
      gray: asBool(s.gray, b.gray),
      floor: asBool(s.floor, b.floor),
      wind: num('wind', 0, 100),
      windFrom: num('windFrom', -180, 180),
      fov: num('fov', 8, 60),
    },
    motion: asOneOf(d.motion, MOTIONS, f.motion),
    seconds: asNumber(d.seconds, f.seconds, 1, 12),
    set: set.length || Array.isArray(d.set) ? [...new Set(set)] : f.set,
    kept: asArray(d.kept).slice(0, MAX_KEPT).map(avatarOf),
    author: asText(d.author, '', 40),
  };
}
export const tool = createDocTool<AvatarDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
