import type { DoodleId, Layout, Paper, SizeId, Theme } from './model';

export const S = {
  name: '魔女結界',
  usage: [
    '選一種主題，再按「換一種排法」換到喜歡的為止。',
    '在「元素」把來源換成「自己挑」，就能從一百多種剪紙裡選要出現的；花紋紙和塗鴉也可以選。',
    '要放進場景當背景就存一張 PNG；要會抖動的就存 WebP 或 APNG。',
    '「前景框」中間是透明的，疊在自己的場景上，角色就像被拉進結界。',
    '魔女文字只寫得出英文字母與數字。',
  ],
} as const;
export const THEME_LABEL: Record<Theme, string> = {
  sweets: '甜點',
  theater: '劇場',
  garden: '花園',
  clock: '鐘塔',
  library: '書庫',
  carnival: '遊樂園',
  ocean: '深海',
  hospital: '病院',
  school: '教室',
  space: '宇宙',
};
export const LAYOUT_LABEL: Record<Layout, string> = {
  tunnel: '一圈一圈的隧道',
  stage: '有地板的房間',
  float: '飄在空中的碎紙',
};
export const SIZE_LABEL: Record<SizeId, string> = {
  '1920x1080': '橫式 1920 × 1080',
  '1280x720': '橫式 1280 × 720',
  '960x540': '橫式 960 × 540（檔案小）',
  '1080x1920': '直式 1080 × 1920',
  '1200x1200': '方形 1200 × 1200',
};
export const COLOR_LABEL = ['底', '主色', '配色', '點綴', '線條與陰影'] as const;
export const PAPER_LABEL: Record<Paper, string> = {
  check: '棋盤格',
  stripe: '條紋',
  dot: '圓點',
  diamond: '菱形',
  zigzag: '鋸齒',
  heart: '愛心',
  plain: '素色',
  grid: '方格紙',
  plaid: '格紋布',
  star: '星星',
  wave: '波浪',
  scale: '魚鱗',
  letters: '印刷字',
  eyes: '眼睛',
};
export const DOODLE_LABEL: Record<DoodleId, string> = {
  swirl: '漩渦',
  zigzag: '鋸齒',
  star: '星星',
  heart: '愛心',
  loops: '圈圈',
  crown: '皇冠',
  flower: '花',
  house: '房子',
  moon: '月亮',
  ghost: '幽靈',
  infinity: '無限',
  arrow: '箭頭',
};
