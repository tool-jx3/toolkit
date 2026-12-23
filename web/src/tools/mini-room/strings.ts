import type { Aspect, Cut, Move, Time } from './model';
import type { Floor, Wall } from './surfaces';

export const CUT_LABEL: Record<Cut, string> = {
  hide: '收掉',
  low: '留矮牆',
  glass: '變透明',
  all: '都留著',
};
export const TIME_LABEL: Record<Time, string> = {
  day: '白天',
  dusk: '黃昏',
  night: '夜晚',
  dark: '只有燈光',
};
export const ASPECT_LABEL: Record<Aspect, string> = {
  '4:3': '4:3',
  '16:9': '16:9',
  '1:1': '正方形',
  '3:4': '直的 3:4',
};
export const MOVE_LABEL: Record<Move, string> = { still: '不動', sway: '左右晃', turn: '轉一圈' };
export const FLOOR_LABEL: Record<Floor, string> = {
  planks: '木地板',
  herring: '人字拼木',
  checker: '黑白格',
  tile: '磁磚',
  stone: '石板',
  tatami: '榻榻米',
  carpet: '地毯',
  marble: '大理石',
  hex: '六角磚',
  metal: '金屬板',
  dirt: '泥土',
  grass: '草地',
};
export const WALL_LABEL: Record<Wall, string> = {
  plain: '素色',
  plaster: '灰泥',
  stripe: '直條紋',
  damask: '花紋壁紙',
  flower: '小花',
  dots: '圓點',
  panel: '木板',
  brick: '磚牆',
  stone: '石牆',
  tile: '磁磚',
  logs: '原木',
  metal: '金屬板',
};
export const S = {
  file: '微縮房間',
  canvas: '房間的 3D 預覽',
  noWebgl: '這個瀏覽器不能顯示 3D 畫面（WebGL），請換一個瀏覽器或打開硬體加速。',
  slow: '這台裝置畫得比較慢，先把火光停住了。',
  usage: [
    '在「房間」選一個範本，或從空房間開始：改大小、換地板和牆。',
    '切到「東西」，選一樣，在預覽上點要放的地方；放好的可以直接拖曳。',
    '桌上的小東西放到桌面會自動墊高，搬桌子時一起走；掛牆的會自己貼到牆上。',
    '轉動畫面時，擋住視線的牆會自己收掉。',
    '「匯出」有這個角度的圖和動畫、對齊格線的俯視地圖、3D 檔。',
  ],
};
