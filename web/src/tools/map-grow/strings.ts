import type { LearnProblem } from '@/core/wfc';
import type { GrowDoc } from './model';

export const SPIN_LABEL: Record<GrowDoc['spin'], string> = {
  same: '照原樣',
  mirror: '可以左右翻',
  all: '可以轉也可以翻',
};
export const REACH_LABEL: Record<GrowDoc['reach'], string> = {
  keep: '不管它',
  join: '挖路接起來',
  fill: '填起來',
};
export const STYLE_LABEL: Record<GrowDoc['style'], string> = {
  map: '彩色地圖',
  ink: '墨線',
  blueprint: '藍圖',
  pixel: '一格一色',
};
export const PROBLEM: Record<LearnProblem, string> = {
  empty: '範例是空的，先畫一點東西。',
  small: '範例太小了，至少要 3 × 3 格。',
  many: '範例太花了，學不完。畫小一點、少用幾種地形，或把「一次看幾格」改成 2。',
};
export const S = {
  name: '範例長地圖',
  usage: [
    '先挑一張內建的範例，或自己畫一小塊：什麼旁邊可以有什麼，都從這一小塊學。',
    '右邊會長出一大張：每一小塊都是範例裡出現過的樣子，拼起來卻是新的地圖。按「換一張」再長一張。',
    '想要某個地方是門、是水？在「長出來的」上面直接畫，畫過的格子會固定住，其他的重新配合它。',
    '長不滿的時候會留下空格：把範例畫得再豐富一點，或把「一次看幾格」改成 2。',
    '「走不到的地方」可以自動挖路接起來，地城才走得完。',
  ],
} as const;
