/** 微縮房間的文件（規格第 2 節）。 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { PIECE_KINDS, type PieceKind } from './furniture';
import { FLOORS, type Floor, WALLS, type Wall } from './surfaces';

export const TOOL_ID = 'mini-room';
export const MAX_ITEMS = 160;

export const CUTS = ['hide', 'low', 'glass', 'all'] as const;
export type Cut = (typeof CUTS)[number];
export const TIMES = ['day', 'dusk', 'night', 'dark'] as const;
export type Time = (typeof TIMES)[number];
export const ASPECTS = ['4:3', '16:9', '1:1', '3:4'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const MOVES = ['still', 'sway', 'turn'] as const;
export type Move = (typeof MOVES)[number];
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number);
  return w / h;
};

export interface Item {
  id: string;
  kind: PieceKind;
  /** 房間裡的位置，0～1（左右、前後） */
  x: number;
  z: number;
  /** 離地多高（公分） */
  raise: number;
  turn: number;
  size: number;
  color: string;
  image: AssetImageRef | null;
}
export interface RoomDoc {
  title: string;
  /** 公尺 */
  w: number;
  d: number;
  h: number;
  floor: Floor;
  floorA: string;
  floorB: string;
  wall: Wall;
  wallA: string;
  wallB: string;
  /** 牆裙多高（公分）；0＝沒有 */
  skirt: number;
  trim: string;
  /** 切面與底座的顏色 */
  edge: string;
  /** 底座多厚（公分） */
  base: number;
  cut: Cut;
  items: Item[];
  time: Time;
  sun: number;
  lamps: number;
  /** 從窗戶照進來的光 */
  rays: number;
  halo: number;
  backdrop: boolean;
  sky: string;
  aspect: Aspect;
  move: Move;
  seconds: number;
  /** 一格幾公尺 */
  mapUnit: number;
  mapCell: number;
  mapWalls: boolean;
  mapGrid: boolean;
  mapGridColor: string;
}
export type Room = Pick<RoomDoc, 'w' | 'd' | 'h'>;

export const initialDoc = (): RoomDoc => ({
  title: '',
  w: 6,
  d: 5,
  h: 2.8,
  floor: 'planks',
  floorA: '#9a6a43',
  floorB: '#5a3a26',
  wall: 'plaster',
  wallA: '#e6d6bb',
  wallB: '#fbf2e0',
  skirt: 0,
  trim: '#6b4630',
  edge: '#3a2c26',
  base: 24,
  cut: 'hide',
  items: [],
  time: 'day',
  sun: 60,
  lamps: 100,
  rays: 60,
  halo: 60,
  backdrop: true,
  sky: '#e9e2d6',
  aspect: '4:3',
  move: 'turn',
  seconds: 8,
  mapUnit: 1,
  mapCell: 100,
  mapWalls: true,
  mapGrid: true,
  mapGridColor: '#1f2937',
});

const spot = (v: unknown) => Math.round(asNumber(v, 0.5, 0, 1) * 10000) / 10000;

export function normalizeDoc(raw: unknown): RoomDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const num = (key: keyof RoomDoc, min: number, max: number) =>
    asNumber(r[key], d[key] as number, min, max);
  const hex = (key: keyof RoomDoc) => asHex(r[key], d[key] as string);
  const seen = new Set<string>();
  return {
    title: asText(r.title, d.title, 40),
    w: num('w', 2, 16),
    d: num('d', 2, 16),
    h: num('h', 2, 6),
    floor: asOneOf(r.floor, FLOORS, d.floor),
    floorA: hex('floorA'),
    floorB: hex('floorB'),
    wall: asOneOf(r.wall, WALLS, d.wall),
    wallA: hex('wallA'),
    wallB: hex('wallB'),
    skirt: num('skirt', 0, 200),
    trim: hex('trim'),
    edge: hex('edge'),
    base: num('base', 4, 150),
    cut: asOneOf(r.cut, CUTS, d.cut),
    items: asArray(r.items)
      .slice(0, MAX_ITEMS)
      .map((v, i) => {
        const t = asRecord(v);
        let id = asText(t.id, '', 40);
        while (!id || seen.has(id)) id = `i${i}-${seen.size}`;
        seen.add(id);
        return {
          id,
          kind: asOneOf(t.kind, PIECE_KINDS, 'crate'),
          x: spot(t.x),
          z: spot(t.z),
          raise: asNumber(t.raise, 0, 0, 600),
          turn: asNumber(t.turn, 0, 0, 360),
          size: asNumber(t.size, 100, 20, 400),
          color: asHex(t.color, '#8a5a36'),
          image: asImageRef(t.image),
        };
      }),
    time: asOneOf(r.time, TIMES, d.time),
    sun: num('sun', 0, 360),
    lamps: num('lamps', 0, 200),
    rays: num('rays', 0, 100),
    halo: num('halo', 0, 100),
    backdrop: asBool(r.backdrop, d.backdrop),
    sky: hex('sky'),
    aspect: asOneOf(r.aspect, ASPECTS, d.aspect),
    move: asOneOf(r.move, MOVES, d.move),
    seconds: num('seconds', 2, 16),
    mapUnit: num('mapUnit', 0.25, 5),
    mapCell: asInt(r.mapCell, d.mapCell, 20, 300),
    mapWalls: asBool(r.mapWalls, d.mapWalls),
    mapGrid: asBool(r.mapGrid, d.mapGrid),
    mapGridColor: hex('mapGridColor'),
  };
}

export const tool = createDocTool<RoomDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
export const assetIds = (d: RoomDoc) => d.items.map((i) => i.image?.id);
