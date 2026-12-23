import type { FontMode, Look, NameMode, Ratio, Tint } from './model';

export const S = {
  name: '語錄拼貼圖',
  usage: [
    '一行寫一句，就會把這次團裡的名言塞滿一張圖，有大有小，適合團後貼出來回味。',
    '想讓哪一句特別大，在那一行最前面加 ★，最多三個。',
    '「名字：內容」可以拿掉名字、寫出名字，或照名字分顏色。',
    '在「從紀錄挑」放進 CCFOLIA 的日誌（HTML），找到那句話點一下就會加進來；檔案只在瀏覽器裡讀。',
    '排得不順眼就按「換一種排法」；句子太多字會變小，十五到三十句最好看。',
  ],
} as const;
export const LOOK_LABEL: Record<Look, string> = {
  paper: '紙',
  night: '夜',
  blocks: '色塊',
  tape: '標籤帶',
  neon: '霓虹',
};
export const RATIO_LABEL: Record<Ratio, string> = {
  auto: '照內容決定高度',
  '1:1': '1:1 正方形',
  '4:5': '4:5 直幅',
  '3:4': '3:4 直幅',
  '9:16': '9:16 手機直幅',
  '16:9': '16:9 橫幅',
};
export const FONT_LABEL: Record<FontMode, string> = { mix: '混著用', sans: '黑體', serif: '明體' };
export const TINT_LABEL: Record<Tint, string> = {
  mono: '只有大聲的',
  person: '照名字',
  random: '隨機',
};
export const NAME_LABEL: Record<NameMode, string> = {
  hide: '拿掉名字',
  show: '寫出名字',
  off: '整行照寫',
};
export const countLine = (n: number, max: number): string =>
  n > max ? `只放前 ${max} 句。` : `${n} 句。`;
