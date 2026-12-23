/** 一顆礦石的外觀：畫面、匯出、玩家的 HTML 都讀這一份。純資料，不依賴 React 與畫布。 */
export const HABITS = [
  'quartz',
  'beryl',
  'tourmaline',
  'zircon',
  'topaz',
  'needle',
  'blade',
  'cube',
  'octa',
  'dodeca',
  'trapezo',
  'pyrito',
  'tetra',
  'cubocta',
  'icosa',
  'rhomb',
  'scaleno',
  'bipyramid',
  'plate',
  'tablet',
  'hopper',
  'bubble',
  'shard',
  'spike',
  'brilliant',
  'stepcut',
] as const;
export type Habit = (typeof HABITS)[number];

export const ARRANGES = [
  'single',
  'twin',
  'cluster',
  'crowd',
  'spray',
  'rosette',
  'row',
  'ring',
  'geode',
  'float',
] as const;
export type Arrange = (typeof ARRANGES)[number];

export const ZONES = [
  'one',
  'rise',
  'tip',
  'core',
  'shells',
  'layers',
  'halves',
  'patches',
  'rainbow',
] as const;
export type Zone = (typeof ZONES)[number];

export const LUSTERS = ['glass', 'diamond', 'silk', 'wax', 'metal'] as const;
export type Luster = (typeof LUSTERS)[number];

export const INSIDES = [
  'none',
  'veil',
  'bubbles',
  'needles',
  'phantom',
  'flecks',
  'moss',
  'fire',
  'galaxy',
  'smoke',
  'ember',
  'eye',
] as const;
export type Inside = (typeof INSIDES)[number];

export const ROCKS = ['none', 'granite', 'lime', 'basalt', 'sand', 'rust', 'moss', 'ice'] as const;
export type Rock = (typeof ROCKS)[number];

export interface GemLook {
  habit: Habit;
  arrange: Arrange;
  /** 幾根（單一、雙晶不用） */
  count: number;
  /** % */
  size: number;
  /** 大小差多少 % */
  vary: number;
  /** 細長的程度 % */
  slender: number;
  /** 往外倒多少 % */
  lean: number;
  /** 不規則的程度 % */
  rough: number;
  /** 排法的編號 */
  seed: number;
  zone: Zone;
  low: string;
  mid: string;
  high: string;
  /** 色帶幾圈 */
  bands: number;
  /** 透明 0～100 */
  clear: number;
  /** 顏色濃淡 0～200 */
  depth: number;
  luster: Luster;
  /** 表面的虹彩、直紋、亮邊 0～100 */
  film: number;
  lines: number;
  edge: number;
  inside: Inside;
  much: number;
  insideColor: string;
  glow: number;
  glowColor: string;
  pulse: boolean;
  /** 紫外光照下的螢光 */
  uv: number;
  uvColor: string;
  rock: Rock;
  rockSize: number;
  /** 底部的小晶體 0～100 */
  druse: number;
  /** 閃光 0～100 */
  sparkle: number;
}

export const STAGES = ['none', 'stand', 'island', 'altar', 'cave', 'snow', 'desk'] as const;
export type StageKind = (typeof STAGES)[number];
export const LAMPS = [
  'day',
  'sunset',
  'moon',
  'candle',
  'studio',
  'forest',
  'blood',
  'uv',
  'own',
] as const;
export type Lamp = (typeof LAMPS)[number];
export const DRIFTS = ['none', 'dust', 'firefly', 'snow', 'ash', 'bubble'] as const;
export type Drift = (typeof DRIFTS)[number];

export interface GemScene {
  stage: StageKind;
  lamp: Lamp;
  lampColor: string;
  /** 光從哪裡來：左右 −180～180、上下 −10～90、強度 % */
  turn: number;
  high: number;
  power: number;
  drift: Drift;
  drifting: number;
  /** 背景中間與邊緣的顏色；沒有底色時是 null */
  back: readonly [string, string] | null;
}

export const PLAIN_LOOK: GemLook = {
  habit: 'quartz',
  arrange: 'cluster',
  count: 9,
  size: 100,
  vary: 55,
  slender: 100,
  lean: 45,
  rough: 35,
  seed: 7,
  zone: 'one',
  low: '#ffffff',
  mid: '#ffffff',
  high: '#ffffff',
  bands: 4,
  clear: 90,
  depth: 100,
  luster: 'glass',
  film: 0,
  lines: 15,
  edge: 50,
  inside: 'veil',
  much: 30,
  insideColor: '#ffffff',
  glow: 0,
  glowColor: '#9fe8ff',
  pulse: false,
  uv: 0,
  uvColor: '#66ff99',
  rock: 'granite',
  rockSize: 60,
  druse: 20,
  sparkle: 40,
};
