/**
 * 立體技能特效的資料：一份特效＝最多 24 層，每一層是一種會動的東西（粒子、光束、結界、岩石、煙……）。
 * 單位是公分與秒，Z 朝上。數值的意義參考 TsubuNova（MIT），所以它的專案檔讀得進來。
 */
export type Vec3 = readonly [number, number, number];
export type Rgb = [number, number, number];

/** 怎麼動 */
export const MOTIONS = [
  'vortex',
  'orbit',
  'burst',
  'fountain',
  'rain',
  'drift',
  'gather',
  'nova',
  'surge',
  'arc',
  'infall',
  'bolt',
  'beam',
  'blade',
  'shader',
  'wave',
  'ground',
  'horizon',
  'fireball',
  'volume',
  'ice',
  'rock',
  'debris',
] as const;
export type Motion = (typeof MOTIONS)[number];
/** 粒子（光束、刀光、煙）的樣子 */
export const SHAPES = ['spark', 'star', 'mist', 'shard', 'dust', 'petal'] as const;
export type Shape = (typeof SHAPES)[number];
/** 光紋與衝擊波畫在什麼形狀上 */
export const SURFACES = ['shell', 'petals', 'plane'] as const;
export type Surface = (typeof SURFACES)[number];
export const CHANNELS = ['glow', 'scale', 'color', 'progress', 'heat'] as const;
export type Channel = (typeof CHANNELS)[number];
/** 接在另一層的什麼時候 */
export const EVENTS = ['start', 'end', 'cue', 'follow'] as const;
export type LinkEvent = (typeof EVENTS)[number];

export interface Key {
  channel: Channel;
  /** 這一層的一生的幾成（0～1） */
  at: number;
  value: number;
  ease: 'linear' | 'smooth' | 'bezier';
  /** 只有 bezier：x1、y1、x2、y2，百分比 */
  handles?: [number, number, number, number];
}
/** 整層的位置、角度（度）、縮放；軸心在這一層的基準高度 */
export interface Pose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
}
/** 整層從一點走到另一點；光束則是兩個端點 */
export interface Travel {
  x: number;
  y: number;
  z: number;
  toX: number;
  toY: number;
  toZ: number;
  /** 中間往上彎多高 */
  lift: number;
  /** 三次曲線的兩個控制點，離原本的路線多遠 */
  outX: number;
  outY: number;
  outZ: number;
  inX: number;
  inY: number;
  inZ: number;
}
export interface Forces {
  windX: number;
  windY: number;
  windZ: number;
  drag: number;
  /** 正的往中心吸、負的往外推 */
  pull: number;
  spin: number;
  gust: number;
  range: number;
  x: number;
  y: number;
  z: number;
  /** 0＝沒有球 */
  sphere: number;
  ground: boolean;
  floorZ: number;
  bounce: number;
  friction: number;
}
/** 自己的圖：可以排成一格一格、慢慢流過去、起漣漪 */
export interface Pic {
  tiles: number;
  u: number;
  v: number;
  ripple: number;
  mirror: boolean;
}
export interface Layer {
  id: number;
  name: string;
  on: boolean;
  motion: Motion;
  shape: Shape;
  surface: Surface;
  color: string;
  endColor: string;
  count: number;
  size: number;
  glow: number;
  life: number;
  delay: number;
  radius: number;
  height: number;
  offset: number;
  turns: number;
  spread: number;
  trail: number;
  gravity: number;
  depth: number;
  linger: number;
  /** 光紋：內建的名稱，'own'＝用 code，'pic'＝用自己的圖，''＝沒有（岩石用原本的石紋） */
  pattern: string;
  code: string;
  /** 接在哪一層（id），0＝自己開始 */
  after: number;
  event: LinkEvent;
  /** event 是 cue 時：那一層的一生的幾成 */
  cueAt: number;
  keys: Key[];
  pose: Pose | null;
  travel: Travel | null;
  forces: Forces | null;
  /** 貼在曲面上的圖（光紋是 'pic' 時） */
  pic: Pic | null;
  /** 會打中目標的招式裡扮演什麼 */
  role: 'origin' | 'flight' | 'trail' | null;
}
export interface Rig {
  azimuth: number;
  elevation: number;
  key: number;
  fill: number;
  rim: number;
  point: number;
  x: number;
  y: number;
  z: number;
  reach: number;
  pulse: number;
  /** 煙的受光：負的偏藍、正的偏橙 */
  warmth: number;
  /** 煙的陰影邊緣有多柔 */
  softness: number;
}
export interface Look {
  exposure: number;
  bloom: number;
  contrast: number;
  /** 很亮的地方留住原本的顏色（0＝變白） */
  hold: number;
  light: number;
  shadow: number;
  turbulence: number;
  rig: Rig;
}
/** 會畫出來的一整份特效 */
export interface Spell {
  seed: number;
  duration: number;
  /** 鏡頭看的高度 */
  focus: number;
  /** 畫面的高度等於幾公分 */
  span: number;
  look: Look;
  layers: Layer[];
}
export interface Camera {
  /** 弧度 */
  yaw: number;
  pitch: number;
  zoom: number;
  /** 沒有遠近感 */
  flat: boolean;
  /** 特效在畫面上往右、往上移多少（1＝半個畫面高） */
  x: number;
  y: number;
}

