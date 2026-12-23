import type { Core, Frame, Style } from './model';
import type { Fold } from './walk';

export const S = {
  name: '數字家紋',
  usage: [
    '輸入一串數字，就會照固定的規則走成線，再翻面或旋轉成對稱的紋章；同樣的數字永遠是同一個紋章。',
    '拿來當家徽、教團的標誌、角色的印記，或是「看紋章找出數字」的密碼。',
    '不是數字的字（例如名字）會先換成三位數，換完的數字寫在圖的下面。',
    '出謎題時把「規則說明」交給玩家，再給一個紋章；「題目卷」會自動出選擇題，附解答。',
    '線走過兩次會變粗、最後停下來的地方有菱形，所以走法不同的數字看起來就不一樣；反過來從紋章推回數字，可能不只一種走法。',
  ],
} as const;
export const FOLD_LABEL: Record<Fold, string> = {
  d3: '三瓣',
  d4: '四瓣',
  d5: '五瓣',
  d6: '六瓣',
  d8: '八瓣',
  mirror: '左右對稱',
  quad: '四面對稱',
  s3: '三個旋轉',
  s6: '六個旋轉',
};
export const CORE_LABEL: Record<Core, string> = {
  none: '不要',
  dot: '圓點',
  ring: '圓圈',
  flower: '花',
  star: '星',
};
export const STYLE_LABEL: Record<Style, string> = {
  line: '單線',
  ribbon: '雙線',
  petal: '花瓣',
  bead: '念珠',
};
export const FRAME_LABEL: Record<Frame, string> = {
  none: '不要',
  ring: '圓環',
  double: '雙圓環',
  thick: '粗圓環',
  snow: '雪輪',
  hex: '六角',
  octagon: '八角',
  diamond: '菱形',
  square: '方框',
  rope: '珠圈',
  shield: '盾牌',
};
