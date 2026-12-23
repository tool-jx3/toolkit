import type { Icon, Style } from './model';

export const STYLE_LABEL: Record<Style, string> = {
  ban: '禁止',
  warn: '警告',
  guide: '指示',
  wood: '木牌',
  road: '路牌',
  board: '公告',
};
export const ICON_LABEL: Record<Icon, string> = {
  none: '沒有',
  walk: '走路的人',
  swim: '游泳的人',
  fire: '火',
  photo: '相機',
  talk: '說話',
  hand: '手掌',
  alert: '驚嘆號',
  shock: '觸電',
  fall: '跌落',
  rock: '落石',
  bio: '生物危害',
  tentacle: '觸手',
  exit: '跑出門的人',
  arrow: '箭頭',
  emblem: '其他圖案…',
};
export const S = {
  name: '告示牌',
  usage: [
    '選一種牌子就會換上整份範例，再把字改成你的。',
    '路牌一行一個地方：地名｜距離｜箭頭（← ↑ → ↓，不寫也可以）。',
    '「鏽與剝落」拉高會起鏽斑、掉漆；彈孔和噴漆的字可以另外加。',
    '背景是透明的，可以直接疊在場景圖上，也可以拿去當地圖的標記。',
    '圖示都是自己畫的，和真實的標準標誌不完全一樣；只當道具用，不要掛在真的地方。',
  ],
} as const;
