/**
 * 產生器的參數：範圍與預設值照 eugea-map-maker 的產生對話框（MIT）；種子是本站的。
 * 整理函式把存起來的、或手改的值夾回範圍（讀不懂的用預設值）。
 */

export interface VillageParams {
  cols: number;
  rows: number;
  seed: string;
  /** 建築的數量 */
  buildings: number;
  /** 城鎮：石板路、建築比較大也比較密、廣場有噴泉與攤位 */
  town: boolean;
  roadWidth: number;
  river: boolean;
  /** 0…1 */
  fields: number;
  trees: number;
  /** 室內的擺設密度（0：只有地板與牆） */
  interiors: number;
  /** 有二樓的比例（酒館一定有） */
  floors: number;
  /** 街燈 */
  lights: number;
  names: boolean;
  roofs: boolean;
  wall: 'none' | 'palisade' | 'stone';
}

export type CitySize = 'market' | 'town' | 'city';

export interface CityParams {
  cols: number;
  rows: number;
  seed: string;
  /** 市集村（房子沿著道路）、城鎮、城塞都市 */
  size: CitySize;
  walls: boolean;
  river: boolean;
  castle: boolean;
  districts: number;
  /** 房子的密度 0…1 */
  density: number;
  /** 周圍的田園（田、樹林、農家）0…1 */
  countryside: number;
  names: boolean;
}

export const DEFAULT_VILLAGE: VillageParams = {
  cols: 56,
  rows: 42,
  seed: '石橋-2048',
  buildings: 10,
  town: false,
  roadWidth: 2,
  river: false,
  fields: 0.4,
  trees: 0.5,
  interiors: 0.8,
  floors: 0.4,
  lights: 0.5,
  names: true,
  roofs: true,
  wall: 'none',
};

export const DEFAULT_CITY: CityParams = {
  cols: 140,
  rows: 100,
  seed: '白鷺-1024',
  size: 'city',
  walls: true,
  river: true,
  castle: true,
  districts: 14,
  density: 0.8,
  countryside: 0.6,
  names: true,
};

/** 整數參數的範圍 */
export const VILLAGE_RANGES = {
  cols: [16, 160],
  rows: [12, 120],
  buildings: [2, 40],
  roadWidth: [1, 4],
} as const;

export const CITY_RANGES = {
  cols: [60, 260],
  rows: [50, 200],
  districts: [4, 30],
} as const;

const int = (v: unknown, [min, max]: readonly [number, number], def: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : def;
const unit = (v: unknown, def: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : def;
const bool = (v: unknown, def: boolean) => (typeof v === 'boolean' ? v : def);
const seed = (v: unknown, def: string) => (typeof v === 'string' ? v.slice(0, 40) : def);

export function sanitizeVillage(raw: unknown): VillageParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_VILLAGE;
  return {
    cols: int(r.cols, VILLAGE_RANGES.cols, d.cols),
    rows: int(r.rows, VILLAGE_RANGES.rows, d.rows),
    seed: seed(r.seed, d.seed),
    buildings: int(r.buildings, VILLAGE_RANGES.buildings, d.buildings),
    town: bool(r.town, d.town),
    roadWidth: int(r.roadWidth, VILLAGE_RANGES.roadWidth, d.roadWidth),
    river: bool(r.river, d.river),
    fields: unit(r.fields, d.fields),
    trees: unit(r.trees, d.trees),
    interiors: unit(r.interiors, d.interiors),
    floors: unit(r.floors, d.floors),
    lights: unit(r.lights, d.lights),
    names: bool(r.names, d.names),
    roofs: bool(r.roofs, d.roofs),
    wall: r.wall === 'palisade' || r.wall === 'stone' ? r.wall : 'none',
  };
}

export function sanitizeCity(raw: unknown): CityParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_CITY;
  return {
    cols: int(r.cols, CITY_RANGES.cols, d.cols),
    rows: int(r.rows, CITY_RANGES.rows, d.rows),
    seed: seed(r.seed, d.seed),
    size: r.size === 'market' || r.size === 'town' || r.size === 'city' ? r.size : d.size,
    walls: bool(r.walls, d.walls),
    river: bool(r.river, d.river),
    castle: bool(r.castle, d.castle),
    districts: int(r.districts, CITY_RANGES.districts, d.districts),
    density: unit(r.density, d.density),
    countryside: unit(r.countryside, d.countryside),
    names: bool(r.names, d.names),
  };
}
