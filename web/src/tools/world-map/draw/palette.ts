/**
 * 九種主題的配色（本站自己的配色）與顏色的混合。
 */
import type { Climate } from '../model/climate';
import type { ThemeId } from '../model/types';

export interface ThemeColors {
  sea: string;
  land: string;
  ink: string;
  coast: string;
  paper: string;
  wave: string;
  /** 地表：平原、沙漠、雪原、濕地 */
  surface: Record<1 | 4 | 5 | 6, string>;
  /** 路線的顏色 */
  road: string;
  route: string;
  border: string;
  secret: string;
  secretText: string;
  /** 地圖上的字的外圈（夜航用深色，淺色的字才看得清楚） */
  halo: string;
  /** 外框的標題、羅盤、比例尺 */
  frame: string;
  /** 只用線畫的主題（墨線、藏寶圖、藍曬圖）：地表的花紋、海岸的波紋、山與森林用這個顏色的線 */
  pen?: string;
  /** 不是黃綠色系的主題：地表的花紋照這個顏色疊，不用原本的土色與草色 */
  grain?: string;
}

export const THEMES: Record<ThemeId, ThemeColors> = {
  parchment: {
    sea: '#4f7488',
    land: '#e9d9ae',
    ink: '#3f3a2c',
    coast: '#6e6142',
    paper: '#f2e6c8',
    wave: '#a9c3cc',
    surface: { 1: '#cbc493', 4: '#ecd6a1', 5: '#ecece2', 6: '#8c7d5a' },
    road: '#4a3f2c',
    route: '#cfe0e4',
    border: '#a8654f',
    secret: '#9a72bb',
    secretText: '#7f4f9c',
    halo: '#e9d9ae',
    frame: '#f2e6c8',
  },
  night: {
    sea: '#13263a',
    land: '#93ad9f',
    ink: '#ecebd6',
    coast: '#c5dccb',
    paper: '#1d3346',
    wave: '#4f7590',
    surface: { 1: '#a1ad86', 4: '#d3c197', 5: '#dce5e3', 6: '#6d6a4f' },
    road: '#26352f',
    route: '#8fb4c6',
    border: '#d58f74',
    secret: '#c29be0',
    secretText: '#e3c8f5',
    halo: '#1d3346',
    frame: '#ecebd6',
  },
  atlas: {
    sea: '#e4ecf0',
    land: '#fbfaf3',
    ink: '#33464d',
    coast: '#7f9798',
    paper: '#f6f8f5',
    wave: '#c7d8de',
    surface: { 1: '#dfdcc0', 4: '#f3e5c4', 5: '#f2f3ec', 6: '#ad9f80' },
    road: '#41545a',
    route: '#7aa1b3',
    border: '#b9705a',
    secret: '#9a72bb',
    secretText: '#7f4f9c',
    halo: '#fbfaf3',
    frame: '#33464d',
  },
  ink: {
    sea: '#e4deca',
    land: '#f5efdf',
    ink: '#2e2a24',
    coast: '#2e2a24',
    paper: '#f5efdf',
    wave: '#7d7666',
    surface: { 1: '#f5efdf', 4: '#f0e5c8', 5: '#fbf9f3', 6: '#e2dac2' },
    road: '#2e2a24',
    route: '#4d473c',
    border: '#a03a2c',
    secret: '#9a72bb',
    secretText: '#7f4f9c',
    halo: '#f5efdf',
    frame: '#2e2a24',
    pen: '#3a342b',
  },
  treasure: {
    sea: '#c9a56b',
    land: '#e8cd98',
    ink: '#4b2a14',
    coast: '#5d3417',
    paper: '#eed9ab',
    wave: '#8c5f33',
    surface: { 1: '#e8cd98', 4: '#efdaa6', 5: '#f3e7c8', 6: '#cfae76' },
    road: '#8c2f1c',
    route: '#8c2f1c',
    border: '#a4301c',
    secret: '#8a5aa8',
    secretText: '#6f3f8c',
    halo: '#eed9ab',
    frame: '#4b2a14',
    pen: '#6b3f1e',
  },
  blueprint: {
    sea: '#123a6b',
    land: '#1d4d87',
    ink: '#eaf2fb',
    coast: '#eaf2fb',
    paper: '#123a6b',
    wave: '#6f9fd6',
    surface: { 1: '#1d4d87', 4: '#2b5c96', 5: '#3f71ab', 6: '#184371' },
    road: '#ffffff',
    route: '#9cc6f2',
    border: '#ffd36b',
    secret: '#e5b4ff',
    secretText: '#f0d0ff',
    halo: '#123a6b',
    frame: '#eaf2fb',
    pen: '#cfe2f7',
  },
  storybook: {
    sea: '#58bfd6',
    land: '#c9e089',
    ink: '#3b3548',
    coast: '#fffaf0',
    paper: '#fff6dc',
    wave: '#d4f3f6',
    surface: { 1: '#b9da7e', 4: '#f7de98', 5: '#f4f8fb', 6: '#8fb884' },
    road: '#94532f',
    route: '#ffffff',
    border: '#df4f6b',
    secret: '#a061c9',
    secretText: '#85459f',
    halo: '#fffbe9',
    frame: '#ffffff',
  },
  sumi: {
    sea: '#ebeae5',
    land: '#d9d7cf',
    ink: '#1e1e1e',
    coast: '#4c4b48',
    paper: '#f3f2ed',
    wave: '#a4a39e',
    surface: { 1: '#dddbd3', 4: '#e8e4d8', 5: '#f8f7f3', 6: '#b7b5ad' },
    road: '#2a2a2a',
    route: '#5c5b57',
    border: '#b03a2e',
    secret: '#8d6aa8',
    secretText: '#74498c',
    halo: '#f3f2ed',
    frame: '#1e1e1e',
    grain: '#3a3a38',
  },
  ember: {
    sea: '#3a0f12',
    land: '#8a7468',
    ink: '#fbe6cf',
    coast: '#ff8a4a',
    paper: '#2a0d10',
    wave: '#c2452b',
    surface: { 1: '#7d6a60', 4: '#a48166', 5: '#b9b3ae', 6: '#4e4440' },
    road: '#f3bd94',
    route: '#ffb27a',
    border: '#ff6a45',
    secret: '#d79bff',
    secretText: '#e8c6ff',
    halo: '#2a0d10',
    frame: '#fbe6cf',
    grain: '#2a1512',
  },
};