/** 一直冒出來、會自己循環的 */
const STEADY: ReadonlySet<Motion> = new Set(['vortex', 'orbit', 'rain', 'drift', 'fountain']);
export const isSteady = (m: Motion) => STEADY.has(m);
/** 可以加風、地板這些力的 */
const FORCED: ReadonlySet<Motion> = new Set([
  'vortex',
  'orbit',
  'burst',
  'fountain',
  'rain',
  'drift',
  'nova',
  'arc',
  'surge',
]);
export const canForce = (m: Motion) => FORCED.has(m);
/** 一粒一粒的 */
export const isParticles = (m: Motion) =>
  FORCED.has(m) || m === 'gather' || m === 'infall' || m === 'bolt';
export const isSurface = (m: Motion) => m === 'shader' || m === 'wave';
/** 立體的東西：石頭、碎片、煙 */
const BODIES: ReadonlySet<Motion> = new Set(['rock', 'volume', 'debris']);
export const isBody = (m: Motion) => BODIES.has(m);
/** 只有一個的 */
const SINGLE: ReadonlySet<Motion> = new Set([
  'beam',
  'blade',
  'shader',
  'wave',
  'ground',
  'horizon',
  'rock',
]);
export const isSingle = (m: Motion) => SINGLE.has(m);
export const canTravel = (m: Motion) => !BODIES.has(m) && m !== 'horizon';
/** 可以用光紋的 */
export const hasPattern = (m: Motion) => m === 'shader' || m === 'rock';
/** 可以跟著另一層一起走的 */
export const canFollow = (m: Motion) => m === 'rock' || m === 'volume';

export const MAX_LAYERS = 24;
export const MAX_KEYS = 32;
export const MAX_PARTICLES = 8192;

export const NO_POSE: Pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 };
export const NO_TRAVEL: Travel = {
  x: 0,
  y: 0,
  z: 0,
  toX: 0,
  toY: 0,
  toZ: 0,
  lift: 0,
  outX: 0,
  outY: 0,
  outZ: 0,
  inX: 0,
  inY: 0,
  inZ: 0,
};
export const NO_FORCES: Forces = {
  windX: 0,
  windY: 0,
  windZ: 0,
  drag: 0,
  pull: 0,
  spin: 0,
  gust: 0,
  range: 180,
  x: 0,
  y: 0,
  z: 75,
  sphere: 0,
  ground: false,
  floorZ: 0,
  bounce: 0.42,
  friction: 0.18,
};
export const PLAIN_RIG: Rig = {
  azimuth: -52,
  elevation: 53,
  key: 1,
  fill: 1,
  rim: 1,
  point: 0,
  x: 54,
  y: -65,
  z: 120,
  reach: 140,
  pulse: 0,
  warmth: 0,
  softness: 0,
};
export const PLAIN_LOOK: Look = {
  exposure: 0,
  bloom: 0.8,
  contrast: 1.06,
  hold: 0,
  light: 1,
  shadow: 1,
  turbulence: 1,
  rig: PLAIN_RIG,
};

