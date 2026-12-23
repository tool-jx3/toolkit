import type { ServiceDir, View } from './model';

export const VIEW_LABEL: Record<View, string> = {
  board: '車站看板',
  hours: '車站時刻表',
  table: '全線時刻表',
  graph: '運行圖',
};
export const DIR_LABEL: Record<ServiceDir, string> = {
  both: '兩個方向',
  down: '往終點',
  up: '往起點',
};
export const S = {
  name: '列車時刻表',
  usage: [
    '先填車站：每一站寫「從上一站開過來要幾分鐘」。再填車種：首班、末班、幾分鐘一班、哪些站不停。',
    '每一班車會自動有車次。第一種車是 101、102…，單數往終點、雙數往起點。',
    '「誤點與停駛」填車次，看板、時刻表和運行圖都會一起改。',
    '「查最快的車」會幫你算：幾點在某一站的人，最快幾點能到另一站，要不要換車。拿來檢查不在場證明。',
    '同一種車只開一班時，把首班和末班填成一樣的時間。',
  ],
} as const;
