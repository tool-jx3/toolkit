/** 恆星系的資料（引擎、玩家的網頁、工具共用；只有型別，都可以存成 JSON）。 */

/** 地表的畫法：地形、氣態、冰裂、熔岩、都市、結晶、脈絡、眼睛 */
export type Family = 'land' | 'gas' | 'crack' | 'lava' | 'city' | 'gem' | 'vein' | 'eye';
export type StarKind = 'star' | 'giant' | 'dwarf' | 'pulsar' | 'hole';

export interface WorldLook {
  family: Family;
  seed: number;
  /** 五個顏色；意思照 family（見 worlds.ts 的 COLOR_NAMES） */
  colors: string[];
  /** 以下都是 0～100 */
  sea: number;
  ice: number;
  wet: number;
  relief: number;
  /** 大陸的大小：小＝很多小島 */
  land: number;
  craters: number;
  clouds: number;
  cloudColor: string;
  air: number;
  airColor: string;
  lights: number;
  lightColor: string;
  glow: number;
  glowColor: string;
  bands: number;
  storms: number;
  /** 自己的地圖：藍色的地方當成海 */
  mapSea: boolean;
}
export interface RingLook {
  /** 行星半徑的倍數 */
  inner: number;
  outer: number;
  /** 0～100 */
  density: number;
  color: string;
  color2: string;
  seed: number;
}
export interface Orbit {
  /** 半長軸（地球半徑） */
  a: number;
  e: number;
  /** 度 */
  inc: number;
  node: number;
  peri: number;
  phase: number;
  /** 天 */
  period: number;
}
export interface Spot {
  name: string;
  lat: number;
  lon: number;
  color: string;
}
export interface SkyBody extends Orbit {
  id: string;
  name: string;
  type: 'star' | 'world' | 'comet' | 'belt';
  /** 繞著誰；空的是繞著星系的中心 */
  parent: string;
  /** 半徑（地球半徑） */
  re: number;
  tilt: number;
  /** 自轉一圈幾天；0 是永遠同一面朝著繞的那一顆，負的是反著轉 */
  spin: number;
  /** 軌道線的顏色 */
  color: string;
  look?: WorldLook;
  ring?: RingLook | null;
  spots?: Spot[];
  star?: { kind: StarKind; temp: number; tint: string; activity: number; power: number };
  /** 小行星帶：寬度（半長軸的 %）、數量 0～100 */
  belt?: { width: number; amount: number; seed: number };
  /** 彗星的尾巴 0～100 */
  tail?: number;
}
export interface Backdrop {
  seed: number;
  /** 0～100 */
  stars: number;
  galaxy: number;
  nebula: number;
  colorA: string;
  colorB: string;
}
export interface SkySystem {
  bodies: SkyBody[];
  backdrop: Backdrop;
}
/** 看得清楚：大小與距離壓縮過；真實比例 */
export type Scale = 'show' | 'real';

export interface Ground {
  lat: number;
  lon: number;
  /** 看哪個方向（0 是北、90 是東）、抬頭幾度、視角 */
  az: number;
  alt: number;
  fov: number;
}
export interface Aim {
  /** 看著誰；'all' 是整個恆星系 */
  at: string;
  yaw: number;
  pitch: number;
  /** 離中心幾倍半徑 */
  dist: number;
}
export interface Cam extends Aim {
  /** 飛行中：從哪裡、飛了多少 0～1 */
  from?: Aim | null;
  k?: number;
  ground?: Ground | null;
}
export interface Shot {
  /** 第幾天（軌道） */
  day: number;
  /** 自轉用的天數：快轉時比 day 走得慢，不然行星會閃 */
  turn: number;
  cam: Cam;
  scale: Scale;
  orbits: boolean;
  /** 暗面的亮度 0～100 */
  fill: number;
  /** 畫面裡會動的東西（恆星表面、雲）的時間，秒 */
  clock: number;
  /** 雲比地面多轉幾弧度；不給就照時間（會循環的動畫要自己給） */
  drift?: number;
}
