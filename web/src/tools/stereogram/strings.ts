import type { Size } from './model';
import type { Pattern } from './render';

export const SIZE_LABEL: Record<Size, string> = {
  wide: '橫（1200 × 750）',
  square: '方（1000 × 1000）',
  tall: '直（900 × 1200）',
};
export const PATTERN_LABEL: Record<Pattern, string> = {
  dots: '兩色的點',
  color: '彩色的點',
  cloud: '雲霧',
  weave: '等高線',
};
export const S = {
  name: '立體視謎圖',
  usage: [
    '看的方法：把臉靠近圖，眼睛放鬆看向圖的後面，再慢慢拉遠；上面兩個點看起來變成三個時，藏的東西就會浮出來。',
    '不是每個人都看得出來，請另外準備一條不靠它的線索。',
    '「換成鬥雞眼看」是給習慣把眼睛往內聚的人，兩種看法的凹凸相反。',
    '字越粗越短越好認；浮起來太多反而對不起來，50～70 % 最好看。',
    '圖要照原來的大小給玩家，不要壓縮；JPEG 或縮圖會讓點糊掉。',
  ],
} as const;
