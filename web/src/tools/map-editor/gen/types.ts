/**
 * 隨機產生的地圖（村鎮、城市）的中間資料：純資料，單位是「格」（地圖編輯器的一格 72 px）。
 * 產生器（village.ts、city.ts）產生它，`engine/generated.ts` 再把它做成地圖編輯器的物件。
 */

/** 戶外的地形（一格一種） */
export type TerrainId =
  | 'grass'
  | 'dirt'
  | 'path'
  | 'road'
  | 'water'
  | 'deep'
  | 'sand'
  | 'field'
  | 'forest'
  | 'rocky';

/** 地形的順序（`GenPlan.terrain` 存的是這個陣列的索引＋1；0＝底色） */
export const TERRAIN_SEQUENCE: readonly TerrainId[] = [
  'grass',
  'dirt',
  'path',
  'road',
  'water',
  'deep',
  'sand',
  'field',
  'forest',
  'rocky',
];

/** 建築的地板 */
export type FloorId = 'wood' | 'tiles' | 'stone' | 'carpet' | 'dirt';
export const FLOOR_SEQUENCE: readonly FloorId[] = ['wood', 'tiles', 'stone', 'carpet', 'dirt'];

/** 屋頂 */
export type RoofKind = 'tiles' | 'slate' | 'shingle' | 'thatch';

/** 顏色（參考原作的地形基本色） */
export const TERRAIN_COLORS: Readonly<Record<TerrainId, string>> = {
  grass: '#6c9a45',
  dirt: '#8a6a43',
  path: '#b39260',
  road: '#9d978c',
  water: '#3d86c6',
  deep: '#1d4f8f',
  sand: '#dcc68e',
  field: '#9b7b45',
  forest: '#556f36',
  rocky: '#8f8a80',
};

export const FLOOR_COLORS: Readonly<Record<FloorId, string>> = {
  wood: '#a8743f',
  tiles: '#cfc8b8',
  stone: '#d6d0c2',
  carpet: '#9c2f45',
  dirt: '#8a6a43',
};

export const ROOF_COLORS: Readonly<Record<RoofKind, string>> = {
  tiles: '#a5523a',
  slate: '#55606b',
  shingle: '#7a5a3a',
  thatch: '#c9a45c',
};

/** 建築的種類（原作的 7 種） */
export type BuildingKind = 'house' | 'tavern' | 'smithy' | 'shop' | 'chapel' | 'barn' | 'warehouse';

/** 擺設（地圖編輯器的裝飾圖章；props.ts 有對照表） */
export type PropKind =
  | 'door'
  | 'window'
  | 'stairs'
  | 'ladder'
  | 'table'
  | 'round-table'
  | 'chair'
  | 'bench'
  | 'bed'
  | 'double-bed'
  | 'chest'
  | 'barrel'
  | 'keg'
  | 'crate'
  | 'sacks'
  | 'rug'
  | 'hearth'
  | 'bar'
  | 'stool'
  | 'shelf'
  | 'wardrobe'
  | 'desk'
  | 'worktable'
  | 'cauldron'
  | 'oven'
  | 'candles'
  | 'anvil'
  | 'forge'
  | 'rack'
  | 'altar'
  | 'pew'
  | 'lectern'
  | 'statue'
  | 'hay'
  | 'trough'
  | 'cart'
  | 'fence'
  | 'well'
  | 'fountain'
  | 'stall'
  | 'signpost'
  | 'lantern'
  | 'bridge'
  | 'grave'
  | 'veg-patch'
  | 'pot-plant'
  | 'logs'
  | 'shrub'
  | 'flowerbed'
  | 'tree'
  | 'conifer'
  | 'stone-gate'
  | 'wood-gate';

/** 一個擺設：中心 (x, y)、大小 w × h（旋轉前，格）、旋轉（度，順時針；擺設的「正面」朝下＝0°） */
export interface PlanProp {
  kind: PropKind;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
}

/** 一段牆（沿著格線，兩端點，格） */
export interface WallRun {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** 牆上的門、窗：格線上一格長的開口，中心 (x, y)，horizontal＝牆是橫的 */
export interface Opening {
  kind: 'door' | 'window';
  x: number;
  y: number;
  horizontal: boolean;
}

export interface Cell {
  col: number;
  row: number;
}

/** 一個樓層（一樓或二樓）：地板（依種類）、牆、門窗、室內擺設 */
export interface PlanLevel {
  floors: { floor: FloorId; cells: Cell[] }[];
  walls: WallRun[];
  openings: Opening[];
  props: PlanProp[];
}

/** 村鎮的一棟建築（世界座標的外框 x, y, w, h） */
export interface PlanBuilding {
  kind: BuildingKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  ground: PlanLevel;
  upper: PlanLevel | null;
  /** 屋外的擺設（菜園、柴堆、水槽、墓碑…） */
  yard: PlanProp[];
  roof: RoofKind;
  /** 名稱的位置 */
  label: { x: number; y: number };
}

/** 城牆、柵欄：折線（格）、粗細（格）、角上的塔 */
export interface PlanRampart {
  pts: number[];
  closed: boolean;
  style: 'stone' | 'palisade';
  width: number;
  /** 塔的位置 [x0, y0, x1, y1, …] */
  towers: number[];
  towerSize: number;
}

/** 城市的一棟房子（只畫屋頂） */
export interface PlanLot {
  x: number;
  y: number;
  w: number;
  h: number;
  roof: RoofKind;
}

export interface PlanLabel {
  x: number;
  y: number;
  text: string;
  /** 字的大小（格） */
  size: number;
}

export interface GenPlan {
  kind: 'village' | 'city';
  /** 地圖的名字（村鎮：「村莊 <種子>」；城市：城市名） */
  name: string;
  cols: number;
  rows: number;
  /** 一格幾公尺（村鎮 1.5、城市 5） */
  cellMeters: number;
  /** 地圖設定的「顯示網格」 */
  showGrid: boolean;
  /** 底色的地形 */
  base: TerrainId;
  /** 每一格的地形（`TERRAIN_SEQUENCE` 的索引＋1；0＝底色），長度 cols × rows */
  terrain: Uint8Array;
  buildings: PlanBuilding[];
  lots: PlanLot[];
  /** 戶外的擺設（井、噴泉、攤位、路標、街燈、柵欄、橋…） */
  props: PlanProp[];
  /** 樹與草叢 */
  trees: PlanProp[];
  ramparts: PlanRampart[];
  /** 城門、柵門 */
  gates: PlanProp[];
  labels: PlanLabel[];
  /** 村鎮：另外做一個「屋頂」圖層（預設隱藏） */
  roofs: boolean;
  /** 放不下而沒有放的地標（城堡、大教堂…；資訊列會列出） */
  missing: string[];
}

export const terrainAt = (plan: GenPlan, x: number, y: number): TerrainId => {
  const v = plan.terrain[y * plan.cols + x] ?? 0;
  return v ? (TERRAIN_SEQUENCE[v - 1] ?? plan.base) : plan.base;
};

export const terrainCode = (t: TerrainId): number => TERRAIN_SEQUENCE.indexOf(t) + 1;
