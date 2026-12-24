import type { Brush } from './draw';
import type { Anim, IconDoc } from './model';

export const SHADOW_LABEL: Record<IconDoc['shadow'], string> = {
  none: '沒有',
  hard: '實心',
  soft: '半透明',
  floor: '腳下',
};
export const PLATE_LABEL: Record<IconDoc['plate'], string> = {
  none: '沒有',
  square: '圓角方塊',
  circle: '圓形',
  scallop: '花邊',
  shield: '盾牌',
  slot: '物品格',
};
export const CORNER_LABEL: Record<IconDoc['corner'], string> = {
  tl: '左上',
  tr: '右上',
  bl: '左下',
  br: '右下',
};
export const ANIM_LABEL: Record<Anim, string> = {
  float: '浮動',
  bounce: '彈跳',
  sway: '搖擺',
  beat: '心跳',
  spin: '轉圈',
  shake: '發抖',
  shine: '閃亮',
  rainbow: '彩虹',
  flash: '閃白',
};
export const LAYOUT_LABEL: Record<IconDoc['layout'], string> = {
  plain: '整齊排',
  slots: '物品欄',
  cards: '圖鑑卡',
  tile: '連續花紋',
};
export const BRUSH_LABEL: Record<Brush, string> = {
  pen: '畫筆',
  fill: '填滿',
  rubber: '橡皮擦',
  pick: '吸顏色',
};
export const S = {
  name: '像素圖示',
  usage: [
    '在「圖示」挑一個，或輸入名字找。390 個都是 28 × 28 格，可以直接存 PNG、SVG。',
    '「顏色」可以整組換配色，也可以只換這個圖示的某一種顏色，例如把紅藥水變成藍藥水。',
    '「樣子」可以加白邊、影子、底板、數字角標；預覽切到「會動的」可以選動作，存成 GIF。',
    '「自己畫」可以改每一格，或從空白開始。畫好形狀按「自動加明暗」和「自動加外框」，就會和其他圖示同一個畫風。',
    '「自己畫」下面有給 AI 的提示詞：貼給任何聊天 AI，再把它回答的文字貼回來，就會變成圖示。',
    '「排成一張」可以把好幾個排成物品欄、圖鑑卡或連續花紋。',
    '「匯出」可以把一整類或全部圖示打包下載。',
  ],
} as const;