export interface ReliefColors {
  tree: string;
  treeDark: string;
  treeLight: string;
  line: string;
  rock: string;
  rockDark: string;
  rockLight: string;
  earth: string;
  /** 只用線畫（見 lineMarks.ts） */
  line2d?: boolean;
  /** 森林深處的樹冠、暗面、亮面（沒有時是深綠） */
  deep?: readonly [string, string, string];
}

const RELIEF: Record<ThemeId, ReliefColors> = {
  parchment: {
    tree: '#6a8a4f',
    treeDark: '#3a5d3e',
    treeLight: '#adbf78',
    line: '#4e5739',
    rock: '#b9a376',
    rockDark: '#82704f',
    rockLight: '#e6d6a6',
    earth: '#a39467',
  },
  night: {
    tree: '#5a8676',
    treeDark: '#2f564f',
    treeLight: '#98b5a0',
    line: '#284541',
    rock: '#93aca4',
    rockDark: '#4f6e6d',
    rockLight: '#cbd6bd',
    earth: '#6f8d83',
  },
  atlas: {
    tree: '#a3b9a0',
    treeDark: '#728d7a',
    treeLight: '#e2e8cc',
    line: '#5d7068',
    rock: '#bec3b3',
    rockDark: '#88978d',
    rockLight: '#f5f1dc',
    earth: '#adb79f',
  },
  ink: {
    tree: '#efe8d5',
    treeDark: '#d8cfb8',
    treeLight: '#fbf7ec',
    line: '#2e2a24',
    rock: '#f5efdf',
    rockDark: '#d8cfb8',
    rockLight: '#fbf7ec',
    earth: '#d8cfb8',
    line2d: true,
    deep: ['#dfd6bf', '#bfb59c', '#efe8d5'],
  },
  treasure: {
    tree: '#dfc089',
    treeDark: '#b98f56',
    treeLight: '#f0dbad',
    line: '#4b2a14',
    rock: '#ecd4a2',
    rockDark: '#c39a60',
    rockLight: '#f5e4bd',
    earth: '#c39a60',
    line2d: true,
    deep: ['#cda86a', '#a67a43', '#dfc089'],
  },
  blueprint: {
    tree: '#23568f',
    treeDark: '#123a6b',
    treeLight: '#3b6fa9',
    line: '#eaf2fb',
    rock: '#23568f',
    rockDark: '#123a6b',
    rockLight: '#3b6fa9',
    earth: '#123a6b',
    line2d: true,
    deep: ['#184a80', '#0f3159', '#2b5f99'],
  },
  storybook: {
    tree: '#6cbf5f',
    treeDark: '#3a8f56',
    treeLight: '#c8ec8e',
    line: '#3d5a48',
    rock: '#b3a2c9',
    rockDark: '#7f6da3',
    rockLight: '#ece2f7',
    earth: '#9ac46c',
    deep: ['#3f9d5a', '#23704a', '#93d67a'],
  },
  sumi: {
    tree: '#8b8a85',
    treeDark: '#4a4a48',
    treeLight: '#c4c3bd',
    line: '#2a2a2a',
    rock: '#bdbcb6',
    rockDark: '#5a5a57',
    rockLight: '#f1f0eb',
    earth: '#9d9c96',
    deep: ['#5b5b58', '#2c2c2b', '#979690'],
  },
  ember: {
    tree: '#5b4038',
    treeDark: '#2f1c18',
    treeLight: '#a2563a',
    line: '#1f100d',
    rock: '#6d5a54',
    rockDark: '#37272a',
    rockLight: '#c98a6a',
    earth: '#4e3f3a',
    deep: ['#402a25', '#1f100d', '#c2552f'],
  },
};

