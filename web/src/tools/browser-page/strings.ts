import type { Device, Kind } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  search: '搜尋結果',
  history: '瀏覽紀錄',
  wiki: '百科條目',
  news: '新聞',
  gone: '被刪掉的頁面',
};
export const DEVICE_LABEL: Record<Device, string> = { desktop: '電腦', phone: '手機' };
export const TITLE_LABEL: Record<Kind, string> = {
  search: '搜尋的字',
  history: '日期',
  wiki: '條目名稱',
  news: '標題',
  gone: '標題',
};
export const SUB_LABEL: Record<Kind, string> = {
  search: '結果數',
  history: '小字',
  wiki: '上面的提醒',
  news: '記者與時間',
  gone: '錯誤代碼',
};
export const BODY_HINT: Record<Kind, string> = {
  search: '一行一筆：標題｜網址｜說明。',
  history: '一行一筆：時間｜標題｜網站。',
  wiki: '小標題寫成【歷史】，自己一行；其他一行一段。',
  news: '一行一段。',
  gone: '一行一句，空行會留白。',
};
export const SIDE_LABEL: Record<Kind, string | null> = {
  search: '相關搜尋',
  history: null,
  wiki: '資料表',
  news: '相關新聞',
  gone: null,
};
export const S = {
  name: '網頁道具',
  usage: [
    '選一種頁面就會換上整份範例，再把字改成你的；電腦和手機、深色和淺色可以隨時切換。',
    '「搜尋結果」和「瀏覽紀錄」最適合當線索：角色查過什麼、什麼時候查的，一眼就看得出來。',
    '分頁的名字也能藏東西，一行一個，第一個是正在看的那一頁。',
    '網站都是虛構的，沒有放真實網站的名字與標誌；請不要做成真實網站的樣子去騙人。',
    '要發給玩家看，用 PNG 就好；想讓字更清楚，把倍率調成 2。',
  ],
} as const;
