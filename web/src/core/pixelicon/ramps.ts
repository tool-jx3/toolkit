/**
 * 像素圖示的顏色：一格記的是「哪一種顏色的第幾階」，不是色碼，所以換配色時整張圖一起換。
 * 0＝透明、1＝外框、其他＝2 + 色系 × 4 + 階（0 亮、1 本色、2 暗、3 最深）。
 */
export const RAMPS = [
  'pink',
  'red',
  'orange',
  'yellow',
  'mint',
  'green',
  'blue',
  'purple',
  'brown',
  'cream',
  'gray',
  'dark',
] as const;
export type Ramp = (typeof RAMPS)[number];
export type Step = 0 | 1 | 2 | 3;
export type RampColors = readonly [light: string, base: string, shade: string, deep: string];
export const RAMP_LABEL: Record<Ramp, string> = {
  pink: '粉紅',
  red: '莓紅',
  orange: '橘',
  yellow: '黃',
  mint: '薄荷',
  green: '草綠',
  blue: '藍',
  purple: '紫',
  brown: '咖啡',
  cream: '奶白',
  gray: '銀灰',
  dark: '深紫',
};
export const EMPTY = 0;
export const INK = 1;
export const code = (ramp: Ramp, step: Step = 1): number => 2 + RAMPS.indexOf(ramp) * 4 + step;
export const CODES = 2 + RAMPS.length * 4;
export const rampOf = (c: number): Ramp | null => (c < 2 ? null : (RAMPS[(c - 2) >> 2] ?? null));
export const stepOf = (c: number): Step => ((c - 2) & 3) as Step;

/** 整張圖把一個色系換成另一個，明暗不變 */
export const recolor = (cells: Uint8Array, swap: Partial<Record<Ramp, Ramp>>): Uint8Array =>
  cells.map((c) => {
    const to = swap[rampOf(c) ?? 'pink'];
    return c > INK && to ? code(to, stepOf(c)) : c;
  });

/** 存成文字時一格一個字：「.」透明、「#」外框，其他照順序 */
export const CHARS = '.#abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUV';

export interface IconColors {
  ink: string;
  ramps: Record<Ramp, RampColors>;
}
