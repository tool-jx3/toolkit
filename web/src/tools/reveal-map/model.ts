/**
 * 地圖揭露台的資料：作業（好幾張地圖＋共用的規則與玩家視窗的設定），以及讀進來時的整理。
 * 座標一律是「地圖圖片的 px」（圖片的原始寬高）；揭開的狀態是一張黑白遮罩（fog.ts），以文字存在地圖裡。
 */
import type { AssetImageRef } from '@/core/assets';
import { SQUARE_DISTANCE_METHODS, type SquareDistanceMethod } from '@/core/grid';
import type { Rect } from '@/core/image';
import { decodeFog, maskSizeOf } from './fog';

export const TOOL_ID = 'reveal-map';
export const DATA_VERSION = 1;
export const HISTORY_LIMIT = 80;

/** 圖片長邊的上限（更大的縮小後才存） */
export const IMAGE_MAX_SIDE = 12_000;
export const MAPS_MAX = 40;
export const MARKS_MAX = 300;
export const ROOMS_MAX = 400;
export const NAME_MAX = 80;
export const NOTE_MAX = 4000;

export type GridKind = 'square' | 'hex-flat' | 'hex-pointy';
export const GRID_KINDS: readonly GridKind[] = ['square', 'hex-flat', 'hex-pointy'];
export const GRID_MIN = 6;
export const GRID_MAX = 2000;

export interface GridSettings {
  kind: GridKind;
  /** 格子的大小（px）：方格的邊長、六角格兩條平行邊的距離 */
  size: number;
  /** 第一格的左上角在圖上的位置（px） */
  x: number;
  y: number;
}

export type MarkIcon =
  | 'pin'
  | 'town'
  | 'camp'
  | 'ruin'
  | 'cave'
  | 'door'
  | 'danger'
  | 'treasure'
  | 'person'
  | 'clue';
export const MARK_ICONS: readonly MarkIcon[] = [
  'pin',
  'town',
  'camp',
  'ruin',
  'cave',
  'door',
  'danger',
  'treasure',
  'person',
  'clue',
];

/** 揭開之後玩家看得到什麼：圖示與名字、只有圖示、什麼都沒有（只有 GM 看得到） */
export type MarkShow = 'name' | 'icon' | 'gm';
export const MARK_SHOWS: readonly MarkShow[] = ['name', 'icon', 'gm'];

export interface Mark {
  id: string;
  x: number;
  y: number;
  icon: MarkIcon;
  name: string;
  /** GM 的備註：不會送到玩家視窗 */
  note: string;
  show: MarkShow;
}

/** 一間房間（從平面圖帶過來的範圍）：外形是圖上的多邊形 */
export interface MapRoom {
  id: string;
  name: string;
  gm: boolean;
  pts: [number, number][];
}

export interface XY {
  x: number;
  y: number;
}

export interface MapDoc {
  id: string;
  name: string;
  image: AssetImageRef;
  grid: GridSettings;
  /** 揭開的範圍（fog.ts 的文字；空字串＝全部蓋著） */
  fog: string;
  party: XY | null;
  marks: Mark[];
  rooms: MapRoom[];
  /** 玩家視窗停在的範圍（沒框過時 null） */
  frame: Rect | null;
}

export interface PlaySettings {
  /** 邊緣柔化（格；只往揭開的那一側淡掉） */
  soft: number;
  /** 揭開時的淡入（秒） */
  fade: number;
  /** 玩家看到的、沒揭開的地方的顏色 */
  fogColor: string;
  /** 隊伍移動時自動揭開 */
  autoReveal: boolean;
  /** 拖曳隊伍時，經過的格子也揭開 */
  trail: boolean;
  /** 隊伍看得到周圍幾格 */
  sight: number;
  /** 玩家看得到隊伍的標記 */
  showParty: boolean;
  /** 玩家看得到格線 */
  showGrid: boolean;
  /** 格線的顏色 */
  gridColor: string;
  /** 方格的距離怎麼算（量距離） */
  distance: SquareDistanceMethod;
  /** 1 格代表多少 */
  unit: number;
  unitName: string;
}

export interface Doc {
  maps: MapDoc[];
  play: PlaySettings;
}

