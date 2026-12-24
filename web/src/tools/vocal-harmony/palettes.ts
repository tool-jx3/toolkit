/** 影片的配色。色碼沿用 UTAMITAI（MIT）。 */
import { lightness, mix } from '@/core/vector/kit';

type Row = readonly [
  label: string,
  from: string,
  to: string,
  ink: string,
  lead: string,
  up: string,
  lo: string,
];
const ROWS = {
  clear: ['晴空', '#ffffff', '#e6f8fe', '#14465c', '#2089ad', '#45d2f8', '#a8e02c'],
  soda: ['汽水', '#d8f4ff', '#f2fbd9', '#0f4a5e', '#0f4a5e', '#2cc4ee', '#8fd414'],
  mint: ['薄荷', '#eafff6', '#cdf3e6', '#12503f', '#12503f', '#10b991', '#f0a41e'],
  ice: ['冰', '#eef7fb', '#d3e8f4', '#28546e', '#28546e', '#4a9fd6', '#9a8fe0'],
  sakura: ['櫻花', '#fff1f3', '#f9dbe2', '#6e3246', '#6e3246', '#ee6f97', '#b08ad6'],
  peach: ['桃子', '#fff4ea', '#ffe0d2', '#7a3b2e', '#7a3b2e', '#ff7f66', '#f2a72c'],
  lemon: ['檸檬', '#fff8c9', '#f6de5c', '#403614', '#403614', '#e8702a', '#2a9d8f'],
  lavender: ['薰衣草', '#f4f0ff', '#dfd6fb', '#3b2f6b', '#3b2f6b', '#7a63e8', '#e06fb4'],
  paper: ['紙', '#eeeeec', '#dcdcda', '#4e5f70', '#2f3c49', '#5f8fb0', '#c4705c'],
  moss: ['青苔', '#e4e9df', '#ccd6c6', '#3e5248', '#2c3d34', '#4f9b7c', '#b98a1e'],
  sand: ['沙地', '#f2e6d2', '#e2ccab', '#5c422c', '#4a3320', '#c8642c', '#5f8a7a'],
  sunset: ['夕陽', '#ff9c6e', '#e2698a', '#3d0f22', '#3d0f22', '#fff2c4', '#5a1f6e'],
  night: ['夜晚', '#07141c', '#0d2430', '#eafaff', '#ffffff', '#43d6ff', '#c5f34a'],
  indigo: ['靛藍', '#161c2c', '#23304d', '#cdd8ea', '#eef3ff', '#6f9df0', '#e37f9b'],
  ink: ['墨', '#111112', '#1f1f22', '#d6d4ce', '#f1efe8', '#7fa6bd', '#d08a62'],
  ocean: ['深海', '#103e4e', '#0a2a3a', '#ceeae8', '#f0fffd', '#4fd0d8', '#7fe0a0'],
  grape: ['葡萄', '#2c183a', '#47235a', '#e6d4f0', '#fbf0ff', '#a58bff', '#ff77ad'],
  dusk: ['黃昏', '#2a1b3d', '#5a2a48', '#fff4ec', '#fff4ec', '#ff8f7a', '#8fb8ff'],
  coffee: ['咖啡', '#3a2820', '#24170f', '#eedcc6', '#fff1df', '#e8a15c', '#9fc7a8'],
  blueprint: ['藍圖', '#1840a0', '#0f2c75', '#e2ecff', '#ffffff', '#8fd8ff', '#ffe27a'],
  neon: ['霓虹', '#0a0a0e', '#141022', '#eaffd0', '#ffffff', '#c8ff5a', '#d65cff'],
  aurora: ['極光', '#061326', '#0c2b3a', '#e8fff7', '#e8fff7', '#4dffc3', '#8c7bff'],
} satisfies Record<string, Row>;
export type PaletteId = keyof typeof ROWS;
export const PALETTE_IDS = Object.keys(ROWS) as PaletteId[];

export interface Palette {
  label: string;
  from: string;
  to: string;
  ink: string;
  /** 淡一點的字 */
  sub: string;
  dark: boolean;
  lead: string;
  up: string;
  lo: string;
}
export function paletteOf(id: PaletteId): Palette {
  const [label, from, to, ink, lead, up, lo] = ROWS[id];
  const dark = lightness(from) < 0.4;
  return { label, from, to, ink, sub: mix(ink, from, 0.4), dark, lead, up, lo };
}
