/** VRoid 素體可以調的身材。 */
import { asNumber, asOneOf, asRecord } from '@/core/storage';

export const SEXES = ['female', 'male'] as const;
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
} as const;
export type VroidKey = keyof typeof VROID_LIMITS;
export const VROID_KEYS = Object.keys(VROID_LIMITS) as VroidKey[];
/** 素體原本的身高 */
export const OWN_HEIGHT: Readonly<Record<Sex, number>> = { female: 160, male: 175 };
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
