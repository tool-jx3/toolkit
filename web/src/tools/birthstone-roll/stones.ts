/**
 * 寶石的樣子：顏色、折射、裡面的東西。
 * 月份照 2021 年改訂的日本誕生石（全國寶石卸商協同組合，29 種）與美國珠寶商協會（Jewelers of America）的清單合在一起。
 */
/** 顏色怎麼分布：一種顏色、中心換色、一頭一尾、雲霧 */
export const MIXES = ['one', 'core', 'ends', 'cloud'] as const;
export type Mix = (typeof MIXES)[number];
/** 不透明的石頭上的紋路：網紋、一圈一圈、斑點 */
export const PATTERNS = ['web', 'band', 'spot'] as const;
export type Pattern = (typeof PATTERNS)[number];
export interface StoneLook {
  color: string;
  color2: string;
  mix: Mix;
  /** 顏色多深 0～200 */
  depth: number;
  /** 折射率 */
  bend: number;
  /** 拆出彩虹 0～100 */
  fire: number;
  /** 不透明的石頭 0～100 */
  solid: number;
  /** 石頭上的紋路 0～100 */
  vein: number;
  pattern: Pattern;
  /** 裡面的霧 0～100 */
  milk: number;
  /** 裡面浮著的光 0～100，與它的顏色 */
  glow: number;
  glowColor: string;
  /** 蛋白石的彩斑 0～100 */
  opal: number;
  /** 表面的虹彩 0～100 */
  film: number;
  /** 星光（6 道）或貓眼（1 道） */
  star: 'none' | 'eye' | 'six';
  /** 裡面的金粉、銀粉 0～100 */
  dust: number;
}
export interface Stone {
  id: string;
  name: string;
  /** 英文名，放在卡片的小字 */
  en: string;
  /** 哪幾個月的誕生石；0＝不是誕生石 */
  months: readonly number[];
  /** 建議的切工 */
  cut: string;
  look: StoneLook;
}
const PLAIN: StoneLook = {
  color: '#ffffff',
  color2: '#ffffff',
  mix: 'one',
  depth: 100,
  bend: 1.6,
  fire: 35,
  solid: 0,
  vein: 0,
  pattern: 'web',
  milk: 0,
  glow: 30,
  glowColor: '#ffffff',
  opal: 0,
  film: 0,
  star: 'none',
  dust: 0,
};
const stone = (
  id: string,
  name: string,
  en: string,
  months: number | readonly number[],
  cut: string,
  look: Partial<StoneLook>,
): Stone => ({
  id,
  name,
  en,
  months: typeof months === 'number' ? (months ? [months] : []) : months,
  cut,
  look: {
    ...PLAIN,
    glowColor: look.color ?? PLAIN.glowColor,
    color2: look.color ?? PLAIN.color2,
    ...look,
  },
});

