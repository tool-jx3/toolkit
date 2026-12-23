import type { METALS, MoneyDoc, SHAPES } from './model';

export const METAL_LABEL: Record<keyof typeof METALS, string> = {
  gold: '金',
  silver: '銀',
  copper: '銅',
  iron: '鐵',
  green: '長了銅鏽',
};
export const SHAPE_LABEL: Record<(typeof SHAPES)[number], string> = {
  round: '圓形',
  hole: '方孔',
  octagon: '八角',
  scallop: '花邊',
  square: '方形',
};
export const CENTER_LABEL = { emblem: '圖案', value: '面額', image: '圖片' } as const;
export const PATTERN_LABEL: Record<MoneyDoc['note']['pattern'], string> = {
  rosette: '團花',
  waves: '波浪',
  net: '網格',
};
export const S = {
  name: '架空貨幣',
  usage: [
    '上面先選硬幣或鈔票，兩種的設定會分開記住。',
    '硬幣有正面和反面，各自設定環繞的字、中間放圖案、面額或圖片。',
    '「整套面額」用逗號隔開，匯出 ZIP 時每個面額各一枚（正反面都有）。',
    '鈔票的花紋由花紋編號決定；同一個國家的鈔票用同一個編號，只換顏色和面額。',
    '鈔票的 ZIP 會印出一整疊，編號一張一張往上加。',
    '這是遊戲用的道具，請不要做成真的貨幣的樣子。',
  ],
} as const;
