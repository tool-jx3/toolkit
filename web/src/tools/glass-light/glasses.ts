/** 玻璃（與陶瓷、金屬、木頭）的材質。顏色是 1 公分厚的玻璃透過去的顏色，所以厚的杯底會比杯身深。 */
export interface GlassLook {
  color: string;
  /** 另一個顏色；mix：不用、由下往上、雲紋 */
  color2: string;
  mix: 'none' | 'up' | 'cloud';
  /** 顏色多深 0～300 */
  depth: number;
  /** 霧面 0～100 */
  frost: number;
  /** 折射率 1.1～2.4 */
  bend: number;
  /** 色散 0～100：彩虹的多少 */
  rainbow: number;
  /** 表面的虹彩 0～100 */
  film: number;
  /** 冰裂紋 0～100 */
  crackle: number;
  /** 玻璃自己發光 0～100 */
  glow: number;
  stuff: 'glass' | 'metal' | 'ceramic' | 'wood';
}
export type GlassGroup = '透明' | '有顏色' | '特殊' | '寶石' | '金屬與陶瓷';
export interface GlassPreset {
  id: string;
  name: string;
  group: GlassGroup;
  look: GlassLook;
}
const BASE: GlassLook = {
  color: '#f8fbfa',
  color2: '#ffffff',
  mix: 'none',
  depth: 100,
  frost: 0,
  bend: 1.5,
  rainbow: 0,
  film: 0,
  crackle: 0,
  glow: 0,
  stuff: 'glass',
};
const g = (id: string, name: string, group: GlassGroup, look: Partial<GlassLook>): GlassPreset => ({
  id,
  name,
  group,
  look: { ...BASE, ...look },
});

