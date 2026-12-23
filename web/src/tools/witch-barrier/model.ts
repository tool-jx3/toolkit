import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'witch-barrier';
export const THEMES = ['sweets', 'theater', 'garden', 'clock', 'library', 'carnival'] as const;
export type Theme = (typeof THEMES)[number];
export const LAYOUTS = ['tunnel', 'stage', 'float'] as const;
export type Layout = (typeof LAYOUTS)[number];
export const SIZES = ['1920x1080', '1280x720', '960x540', '1080x1920', '1200x1200'] as const;
export type SizeId = (typeof SIZES)[number];
/** 底、三個主要的顏色、線條與陰影 */
export type Palette = [string, string, string, string, string];
export const PALETTES: Record<Theme, Palette> = {
  sweets: ['#ffe3ea', '#f0668f', '#7fd0c8', '#f7c948', '#5a2440'],
  theater: ['#2a1226', '#c2203f', '#e8b64a', '#5b3f8f', '#12060f'],
  garden: ['#dfe9c4', '#d8446c', '#4e8f55', '#f0a93c', '#26331f'],
  clock: ['#e4d5b4', '#8a4b2a', '#3f6f7d', '#d9a13b', '#2c1f18'],
  library: ['#efe6d2', '#3a4f86', '#b5423a', '#c99a4a', '#1f1d2b'],
  carnival: ['#19204a', '#ef4d5c', '#35b6c9', '#ffd04f', '#0c0d24'],
};
export interface BarrierDoc {
  theme: Theme;
  layout: Layout;
  /** scene＝整張背景；frame＝只有四周、中間透明 */
  layer: 'scene' | 'frame';
  colors: Palette;
  /** 東西有多少、多大（%） */
  amount: number;
  size: number;
  /** 塗鴉有多少（%） */
  scribble: number;
  /** 中間空多大（%） */
  clear: number;
  /** 邊緣變暗（%） */
  gloom: number;
  /** 魔女文字；空的就不寫 */
  runes: string;
  /** 抖動的幅度（%，0＝不動）、一秒換幾格、一輪幾秒 */
  boil: number;
  rate: number;
  seconds: number;
  canvas: SizeId;
  seed: number;
}
export const initialDoc = (): BarrierDoc => ({
  theme: 'sweets',
  layout: 'tunnel',
  layer: 'scene',
  colors: [...PALETTES.sweets],
  amount: 100,
  size: 100,
  scribble: 70,
  clear: 40,
  gloom: 45,
  runes: 'WELCOME TO THE SWEET DREAM',
  boil: 60,
  rate: 5,
  seconds: 2,
  canvas: '1920x1080',
  seed: 1,
});
export function normalize(raw: unknown): BarrierDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const theme = asOneOf(d.theme, THEMES, f.theme);
  const colors = asArray(d.colors);
  return {
    theme,
    layout: asOneOf(d.layout, LAYOUTS, f.layout),
    layer: asOneOf(d.layer, ['scene', 'frame'] as const, f.layer),
    colors: PALETTES[theme].map((c, i) => asHex(colors[i], c)) as Palette,
    amount: asInt(d.amount, f.amount, 20, 200),
    size: asInt(d.size, f.size, 50, 200),
    scribble: asInt(d.scribble, f.scribble, 0, 200),
    clear: asInt(d.clear, f.clear, 0, 80),
    gloom: asInt(d.gloom, f.gloom, 0, 100),
    runes: asText(d.runes, f.runes, 80),
    boil: asInt(d.boil, f.boil, 0, 100),
    rate: asInt(d.rate, f.rate, 2, 12),
    seconds: asInt(d.seconds, f.seconds, 1, 6),
    canvas: asOneOf(d.canvas, SIZES, f.canvas),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<BarrierDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
