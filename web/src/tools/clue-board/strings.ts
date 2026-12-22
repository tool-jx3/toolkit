import type { CardKind, ClueDoc } from './model';

export const KIND_LABEL: Record<CardKind, string> = {
  photo: '照片',
  polaroid: '拍立得',
  note: '便利貼',
  clip: '剪報',
  paper: '文件',
  tag: '名牌',
};
export const BOARD_LABEL: Record<ClueDoc['board'], string> = {
  cork: '軟木板',
  concrete: '水泥牆',
  black: '黑板',
  kraft: '牛皮紙',
};
export const SIZE_LABEL: Record<ClueDoc['size'], string> = {
  wide: '橫的（1920 × 1080）',
  board: '白板（1600 × 1100）',
  square: '正方形（1400 × 1400）',
};
export const S = {
  name: '線索板',
  usage: [
    '在「卡片」加照片、便利貼、剪報，直接在圖上拖到想要的位置；用鍵盤的方向鍵也能移動。',
    '選一張卡，按「從這張拉線」，再點另一張，就會用線連起來；到「連線」可以寫關係、換顏色。',
    '每張卡可以設「第幾次公開」：預覽上方選次數，看當時的板子；匯出 ZIP 會一次給每個階段的圖。',
    '卡片疊在一起時，清單裡越下面的越在上面。',
    '專案檔會連照片一起存。',
  ],
} as const;
