import type { SealDoc, SealKind } from './model';

export const KIND_LABEL: Record<SealKind, string> = {
  round: '圓章',
  square: '方印',
  rect: '長條章',
  date: '日期章',
  post: '郵戳',
  wax: '火漆',
};
export const KIND_DESC: Record<SealKind, string> = {
  round: '公司、醫院、學校的圓形章：字沿著圓排。',
  square: '機關印信、私章、藏書章：字由上往下、由右往左。',
  rect: '「極機密」「已核閱」這種長條章。',
  date: '收發室的日期章：上面單位、中間日期。',
  post: '郵局的郵戳，右邊可以加銷票的線。',
  wax: '信封上的火漆，有光影。',
};
export const BORDER_LABEL: Record<SealDoc['border'], string> = {
  single: '單線',
  double: '雙線',
  thickThin: '外粗內細',
  none: '沒有',
};

export const S = {
  name: '印章產生器',
  usage: [
    '先選種類，再改字；字太長會自動縮小。',
    '「痕跡」分頁調缺墨、暈開、歪斜；按「換一種痕跡」同一顆章每次蓋都不一樣。',
    '匯出的 PNG 是透明的，直接疊在文件、信紙或照片上。',
    '下方可以一次匯出同一顆章蓋 6 次的樣子（ZIP），整疊文件不會每張都一模一樣。',
    '只拿來做遊戲道具，不要做真實機關、公司或個人的印章。',
  ],
} as const;
