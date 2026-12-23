/** 風格範本的寫法：型別與排元素的簡寫 */
import type { FontValue } from '@/core/fonts';
import type {
  Colors,
  Flicker,
  FrameStyle,
  Look,
  Mask,
  Part,
  PicKey,
  Slot,
  TitleStyle,
  Words,
} from './model';

export const g = (family: string, weight: number): FontValue => ({
  source: 'google',
  family,
  weight,
});
export const SERIF = 'Noto Serif TC';
export const SANS = 'Noto Sans TC';

/** 團務卡、立繪卡、SD 卡、cut-in 照風格換的部分 */
export interface Kit {
  /** 字、強調、圓盤的顏色；圖片的暗與亮；框、框裡、點綴 */
  ink: Slot;
  acc: Slot;
  disc: Slot;
  tones: readonly [Slot, Slot];
  box: readonly [Slot, Slot, Slot];
  frame: FrameStyle;
  mask: Mask;
  line: number;
  look: Look;
  title: TitleStyle;
  /** 整張底圖：壓暗或壓亮 */
  photo: Look;
  photoMask: Mask;
  /** 飄的東西 */
  fall: Part;
  /** 四處點綴 */
  marks: readonly [string, string, string];
  /** 版面的方向 */
  flow: 'left' | 'right' | 'center';
  /** cut-in 後面的帶子 */
  band: 'brush' | 'smoke' | 'stripes' | 'shape' | 'net' | 'rays';
  verdict: { style: TitleStyle; enter: 'slice' | 'letters' | 'stamp' | 'zoom' | 'type' };
}
export interface Theme {
  id: string;
  label: string;
  hint: string;
  colors: Colors;
  fonts: [display: FontValue, body: FontValue, small: FontValue];
  words: Words;
  names: readonly (readonly [string, string])[];
  pics: Record<PicKey, string>;
  /** 六種判定各配一件物品 */
  verdictArt: readonly string[];
  /** 六種判定的字各用哪個顏色（預設見 RESULTS） */
  verdictTones?: readonly Slot[];
  bare?: boolean;
  flicker?: Flicker;
  scene: Part[];
  /** 橫長的場景（沒有就從 scene 散開） */
  wide?: Part[];
  kit: Kit;
}

export const hud = (
  style: string,
  x: number,
  y: number,
  w: number,
  h: number,
  more: Partial<Part> = {},
): Part => ({
  kind: 'hud',
  style,
  x,
  y,
  w,
  h,
  ...more,
});
export const text = (
  t: string,
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  more: Partial<Part> = {},
): Part => ({
  kind: 'text',
  text: t,
  x,
  y,
  w,
  h,
  size,
  ...more,
});
export const title = (
  t: string,
  x: number,
  y: number,
  w: number,
  h: number,
  more: Partial<Part> = {},
): Part => ({
  kind: 'title',
  text: t,
  x,
  y,
  w,
  h,
  align: 'center',
  ...more,
});
/** 左右對稱的一對 */
export const pair = (p: Part, x: number, flip = true): Part[] => [
  { ...p, x: 960 - x },
  {
    ...p,
    x: 960 + x,
    flip: flip ? !p.flip : p.flip,
    turn: -(p.turn ?? 0),
    seed: (p.seed ?? 1) + 1,
  },
];
