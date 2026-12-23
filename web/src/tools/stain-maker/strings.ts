import type { StainKind } from './model';

export const KIND_LABEL: Record<StainKind, string> = {
  splat: '血濺',
  drip: '往下流的血',
  pool: '血泊',
  smear: '拖痕',
  hand: '手印',
  shoe: '鞋印',
  coffee: '咖啡漬',
  ink: '墨漬',
  bullet: '彈孔',
  crack: '玻璃裂痕',
  claw: '爪痕',
  burn: '燒焦',
};
export const KIND_COLOR: Record<StainKind, string> = {
  splat: '#8c0f12',
  drip: '#8c0f12',
  pool: '#6d0a0d',
  smear: '#86110f',
  hand: '#8c0f12',
  shoe: '#4a3626',
  coffee: '#6b3f1c',
  ink: '#14161f',
  bullet: '#8d939b',
  crack: '#f3f8fc',
  claw: '#1a1210',
  burn: '#2a1409',
};
export const S = {
  name: '污漬與破損',
  usage: [
    '「素材」是選到的那一個，背景透明，存成 PNG 就能疊在 CCFOLIA 的場景、地圖或手邊的圖片上。',
    '「六種變化」是同一種的六個不同形狀，打包下載後可以混著用，不會每個都長一樣。',
    '「蓋在圖上」：放一張自己的圖（筆記、照片、地圖），把污漬拖到想要的位置，再整張存下來。',
    '清單最多 20 個，下面的會蓋住上面的。',
  ],
} as const;
