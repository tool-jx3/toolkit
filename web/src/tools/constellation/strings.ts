import type { SkyDoc } from './model';

export const STYLE_LABEL: Record<SkyDoc['style'], string> = {
  classic: '古典星圖',
  parchment: '羊皮紙',
  modern: '現代',
};
export const SHAPE_LABEL: Record<SkyDoc['shape'], string> = { circle: '圓形', rect: '長方形' };
export const S = {
  name: '架空星座圖',
  usage: [
    '按「隨機一片星空」先有一整張，再改名字和傳說。',
    '自己畫：加一個星座，在圖上空的地方點一下放星星，會自動和上一顆連起來。',
    '點已經有的星星，就從那一顆接著連；再點另一顆可以連線，已經連著的會拆開。拖曳可以移動。',
    '鍵盤：方向鍵移動選到的星星，Delete 拿掉。',
    '「玩家版」只有星星，沒有連線和名字，可以當謎題。',
  ],
} as const;