export const DEFAULT_PLAY: PlaySettings = {
  soft: 0.2,
  fade: 0.8,
  fogColor: '#000000',
  autoReveal: true,
  trail: true,
  sight: 2,
  showParty: true,
  showGrid: false,
  gridColor: '#ffffff4d',
  distance: 'chebyshev',
  unit: 1,
  unitName: '格',
};

export const PLAY_RANGE = {
  soft: [0, 1],
  fade: [0, 4],
  sight: [0, 12],
  unit: [0.01, 10_000],
} as const;

export const emptyDoc = (): Doc => ({ maps: [], play: { ...DEFAULT_PLAY } });

export function newId(prefix: string, taken: ReadonlySet<string> = new Set()): string {
  for (;;) {
    const id = `${prefix}${Math.random().toString(36).slice(2, 9)}`;
    if (!taken.has(id)) return id;
  }
}

/** 檔名 → 地圖的名字（去掉副檔名） */
export const nameFromFile = (file: string): string =>
  Array.from(file.replace(/\.[^.]+$/, '').trim())
    .slice(0, NAME_MAX)
    .join('');

/** 新地圖的格子：圖寬的 1/24（整數 px） */
export const defaultGrid = (width: number, height: number): GridSettings => ({
  kind: 'square',
  size: Math.min(GRID_MAX, Math.max(GRID_MIN, Math.round(Math.max(width, height) / 24))),
  x: 0,
  y: 0,
});

export function newMap(image: AssetImageRef, name: string, id = newId('m')): MapDoc {
  return {
    id,
    name,
    image,
    grid: defaultGrid(image.width, image.height),
    fog: '',
    party: null,
    marks: [],
    rooms: [],
    frame: null,
  };
}

export const docImageIds = (d: Doc): string[] => [...new Set(d.maps.map((m) => m.image.id))];

export const mapById = (d: Doc, id: string): MapDoc | undefined => d.maps.find((m) => m.id === id);

/* ---------- 讀進來的資料（存檔、專案檔）：逐欄整理 ---------- */

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, lo: number, hi: number, or: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
const flag = (v: unknown, or: boolean): boolean => (typeof v === 'boolean' ? v : or);
const text = (v: unknown, max: number): string =>
  typeof v === 'string' ? Array.from(v).slice(0, max).join('') : '';
const oneOf = <T extends string>(v: unknown, list: readonly T[], or: T): T =>
  list.includes(v as T) ? (v as T) : or;
