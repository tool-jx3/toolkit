import type { MiniDoc } from './model';

export const BACK_LABEL: Record<'mirror' | 'shadow' | 'image' | 'none', string> = {
  mirror: '左右相反',
  shadow: '剪影',
  image: '另一張圖',
  none: '空白',
};
export const BASE_LABEL: Record<MiniDoc['base'], string> = {
  fold: '往外摺的腳',
  slot: '插進底座',
  tent: '三角帳篷',
};
export const BASE_HINT: Record<MiniDoc['base'], string> = {
  fold: '兩邊的腳往外摺平，黏在硬幣或厚紙板上。',
  slot: '下面多一截，插進塑膠或軟木底座的縫裡。',
  tent: '底下連成一片摺成三角形，不用黏底座。',
};
export const PAPER_LABEL: Record<MiniDoc['paper'], string> = {
  a4: 'A4',
  a3: 'A3',
  letter: 'Letter',
};
export const S = {
  name: '紙立牌',
  usage: [
    '加入立繪（去背的 PNG 最好看），填高度和要幾份。',
    '紙棋子從頭頂對摺：正面朝上、背面倒過來，摺好兩面都看得到人。',
    '印的時候選「實際大小」或 100%，不要「符合頁面」；用頁尾的尺量一下，50 公釐就是對的。',
    '沿細實線剪，沿虛線摺。用 160 磅以上的紙比較站得住。',
  ],
} as const;
