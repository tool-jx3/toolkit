/**
 * 富文字編輯器共用的文字顏色（2026-12-24 從 scenario-desk 搬來）：存的是名稱，深淺色各一套，畫面換主題時跟著換。
 * 文字對底色都在 4.5:1 以上。
 */
export const TINTS = [
  'none',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
] as const;
export type Tint = (typeof TINTS)[number];

export const TINT_NAMES: Record<Tint, string> = {
  none: '沒有顏色',
  red: '紅',
  orange: '橘',
  yellow: '黃',
  green: '綠',
  blue: '藍',
  purple: '紫',
  pink: '粉',
};

/** [深色主題的字色, 淺色主題的字色] */
export const TINT_COLORS: Record<Exclude<Tint, 'none'>, readonly [string, string]> = {
  red: ['#f5938c', '#b3261e'],
  orange: ['#f0a868', '#934a00'],
  yellow: ['#e6cc66', '#735900'],
  green: ['#86d19c', '#1c6b3b'],
  blue: ['#8bb8f5', '#1f5fae'],
  purple: ['#c3a5f0', '#6b44a8'],
  pink: ['#f09bc4', '#a8326e'],
};
