import type { ClockDoc, ClockKind } from './model';

export const KIND_LABEL: Record<ClockKind, string> = {
  circle: '圓鐘',
  bar: '進度條',
  dots: '點數',
};
export const THEME_LABEL: Record<ClockDoc['theme'], string> = {
  paper: '紙',
  dark: '深色',
  none: '透明',
};
export const S = {
  name: '進度鐘',
  usage: [
    '點一下鐘填一格；按住 Shift 點，或按下面的「−」退一格。',
    '「開玩家視窗」會另開一個視窗，數字一變就跟著變，可以分享那個視窗的畫面。',
    '標成「主持人專用」的鐘，玩家視窗和匯出的整張圖都不會出現。',
    '要貼進 CCFOLIA：到「匯出」把選到的鐘每一格存成一組圖，當成面板的差分來切換。',
  ],
  player: {
    title: '進度鐘',
    waiting: '等主持人的分頁…（請讓「進度鐘」開著）',
    closed: '主持人的分頁關掉了，這是最後的樣子。',
    empty: '還沒有要給玩家看的鐘。',
    full: '全螢幕',
  },
} as const;
