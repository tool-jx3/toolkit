/** 文件裡的東西長什麼樣子（不含 three.js，Worker 與測試也能用） */
import type { Coat, Ears, Fur, FurMark, Horns, Muzzle, Tail } from './animals';
import type { FaceLook, MoodId } from './face';
import type { Print } from './materials';

export const SLOTS = [
  'top',
  'bottom',
  'outer',
  'feet',
  'head',
  'eyes',
  'neck',
  'back',
  'paws',
] as const;
export type Slot = (typeof SLOTS)[number];
export interface Wear {
  id: string;
  a: string;
  b: string;
  c: string;
  print: Print;
  /** 花樣大小（倍率） */
  size: number;
}
export interface Parts {
  ears: Ears;
  horns: Horns;
  coat: Coat;
  muzzle: Muzzle;
  tail: Tail;
  mark: FurMark;
}
export interface DollDoc {
  name: string;
  /** 從哪一種動物開始的 */
  animal: string;
  parts: Parts;
  fur: Fur;
  face: FaceLook;
  size: number;
  wear: Record<Slot, Wear | null>;
}
export const GAZES = ['front', 'camera', 'left', 'right', 'up', 'down'] as const;
export type Gaze = (typeof GAZES)[number];
export interface Act {
  pose: string;
  flip: boolean;
  /** 跳舞停在哪一格（0～1） */
  moment: number;
  mood: MoodId;
  gaze: Gaze;
  turn: number;
  x: number;
  y: number;
  z: number;
  prop: Wear | null;
  /** 拿低一點 */
  low: boolean;
  /** 牌子上的字 */
  text: string;
  ink: string;
}
export const FRAMES = ['full', 'half', 'face'] as const;
export type Framing = (typeof FRAMES)[number];
export const GROUPS = ['row', 'close', 'rows'] as const;
export type Grouping = (typeof GROUPS)[number];
export interface Shot {
  frame: Framing;
  yaw: number;
  pitch: number;
  roll: number;
  zoom: number;
  x: number;
  y: number;
  /** 廣角：靠很近拍，頭會變大 */
  wide: boolean;
}
export const LIGHTS = ['soft', 'warm', 'cool', 'flash', 'night', 'neon'] as const;
export type Light = (typeof LIGHTS)[number];
export interface Back {
  id: string;
  a: string;
  b: string;
  /** 自己的圖：素材編號 */
  image: string | null;
  blur: number;
}
export interface CutDoc {
  acts: Act[];
  group: Grouping;
  shot: Shot;
  back: Back;
  light: Light;
}
export const MAX_DOLLS = 4;