const hex = (v: unknown, or: string, alpha: boolean): string =>
  typeof v === 'string' && (alpha ? /^#[0-9a-f]{6}([0-9a-f]{2})?$/i : /^#[0-9a-f]{6}$/i).test(v)
    ? v.toLowerCase()
    : or;

function cleanImage(v: unknown): AssetImageRef | null {
  if (!isObj(v) || typeof v.id !== 'string' || !/^[\w-]{1,80}$/.test(v.id)) return null;
  const width = Math.round(num(v.width, 0, 65_535, 0));
  const height = Math.round(num(v.height, 0, 65_535, 0));
  return width && height ? { id: v.id, name: text(v.name, 200), width, height } : null;
}

export function cleanGrid(v: unknown, base: GridSettings): GridSettings {
  if (!isObj(v)) return base;
  const size = num(v.size, GRID_MIN, GRID_MAX, base.size);
  return {
    kind: oneOf(v.kind, GRID_KINDS, base.kind),
    size,
    x: num(v.x, -4 * GRID_MAX, 4 * GRID_MAX, 0),
    y: num(v.y, -4 * GRID_MAX, 4 * GRID_MAX, 0),
  };
}

function cleanXY(v: unknown, w: number, h: number): XY | null {
  if (!isObj(v) || typeof v.x !== 'number' || typeof v.y !== 'number') return null;
  if (!Number.isFinite(v.x) || !Number.isFinite(v.y)) return null;
  return { x: num(v.x, 0, w, 0), y: num(v.y, 0, h, 0) };
}

/** 框出來的範圍：夾在圖裡、最小 8 px */
export function cleanFrame(v: unknown, w: number, h: number): Rect | null {
  if (!isObj(v)) return null;
  if (![v.x, v.y, v.width, v.height].every((n) => typeof n === 'number' && Number.isFinite(n)))
    return null;
  const x0 = num(v.x, 0, w, 0);
  const y0 = num(v.y, 0, h, 0);
  const x1 = num((v.x as number) + (v.width as number), 0, w, 0);
  const y1 = num((v.y as number) + (v.height as number), 0, h, 0);
  return x1 - x0 >= 8 && y1 - y0 >= 8 ? { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } : null;
}

function cleanRoom(v: unknown, w: number, h: number, taken: Set<string>): MapRoom | null {
  if (!isObj(v) || !Array.isArray(v.pts) || v.pts.length < 3 || v.pts.length > 1024) return null;
  const pts: [number, number][] = [];
  for (const p of v.pts) {
    if (!Array.isArray(p) || typeof p[0] !== 'number' || typeof p[1] !== 'number') return null;
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
    pts.push([num(p[0], -w, 2 * w, 0), num(p[1], -h, 2 * h, 0)]);
  }
  const id = uniqueId(v.id, 'r', taken);
  return { id, name: text(v.name, NAME_MAX), gm: v.gm === true, pts };
}

function uniqueId(v: unknown, prefix: string, taken: Set<string>): string {
  const id =
    typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !taken.has(v) ? v : newId(prefix, taken);
  taken.add(id);
  return id;
}

function cleanMap(v: unknown, taken: Set<string>): MapDoc | null {
  if (!isObj(v)) return null;
  const image = cleanImage(v.image);
  if (!image) return null;
  const { width: w, height: h } = image;
  const marks: Mark[] = [];
  const markIds = new Set<string>();
  for (const m of Array.isArray(v.marks) ? v.marks.slice(0, MARKS_MAX) : []) {
    const at = cleanXY(m, w, h);
    if (!at) continue;
    const r = m as Raw;
    marks.push({
      id: uniqueId(r.id, 'k', markIds),
      ...at,
      icon: oneOf(r.icon, MARK_ICONS, 'pin'),
      name: text(r.name, NAME_MAX),
      note: text(r.note, NOTE_MAX),
      /* 看不懂的公開設定當成只有 GM：寧可少給玩家看 */
      show: oneOf(r.show, MARK_SHOWS, 'gm'),
    });
  }
  const roomIds = new Set<string>();
  const rooms = (Array.isArray(v.rooms) ? v.rooms.slice(0, ROOMS_MAX) : [])
    .map((r) => cleanRoom(r, w, h, roomIds))
    .filter((r): r is MapRoom => !!r);
  const size = maskSizeOf(w, h);
  const fog = typeof v.fog === 'string' && decodeFog(v.fog, size.width, size.height) ? v.fog : '';
  return {
    id: uniqueId(v.id, 'm', taken),
    name: text(v.name, NAME_MAX),
    image,
    grid: cleanGrid(v.grid, defaultGrid(w, h)),
    fog,
    party: cleanXY(v.party, w, h),
    marks,
    rooms,
    frame: cleanFrame(v.frame, w, h),
  };
}

export function cleanPlay(v: unknown): PlaySettings {
  const p = isObj(v) ? v : {};
  const d = DEFAULT_PLAY;
  const range = (k: keyof typeof PLAY_RANGE) => num(p[k], PLAY_RANGE[k][0], PLAY_RANGE[k][1], d[k]);
  return {
    soft: range('soft'),
    fade: range('fade'),
    fogColor: hex(p.fogColor, d.fogColor, false),
    autoReveal: flag(p.autoReveal, d.autoReveal),
    trail: flag(p.trail, d.trail),
    sight: Math.round(range('sight')),
    showParty: flag(p.showParty, d.showParty),
    showGrid: flag(p.showGrid, d.showGrid),
    gridColor: hex(p.gridColor, d.gridColor, true),
    distance: oneOf(p.distance, SQUARE_DISTANCE_METHODS, d.distance),
    unit: range('unit'),
    unitName: typeof p.unitName === 'string' ? text(p.unitName, 12) : d.unitName,
  };
}

/** 存檔、專案檔 → 作業；連外形都不對時 null。看不懂的地圖略過、看不懂的欄位用預設值 */
export function cleanDoc(v: unknown): Doc | null {
  if (!isObj(v) || !Array.isArray(v.maps)) return null;
  const taken = new Set<string>();
  return {
    maps: v.maps
      .slice(0, MAPS_MAX)
      .map((m) => cleanMap(m, taken))
      .filter((m): m is MapDoc => !!m),
    play: cleanPlay(v.play),
  };
}