export const STONES: readonly Stone[] = [
  stone('garnet', '石榴石', 'Garnet', 1, 'oval-faceted', {
    color: '#c2152f',
    depth: 105,
    bend: 1.77,
    glowColor: '#ff3b3b',
  }),
  stone('amethyst', '紫水晶', 'Amethyst', 2, 'oval-faceted', {
    color: '#a463e8',
    depth: 95,
    bend: 1.55,
    glowColor: '#c78bff',
  }),
  stone('cats-eye', '金綠貓眼石', "Cat's-eye", 2, 'cabochon', {
    color: '#d8b23c',
    color2: '#8a6a1e',
    depth: 90,
    bend: 1.75,
    milk: 45,
    star: 'eye',
    glowColor: '#ffe28a',
  }),
  stone('aquamarine', '海藍寶', 'Aquamarine', 3, 'oval-faceted', {
    color: '#7fd0ea',
    depth: 80,
    bend: 1.58,
    glow: 36,
    glowColor: '#b5f0ff',
  }),
  stone('coral', '珊瑚', 'Coral', 3, 'cabochon', {
    color: '#ee6a55',
    color2: '#ffb7a2',
    solid: 100,
    vein: 18,
    bend: 1.55,
    glow: 0,
  }),
  stone('bloodstone', '血石', 'Bloodstone', 3, 'cabochon', {
    color: '#1f4a34',
    color2: '#b3221f',
    solid: 100,
    vein: 60,
    pattern: 'spot',
    bend: 1.54,
    glow: 0,
  }),
  stone('iolite', '堇青石', 'Iolite', 3, 'cushion', {
    color: '#5a62d6',
    color2: '#b9a88a',
    mix: 'ends',
    depth: 95,
    bend: 1.55,
    glowColor: '#8b8dff',
  }),
  stone('diamond', '鑽石', 'Diamond', 4, 'round', {
    color: '#f3f7ff',
    depth: 20,
    bend: 2.42,
    fire: 100,
    glow: 8,
  }),
  stone('morganite', '摩根石', 'Morganite', 4, 'cushion', {
    color: '#f7b7a8',
    depth: 80,
    bend: 1.58,
    glowColor: '#ffd3c4',
  }),
  stone('emerald', '祖母綠', 'Emerald', 5, 'emerald', {
    color: '#12a566',
    depth: 105,
    bend: 1.58,
    milk: 6,
    glowColor: '#3dffa5',
  }),
  stone('jade', '翡翠', 'Jade', 5, 'cabochon', {
    color: '#3fb873',
    color2: '#dff5df',
    mix: 'cloud',
    depth: 95,
    bend: 1.66,
    milk: 85,
    vein: 35,
    solid: 35,
    glow: 40,
    glowColor: '#8effb6',
  }),
  stone('pearl', '珍珠', 'Pearl', 6, 'pearl', {
    color: '#f8efe6',
    color2: '#ffdfe6',
    solid: 100,
    film: 30,
    bend: 1.6,
    glow: 0,
  }),
  stone('moonstone', '月光石', 'Moonstone', 6, 'cabochon', {
    color: '#dfe8f7',
    depth: 40,
    bend: 1.52,
    milk: 58,
    glow: 95,
    glowColor: '#5aa2ff',
    film: 8,
  }),
  stone('alexandrite', '亞歷山大石', 'Alexandrite', 6, 'cushion', {
    color: '#1f9d86',
    color2: '#b83fa8',
    mix: 'core',
    depth: 105,
    bend: 1.75,
    glowColor: '#d667ff',
  }),
  stone('ruby', '紅寶石', 'Ruby', 7, 'oval-faceted', {
    color: '#e3174f',
    depth: 105,
    bend: 1.77,
    glow: 42,
    glowColor: '#ff3f74',
  }),
  stone('sphene', '榍石', 'Sphene', 7, 'round', {
    color: '#c9cf3b',
    depth: 80,
    bend: 1.95,
    fire: 100,
    glowColor: '#f0ff7a',
  }),
  stone('peridot', '橄欖石', 'Peridot', 8, 'oval-faceted', {
    color: '#9ccc22',
    depth: 95,
    bend: 1.67,
    glowColor: '#d5ff57',
  }),
  stone('spinel', '尖晶石', 'Spinel', 8, 'cushion', {
    color: '#ee4a86',
    depth: 95,
    bend: 1.72,
    glowColor: '#ff86b4',
  }),
  stone('sardonyx', '纏絲瑪瑙', 'Sardonyx', 8, 'cabochon', {
    color: '#9c3a1c',
    color2: '#f6e3cd',
    solid: 100,
    vein: 100,
    pattern: 'band',
    bend: 1.54,
    glow: 0,
  }),
  stone('sapphire', '藍寶石', 'Sapphire', 9, 'oval-faceted', {
    color: '#2a57dc',
    depth: 110,
    bend: 1.77,
    glow: 42,
    glowColor: '#4c8cff',
  }),
  stone('kunzite', '孔賽石', 'Kunzite', 9, 'emerald', {
    color: '#eba6ea',
    depth: 85,
    bend: 1.67,
    glowColor: '#ffc9ff',
  }),
  stone('opal', '蛋白石', 'Opal', 10, 'cabochon', {
    color: '#f2efe9',
    depth: 40,
    bend: 1.45,
    milk: 70,
    opal: 95,
    glow: 24,
    glowColor: '#bfe6ff',
  }),
  stone('tourmaline', '西瓜碧璽', 'Tourmaline', 10, 'oval-faceted', {
    color: '#5cc476',
    color2: '#ff3f94',
    mix: 'core',
    depth: 82,
    bend: 1.63,
    glowColor: '#ff78b4',
  }),
  stone('citrine', '黃水晶', 'Citrine', 11, 'oval-faceted', {
    color: '#f5b11c',
    depth: 95,
    bend: 1.55,
    glow: 40,
    glowColor: '#ffd84a',
  }),
  stone('topaz', '帝王托帕石', 'Imperial topaz', 11, 'pear', {
    color: '#f58a4b',
    color2: '#f7c65a',
    mix: 'ends',
    depth: 95,
    bend: 1.62,
    glowColor: '#ffb066',
  }),
  stone('turquoise', '土耳其石', 'Turquoise', 12, 'cabochon', {
    color: '#35b9bd',
    color2: '#4a3524',
    solid: 100,
    vein: 70,
    bend: 1.61,
    glow: 0,
  }),
  stone('lapis', '青金石', 'Lapis lazuli', 12, 'cabochon', {
    color: '#1f3fa8',
    color2: '#dfe6f5',
    solid: 100,
    vein: 34,
    dust: 70,
    bend: 1.5,
    glow: 0,
  }),
  stone('tanzanite', '坦桑石', 'Tanzanite', 12, 'oval-faceted', {
    color: '#5b4be0',
    color2: '#8f58e6',
    mix: 'cloud',
    depth: 105,
    bend: 1.69,
    glowColor: '#8f7bff',
  }),
  stone('zircon', '藍鋯石', 'Blue zircon', 12, 'round', {
    color: '#2fb4e0',
    depth: 85,
    bend: 1.95,
    fire: 80,
    glowColor: '#8be9ff',
  }),
  /* 不是誕生石 */
  stone('crystal', '白水晶', 'Rock crystal', 0, 'point', {
    color: '#f4fafc',
    depth: 20,
    bend: 1.55,
    fire: 55,
    glow: 10,
  }),
  stone('rose-quartz', '粉晶', 'Rose quartz', 0, 'briolette', {
    color: '#f7b3c4',
    depth: 80,
    bend: 1.55,
    milk: 34,
    glowColor: '#ffd1dc',
  }),
  stone('ametrine', '紫黃晶', 'Ametrine', 0, 'emerald', {
    color: '#9a5be2',
    color2: '#f7b52a',
    mix: 'ends',
    depth: 95,
    bend: 1.55,
    glowColor: '#ffd9a0',
  }),
  stone('pink-diamond', '粉紅鑽', 'Pink diamond', 0, 'pear', {
    color: '#ffb3cf',
    depth: 60,
    bend: 2.42,
    fire: 100,
    glow: 14,
  }),
  stone('black-diamond', '黑鑽', 'Black diamond', 0, 'round', {
    color: '#23232b',
    depth: 160,
    bend: 2.42,
    fire: 60,
    solid: 60,
    glow: 0,
  }),
  stone('star-sapphire', '星光藍寶', 'Star sapphire', 0, 'cabochon', {
    color: '#2f56c4',
    depth: 105,
    bend: 1.77,
    milk: 60,
    star: 'six',
    glow: 30,
    glowColor: '#6fa0ff',
  }),
  stone('star-ruby', '星光紅寶', 'Star ruby', 0, 'cabochon-round', {
    color: '#c9184b',
    depth: 105,
    bend: 1.77,
    milk: 60,
    star: 'six',
    glow: 30,
    glowColor: '#ff6a90',
  }),
  stone('fire-opal', '火蛋白石', 'Fire opal', 0, 'cushion', {
    color: '#ff5a1c',
    color2: '#ffc21c',
    mix: 'core',
    depth: 95,
    bend: 1.45,
    opal: 34,
    glow: 50,
    glowColor: '#ff9a2e',
  }),
  stone('black-opal', '黑蛋白石', 'Black opal', 0, 'cabochon', {
    color: '#1c2840',
    depth: 130,
    bend: 1.45,
    solid: 55,
    opal: 100,
    glow: 0,
  }),
  stone('labradorite', '拉長石', 'Labradorite', 0, 'pebble', {
    color: '#3f4a52',
    color2: '#7f8c8f',
    mix: 'cloud',
    solid: 80,
    vein: 20,
    opal: 46,
    film: 40,
    bend: 1.56,
    glow: 0,
  }),
  stone('amber', '琥珀', 'Amber', 0, 'pebble', {
    color: '#f09a1a',
    color2: '#a9480c',
    mix: 'cloud',
    depth: 95,
    bend: 1.54,
    milk: 12,
    dust: 14,
    glow: 46,
    glowColor: '#ffc14a',
  }),
  stone('obsidian', '黑曜石', 'Obsidian', 0, 'shard', {
    color: '#17171d',
    depth: 170,
    bend: 1.5,
    solid: 78,
    film: 10,
    glow: 0,
  }),
  stone('malachite', '孔雀石', 'Malachite', 0, 'cabochon', {
    color: '#0f7a52',
    color2: '#7ed9a6',
    solid: 100,
    vein: 100,
    pattern: 'band',
    bend: 1.66,
    glow: 0,
  }),
  stone('aurora', '極光水晶', 'Aurora quartz', 0, 'point', {
    color: '#eaf3ff',
    color2: '#ffd6f2',
    mix: 'ends',
    depth: 40,
    bend: 1.55,
    film: 85,
    fire: 80,
    glow: 20,
  }),
  stone('philosopher', '賢者之石', "Philosopher's stone", 0, 'octahedron', {
    color: '#d4061c',
    depth: 130,
    bend: 1.9,
    dust: 26,
    glow: 90,
    glowColor: '#ff5a2a',
  }),
  stone('mana', '魔力結晶', 'Mana crystal', 0, 'shard', {
    color: '#33e0ff',
    color2: '#7a4bff',
    mix: 'ends',
    depth: 80,
    bend: 1.7,
    fire: 70,
    glow: 90,
    glowColor: '#7df7ff',
  }),
  stone('void', '虛空石', 'Void stone', 0, 'd20', {
    color: '#3b1a78',
    color2: '#0a0716',
    mix: 'core',
    depth: 150,
    bend: 1.9,
    dust: 80,
    film: 22,
    glow: 40,
    glowColor: '#8a4bff',
  }),
  stone('soul', '混濁的靈魂', 'Clouded soul', 0, 'bead', {
    color: '#c9a4ff',
    color2: '#120a1c',
    mix: 'cloud',
    depth: 130,
    bend: 1.6,
    milk: 22,
    glow: 30,
    glowColor: '#d9b8ff',
  }),
];
export const stoneOf = (id: string): Stone =>
  STONES.find((s) => s.id === id) ?? (STONES[0] as Stone);
/** 每個月放在第一個的那一種 */
export const MONTH_STONES = [
  'garnet',
  'amethyst',
  'aquamarine',
  'diamond',
  'emerald',
  'moonstone',
  'ruby',
  'peridot',
  'sapphire',
  'tourmaline',
  'citrine',
  'tanzanite',
] as const;
export const MONTH_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
