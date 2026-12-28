/** 一鍵搭配：整組換掉的閃膜 */
import type { FoilLayer, Room } from './model';

export interface Preset {
  id: string;
  name: string;
  note: string;
  layers: readonly Partial<FoilLayer>[];
  room?: Room;
}
export const PRESETS: readonly Preset[] = [
  {
    id: 'secret',
    name: '背景星塵＋燙金框',
    note: '人物不閃，後面和框閃。',
    layers: [
      { scope: 'backdrop', foil: 'stardust', power: 80 },
      { scope: 'frame', material: 'metal', hue: 'gold', raise: 35, keep: 85 },
    ],
  },
  {
    id: 'anodized',
    name: '人物鍍膜',
    note: '人物變成照原色的金屬，後面是碎冰。',
    layers: [
      { scope: 'backdrop', foil: 'ice', power: 70 },
      { scope: 'person', material: 'metal', hue: 'art', power: 80, raise: 25 },
      { scope: 'frame', material: 'metal', hue: 'silver', raise: 30, keep: 85 },
    ],
  },
  {
    id: 'prism',
    name: '彩虹直紋',
    note: '整張有彩虹，人物多一層亮面。',
    layers: [
      { scope: 'art', foil: 'stripe', power: 60, size: 60 },
      { scope: 'person', material: 'gloss', power: 80, raise: 30 },
    ],
  },
  {
    id: 'gilded',
    name: '只有框和字燙金',
    note: '圖完全不動，最像精裝書。',
    layers: [{ scope: 'frame', material: 'metal', hue: 'gold', raise: 55, power: 90, keep: 90 }],
  },
  {
    id: 'sugar',
    name: '亮粉背景',
    note: '後面是亮粉，亮的地方有珍珠光。',
    layers: [
      { scope: 'backdrop', material: 'glitter', hue: 'rainbow', power: 90 },
      { scope: 'light', material: 'pearl', within: 'person', level: 45, soft: 12, power: 70 },
      { scope: 'frame', material: 'metal', hue: 'pink', raise: 30, keep: 85 },
    ],
  },
  {
    id: 'brushed',
    name: '拉絲金背景',
    note: '人物後面是一整片拉絲金屬，人物上亮光。',
    layers: [
      { scope: 'backdrop', material: 'brushed', hue: 'gold', keep: 55, power: 90 },
      { scope: 'person', material: 'gloss', power: 70, raise: 35 },
      { scope: 'frame', material: 'metal', hue: 'gold', raise: 45, keep: 85 },
    ],
  },
  {
    id: 'aurora',
    name: '極光全圖',
    note: '人物和背景都罩著極光。',
    layers: [
      { scope: 'art', foil: 'aurora', power: 85 },
      { scope: 'frame', material: 'pearl', hue: 'rainbow', power: 80 },
    ],
    room: 'neon',
  },
  {
    id: 'plain',
    name: '都不貼',
    note: '從空的開始自己加。',
    layers: [],
  },
];
