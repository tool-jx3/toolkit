import type { RecruitDoc } from './model';

export const STYLE_LABEL: Record<RecruitDoc['style'], string> = {
  fantasy: '冒險公會',
  horror: '不可名狀',
  neon: '霓虹都市',
  fresh: '清爽',
  news: '報紙廣告',
};
export const SIZE_LABEL: Record<RecruitDoc['size'], string> = {
  portrait: '直的（1080 × 1350）',
  square: '正方形（1080 × 1080）',
  wide: '橫的（1600 × 900）',
};
export const S = {
  name: '招團貼產生器',
  usage: [
    '填團的資訊，選風格和大小，右邊就是招團的圖。',
    '沒有要寫的欄位留空，圖和文字都會自動拿掉那一行。',
    '主視覺圖放自己的，或已經拿到授權的圖。',
    '「匯出」下面有貼到 Discord 和 X 的文字，X 會數字數。',
  ],
} as const;
