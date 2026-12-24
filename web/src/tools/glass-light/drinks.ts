/** 飲料與藥水。顏色是 3 公分深的樣子；混濁的越深越不透光。 */
export interface DrinkLook {
  /** 由下往上三層 */
  bottom: string;
  middle: string;
  top: string;
  /** 中間那一層在哪裡、交界有多柔 0～100 */
  mid: number;
  soft: number;
  /** 顏色多深 0～300、混濁 0～100、自己發光 0～100、氣泡 0～100 */
  depth: number;
  cloud: number;
  glow: number;
  fizz: number;
  /** 泡沫幾公分 */
  foam: number;
  foamColor: string;
  /** 裡面的流動、亮粉，與它們的顏色 */
  swirl: number;
  glitter: number;
  accent: string;
}
export type DrinkGroup = '沒有顏色' | '酒' | '調酒' | '茶、咖啡與果汁' | '藥水' | '怪東西';
export interface DrinkPreset {
  id: string;
  name: string;
  group: DrinkGroup;
  look: DrinkLook;
}
const BASE: DrinkLook = {
  bottom: '#f4fbfc',
  middle: '#f4fbfc',
  top: '#f4fbfc',
  mid: 50,
  soft: 100,
  depth: 100,
  cloud: 0,
  glow: 0,
  fizz: 0,
  foam: 0,
  foamColor: '#fff6e2',
  swirl: 0,
  glitter: 0,
  accent: '#ffffff',
};
const d = (
  id: string,
  name: string,
  group: DrinkGroup,
  color: string | [string, string, string],
  look: Partial<DrinkLook> = {},
): DrinkPreset => {
  const [bottom, middle, top] = Array.isArray(color) ? color : [color, color, color];
  return { id, name, group, look: { ...BASE, bottom, middle, top, ...look } };
};

