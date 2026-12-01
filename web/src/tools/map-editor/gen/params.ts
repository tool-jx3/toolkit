/**
 * 產生器的設定：範圍與預設值參考 eugea-map-maker 的產生對話框（MIT）；種子是本站的。
 * read… 把存起來、或手改過的值夾回範圍（讀不懂的用預設值），種子去掉前後的空白。
 */

export interface VillageOptions {
  width: number;
  height: number;
  seed: string;
  /** 建築的數量 */
  houses: number;
  /** 城鎮：石板路、建築比較大也比較密、廣場有噴泉與攤位（沒開是村莊） */
  paved: boolean;
  /** 道路寬（格） */
  street: number;
  hasRiver: boolean;
  /** 圍起來的田、樹、室內擺設、有二樓的建築、街燈（0…1） */
  farmland: number;
  woods: number;
  furnishing: number;
  upstairs: number;
  lamps: number;
  /** 建築名稱 */
  labels: boolean;
  /** 另外做屋頂的群組 */
  roofLayer: boolean;
  enclosure: 'none' | 'palisade' | 'stone';
}

export type CityScale = 'market' | 'town' | 'city';

export interface CityOptions {
  width: number;
  height: number;
  seed: string;
  /** 市集村（房子沿著道路）、城鎮、城塞都市 */
  scale: CityScale;
  walled: boolean;
  hasRiver: boolean;
  keep: boolean;
  quarters: number;
  /** 房子的密度、周圍的田園（0…1） */
  crowding: number;
  farmland: number;
  /** 城市名、區名、地標 */
  labels: boolean;
}

export const VILLAGE_DEFAULTS: VillageOptions = {
  width: 56,
  height: 42,
  seed: '石橋-2048',
  houses: 10,
  paved: false,
  street: 2,
  hasRiver: false,
  farmland: 0.4,
  woods: 0.5,
  furnishing: 0.8,
  upstairs: 0.4,
  lamps: 0.5,
  labels: true,
  roofLayer: true,
  enclosure: 'none',
};

export const CITY_DEFAULTS: CityOptions = {
  width: 140,
  height: 100,
  seed: '白鷺-1024',
  scale: 'city',
  walled: true,
  hasRiver: true,
  keep: true,
  quarters: 14,
  crowding: 0.8,
  farmland: 0.6,
  labels: true,
};

/** 整數設定的範圍 [下限, 上限] */
export const VILLAGE_LIMITS = {
  width: [16, 160],
  height: [12, 120],
  houses: [2, 40],
  street: [1, 4],
} as const;

export const CITY_LIMITS = {
  width: [60, 260],
  height: [50, 200],
  quarters: [4, 30],
} as const;

const whole = (v: unknown, [lo, hi]: readonly [number, number], fallback: number) =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.min(hi, Math.max(lo, Math.round(v)))
    : fallback;
const share = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
const flag = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
/** 種子：去掉前後的空白、最多 40 字 */
export const cleanSeed = (v: unknown, fallback: string): string =>
  typeof v === 'string' ? v.trim().slice(0, 40) : fallback;

export function readVillageOptions(raw: unknown): VillageOptions {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<
    Record<keyof VillageOptions, unknown>
  >;
  const base = VILLAGE_DEFAULTS;
  const lim = VILLAGE_LIMITS;
  return {
    width: whole(o.width, lim.width, base.width),
    height: whole(o.height, lim.height, base.height),
    seed: cleanSeed(o.seed, base.seed),
    houses: whole(o.houses, lim.houses, base.houses),
    paved: flag(o.paved, base.paved),
    street: whole(o.street, lim.street, base.street),
    hasRiver: flag(o.hasRiver, base.hasRiver),
    farmland: share(o.farmland, base.farmland),
    woods: share(o.woods, base.woods),
    furnishing: share(o.furnishing, base.furnishing),
    upstairs: share(o.upstairs, base.upstairs),
    lamps: share(o.lamps, base.lamps),
    labels: flag(o.labels, base.labels),
    roofLayer: flag(o.roofLayer, base.roofLayer),
    enclosure: o.enclosure === 'palisade' || o.enclosure === 'stone' ? o.enclosure : 'none',
  };
}

export function readCityOptions(raw: unknown): CityOptions {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<
    Record<keyof CityOptions, unknown>
  >;
  const base = CITY_DEFAULTS;
  const lim = CITY_LIMITS;
  return {
    width: whole(o.width, lim.width, base.width),
    height: whole(o.height, lim.height, base.height),
    seed: cleanSeed(o.seed, base.seed),
    scale: o.scale === 'market' || o.scale === 'town' || o.scale === 'city' ? o.scale : base.scale,
    walled: flag(o.walled, base.walled),
    hasRiver: flag(o.hasRiver, base.hasRiver),
    keep: flag(o.keep, base.keep),
    quarters: whole(o.quarters, lim.quarters, base.quarters),
    crowding: share(o.crowding, base.crowding),
    farmland: share(o.farmland, base.farmland),
    labels: flag(o.labels, base.labels),
  };
}