type Limits<K extends string> = Record<K, readonly [min: number, max: number, step: number]>;
export type LayerNumber =
  | 'count'
  | 'size'
  | 'glow'
  | 'life'
  | 'delay'
  | 'radius'
  | 'height'
  | 'offset'
  | 'turns'
  | 'spread'
  | 'trail'
  | 'gravity'
  | 'depth'
  | 'linger';
export const LIMITS: Limits<LayerNumber> = {
  count: [1, 4096, 1],
  size: [0.1, 100, 0.1],
  glow: [0.01, 8, 0.01],
  life: [0.1, 20, 0.01],
  delay: [0, 30, 0.01],
  radius: [0, 500, 1],
  height: [-500, 500, 1],
  offset: [-500, 500, 1],
  turns: [-6, 6, 0.01],
  spread: [0, 1, 0.01],
  trail: [0, 1.5, 0.01],
  gravity: [-980, 980, 1],
  depth: [0.1, 1.5, 0.01],
  linger: [0, 3, 0.05],
};
export const POSE_LIMITS: Limits<keyof Pose> = {
  x: [-500, 500, 1],
  y: [-500, 500, 1],
  z: [-500, 500, 1],
  rx: [-180, 180, 1],
  ry: [-180, 180, 1],
  rz: [-180, 180, 1],
  scale: [0.05, 10, 0.05],
};
export const PIC_LIMITS: Limits<'tiles' | 'u' | 'v' | 'ripple'> = {
  tiles: [1, 4, 1],
  u: [-4, 4, 1],
  v: [-4, 4, 1],
  ripple: [0, 1, 0.01],
};
export const TRAVEL_LIMIT = 1000;
export const FORCE_LIMITS: Limits<Exclude<keyof Forces, 'ground'>> = {
  windX: [-980, 980, 1],
  windY: [-980, 980, 1],
  windZ: [-980, 980, 1],
  drag: [0, 6, 0.01],
  pull: [-2000, 2000, 1],
  spin: [-2000, 2000, 1],
  gust: [0, 800, 1],
  range: [5, 1000, 1],
  x: [-500, 500, 1],
  y: [-500, 500, 1],
  z: [-500, 500, 1],
  sphere: [0, 500, 1],
  floorZ: [-500, 500, 1],
  bounce: [0, 1, 0.01],
  friction: [0, 1, 0.01],
};
export const LOOK_LIMITS: Limits<Exclude<keyof Look, 'rig'>> = {
  exposure: [-3, 3, 0.05],
  bloom: [0, 2, 0.01],
  contrast: [0.6, 1.6, 0.01],
  hold: [0, 1, 0.01],
  light: [0, 3, 0.01],
  shadow: [0, 2, 0.01],
  turbulence: [0, 2, 0.01],
};
export const RIG_LIMITS: Limits<keyof Rig> = {
  azimuth: [-180, 180, 1],
  elevation: [-90, 90, 1],
  key: [0, 3, 0.01],
  fill: [0, 2, 0.01],
  rim: [0, 3, 0.01],
  point: [0, 4, 0.01],
  x: [-500, 500, 1],
  y: [-500, 500, 1],
  z: [-500, 500, 1],
  reach: [5, 1000, 1],
  pulse: [0, 4, 0.01],
  warmth: [-1, 1, 0.01],
  softness: [0, 1, 0.01],
};
