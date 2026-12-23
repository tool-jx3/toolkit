import type { DIVISIONS, FlagDoc, LAYOUTS } from './model';

export const DIVISION_LABEL: Record<(typeof DIVISIONS)[number], string> = {
  plain: '單色',
  pale2: '左右兩色',
  pale3: '直的三條',
  fess2: '上下兩色',
  fess3: '橫的三條',
  stripes: '九條橫紋',
  quarter: '四格',
  bend: '左上到右下對分',
  bendUp: '左下到右上對分',
  corners: '對角四分',
  cross: '正十字',
  nordic: '偏左十字',
  saltire: '叉形十字',
  band: '一道斜帶',
  hoist: '旗桿側三角形',
  canton: '左上角一格',
  border: '鑲邊',
  rays: '光芒',
  lozenge: '大菱形',
};
export const LAYOUT_LABEL: Record<(typeof LAYOUTS)[number], string> = {
  none: '不放',
  center: '中間一個',
  corner: '左上一個',
  hoist: '旗桿側一個',
  row: '橫排三個',
  triangle: '排成三角',
  ring: '圍成一圈',
};
export const SHAPE_LABEL: Record<FlagDoc['shape'], string> = {
  rect: '長方形',
  swallow: '燕尾',
  pennon: '三角旗',
  banner: '直掛的',
};
export const RATIO_LABEL: Record<FlagDoc['ratio'], string> = {
  '3:2': '3 : 2',
  '2:1': '2 : 1',
  '1:1': '1 : 1',
};
export const S = {
  name: '旗幟產生器',
  usage: [
    '按「隨機一面」先找感覺，再調分割、顏色和圖案。',
    '「一次 12 面」裡，點喜歡的那一面就會換成它。',
    '「飄動」可以看隨風飄的樣子，匯出 GIF、WebP。',
    '含意是照顏色和圖案自動寫的，複製走再改成你的設定。',
  ],
} as const;
