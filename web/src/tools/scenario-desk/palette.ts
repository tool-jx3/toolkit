/** 顏色：深淺色各一套（畫面跟著主題，匯出的網頁跟著讀的人的系統）。文字對底色都在 4.5:1 以上。 */
import type { CalloutKind, CardKind, Tint } from './model';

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

export const CARD_TINTS: Record<CardKind, Tint> = {
  desc: 'blue',
  line: 'pink',
  info: 'green',
  secret: 'purple',
  cmd: 'orange',
};

export const CALLOUT_TINTS: Record<CalloutKind, Tint> = {
  gm: 'red',
  check: 'orange',
  tip: 'green',
  warn: 'yellow',
  fold: 'none',
};