export const GLASSES: readonly GlassPreset[] = [
  g('clear', '透明玻璃', '透明', {}),
  g('crystal', '水晶玻璃', '透明', { color: '#fbfdfd', bend: 1.62, rainbow: 45 }),
  g('window', '帶綠的平板玻璃', '透明', { color: '#bfe3d2' }),
  g('old', '手工舊玻璃', '透明', { color: '#dfe8cf', frost: 2 }),
  g('ice', '冰塊', '透明', { color: '#d5ecf5', bend: 1.31, frost: 3 }),
  g('frosted', '霧面', '透明', { color: '#eef5f5', frost: 32 }),
  g('sea', '海玻璃', '透明', { color: '#9fd8c6', frost: 38, depth: 80 }),
  g('crackle', '冰裂', '透明', { color: '#e8f4f6', crackle: 55 }),

  g('blue', '淺藍', '有顏色', { color: '#93c9f8' }),
  g('cobalt', '鈷藍', '有顏色', { color: '#3d6cf0', depth: 130 }),
  g('aqua', '水藍', '有顏色', { color: '#8aeef0' }),
  g('green', '翠綠', '有顏色', { color: '#6fdc78' }),
  g('bottle', '酒瓶綠', '有顏色', { color: '#6f9f4c', depth: 170 }),
  g('olive', '橄欖綠', '有顏色', { color: '#c2cc5a' }),
  g('amber', '琥珀', '有顏色', { color: '#f5a54a', depth: 120 }),
  g('brown', '藥瓶棕', '有顏色', { color: '#b8692c', depth: 170 }),
  g('honey', '淡茶色', '有顏色', { color: '#f4cf9a' }),
  g('ruby', '紅寶色', '有顏色', { color: '#ee3f48', depth: 120 }),
  g('rose', '玫瑰粉', '有顏色', { color: '#ffb6c2' }),
  g('violet', '紫藤', '有顏色', { color: '#bd96f2' }),
  g('smoke', '煙灰', '有顏色', { color: '#8b8a8c' }),
  g('black', '黑玻璃', '有顏色', { color: '#17141c', depth: 220 }),

  g('sunset', '橘紅到粉', '特殊', { color: '#f07a3a', color2: '#f3b0d8', mix: 'up', depth: 110 }),
  g('lagoon', '藍到綠', '特殊', { color: '#2566c8', color2: '#8fe6b8', mix: 'up', depth: 110 }),
  g('dusk', '紫到透明', '特殊', { color: '#6a35c0', color2: '#ffffff', mix: 'up', depth: 130 }),
  g('marbled', '雙色雲紋', '特殊', { color: '#2d62b8', color2: '#f4f0ff', mix: 'cloud' }),
  g('bloodmist', '血色雲紋', '特殊', {
    color: '#a00f1e',
    color2: '#fdeeee',
    mix: 'cloud',
    depth: 130,
  }),
  g('carnival', '虹彩', '特殊', { color: '#f3efe6', film: 70 }),
  g('oil', '油膜黑', '特殊', { color: '#2a2433', film: 100, depth: 200 }),
  g('soap', '肥皂泡', '特殊', { color: '#ffffff', bend: 1.12, film: 85, depth: 20 }),
  g('uranium', '螢光綠', '特殊', { color: '#a9ea4b', glow: 34 }),
  g('ember', '餘燼', '特殊', {
    color: '#ff7a2a',
    color2: '#5a0f08',
    mix: 'cloud',
    glow: 40,
    depth: 150,
  }),
  g('aether', '以太藍', '特殊', { color: '#6fd0ff', glow: 38, film: 25 }),

  g('g-diamond', '鑽石', '寶石', { color: '#ffffff', bend: 2.2, rainbow: 100 }),
  g('g-ruby', '紅寶石', '寶石', { color: '#d4123a', bend: 1.77, rainbow: 25, depth: 32 }),
  g('g-sapphire', '藍寶石', '寶石', { color: '#1f4fd0', bend: 1.77, rainbow: 25, depth: 32 }),
  g('g-emerald', '祖母綠', '寶石', { color: '#12a35c', bend: 1.58, rainbow: 15, depth: 32 }),
  g('g-amethyst', '紫水晶', '寶石', { color: '#8a3fd6', bend: 1.55, depth: 32 }),
  g('g-topaz', '黃玉', '寶石', { color: '#f0b428', bend: 1.62, rainbow: 20, depth: 32 }),
  g('g-aqua', '海藍寶', '寶石', { color: '#66cbe0', bend: 1.58, rainbow: 20, depth: 32 }),
  g('g-rose', '粉晶', '寶石', { color: '#f2a4bd', bend: 1.55, frost: 4, depth: 32 }),

  g('m-gold', '黃金', '金屬與陶瓷', { color: '#f0b850', stuff: 'metal', frost: 8 }),
  g('m-silver', '銀', '金屬與陶瓷', { color: '#dfe2e4', stuff: 'metal', frost: 7 }),
  g('m-copper', '紅銅', '金屬與陶瓷', { color: '#e08a64', stuff: 'metal', frost: 9 }),
  g('m-pewter', '舊錫', '金屬與陶瓷', { color: '#8d8f90', stuff: 'metal', frost: 26 }),
  g('m-iron', '黑鐵', '金屬與陶瓷', { color: '#4a4a4d', stuff: 'metal', frost: 32 }),
  g('c-white', '白瓷', '金屬與陶瓷', { color: '#f2f0ea', stuff: 'ceramic', frost: 3 }),
  g('c-celadon', '青瓷', '金屬與陶瓷', { color: '#a9c8b4', stuff: 'ceramic', frost: 4 }),
  g('c-black', '黑釉', '金屬與陶瓷', { color: '#1c1a1c', stuff: 'ceramic', frost: 5 }),
  g('c-clay', '陶土', '金屬與陶瓷', { color: '#b0643c', stuff: 'ceramic', frost: 60 }),
  g('w-oak', '木頭', '金屬與陶瓷', { color: '#a8713f', stuff: 'wood' }),
];
export const glassOf = (id: string): GlassPreset => GLASSES.find((x) => x.id === id) ?? GLASSES[0];

/* ---------- 雕花 ---------- */
export const CUTS = [
  'none',
  'flute',
  'rib',
  'facet',
  'diamond',
  'swirl',
  'dots',
  'hammer',
  'ring',
] as const;
export type CutId = (typeof CUTS)[number];
export const CUT_LABEL: Record<CutId, string> = {
  none: '沒有',
  flute: '直溝',
  rib: '直條凸紋',
  facet: '平切面',
  diamond: '菱格',
  swirl: '斜紋',
  dots: '圓點',
  hammer: '手敲紋',
  ring: '橫圈',
};
/** 剛選的時候：幾條、多深（毫米）、多密 */
export const CUT_START: Record<CutId, { count: number; deep: number; dense: number }> = {
  none: { count: 16, deep: 2, dense: 50 },
  flute: { count: 16, deep: 2.6, dense: 50 },
  rib: { count: 28, deep: 1.8, dense: 50 },
  facet: { count: 10, deep: 2.4, dense: 50 },
  diamond: { count: 18, deep: 2.2, dense: 50 },
  swirl: { count: 18, deep: 2, dense: 35 },
  dots: { count: 22, deep: 1.4, dense: 60 },
  hammer: { count: 16, deep: 2.4, dense: 45 },
  ring: { count: 16, deep: 1.5, dense: 55 },
};
