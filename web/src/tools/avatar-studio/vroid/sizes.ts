/** VRoid 素體與 Siroino 素體可以調的身材。 */
import { asNumber, asOneOf, asRecord } from '@/core/storage';

/** 哪一個素體：VRoid 的女性、男性，或 Siroino 素體（女性身體，接 VRoid 女性的頭） */
export const SEXES = ['female', 'male', 'siroino'] as const;
export type Sex = (typeof SEXES)[number];
/** 標準、最小、最大（height 的標準看男女） */
export const VROID_LIMITS = {
  height: [160, 130, 200],
  head: [100, 80, 130],
  leg: [100, 80, 120],
  arm: [100, 85, 115],
  shoulder: [100, 80, 125],
  girth: [100, 85, 130],
  bust: [100, 60, 140],
  /* 下面是 Siroino 素體自己的變形：0＝原本，負的比較瘦小 */
  armSize: [0, -100, 100],
  chest: [0, -100, 100],
  waist: [0, -100, 100],
  hip: [0, -100, 100],
  thigh: [0, -100, 100],
} as const;
export type VroidKey = keyof typeof VROID_LIMITS;
export const VROID_KEYS = Object.keys(VROID_LIMITS) as VroidKey[];
/** 素體原本的身高 */
export const OWN_HEIGHT: Readonly<Record<Sex, number>> = {
  female: 160,
  male: 175,
  siroino: 160,
};
/** 這個素體用得到哪些 */
const OWN: Partial<Record<VroidKey, readonly Sex[]>> = {
  girth: ['female', 'male'],
  bust: ['female'],
  armSize: ['siroino'],
  chest: ['siroino'],
  waist: ['siroino'],
  hip: ['siroino'],
  thigh: ['siroino'],
};
export const fits = (k: VroidKey, sex: Sex): boolean => OWN[k]?.includes(sex) ?? true;
/** 變形的名稱：<前面>Less、<前面>More（data/siroino.bin） */
export const SHAPE_OF = {
  armSize: 'arm',
  chest: 'chest',
  waist: 'waist',
  hip: 'hip',
  thigh: 'thigh',
} as const satisfies Partial<Record<VroidKey, string>>;
export interface VroidBody extends Record<VroidKey, number> {
  sex: Sex;
}
export const plainVroid = (sex: Sex = 'female'): VroidBody =>
  ({
    sex,
    ...Object.fromEntries(VROID_KEYS.map((k) => [k, VROID_LIMITS[k][0]])),
    height: OWN_HEIGHT[sex],
  }) as VroidBody;
export function vroidOf(raw: unknown): VroidBody {
  const r = asRecord(raw);
  const plain = plainVroid(asOneOf(r.sex, SEXES, 'female'));
  for (const k of VROID_KEYS) {
    const [, min, max] = VROID_LIMITS[k];
    plain[k] = asNumber(r[k], plain[k], min, max);
  }
  return plain;
}
