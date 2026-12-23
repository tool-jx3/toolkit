import type { Look, Tier } from './model';

export const LOOK_LABEL: Record<Look, string> = {
  archive: '舊檔案紙',
  terminal: '終端機',
  lab: '研究所表單',
};
export const TIER_LABEL: Record<Tier, string> = {
  '1': '平靜',
  '2': '留意',
  '3': '危險',
  '4': '災害',
  '5': '浩劫',
};
export const stageName = (n: number): string => (n ? `第 ${n} 階` : '一開始');
export const S = {
  name: '收容檔案',
  usage: [
    '像收容機構留下的怪物檔案：編號、危險等級、外觀、處置方式、觀察紀錄，一開始大半塗黑，玩家調查出一階才解開一階。',
    '每一段（還有名字、影像、基本資料）都能選第幾階看得到；「授權碼」分頁寫每一階的密碼，玩家輸入對的就解開那一階。',
    '「玩家的 HTML」裡還沒解開的內容真的加密了，看原始碼也看不到；密碼太短的話還是可能被猜中。',
    '不想用網頁的話，每一階各匯出一張圖，玩家調查到了再發下一張。',
    '想讓幾個字永遠塗黑，寫成「||像這樣||」；只有主持人的圖看得到。',
    '網頁不會記住解開到哪裡，重新打開要再輸入一次授權碼。',
  ],
  player: {
    open: '打開檔案',
    code: '授權碼',
    enter: '輸入',
    wait: '確認中…',
    wrong: '授權碼不正確。',
    again: '這一階已經解開了。',
    got: '第 {n} 階已解開。',
    all: '全部的內容都解開了。',
    left: '已解開 {a}／{b} 階',
    locked: '權限不足',
    locked2: '權限不足：{x}',
    noName: '（名稱未公開）',
    image: '影像',
    noImage: '影像未公開',
    tier: '危險等級：{x}',
  },
} as const;
