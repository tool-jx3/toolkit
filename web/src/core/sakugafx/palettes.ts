/** 配色：芯、亮、中、暗、輪廓線，後三個是煙的亮、中、暗。數值沿用 koukaniFX（852wa，Apache-2.0） */
import type { Rgb } from './types';

export const TONE_NAMES = [
  '芯',
  '亮部',
  '中間',
  '暗部',
  '輪廓線',
  '煙的亮部',
  '煙的中間',
  '煙的暗部',
] as const;
export type Palette = readonly [string, string, string, string, string, string, string, string];
const p = (name: string, colors: string): { name: string; colors: Palette } => ({
  name,
  colors: colors.split(' ').map((c) => `#${c}`) as unknown as Palette,
});
export const PALETTES = {
  ember: p('烈火', 'fffbe6 ffd84a ff7b1c c9261d 36080f a5797a 5f3b4b 2b1a2d'),
  flare: p('手繪火', 'fdff9b ffdf3e f58a16 e31c08 3a0508 b0705c 6b3c40 2f1622'),
  dusk: p('夕陽', 'fff6d8 ffb35c f2603c a02a4a 2c0f2e f0c9a4 b5786f 5d3a58'),
  azure: p('青炎', 'f4ffff 93f1ff 2f9bff 2541cf 0b1140 8ea4d8 4a5a9c 20285e'),
  water: p('水', 'ffffff b9f0ff 4fc0f2 1f74cf 0f3277 d8f2fa 8cc4e2 4b83b4'),
  venom: p('毒', 'fbffd0 c9f545 52c23b 157a50 06251f a9b57d 5f7450 2c3d36'),
  charm: p('桃色魔力', 'fff5fb ffb2e2 f24db3 7f2cc4 210a40 c39ad0 7a4f96 3a2258'),
  thunder: p('金雷', 'ffffff fff29a ffc60a a656f5 28104f b9a7c9 6f5a8c 33244f'),
  dust: p('塵土', 'fff7e4 ecd6b0 c59d70 8a664f 3d2b2b ecd6b0 c59d70 8a664f'),
  ice: p('冰', 'ffffff dff6ff 9ed8f5 5a8fd6 1d2f6b e8f6fc a9cbe6 6785b8'),
  blood: p('鮮血', 'ffe9e0 ff5a4a d4142a 7d0a22 25040d b07a78 6d3a42 331520'),
  abyss: p('闇', 'f3e6ff b07cff 6a2fd0 33156f 0b0420 6f5f93 3d3060 1a1230'),
  leaf: p('嫩葉', 'fcffe8 e0f27a 94cf4c 3f8f4f 12382c dfe8b8 a3b980 5f7d5c'),
  pastel: p('粉彩', 'ffffff ffe3f1 ffb7d0 b9a7f0 6b5aa8 fbeaf6 d9c2ec 9f93d0'),
  coral: p('珊瑚與青綠', 'fffdf0 ffd0a8 ff6f61 1f8a8c 0b3a44 ffd9c4 6fb5b0 1f6a70'),
  ink: p('水墨', 'ffffff dcdcdc 8c8c8c 3c3c3c 0a0a0a b8b8b8 6c6c6c 2c2c2c'),
} as const satisfies Record<string, { name: string; colors: Palette }>;
export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];

/** 兩色：畫的顏色、底色 */
export const DUOS = [
  ['黑底白', '#ffffff', '#000000'],
  ['白底黑', '#000000', '#ffffff'],
  ['綠幕白', '#ffffff', '#00b140'],
  ['綠幕黑', '#000000', '#00b140'],
  ['藍幕白', '#ffffff', '#0047bb'],
  ['藍幕黑', '#000000', '#0047bb'],
  ['紅底黑', '#0a0506', '#e0182d'],
  ['黑底紅', '#f0203a', '#0a0506'],
  ['黃底黑', '#0d0b08', '#ffd400'],
  ['深藍底白', '#ffffff', '#14235c'],
] as const;

export const toRgb = (hex: string): Rgb =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Rgb;
