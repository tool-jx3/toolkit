/** 畫面要的資料（引擎、玩家的網頁共用）；只有型別與選項的清單 */
import type { FaceLook, Mood } from './face';
import type { Lattice, V3 } from './jelly';
import type { BodyKind, CoreKind, HatKind } from './shapes';

export const PATTERNS = ['plain', 'fade', 'drip', 'swirl', 'spots', 'stripes', 'core'] as const;
export type Pattern = (typeof PATTERNS)[number];
export const LIGHTS = ['studio', 'warm', 'cool', 'torch', 'moon', 'magic', 'sunset'] as const;
export type LightKind = (typeof LIGHTS)[number];
export const VIEWS = ['skin', 'clay', 'mesh'] as const;
export type ViewKind = (typeof VIEWS)[number];
export const BACKDROPS = ['none', 'color', 'fade'] as const;
export type BackdropKind = (typeof BACKDROPS)[number];

/** 數字都是 0～100，除了 wide、tall（倍數） */
export interface SlimeLook {
  body: BodyKind;
  wide: number;
  tall: number;
  colorA: string;
  colorB: string;
  pattern: Pattern;
  amount: number;
  clear: number;
  gloss: number;
  metal: number;
  pearl: number;
  glow: number;
  sparkle: number;
  bubbles: number;
  face: FaceLook;
  core: CoreKind;
  coreColor: string;
  coreSize: number;
  hat: HatKind;
  hatColor: string;
  hatSize: number;
  light: LightKind;
  shadow: number;
  backdrop: BackdropKind;
  backA: string;
  backB: string;
}
export interface Camera {
  /** 度 */
  yaw: number;
  pitch: number;
  /** 1 是剛好放得下 */
  zoom: number;
  /** 看高一點、右邊一點（動畫自動留邊用） */
  lift?: number;
  slide?: number;
}
/** 畫一格要的東西 */
export interface Shot {
  lattice: Lattice;
  cam: Camera;
  /** 亮粉閃到哪裡（弧度，整圈會接起來） */
  twinkle: number;
  mood: Mood;
  /** 臉往哪裡看：−1～1 */
  gaze: [number, number];
  view: ViewKind;
  /** 肚子裡、頭上的東西：在哪裡、怎麼轉（3 × 3，一欄一欄） */
  core: { at: V3; turn: number[] };
  hat: { at: V3; turn: number[] };
  /** 泡泡：x、y、z、大小 */
  bubbles: Float32Array | null;
}
