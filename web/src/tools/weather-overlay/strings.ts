import type { Kind } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  rain: '雨',
  storm: '雷雨',
  snow: '雪',
  petals: '花瓣',
  leaves: '落葉',
  embers: '火星',
  fireflies: '螢火蟲',
  fog: '霧',
  dust: '光塵',
  bubbles: '泡泡',
  confetti: '彩紙',
  meteors: '流星',
};
export const KIND_COLOR: Record<Kind, string> = {
  rain: '#c9dcf2',
  storm: '#b9cbe6',
  snow: '#ffffff',
  petals: '#f7b6cb',
  leaves: '#d9792b',
  embers: '#ff8a2a',
  fireflies: '#d9f26a',
  fog: '#dfe6ee',
  dust: '#ffe7b0',
  bubbles: '#bfe9ff',
  confetti: '#f2b632',
  meteors: '#e8f1ff',
};
export const S = {
  name: '天氣粒子',
  usage: [
    '選一種，調多寡、大小、快慢和風向；右邊看到的就是一輪，頭尾接得起來。',
    '背景是透明的。在「匯出」選 WebP（檔案小）或 APNG，GIF 的半透明會變成有或沒有。',
    '放到 CCFOLIA 的前景：上傳 WebP，尺寸設成和場景一樣大。直播用 OBS 的「圖片」來源。',
    '檔案太大時：縮小尺寸、縮短秒數、減少數量，或把每秒張數調低。',
    '雷雨會閃光，怕閃光的玩家在場時請改用「雨」。',
  ],
} as const;
