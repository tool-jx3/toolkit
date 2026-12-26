/** 配色：主色、副色一、副色二、底色 */
export interface Colors {
  ink: string;
  a: string;
  b: string;
  paper: string;
}
const p = (ink: string, a: string, b: string, paper: string): Colors => ({ ink, a, b, paper });
export const PALETTES = {
  墨與青: p('#22303a', '#2f8f97', '#d9534a', '#fdf3e8'),
  夜紫: p('#2b1a3d', '#c2486b', '#e8a33d', '#fbf1e6'),
  月光藍: p('#1b2a4a', '#5b8fd6', '#d9b45a', '#f3f1ea'),
  深海: p('#143642', '#36b3a8', '#f2866b', '#f7f3e8'),
  赤鬼: p('#2a1518', '#c8322b', '#e6a94a', '#f8ecdc'),
  紫藤: p('#43235c', '#a274d6', '#f4a9c4', '#fdf5f3'),
  螢火: p('#38303a', '#63c2ae', '#f0ad3f', '#fdf4e3'),
  霧都: p('#1f2a33', '#7a8f86', '#c9702f', '#f4ecdc'),
  森林: p('#1e3a2b', '#6fa05b', '#e2b23f', '#f6f2e2'),
  玫瑰: p('#4a1128', '#d8436b', '#8fae8b', '#fbeee9'),
  極光: p('#15233f', '#39c5bb', '#b07ce8', '#eef5f4'),
  沙漠: p('#4b2a1a', '#d5763a', '#2f8a8a', '#fbefd9'),
  櫻: p('#5a2a45', '#f08aa7', '#7fb4a5', '#fff4f2'),
  聖堂: p('#2c2a4a', '#c9a24b', '#a83a4a', '#f7f3e9'),
  鋼鐵: p('#262b30', '#7d8b99', '#f0b429', '#f1f1ee'),
  毒藥: p('#241a35', '#8fce3f', '#9a5bd0', '#f3f3e4'),
  橘子汽水: p('#1d3557', '#f4803c', '#f7c548', '#fff6e6'),
  墨與朱: p('#1c1a1a', '#c63b2b', '#8c8378', '#f5efe4'),
  靛藍單色: p('#1f3a8a', '#6f8fe0', '#b9c8f5', '#f6f7fc'),
  巧克力薄荷: p('#3d2620', '#6cc5a8', '#e58b6a', '#f8f3ea'),
  黑夜反白: p('#f4ead7', '#d9534a', '#e8b04a', '#1d2230'),
  深紅反白: p('#fbeedd', '#f0b04c', '#2a1014', '#8e1f2b'),
  深海反白: p('#eaf6f2', '#5cc8bd', '#f39a7c', '#0f2c3a'),
  紫夜反白: p('#f5ecff', '#b48cf0', '#f6b8d0', '#2a1a47'),
} as const satisfies Record<string, Colors>;
export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];