/** 建築的配色 */
export interface BuildColors {
  ink: string;
  stone: string;
  shade: string;
  roof: string;
  roofDark: string;
  wood: string;
  light: string;
  glass: string;
  dark: string;
}

const DAY_BUILD: BuildColors = {
  ink: '#5b4a35',
  stone: '#d6c59c',
  shade: '#a48f6b',
  roof: '#b0654a',
  roofDark: '#7b4a36',
  wood: '#a77f50',
  light: '#f3e4b9',
  glass: '#ecc977',
  dark: '#4f3a2b',
};
/** 沒列的主題用 DAY_BUILD */
const BUILD: Partial<Record<ThemeId, BuildColors>> = {
  night: {
    ink: '#2c4644',
    stone: '#b3c3b2',
    shade: '#6f8d86',
    roof: '#6f9a95',
    roofDark: '#41665f',
    wood: '#8a7a5c',
    light: '#dfe8e0',
    glass: '#e6dc9a',
    dark: '#2b4441',
  },
  ink: {
    ink: '#2e2a24',
    stone: '#f8f3e6',
    shade: '#cfc5ad',
    roof: '#8a8272',
    roofDark: '#5b5446',
    wood: '#b8ad95',
    light: '#fdfaf2',
    glass: '#e4d6ac',
    dark: '#2e2a24',
  },
  treasure: {
    ink: '#4b2a14',
    stone: '#f0dcb0',
    shade: '#b98f56',
    roof: '#a4452a',
    roofDark: '#742a18',
    wood: '#a8713d',
    light: '#f8ebc9',
    glass: '#e8b95a',
    dark: '#4b2a14',
  },
  blueprint: {
    ink: '#eaf2fb',
    stone: '#2b61a0',
    shade: '#17457a',
    roof: '#3d78ba',
    roofDark: '#123a6b',
    wood: '#28598f',
    light: '#4c86c6',
    glass: '#ffe08a',
    dark: '#0f3159',
  },
  storybook: {
    ink: '#4a3f55',
    stone: '#fff3d6',
    shade: '#d9bfa0',
    roof: '#f0705a',
    roofDark: '#b9473f',
    wood: '#c98a4e',
    light: '#fffdf2',
    glass: '#ffd95e',
    dark: '#5a4358',
  },
  sumi: {
    ink: '#222222',
    stone: '#efeee9',
    shade: '#a5a49e',
    roof: '#5b5b58',
    roofDark: '#333332',
    wood: '#8d8c86',
    light: '#fbfaf6',
    glass: '#d6cfb4',
    dark: '#222222',
  },
  ember: {
    ink: '#22100d',
    stone: '#a8948a',
    shade: '#5e4a44',
    roof: '#8a2f22',
    roofDark: '#541a14',
    wood: '#6d4a38',
    light: '#dcc3b0',
    glass: '#ffb347',
    dark: '#22100d',
  },
};
export function buildColors(theme: ThemeId, secret = false): BuildColors {
  const c = BUILD[theme] ?? DAY_BUILD;
  return secret ? { ...c, ink: '#6f4a80' } : c;
}

