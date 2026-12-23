import type { Bottle, Style } from './model';

export const STYLE_LABEL: Record<Style, string> = {
  pharmacy: '藥局藥水',
  potion: '鍊金藥劑',
  wine: '酒標',
  poison: '毒藥',
  tin: '罐頭',
};
export const BOTTLE_LABEL: Record<Bottle, string> = {
  apothecary: '藥水瓶',
  flask: '圓燒瓶',
  wine: '酒瓶',
  vial: '小藥瓶',
  jar: '玻璃罐',
  can: '鐵罐',
};
export const S = {
  name: '瓶身標籤',
  usage: [
    '選一種標籤會換成那一種的範例文字、顏色和瓶子；你改過的字會被蓋掉，不喜歡可以復原。',
    '「貼在瓶子上」是裝了液體的瓶子，背景透明，可以當道具圖；「只有標籤」可以印出來貼在真的瓶子上。',
    '「手寫的字」會斜斜地寫在標籤上，拿來放線索。',
    '「多舊」會讓紙變黃、出現斑點；也可以撕掉一角、留下水漬。',
  ],
} as const;
