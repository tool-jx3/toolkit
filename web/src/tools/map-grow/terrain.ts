/** 地形：名字、顏色、畫法、走不走得過去。範例用一個字代表一種 */
export const LOOKS = [
  'floor',
  'wall',
  'void',
  'door',
  'planks',
  'carpet',
  'pave',
  'water',
  'deep',
  'grass',
  'tree',
  'dirt',
  'sand',
  'flower',
  'rock',
  'snow',
  'ice',
  'lava',
  'roof',
  'crop',
  'bridge',
  'plain',
] as const;
export type Look = (typeof LOOKS)[number];
export interface LookInfo {
  label: string;
  color: string;
  /** 走得過去 */
  walk: boolean;
  /** 邊緣照格子切齊（房間、屋頂）；不然是自然的彎彎邊 */
  hard: boolean;
  /** 高起來的：旁邊有影子 */
  tall: boolean;
  /** 純文字裡的字 */
  mark: string;
}
const info = (
  label: string,
  color: string,
  mark: string,
  flags: Partial<Pick<LookInfo, 'walk' | 'hard' | 'tall'>> = {},
): LookInfo => ({ label, color, mark, walk: true, hard: false, tall: false, ...flags });
export const LOOK: Readonly<Record<Look, LookInfo>> = {
  floor: info('石地板', '#a49a8a', '.', { hard: true }),
  wall: info('牆', '#4d4a52', '#', { walk: false, hard: true, tall: true }),
  void: info('空的', '#17161c', ' ', { walk: false, hard: true }),
  door: info('門', '#9a6436', '+', { hard: true }),
  planks: info('木地板', '#a97a4c', '=', { hard: true }),
  carpet: info('地毯', '#8c3440', 'm', { hard: true }),
  pave: info('石板路', '#b3ada2', 'c'),
  water: info('水', '#4a90a8', '~', { walk: false }),
  deep: info('深水', '#2b5f80', 'w', { walk: false }),
  grass: info('草地', '#7a9a4c', ','),
  tree: info('樹', '#3f6b3a', 'T', { walk: false }),
  dirt: info('泥土', '#a5825a', ':'),
  sand: info('沙', '#d9c48f', 's'),
  flower: info('花', '#7a9a4c', 'f'),
  rock: info('岩石', '#7d7872', '^', { walk: false, tall: true }),
  snow: info('雪', '#e6edf2', 'S'),
  ice: info('冰', '#a9d3e2', 'I'),
  lava: info('熔岩', '#e2572b', 'l', { walk: false }),
  roof: info('屋頂', '#a5493a', 'r', { walk: false, hard: true, tall: true }),
  crop: info('田', '#8a7a3c', 'p'),
  bridge: info('橋', '#8f6237', 'b', { hard: true }),
  plain: info('單色', '#c9b26a', 'x', { hard: true }),
};
export interface Terrain {
  name: string;
  look: Look;
  color: string;
}
export const terrain = (
  look: Look,
  color = LOOK[look].color,
  name = LOOK[look].label,
): Terrain => ({
  name,
  look,
  color,
});
