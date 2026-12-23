import type { Look, Numbering } from './model';

export const LOOK_LABEL: Record<Look, string> = {
  office: '公司公告',
  hotel: '旅館的卡片',
  school: '學校公約',
  note: '手寫的字條',
  board: '戶外的看板',
};
export const NUMBER_LABEL: Record<Numbering, string> = {
  dot: '1. 2. 3.',
  han: '一、二、',
  article: '第一條',
  none: '圓點',
};
export const S = {
  name: '規則怪談',
  usage: [
    '選一種樣子就會換上整份範例，再把規則改成你的；換樣子之前想留著，先用右上角的「專案」存起來。',
    '規則一行一條，號碼自動編。空一行會跳過一個號碼，看起來像少了一條。',
    '行首加「-」整條劃掉；行首加「+」是後來有人用筆加上去的，沒有號碼。',
    '用 [[ ]] 包起來的字會塗黑，用 (( )) 包起來的是紅字。塗黑的字在圖裡讀不到，放心傳給玩家。',
    '寫法：前幾條正常，中間開始奇怪，再放兩條互相矛盾的，最後留一條不像同一個人寫的。',
  ],
} as const;