export const DRINKS: readonly DrinkPreset[] = [
  d('water', '水', '沒有顏色', '#eefafb'),
  d('sparkling', '氣泡水', '沒有顏色', '#eefafb', { fizz: 55 }),
  d('gin', '琴酒、伏特加', '沒有顏色', '#fbfdfd'),
  d('holy', '聖水', '沒有顏色', '#e8f7ff', { glow: 6, glitter: 22, accent: '#cfeaff' }),

  d('lager', '拉格啤酒', '酒', '#eda81c', { fizz: 45, foam: 1.8 }),
  d('ale', '紅艾爾', '酒', '#a94512', { fizz: 25, foam: 1.6, foamColor: '#f6e3c4' }),
  d('stout', '黑啤酒', '酒', '#2a0f06', { depth: 190, foam: 2, foamColor: '#d9b483' }),
  d('whisky', '威士忌', '酒', '#cd7418'),
  d('brandy', '白蘭地', '酒', '#a8440f'),
  d('rum', '深色蘭姆酒', '酒', '#6e2409', { depth: 120 }),
  d('red-wine', '紅酒', '酒', '#a5123a', { depth: 130 }),
  d('white-wine', '白酒', '酒', '#efe08c', { depth: 80 }),
  d('rose-wine', '粉紅酒', '酒', '#f2937e', { depth: 80 }),
  d('champagne', '香檳', '酒', '#f1d680', { fizz: 80, foam: 0.25, depth: 80 }),
  d('sake', '清酒', '酒', '#f8f7e6', { depth: 70 }),
  d('nigori', '濁酒', '酒', '#f7f3e8', { cloud: 62 }),
  d('mead', '蜂蜜酒', '酒', '#f0b440', { cloud: 8 }),
  d('absinthe', '苦艾酒', '酒', '#a9d94a', { cloud: 10 }),
  d('campari', '紅色苦酒', '酒', '#d81a18'),

  d('sunrise', '日出', '調酒', ['#d8161a', '#f58a1c', '#ffd04a'], { mid: 38, soft: 80, cloud: 12 }),
  d('blue-lagoon', '藍色珊瑚礁', '調酒', ['#1668d8', '#28a8e8', '#8fe3f0'], { cloud: 5 }),
  d('mojito', '莫西多', '調酒', '#e6f2c0', { fizz: 40, cloud: 8 }),
  d('layers', '三層酒', '調酒', ['#3a1206', '#d9a36a', '#f09a2c'], { mid: 40, soft: 6, cloud: 28 }),
  d('violet-fizz', '蝶豆花', '調酒', ['#f0b8e0', '#8a5fd8', '#2f3fc0'], {
    mid: 45,
    soft: 90,
    fizz: 20,
  }),
  d('pink-lady', '粉紅佳人', '調酒', '#f48aa6', { cloud: 36, foam: 0.7, foamColor: '#ffe9ee' }),
  d('matcha-layer', '抹茶牛奶', '調酒', ['#f8f4ea', '#c6d59a', '#6f9a34'], {
    mid: 48,
    soft: 30,
    cloud: 80,
  }),

  d('black-tea', '紅茶', '茶、咖啡與果汁', '#b8400f'),
  d('green-tea', '綠茶', '茶、咖啡與果汁', '#c9cc4e', { cloud: 6 }),
  d('milk-tea', '奶茶', '茶、咖啡與果汁', '#c99463', { cloud: 82 }),
  d('coffee', '黑咖啡', '茶、咖啡與果汁', '#2b0f05', { depth: 180 }),
  d('latte', '拿鐵', '茶、咖啡與果汁', ['#f3e6d2', '#c79465', '#7a451f'], {
    mid: 45,
    soft: 60,
    cloud: 80,
    foam: 0.9,
  }),
  d('cocoa', '熱可可', '茶、咖啡與果汁', '#5f3018', { cloud: 85, foam: 0.7 }),
  d('milk', '牛奶', '茶、咖啡與果汁', '#fbf8f0', { cloud: 100 }),
  d('orange', '柳橙汁', '茶、咖啡與果汁', '#ff9d12', { cloud: 60 }),
  d('grape', '葡萄汁', '茶、咖啡與果汁', '#8a1a66', { depth: 130, cloud: 5 }),
  d('cola', '可樂', '茶、咖啡與果汁', '#4a1606', {
    depth: 150,
    fizz: 45,
    foam: 0.3,
    foamColor: '#e2c194',
  }),
  d('melon', '哈密瓜汽水', '茶、咖啡與果汁', '#3fcf5a', { fizz: 65 }),
  d('strawberry', '草莓牛奶', '茶、咖啡與果汁', ['#e8405a', '#f6a4b4', '#fbdde2'], {
    mid: 35,
    soft: 70,
    cloud: 78,
  }),

  d('heal', '治療藥水', '藥水', '#e0182c', { glow: 14, glitter: 18, accent: '#ffb0a8' }),
  d('mana', '魔力藥水', '藥水', '#1f58f0', { glow: 20, glitter: 25, accent: '#9fd8ff' }),
  d('stamina', '體力藥水', '藥水', '#58c930', { glow: 12, fizz: 20 }),
  d('speed', '加速藥水', '藥水', '#ffd21c', { glow: 18, fizz: 55, accent: '#fff6c0' }),
  d('invisible', '隱形藥水', '藥水', '#f0f4ff', { swirl: 26, accent: '#dfe6ff', glitter: 15 }),
  d('love', '戀愛藥水', '藥水', ['#e0389a', '#ff86bb', '#ffd0e0'], {
    glow: 14,
    glitter: 45,
    swirl: 20,
    accent: '#ffd6ea',
  }),
  d('luck', '幸運藥水', '藥水', '#f6b51e', { glow: 24, glitter: 70, accent: '#fff2b0' }),
  d('fire', '火焰藥水', '藥水', ['#ffd23a', '#ff6a14', '#b01208'], {
    glow: 62,
    swirl: 55,
    accent: '#ffb02a',
  }),
  d('frost', '寒冰藥水', '藥水', '#8fe2ff', {
    glow: 16,
    swirl: 34,
    glitter: 30,
    accent: '#f2fdff',
  }),
  d('dream', '夢境藥水', '藥水', ['#3a1fa0', '#8f4fe0', '#f0a8f0'], {
    glow: 26,
    swirl: 60,
    glitter: 40,
    accent: '#f8d0ff',
  }),
  d('star', '星空', '藥水', ['#0c1450', '#2a1f88', '#7a2fa8'], {
    depth: 130,
    glow: 12,
    swirl: 45,
    glitter: 100,
    accent: '#a8b8ff',
  }),
  d('moon', '月光', '藥水', '#dfe8ff', { glow: 40, cloud: 22, glitter: 20, accent: '#ffffff' }),
  d('truth', '吐真劑', '藥水', '#e9f4e0', { swirl: 14, accent: '#c8e8b0' }),

  d('poison', '毒藥', '怪東西', '#7ad818', {
    glow: 20,
    fizz: 45,
    swirl: 30,
    cloud: 12,
    accent: '#d8ff60',
  }),
  d('venom', '紫毒', '怪東西', '#6a18a8', { glow: 14, swirl: 42, depth: 130, accent: '#c060ff' }),
  d('blood', '血', '怪東西', '#8a0410', { depth: 220, cloud: 34 }),
  d('ichor', '神血', '怪東西', '#f0a818', { glow: 45, swirl: 50, cloud: 24, accent: '#fff0a0' }),
  d('ink', '墨汁', '怪東西', '#0a0810', { depth: 280, cloud: 20 }),
  d('void', '虛空', '怪東西', '#120a24', {
    depth: 240,
    swirl: 48,
    glitter: 40,
    accent: '#6a3cff',
    glow: 8,
  }),
  d('slime', '史萊姆', '怪東西', '#38d868', { cloud: 34, glow: 12, fizz: 22 }),
  d('mercury', '水銀', '怪東西', '#b8bcc4', { cloud: 100, glitter: 60, accent: '#ffffff' }),
  d('swamp', '沼澤水', '怪東西', '#5a6420', {
    cloud: 40,
    swirl: 40,
    depth: 160,
    accent: '#2a3010',
  }),
  d('sea-deep', '深海', '怪東西', ['#04142e', '#0a4a78', '#3fb0c0'], {
    depth: 140,
    glow: 10,
    fizz: 12,
    accent: '#40e0d0',
  }),
  d('galaxy-milk', '銀河牛奶', '怪東西', ['#f6eefc', '#c0a0f0', '#6070e8'], {
    cloud: 60,
    swirl: 50,
    glitter: 80,
    accent: '#ffd8ff',
  }),
];
export const drinkOf = (id: string): DrinkPreset => DRINKS.find((x) => x.id === id) ?? DRINKS[0];
