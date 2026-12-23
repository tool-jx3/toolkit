import type { CardId } from './art';
import type { Numbering, StyleId } from './model';

export const S = {
  name: '動畫標題卡',
  usage: [
    '填好作品名、這一話和下一話，五張卡會一起出來；在預覽上面切換看哪一張。',
    '放進主角的去背立繪會站在每一張上；沒有立繪時用內建的小人。',
    '跑完一次就按「這一話演完了」：話數加一，下一話的標題變成這一話的。',
    '匯出可以存單張，也可以五張打包。尺寸是 1920 × 1080，直接放進場景或錄影都合適。',
  ],
} as const;
export const CARD_LABEL: Record<CardId, string> = {
  title: '標題',
  episode: '副標',
  eyecatch: '中場',
  preview: '下回預告',
  ending: '待續',
};
export const STYLE_LABEL: Record<StyleId, string> = {
  magical: '魔法少女',
  dark: '暗黑',
  retro: '復古',
};
export const NUMBERING_LABEL: Record<Numbering, string> = {
  han: '第一話',
  digit: '第 1 話',
  sharp: '#01',
  english: 'Episode 1',
};
