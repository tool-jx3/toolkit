import type { LookId, SizeId, TermKey } from './model';

export const S = {
  name: '捏角色網頁',
  usage: [
    '在「放圖」放一個 PSD：每個群組是一個部位（瀏海、衣服…），群組裡的每個圖層或小群組是一個零件。沒有 PSD 也可以放一整組 PNG。',
    '「部位」改名字、順序，決定哪些一定要選、哪些可以選好幾個、選到誰時要把誰藏起來。',
    '「顏色」給每個部位可以換的顏色，也可以讓後髮跟著瀏海一起換。',
    '「網頁」寫標題、作者和圖可以怎麼用，選外觀和頭像的範圍。',
    '「匯出」下載一個 HTML，傳給大家用瀏覽器打開，就能自己捏角色、存成 PNG。',
  ],
  rules: [
    ['最外面的群組', '一個部位，例如「瀏海」'],
    ['群組裡的圖層', '一個零件，例如「齊瀏海」'],
    ['群組裡的小群組', '好幾層疊成一個零件'],
    ['沒放進群組的圖層', '一直都在的底圖'],
    ['隱藏的零件', '照樣放進來，只是一開始沒選'],
    ['名字寫「換色」的圖層', '同一個零件裡只有它會換顏色'],
    ['「帽子後」這種名字', '自動跟著「帽子」一起換'],
  ],
  files:
    '「瀏海_齊瀏海.png」的底線前面是部位、後面是零件；放在資料夾裡壓成 ZIP 也可以，資料夾是部位。每張圖要一樣大。',
} as const;
export const LOOK_LABEL: Record<LookId, string> = {
  paper: '米白的紙',
  night: '深藍的夜',
  candy: '粉紅',
  mint: '薄荷',
  antique: '深褐的皮革',
  mono: '黑白',
};
export const SIZE_LABEL: Record<SizeId, string> = {
  '800': '小（長邊 800 px）',
  '1200': '中（1200 px）',
  '1600': '大（1600 px）',
  full: '原來的大小',
};
export const TERM_LABEL: Record<TermKey, string> = {
  personal: '個人使用（頭像、跑團的角色）',
  free: '不收錢的作品（同人本、影片）',
  sell: '要賣錢的作品',
  edit: '改色、加筆',
};
export const TERM_TEXT: Record<TermKey, readonly [ok: string, no: string]> = {
  personal: ['可以當頭像、跑團的角色', '不可以拿去當頭像、跑團的角色'],
  free: ['可以用在不收錢的作品', '不可以用在作品裡'],
  sell: ['可以用在要賣錢的作品', '不可以用在要賣錢的作品'],
  edit: ['可以改色、加筆', '不可以改圖'],
};
