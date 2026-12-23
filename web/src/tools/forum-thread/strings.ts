import type { Style, Vote } from './model';

export const STYLE_LABEL: Record<Style, string> = {
  bbs: '黑底 BBS',
  anon: '匿名版',
  modern: '現代卡片',
};
export const VOTE_LABEL: Record<Vote, string> = { up: '推', none: '→', down: '噓' };
export const DELETED: Record<Style, string> = {
  bbs: '（本則已被刪除）',
  anon: '這則留言已經被刪除了。',
  modern: '這則留言已被版主移除',
};
export const S = {
  name: '匿名論壇',
  usage: [
    '一樓一樓寫，或在「一次貼上」把整段對話貼進來：「名字：內容」會開新的一樓。',
    '「這樓是誰」只有你看得到。同一個人會有同一串代號，玩家可以靠代號發現誰在自己跟自己說話。',
    '時間會自動往後排；想要停頓很久時，在那一樓自己填時間，後面的會接著算。',
    '內容寫「>>3」就是回覆第 3 樓，會變成連結的顏色。',
    '「逐樓公開」會存成一整組圖：第一張只有 1 樓，最後一張是全部，跑團時一張一張換。',
  ],
} as const;
