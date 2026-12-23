import type { Cut, PanelKind } from './model';
import type { Shuffle, Sort } from './sorts';

export const S = {
  name: '排序演出',
  usage: [
    '放一張圖，切成一條一條打亂，再用排序演算法拼回來；適合當開場、角色登場或「資料復原」的演出。',
    '每種演算法拼回來的樣子不一樣：氣泡排序從右邊慢慢變整齊，快速排序一塊一塊對齊，猴子排序到最後一刻突然成功。',
    '「先看到完整的圖」會先把圖打散再排回來，頭尾接得起來，可以當循環的背景。',
    '去背的圖也可以用，會留著透明。條數多、時間長的動畫檔案會比較大。',
    '聲音跟著每一步響，排得越右邊音越高；在匯出分頁存成 MP3 或 WAV，和動畫一起放。',
  ],
} as const;
export const SORT_LABEL: Record<Sort, string> = {
  bubble: '氣泡排序',
  cocktail: '雞尾酒排序',
  insertion: '插入排序',
  selection: '選擇排序',
  shell: '希爾排序',
  oddeven: '奇偶排序',
  quick: '快速排序',
  merge: '合併排序',
  heap: '堆積排序',
  radix: '基數排序',
  monkey: '猴子排序（亂排到對為止）',
};
export const CUT_LABEL: Record<Cut, string> = { col: '直條', row: '橫條', tile: '方塊' };
export const SHUFFLE_LABEL: Record<Shuffle, string> = {
  random: '全部打亂',
  reverse: '倒過來',
  near: '只亂一點',
  halves: '左右交錯',
};
export const PANEL_LABEL: Record<PanelKind, string> = {
  none: '不要',
  bar: '進度列',
  log: '資料面板',
};
