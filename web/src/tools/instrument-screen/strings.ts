import type { Kind, Rhythm } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  vital: '生命徵象',
  radar: '雷達／聲納',
  strip: '測謊機／地震儀',
};
export const RHYTHM_LABEL: Record<Rhythm, string> = {
  normal: '正常',
  fast: '心搏過速',
  slow: '心搏過緩',
  skip: '漏跳',
  vf: '心室顫動',
  flat: '停止',
};
export const S = {
  name: '儀器畫面',
  usage: [
    '選一種儀器，設定總共幾秒，再填「第幾秒發生什麼事」；播放列可以拖到任何一刻來看。',
    '生命徵象：每一列是一段狀態，從那一秒開始到下一列為止。換成「停止」就會變成一直線。',
    '雷達：光點從起點走到終點，只有掃描線掃過去的時候才會更新位置，之後慢慢變暗。',
    '測謊機和地震儀：在某一秒加一個反應，紙上會有紅線和你寫的字。',
    '匯出 GIF、WebP 或 APNG 放進跑團畫面；PNG 是現在停住的那一格。',
  ],
} as const;
