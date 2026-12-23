import type { MarkKind, Paper } from './model';

export const MARK_LABEL: Record<MarkKind, string> = {
  x: '寶藏（叉）',
  start: '出發點',
  skull: '骷髏岩',
  cave: '山洞',
  peak: '山',
  forest: '樹林',
  palm: '椰子樹',
  village: '村子',
  tower: '高塔',
  ruin: '遺跡',
  lake: '湖',
  stones: '石陣',
  cross: '墳墓',
  ship: '船',
  wreck: '沉船',
};
export const PAPER_LABEL: Record<Paper, string> = {
  parchment: '羊皮紙',
  sea: '泡過海水',
  blood: '沾了血',
};
export const S = {
  name: '藏寶圖',
  usage: [
    '「換一座島」會重畫海岸和山林，你放的地標不會動。',
    '在圖上直接拖曳地標；選取之後也可以用方向鍵微調。',
    '勾了「路線經過這裡」的地標會照清單的順序連成虛線，拖曳清單就能改順序。',
    '把圖撕成幾片後，「每一片」會分別存成透明背景的圖，邊緣對得起來，讓玩家一片一片找。',
    '玩家還沒拿到的那幾片，就是還沒有存給他們的那幾張圖。',
  ],
} as const;
