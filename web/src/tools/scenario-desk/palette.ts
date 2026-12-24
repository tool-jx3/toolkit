/** 顏色：深淺色各一套（畫面跟著主題，匯出的網頁跟著讀的人的系統）。文字對底色都在 4.5:1 以上。 */
import type { Tint } from '@/core/tiptap/tints';
import type { CalloutKind, CardKind } from './model';

export { TINT_COLORS, TINT_NAMES } from '@/core/tiptap/tints';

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
