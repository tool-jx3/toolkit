import type { CupId } from './cups';
import type { Aspect, Back, CardStyle, Lamp, Move, Rim, ShelfStyle, Table, Under } from './model';
import type { Mood } from './recipes';

export const S = {
  file: '芭菲',
  noWebgl: '這個瀏覽器不能顯示 3D 畫面，請換一個瀏覽器或打開硬體加速。',
  slow: '這台裝置畫得比較慢，已經停住動畫。',
  usage: [
    '在「菜單」選一杯，或按「隨機一杯」，也可以輸入角色的名字和顏色調一杯。',
    '在「夾層」由下往上加果凍、奶油、餅乾碎，裡面可以放水果、金魚、骰子。',
    '在「配料」點一種就會放上去；直接在杯子上拖曳可以搬位置，其他地方拖曳是轉動。',
    '圖案餅乾、文字巧克力片、旗子、自己畫的巧克力，選到之後在清單下面改。',
    '「光線」換白天、燭光、月光與桌面、背景；「圖卡」寫名字和小紙條，選一種排版。',
    '調好的收進「展示架」，可以排成一整架存成圖；「匯出」存圖片、動畫或 3D 檔。',
  ],
} as const;

export const CUP_LABEL: Record<CupId, string> = {
  tall: '直筒杯',
  cone: '倒錐杯',
  tulip: '鬱金香杯',
  goblet: '高腳杯',
  coupe: '淺碟香檳杯',
  ruffle: '花邊杯',
  soda: '溝紋汽水杯',
  mug: '馬克杯',
  jar: '玻璃罐',
  teacup: '茶杯',
  bowl: '高腳碗',
  chalice: '聖杯',
  flask: '圓底燒瓶',
  beaker: '燒杯',
};
export const RIM_LABEL: Record<Rim, string> = {
  none: '沒有',
  gold: '金邊',
  silver: '銀邊',
  sugar: '糖',
  salt: '鹽',
  choco: '巧克力',
};
export const LAMP_LABEL: Record<Lamp, string> = {
  day: '白天',
  cafe: '咖啡廳',
  sunset: '黃昏',
  candle: '燭光',
  night: '夜景',
  moon: '月光',
  neon: '霓虹',
  stage: '舞台',
};
export const TABLE_LABEL: Record<Table, string> = {
  none: '沒有',
  plain: '素色',
  wood: '木桌',
  marble: '大理石',
  gingham: '格紋桌布',
  glass: '鏡面',
  magic: '魔法陣',
};
export const BACK_LABEL: Record<Back, string> = {
  clear: '透明',
  colors: '漸層',
  window: '窗邊',
  bokeh: '光斑',
  stripes: '條紋',
  stars: '星空',
  curtain: '布幕',
};
export const UNDER_LABEL: Record<Under, string> = {
  none: '沒有',
  doily: '蕾絲紙',
  saucer: '瓷盤',
  wood: '木托盤',
  slate: '石板',
};
export const ASPECT_LABEL: Record<Aspect, string> = {
  '1:1': '方形',
  '4:3': '4:3',
  '3:4': '3:4',
  '16:9': '16:9',
  '9:16': '9:16',
};
export const MOVE_LABEL: Record<Move, string> = {
  turn: '轉一圈',
  sway: '左右擺',
  build: '調製過程',
  still: '不轉',
};
export const CARD_LABEL: Record<CardStyle, string> = {
  guide: '圖解',
  menu: '菜單',
  letter: '手寫信',
  night: '夜色',
  item: '道具卡',
};
export const SHELF_LABEL: Record<ShelfStyle, string> = {
  glass: '玻璃櫃',
  wood: '木架',
  white: '白牆',
};
export const MOOD_LABEL: Record<Mood, string> = {
  cute: '可愛',
  elegant: '優雅',
  dark: '黑暗',
  mystic: '神祕',
  lively: '活潑',
  calm: '沉靜',
};