const hex = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
const toHex = (v: number[]) =>
  `#${v
    .map((x) =>
      Math.max(0, Math.min(255, Math.round(x)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** a 與 b 的混色（t＝0 是 a、1 是 b） */
export function mix(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const x = hex(a);
  const y = hex(b);
  return toHex(x.map((v, i) => v * (1 - t) + y[i] * t));
}

/** 整體調亮或調暗（每個色版加減） */
export function tint(c: string, amount: number): string {
  return toHex(hex(c).map((v) => v + amount));
}

export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}

const DESERT_ROCK: Partial<ReliefColors> = {
  rock: '#d2b27a',
  rockDark: '#9a784c',
  rockLight: '#f2dca4',
  earth: '#c4aa77',
};
const WET_ROCK: Partial<ReliefColors> = {
  rock: '#857f64',
  rockDark: '#575a44',
  rockLight: '#bcb79a',
  earth: '#726749',
};
const SNOW_ROCK: Partial<ReliefColors> = {
  rock: '#b9c4be',
  rockDark: '#728583',
  rockLight: '#eef1e3',
  earth: '#b7c2b6',
};

/** 山的顏色跟著附近的地表：沙漠偏黃、濕地偏暗、雪原偏白 */
export function reliefColors(
  theme: ThemeId,
  c: Climate = { snow: 0, desert: 0, wet: 0 },
): ReliefColors {
  const p = { ...RELIEF[theme] };
  if (p.line2d) return p;
  for (const k of ['rock', 'rockDark', 'rockLight', 'earth'] as const) {
    p[k] = mix(p[k], DESERT_ROCK[k]!, c.desert * 0.65);
    p[k] = mix(p[k], WET_ROCK[k]!, c.wet * 0.65);
    p[k] = mix(p[k], SNOW_ROCK[k]!, c.snow);
  }
  return p;
}

/** 森林越深樹冠越深 */
export function deepForest(p: ReliefColors, density: number): ReliefColors {
  const [tree, dark, light] = p.deep ?? ['#305638', '#173c2b', '#78985a'];
  return {
    ...p,
    tree: mix(p.tree, tree, density * 0.78),
    treeDark: mix(p.treeDark, dark, density * 0.88),
    treeLight: mix(p.treeLight, light, density * 0.56),
  };
}

export const SNOW_WHITE = '#f3f6ef';
export const SNOW_SHADE = '#b4c8c6';
