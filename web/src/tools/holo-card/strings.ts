import type { CardDoc, Foil, FoilLayer, Frame, Hue, Material, Room, Scope, Within } from './model';

export const S = {
  name: '角色閃卡',
  usage: [
    '放一張角色的圖，填上名字、稀有度和兩個招式，就是一張會反光的收藏卡。',
    '「閃膜」可以疊好幾層，每一層自己選材質（閃膜、金屬、亮粉、珍珠、局部上光）和貼在哪裡。想快一點就先按「一鍵搭配」，再改喜歡的那一層。',
    '「貼在哪裡」選人物或背景時，圖要先去背；沒去背的圖按「切出人物」，只會拿來當範圍，畫面不變。',
    '「顏色」是在圖上點一下，差不多顏色的地方都貼膜，例如只有頭髮、只有眼睛。',
    '哪裡多了、少了，用「補上」「擦掉」直接在卡片上塗；粉紅色是有貼膜的地方。',
    '動畫是左右傾斜一圈，頭尾接得起來。',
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
};
export const HUE_LABEL: Record<Hue, string> = {
  rainbow: '彩虹',
  gold: '金',
  silver: '銀',
  pink: '粉紅',
  art: '圖的顏色',
  own: '自己選',
};
export const MATERIAL_LABEL: Record<Material, string> = {
  holo: '閃膜',
  metal: '金屬',
  brushed: '拉絲金屬',
  glitter: '亮粉',
  pearl: '珍珠',
  gloss: '局部上光',
};
export const SCOPE_LABEL: Record<Scope, string> = {
  all: '整張卡',
  art: '圖',
  person: '人物',
  backdrop: '人物後面',
  frame: '框和字',
  light: '亮的地方',
  dark: '暗的地方',
  color: '挑顏色',
  mark: '放圖案',
  word: '寫字',
  map: '用一張圖',
  paint: '自己塗',
};
export const WITHIN_LABEL: Record<Within, string> = {
  all: '整張卡',
  art: '圖',
  person: '人物',
};
export const ROOM_LABEL: Record<Room, string> = {
  studio: '攝影棚',
  window: '窗光',
  neon: '霓虹燈',
  sunset: '夕陽',
};
export const layerName = (l: Pick<FoilLayer, 'material' | 'scope'>): string =>
  `${SCOPE_LABEL[l.scope]}・${MATERIAL_LABEL[l.material]}`;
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
