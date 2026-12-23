import type { AreaKind, Look, Theme } from './model';

export const KIND_LABEL: Record<AreaKind, string> = {
  circle: '圓形',
  cone: '扇形',
  line: '直線',
  square: '方形',
  ring: '環形',
};
export const THEME_LABEL: Record<Theme, string> = {
  plain: '素面',
  fire: '火焰',
  ice: '冰霜',
  poison: '毒霧',
  bolt: '閃電',
  holy: '神聖',
  dark: '暗影',
};
export const THEME_COLOR: Record<Theme, string> = {
  plain: '#3b82d6',
  fire: '#e8622a',
  ice: '#58b7e8',
  poison: '#6aa52e',
  bolt: '#e6c12f',
  holy: '#f2c14e',
  dark: '#6b4a9e',
};
export const LOOK_LABEL: Record<Look, string> = { badge: '圓牌', tag: '小旗', ring: '外圈' };
export const S = {
  name: '範圍與狀態標記',
  usage: [
    '「範圍」：選形狀，填幾格，圖就照格子的大小畫好，背景透明。',
    '圖的正中央就是起點。放進 CCFOLIA 或 VTT 後，把圖的中心對準施法的人再旋轉，格子就對得上。',
    '「格子的大小」要和地圖一樣；CCFOLIA 的一格是 24 的倍數，要放大時圖和地圖一起放大。',
    '「算到的格子」用格子的中心有沒有在範圍裡來判斷，有些規則的算法不同，以你們的規則為準。',
    '「狀態標記」可以改名字、圖案和顏色，打包成一張一張的圖，或排成 A4 印出來剪。',
  ],
} as const;
