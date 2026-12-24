import type { Pick } from './kinds';

export const S = {
  name: '局部動態圖',
  usage: [
    '在「圖片」放一張插圖或照片；還沒放之前可以先玩範例。',
    '到「會動的地方」選一種動作（下雨、熱氣、眨眼、水面…），在圖上拖著圈出範圍。只有圈起來的地方會動，其他地方和原圖一模一樣。',
    '圈得不準時，拖範圍的點，或用「補上」「擦掉」的筆塗。下面可以調快慢、大小、顏色。',
    '電視、手機、相框選「畫面裡的畫面」，把四個角拖到螢幕的角，再放自己的影片。',
    '在「匯出」存成 WebP、GIF 或 MP4；開頭和結尾接得起來，可以一直循環。',
  ],
  empty: '還沒有會動的地方。選一種動作，再到圖上圈出範圍。',
} as const;

export const MODES = ['adjust', 'lasso', 'add', 'erase'] as const;
export type Mode = (typeof MODES)[number] | 'color';
export const MODE_LABEL: Record<(typeof MODES)[number], string> = {
  adjust: '調整',
  lasso: '重新圈',
  add: '補上',
  erase: '擦掉',
};
export const MODE_HINT: Record<Mode, string> = {
  adjust: '拖圓點改形狀，拖中間的方塊整塊移動。',
  lasso: '在圖上拖著圈一圈，放開就好了。',
  add: '塗過的地方也會動。',
  erase: '塗過的地方不動，例如擋在前面的人、窗框。',
  color: '在圖上點一下，用那裡的顏色。',
};
export const PICK_LABEL: Record<Pick, string> = {
  all: '圈起來的全部',
  dark: '只有暗的地方',
  bright: '只有亮的地方',
  like: '只有像這個顏色的',
  unlike: '這個顏色以外的',
};
