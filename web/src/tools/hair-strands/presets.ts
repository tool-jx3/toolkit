/** 現成的造型與髮色：按一下只換它管的那幾項 */
import type { HairDoc } from './model';

export interface Preset {
  id: string;
  name: string;
  set: Partial<HairDoc>;
}
export const STYLES: readonly Preset[] = [
  {
    id: 'natural',
    name: '自然',
    set: { clump: 35, frizz: 25, wave: 0, curl: 0, stray: 50, spread: 100, ragged: 30, loft: 0 },
  },
  {
    id: 'sleek',
    name: '滑順',
    set: { clump: 15, frizz: 4, wave: 0, curl: 0, stray: 8, spread: 80, ragged: 10, loft: 0 },
  },
  {
    id: 'soft',
    name: '細軟蓬鬆',
    set: {
      clump: 10,
      frizz: 60,
      wave: 15,
      curl: 10,
      stray: 110,
      spread: 170,
      ragged: 45,
      loft: 60,
    },
  },
  {
    id: 'wet',
    name: '濕髮',
    set: { clump: 95, frizz: 6, wave: 10, curl: 0, stray: 15, spread: 60, ragged: 20, loft: -40 },
  },
  {
    id: 'messy',
    name: '毛躁',
    set: {
      clump: 30,
      frizz: 140,
      wave: 20,
      curl: 20,
      stray: 180,
      spread: 140,
      ragged: 70,
      loft: 30,
    },
  },
  {
    id: 'wavy',
    name: '波浪',
    set: { clump: 60, frizz: 20, wave: 80, curl: 10, stray: 50, spread: 110, ragged: 30, loft: 20 },
  },
  {
    id: 'curly',
    name: '捲捲',
    set: {
      clump: 75,
      frizz: 35,
      wave: 110,
      curl: 60,
      stray: 80,
      spread: 110,
      ragged: 30,
      loft: 50,
    },
  },
];
const hue = (id: string, name: string, root: string, mid: string, tip: string): Preset => ({
  id,
  name,
  set: { source: 0, root, mid, tip },
});
export const HUES: readonly Preset[] = [
  { id: 'source', name: '模型原本的', set: { source: 100 } },
  hue('black', '黑', '#15131a', '#221f2a', '#35313f'),
  hue('brown', '深棕', '#2b1d17', '#4a3226', '#74503a'),
  hue('chestnut', '栗色', '#4a261a', '#7a4027', '#b06a40'),
  hue('champagne', '香檳金', '#8f7148', '#cdb07c', '#efe0b8'),
  hue('platinum', '白金', '#b9b2a6', '#e4dfd4', '#faf7f0'),
  hue('silver', '銀灰', '#7f8794', '#b9c1cc', '#eceff4'),
  hue('red', '酒紅', '#3a0e18', '#74192b', '#b23a44'),
  hue('copper', '橘紅', '#6e2812', '#b9481c', '#ee8a45'),
  hue('pink', '櫻花粉', '#a85a78', '#e597b1', '#ffdce6'),
  hue('sapphire', '寶石藍', '#121c46', '#24489a', '#5fa0e6'),
  hue('mint', '薄荷綠', '#2b6a63', '#63b8a4', '#c8f2df'),
  hue('violet', '紫羅蘭', '#2f1d50', '#6a4aa8', '#bfa2ec'),
  hue('sunset', '夕陽漸層', '#4b2352', '#d2566b', '#ffc27a'),
  hue('ocean', '海洋漸層', '#142850', '#2b86a8', '#a7ecdc'),
];
/** 現在的設定剛好是哪一個 */
export const presetOf = (list: readonly Preset[], d: HairDoc): string | null =>
  list.find((p) => Object.entries(p.set).every(([k, v]) => d[k as keyof HairDoc] === v))?.id ??
  null;
