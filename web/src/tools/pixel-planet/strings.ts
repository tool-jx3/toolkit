import type { PlanetDoc } from './model';

export const BACK_LABEL: Record<PlanetDoc['back'], string> = {
  clear: '透明',
  stars: '星空',
  nebula: '星雲',
  color: '單色',
};
export const FRAME_LABEL: Record<PlanetDoc['frame'], string> = {
  fit: '剛好包住',
  square: '方形',
  wide: '橫長 16:9',
};
export const CARD_LABEL: Record<PlanetDoc['card'], string> = {
  console: '太空船螢幕',
  paper: '圖鑑',
};
export const S = {
  name: '像素星球',
  usage: [
    '選一種星球，按「換一顆」就會長出新的一顆；記下編號，隨時可以叫回同一顆。',
    '「大小」是星球有幾格寬，越小越像老遊戲；「一格幾個像素」只影響存出來的圖多大。',
    '星球會一直轉，頭尾接得起來，存成 GIF、WebP、APNG 都不會跳。',
    '「連續圖」把轉一圈的每一格排在一張圖上，可以放進遊戲引擎或跑團工具。',
    '「資料卡」會自動寫好這顆星球的資料，欄位想改哪個就改哪個。',
  ],
} as const;
