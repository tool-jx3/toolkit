import type { OutfitLook } from './model';

type Labels<K extends keyof OutfitLook> = Record<OutfitLook[K] & string, string>;
export const COLLAR_LABEL: Labels<'collar'> = {
  sailor: '水手領',
  ribbon: '立領大蝴蝶結',
  high: '高領胸飾',
  off: '露肩荷葉邊',
  shawl: '小披肩',
};
export const SLEEVE_LABEL: Labels<'sleeve'> = {
  puff: '泡泡袖',
  bell: '喇叭袖',
  tight: '合身長袖',
  wide: '振袖',
  none: '無袖',
};
export const TOP_LABEL: Labels<'top'> = {
  panel: '前襟鈕扣',
  corset: '馬甲綁帶',
  button: '雙排釦',
  wrap: '交領腰帶',
};
export const BOTTOM_LABEL: Labels<'bottom'> = {
  tier: '三層荷葉裙',
  pleat: '百褶裙',
  petal: '花瓣裙',
  long: '開襟長裙',
  shorts: '燈籠短褲',
};
export const LEG_LABEL: Labels<'legs'> = {
  boots: '綁帶長靴',
  socks: '過膝襪',
  tights: '褲襪',
  ballet: '芭蕾綁帶',
  short: '短襪皮鞋',
};
export const GLOVE_LABEL: Labels<'gloves'> = { none: '沒有', short: '短手套', long: '長手套' };
export const BACK_LABEL: Labels<'back'> = {
  bow: '大蝴蝶結',
  cape: '披風',
  wings: '翅膀',
  tails: '燕尾',
  none: '沒有',
};
export const HEAD_LABEL: Labels<'head'> = {
  bow: '蝴蝶結',
  tiara: '皇冠',
  hat: '小禮帽',
  veil: '花冠頭紗',
  ears: '貓耳',
  none: '沒有',
};
export const COLOR_LABEL = {
  main: '主色',
  sub: '配色',
  base: '底色',
  trim: '滾邊',
  hairColor: '髮色',
} as const;
export const S = {
  name: '魔法少女服裝',
  usage: [
    '按「隨機搭一套」，或在「款式」一項一項選。',
    '「顏色」選現成的配色，或自己改五個顏色。',
    '「設定圖」有正面、背面、色票和備註，可以直接交給繪師，或貼給玩家看。',
    '「隊伍配色」是同一套衣服換成五種顏色，做整隊的制服。',
    '「正面」與「背面」是透明的，可以當成立繪的底稿。',
  ],
} as const;
