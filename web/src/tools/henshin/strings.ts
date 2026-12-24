import type { Backdrop, SizeId } from './model';

export const BACKDROP_LABEL: Record<Backdrop, string> = {
  ribbon: '緞帶',
  galaxy: '星空',
  petal: '粉彩',
  none: '透明',
};
export const SIZE_LABEL: Record<SizeId, string> = {
  '1280x720': '1280 × 720',
  '960x540': '960 × 540',
  '640x360': '640 × 360（CCFOLIA 切入）',
  '720x1280': '720 × 1280（直式）',
  '800x800': '800 × 800',
};
export const S = {
  name: '變身演出',
  usage: [
    '在「角色」放進去背的立繪（PNG、WebP）。沒有立繪時用內建的小人，髮型、髮色、服裝和武器可以換。',
    '在「演出」選背景、象徵和兩個顏色。流程固定：象徵發光、剪影纏上緞帶、由下往上現身、最後亮出名字。',
    '開頭的台詞、稱號、名字留空就不會出現。',
    '立繪太大或太小時調「人物大小」和「上下位置」。',
    '匯出選 WebP 或 APNG，次數選播一次，會停在最後的姿勢。放到 CCFOLIA 的切入選 640 × 360，檔案才小。',
    '怕閃光的玩家在場時，把「閃白」關掉。',
  ],
} as const;
