/** 14 種樣子：顏色、字型、框、底紋、小圖案。四種成品（時間表、面板、提示、徽章）都照同一份畫。 */
import type { CharmId } from '@/core/vector/charms';

export const CORNERS = ['round', 'square', 'cut', 'scallop', 'ticket', 'tape', 'pixel'] as const;
export type Corner = (typeof CORNERS)[number];
export const PATTERNS = [
  'none',
  'dots',
  'checks',
  'stripes',
  'grid',
  'charms',
  'stars',
  'waves',
  'scan',
  'diamonds',
] as const;
export type Pattern = (typeof PATTERNS)[number];

export interface Theme {
  name: string;
  /** 底（漸層的上、下） */
  bg: readonly [string, string];
  /** 底上面的字 */
  ink: string;
  /** 卡片的底、卡片上的字 */
  card: string;
  text: string;
  /** 主色、副色 */
  main: string;
  sub: string;
  /** 內文、標題、時間與英文數字的字型 */
  body: string;
  head: string;
  num: string;
  weight: number;
  corner: Corner;
  pattern: Pattern;
  charm: CharmId;
  /** 卡片外面多一圈細線 */
  double?: boolean;
  /** 卡片的邊會發光 */
  glow?: boolean;
}
const HEI = 'Noto Sans TC';
const SONG = 'Noto Serif TC';
const YUAN = 'Huninn';
const KAI = 'LXGW WenKai TC';
const HAND = 'Iansui';
export const THEMES = {
  strawberry: {
    name: '草莓牛奶',
    bg: ['#ffe9ef', '#ffd3df'],
    ink: '#a8425f',
    card: '#fffafb',
    text: '#7a3a4c',
    main: '#f07c9b',
    sub: '#ffc4d2',
    body: YUAN,
    head: YUAN,
    num: 'Poppins',
    weight: 400,
    corner: 'scallop',
    pattern: 'dots',
    charm: 'heart',
    double: true,
  },
  sky: {
    name: '晴天',
    bg: ['#bfe5ff', '#eef9ff'],
    ink: '#2b6896',
    card: '#ffffff',
    text: '#35566e',
    main: '#4aa8e0',
    sub: '#ffd76b',
    body: YUAN,
    head: YUAN,
    num: 'Poppins',
    weight: 400,
    corner: 'round',
    pattern: 'waves',
    charm: 'star',
  },
  night: {
    name: '星夜',
    bg: ['#171b41', '#38316f'],
    ink: '#fff1c4',
    card: '#23285a',
    text: '#f1ecff',
    main: '#f2c96a',
    sub: '#8f86dc',
    body: SONG,
    head: SONG,
    num: 'Playfair Display',
    weight: 700,
    corner: 'round',
    pattern: 'stars',
    charm: 'moon',
    double: true,
  },
  mint: {
    name: '薄荷格子',
    bg: ['#dff6ec', '#c7eedf'],
    ink: '#2d7560',
    card: '#fbfffd',
    text: '#3b6557',
    main: '#4db794',
    sub: '#ffd08a',
    body: HAND,
    head: HAND,
    num: 'Poppins',
    weight: 400,
    corner: 'round',
    pattern: 'checks',
    charm: 'clover',
  },
  lavender: {
    name: '薰衣草',
    bg: ['#efe6ff', '#dccdf8'],
    ink: '#6b4aa3',
    card: '#fdfbff',
    text: '#574477',
    main: '#a07ddb',
    sub: '#f5b8dc',
    body: YUAN,
    head: YUAN,
    num: 'Cormorant Garamond',
    weight: 400,
    corner: 'ticket',
    pattern: 'charms',
    charm: 'butterfly',
    double: true,
  },
  arcade: {
    name: '像素遊戲',
    bg: ['#2a2350', '#1a1636'],
    ink: '#fff7d6',
    card: '#3b3270',
    text: '#ffffff',
    main: '#ffd23f',
    sub: '#4be0c4',
    body: HEI,
    head: HEI,
    num: 'Press Start 2P',
    weight: 700,
    corner: 'pixel',
    pattern: 'grid',
    charm: 'star',
  },
  neon: {
    name: '霓虹',
    bg: ['#0d0a1e', '#22103f'],
    ink: '#ffffff',
    card: '#160f33',
    text: '#eaf7ff',
    main: '#ff4fb4',
    sub: '#35e4ff',
    body: HEI,
    head: HEI,
    num: 'Orbitron',
    weight: 700,
    corner: 'cut',
    pattern: 'grid',
    charm: 'bolt',
    glow: true,
  },
  tome: {
    name: '冒險者手冊',
    bg: ['#e9d8b4', '#d3b985'],
    ink: '#5c3517',
    card: '#fbf2dc',
    text: '#4d3520',
    main: '#9c4a26',
    sub: '#c69a48',
    body: KAI,
    head: SONG,
    num: 'Cinzel',
    weight: 700,
    corner: 'square',
    pattern: 'diamonds',
    charm: 'key',
    double: true,
  },
  crimson: {
    name: '和風',
    bg: ['#f7ecdd', '#efd9c1'],
    ink: '#8f2a22',
    card: '#fffaf1',
    text: '#4b2a22',
    main: '#c23a2e',
    sub: '#d9a441',
    body: SONG,
    head: SONG,
    num: 'Cormorant Garamond',
    weight: 700,
    corner: 'ticket',
    pattern: 'waves',
    charm: 'flower',
  },
  rose: {
    name: '黑薔薇',
    bg: ['#1b1216', '#3a1520'],
    ink: '#f5d6d8',
    card: '#2a171e',
    text: '#f7e9ea',
    main: '#c92f4b',
    sub: '#b9a07a',
    body: SONG,
    head: SONG,
    num: 'Playfair Display',
    weight: 700,
    corner: 'scallop',
    pattern: 'charms',
    charm: 'butterfly',
    double: true,
  },
  mono: {
    name: '黑白雜誌',
    bg: ['#f4f4f2', '#e4e4e1'],
    ink: '#161616',
    card: '#ffffff',
    text: '#1c1c1c',
    main: '#161616',
    sub: '#9a9a96',
    body: HEI,
    head: HEI,
    num: 'Oswald',
    weight: 900,
    corner: 'square',
    pattern: 'stripes',
    charm: 'star',
  },
  deep: {
    name: '深海',
    bg: ['#0b3b57', '#06202f'],
    ink: '#d8fbff',
    card: '#0f4a66',
    text: '#e9fdff',
    main: '#45d3cf',
    sub: '#8fb7ff',
    body: YUAN,
    head: YUAN,
    num: 'Rajdhani',
    weight: 400,
    corner: 'round',
    pattern: 'waves',
    charm: 'drop',
    glow: true,
  },
  diary: {
    name: '秋天手帳',
    bg: ['#fbf4e6', '#f3e3c6'],
    ink: '#8a5626',
    card: '#fffdf7',
    text: '#5f4630',
    main: '#d9822b',
    sub: '#a9b665',
    body: HAND,
    head: HAND,
    num: 'Caveat',
    weight: 400,
    corner: 'tape',
    pattern: 'grid',
    charm: 'flower',
  },
  terminal: {
    name: '終端機',
    bg: ['#07140d', '#0b2015'],
    ink: '#9dffb8',
    card: '#0a1b12',
    text: '#c9ffd7',
    main: '#4dff88',
    sub: '#e7c94a',
    body: HEI,
    head: HEI,
    num: 'Share Tech Mono',
    weight: 500,
    corner: 'square',
    pattern: 'scan',
    charm: 'bolt',
    glow: true,
  },
} as const satisfies Record<string, Theme>;
export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
/** 換掉主色與副色 */
export const themeOf = (id: ThemeId, main: string | null, sub: string | null): Theme => {
  const t: Theme = THEMES[id];
  return { ...t, main: main ?? t.main, sub: sub ?? t.sub };
};
