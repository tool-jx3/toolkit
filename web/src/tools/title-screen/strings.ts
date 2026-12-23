import type { Air, Kind, Look } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  title: '標題選單',
  load: '讀取進度',
  ending: '結局',
  over: '遊戲結束',
};
export const LOOK_LABEL: Record<Look, string> = {
  novel: '視覺小說',
  fantasy: '奇幻金框',
  retro: '復古點陣',
  horror: '恐怖',
  future: '未來',
};
export const AIR_LABEL: Record<Air, string> = {
  none: '沒有',
  dust: '光點',
  snow: '雪',
  petals: '花瓣',
  embers: '火星',
};
export const S = {
  name: '遊戲標題畫面',
  usage: [
    '選一種畫面就會換上整份範例，再把字改成你的；換之前想留著，先用右上角的「專案」存起來。',
    '背景可以選內建的剪影，也可以放自己的圖；字看不清楚就把「背景壓暗」拉高。',
    '選單的箭頭會閃，光點、花瓣會飄；匯出選 GIF、WebP 或 APNG 是會動的，選 PNG 是停住的這一格。',
    '「讀取進度」一行一格，寫成「章節｜地點｜時間」，空一行就是空的格子。',
    '跑完團用「結局」收尾，或在玩家做出致命的決定時丟一張「遊戲結束」。',
  ],
} as const;
export const LIST_LABEL: Record<Kind, string> = {
  title: '選單',
  load: '每一格的進度',
  ending: '結局的字',
  over: '選項',
};
export const linesOf = (t: string, max: number): string[] =>
  t
    .split('\n')
    .slice(0, max)
    .map((l) => l.trim());
