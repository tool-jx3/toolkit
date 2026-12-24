import type { AutoKind, LookKey } from '@/core/image/develop';
import type { PaintTool, Sign, Strength } from './model';

export const S = {
  name: '插圖調整與消除',
  usage: [
    '放一張或好幾張插圖（也可以選整個資料夾）。原圖不會被改到，圖也不會傳到網路上。',
    '到「調整」選一個組合或自動補正，再拖滑桿微調。上面的分隔線可以左右拖，比較調整前後。',
    '到「消除」用綠色塗掉不要的東西，按「消掉塗的地方」。畫有線條或頭髮的地方，先下載動漫專用 AI 效果比較好。',
    '到「簽名」加上名字或自己的簽名圖，在圖上拖到想要的位置，拖右下角的圓點改大小。',
    '到「匯出」存這一張或全部；也可以只存消除過、沒有調整的樣子。',
  ],
  drop: '拖放或貼上插圖',
  dropHint: '可以一次放好幾張。圖只在你的瀏覽器裡處理。',
  noImage: '先放一張插圖。',
  tooLarge: (n: string) => `「${n}」超過 4,000 萬像素，太大了，請先縮小。`,
  unreadable: (n: string) => `讀不了「${n}」。`,
  full: (n: number) => `最多放 ${n} 張，多的沒有加進來。`,
  notStored: '圖沒有存進瀏覽器，重新整理後會不見。',
  noPictures: '這個資料夾裡沒有圖片。',
} as const;

export const LOOK_LABEL: Record<LookKey, string> = {
  brightness: '亮度',
  contrast: '對比',
  highlights: '亮部',
  shadows: '陰影',
  whites: '白色',
  blacks: '黑色',
  clarity: '清晰度',
  sharpness: '銳利',
  glow: '柔光',
  vibrance: '自然飽和度',
  saturation: '飽和度',
  warmth: '冷暖',
  tint: '綠／洋紅',
  vignette: '四周變暗',
};
export const LOOK_HINT: Partial<Record<LookKey, string>> = {
  clarity: '加強一整塊的明暗差；往左會變柔。',
  vibrance: '只加強比較淡的顏色，膚色不容易過頭。',
  vignette: '往左是四周變亮。',
};
export const LOOK_GROUPS: readonly { title: string; keys: readonly LookKey[] }[] = [
  { title: '明暗', keys: ['brightness', 'contrast', 'highlights', 'shadows', 'whites', 'blacks'] },
  { title: '質感', keys: ['clarity', 'sharpness', 'glow', 'vignette'] },
  { title: '顏色', keys: ['vibrance', 'saturation', 'warmth', 'tint'] },
];
export const STRENGTH_LABEL: Record<Strength, string> = { light: '弱', normal: '中', strong: '強' };
export const AUTO_LABEL: Record<'off' | AutoKind, string> = {
  off: '不用',
  crisp: '清晰',
  soft: '柔和',
};
export const AUTO_HINT: Record<'off' | AutoKind, string> = {
  off: '選一種，會照每張圖的明暗自己決定數值。',
  crisp: '線條和明暗更分明，灰灰的圖會變清楚。',
  soft: '淡一點、亮一點，亮的地方有柔光。',
};
export const PAINT_LABEL: Record<PaintTool, string> = {
  paint: '塗',
  unpaint: '擦掉塗的',
  move: '移動',
};
export const EDGE_LABEL: Record<Sign['edge'], string> = {
  none: '沒有',
  outline: '描邊',
  shadow: '陰影',
};
export const VIEWS = ['split', 'after', 'before'] as const;
export type ViewMode = (typeof VIEWS)[number];
export const VIEW_LABEL: Record<ViewMode, string> = {
  split: '對照',
  after: '調整後',
  before: '原圖',
};
export const TABS = ['images', 'adjust', 'erase', 'sign', 'output'] as const;
export type Tab = (typeof TABS)[number];
