/** 載入的動漫人體可以調的項目與範圍。數值照 anime-body 的 body_gen（Apache-2.0）。 */
import { asNumber, asRecord } from '@/core/storage';

/** 標準、最小、最大 */
export const SIZE_LIMITS = {
  height: [156.09, 144, 180],
  bust: [65.9, 57.1, 79.6],
  waist: [49.91, 44.8, 59.9],
  hip: [77.58, 69.8, 89.3],
  thigh: [45.18, 40.6, 52],
  calf: [29.38, 25.8, 33.8],
  neck: [23.52, 20.6, 27.1],
  shoulder: [100, 95, 112],
  leg: [100, 95, 105],
  arm: [100, 93, 108],
  faceWidth: [0, -6, 7],
  jawWidth: [0, -8, 6],
  chinLength: [0, -5, 6],
  chinForward: [0, -4, 4],
  noseForward: [0, -4, 3],
  noseLength: [0, -3, 4],
  mouthWidth: [0, -8, 8],
  mouthHeight: [0, -4, 4],
  eyeSpacing: [0, -4, 6],
  eyeHeight: [0, -5, 5],
  eyeTilt: [0, -8, 6],
  faceFat: [0, -20, 100],
  bodyFat: [0, 0, 50],
} as const;
export type SizeKey = keyof typeof SIZE_LIMITS;
export const SIZE_KEYS = Object.keys(SIZE_LIMITS) as SizeKey[];
export type Sizes = Record<SizeKey, number>;
export const plainSizes = (): Sizes =>
  Object.fromEntries(SIZE_KEYS.map((k) => [k, SIZE_LIMITS[k][0]])) as Sizes;
export const sizesOf = (raw: unknown): Sizes => {
  const r = asRecord(raw);
  return Object.fromEntries(
    SIZE_KEYS.map((k) => {
      const [std, min, max] = SIZE_LIMITS[k];
      return [k, asNumber(r[k], std, min, max)];
    }),
  ) as Sizes;
};
const ratio = (s: Sizes, k: SizeKey) => s[k] / SIZE_LIMITS[k][0];

/** 有些項目的範圍要看另一項（胸圍太大、腰太細時左右會穿過去）：最小、最大都是一條直線 */
const PAIRS: readonly {
  item: SizeKey;
  by: SizeKey;
  low: readonly [number, number];
  high: readonly [number, number] | null;
}[] = [
  { item: 'bust', by: 'waist', low: [0.92 * 0.3, 0.92 * 0.7], high: [0.148, 1.03] },
  { item: 'hip', by: 'thigh', low: [0, 0.95], high: [0, 1.12] },
  { item: 'shoulder', by: 'bust', low: [0.95 - 1 / 6, 1 / 6], high: null },
  { item: 'shoulder', by: 'waist', low: [0.95 - 0.25, 0.25], high: null },
];
/** 組合起來做不出來時，把胸圍、臀圍、肩寬移到最近的做得出來的值 */
export function fitSizes(s: Sizes): Sizes {
  const out = { ...s };
  for (const { item, by, low, high } of PAIRS) {
    const [std, min, max] = SIZE_LIMITS[item];
    const k = ratio(out, by);
    const a = Math.max(min, (low[0] + low[1] * k) * std);
    const b = high ? Math.min(max, (high[0] + high[1] * k) * std) : max;
    out[item] = Math.min(b - 1e-6, Math.max(a + 1e-6, out[item]));
  }
  return out;
}
