import type { NewsDoc } from './model';

export const STYLE_LABEL: Record<NewsDoc['style'], string> = {
  modern: '現代',
  nineties: '九〇年代',
  mono: '黑白電視',
};
export const SCENE_LABEL: Record<NewsDoc['scene'], string> = {
  city: '夜裡的街',
  harbor: '海邊',
  forest: '森林',
  podium: '記者會',
};
export const S = {
  name: '電視新聞畫面',
  usage: [
    '填頭條、副標和跑馬燈，選一種年代的樣式。',
    '放自己的照片，或用內建的四種背景。',
    '跑馬燈會跑、直播的紅點會閃；匯出 GIF、WebP，或選 PNG 存成停住的那一格。',
    '跑馬燈一行一則，播完會從頭接上。',
    '電視台請用虛構的名字，不要做成真的新聞來騙人。',
  ],
} as const;
