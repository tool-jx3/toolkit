import type { Area, CardDoc, Foil, Frame, Hue } from './model';

export const S = {
  name: '角色閃卡',
  usage: [
    '放一張角色的圖，填上名字、稀有度和兩個招式，就是一張會反光的收藏卡。',
    '「閃膜」決定反光的花樣，「顏色」決定閃什麼光；動畫是左右傾斜一圈，頭尾接得起來。',
    '去背的立繪後面會露出卡片的底，閃膜貼在「只有圖」時背景和人物都會閃。',
    '「圖的上下」可以把臉移到不會被字蓋住的地方；全圖卡框最適合直的插圖。',
    '玩家的 HTML 可以用滑鼠或手指轉動卡片，點一下翻到背面，方向鍵也能轉。',
    '要拿去印的話用「不閃的正面」，實體的閃膜由印刷廠加。',
  ],
  player: {
    label: '{name}的卡片。用方向鍵轉動，按 Enter 翻面。',
    hint: '移動滑鼠或手指轉動，點一下翻面。',
    front: '現在是正面。',
    back: '現在是背面。',
  },
} as const;
export const FRAME_LABEL: Record<Frame, string> = {
  classic: '標準',
  full: '全圖',
  royal: '金邊',
  tech: '機械',
  retro: '復古',
  idol: '偶像',
};
export const FOIL_LABEL: Record<Foil, string> = {
  rainbow: '整片彩虹',
  stardust: '星塵',
  ice: '碎冰',
  stripe: '斜紋',
  ring: '同心圓',
  leaf: '金箔碎片',
  grid: '小方格',
  aurora: '極光',
  none: '不閃',
};
export const HUE_LABEL: Record<Hue, string> = {
  rainbow: '彩虹',
  gold: '金',
  silver: '銀',
  pink: '粉紅',
};
export const AREA_LABEL: Record<Area, string> = { all: '整張', art: '只有圖', frame: '只有框' };
export const cardText = (d: CardDoc): string =>
  [
    `【${d.rarity}】${d.name}${d.sub.trim() ? `（${d.sub.trim()}）` : ''}`,
    ...d.moves
      .filter((m) => m.name.trim())
      .map((m) => `・${m.name}${m.power.trim() ? ` ${m.power}` : ''}：${m.text}`),
    d.flavor.trim(),
  ]
    .filter(Boolean)
    .join('\n');
