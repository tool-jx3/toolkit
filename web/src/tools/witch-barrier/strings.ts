import type { DoodleId, LayerId, Layout, Paper, SizeId, Theme, View } from './model';

export const S = {
  name: '魔女結界',
  usage: [
    '選一種主題，再按「背景換一種排法」換到喜歡的為止。',
    '背景和前景是分開的兩層，各有自己的剪紙、塗鴉與排法；預覽上面可以切換看哪一層，或合起來看。',
    '按「自己擺剪紙」，就能在畫面上拖曳每一張剪紙；下面有大小、角度、換前後、複製、刪除，也可以加一張新的，或把它移到另一層。電腦可以用方向鍵微調，手機可以用兩指縮放旋轉。',
    '在「元素」把來源換成「自己挑」，就能從一百多種剪紙裡選要出現的；花紋紙和塗鴉也可以選。',
    '「元素」裡打開「混進老照片與館藏物品」，真的雕像、面具、鐘錶會換成主題的顏色混進剪紙裡；自己挑、自己擺的時候也可以一張一張選。',
    '要放進場景當背景就存一張 PNG；要會抖動的就存 WebP 或 APNG。',
    '前景中間是透明的：背景放進場景的背景、前景放進場景的前景，角色就夾在中間，像被拉進結界。',
    '魔女文字只寫得出英文字母與數字。',
  ],
  layerNote: {
    back: '一整張，不透明，放在角色後面。',
    front: '只有剪紙和塗鴉，其他地方透明，疊在角色前面。',
    both: '前景疊在背景上，存成一張。',
  },
} as const;
export const LAYER_LABEL: Record<LayerId, string> = { back: '背景', front: '前景' };
export const VIEW_LABEL: Record<View, string> = { ...LAYER_LABEL, both: '合起來' };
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
