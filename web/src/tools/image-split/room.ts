/**
 * CCFOLIA 房間 ZIP（規格 3.8）：每塊當成一張面板照位置擺好；只追加（room 是 `{}`），不改房間原本的設定。
 * 一律經過共用層 `@/ccfolia`（createAppendRoomData、createScene、createMarker、createItem、packRoomImage、buildRoomZip）。
 */
import {
  buildRoomZip,
  type CcfoliaAppendRoomData,
  type CcfoliaItem,
  type CcfoliaMarker,
  type CcfoliaScene,
  createAppendRoomData,
  createItem,
  createMarker,
  createScene,
  newRoomEntityId,
  packRoomImage,
  type RoomImageFile,
} from '@/ccfolia';
import { fieldCells, type PlacedTile } from './grid';
import type { RoomKind } from './model';
import { tileNumber } from './text';

export interface RoomTile extends PlacedTile {
  bytes: Uint8Array;
  mime: string;
}

export interface RoomZipInput {
  kind: RoomKind;
  /** 場景名稱、螢幕面板的備註 */
  name: string;
  tiles: readonly RoomTile[];
  /** 整張圖的左上角與大小（格） */
  origin: { x: number; y: number };
  totalCells: { w: number; h: number };
}

export interface RoomZipOptions {
  /** 匯出的時間（毫秒；order 的基準） */
  now?: number;
  newId?: () => string;
  token?: string;
  mtime?: Date;
}

export interface BuiltSplitRoom {
  bytes: Uint8Array<ArrayBuffer>;
  data: CcfoliaAppendRoomData;
}

/** 面板共通的值：位置與大小（格）、z 0、固定、點了穿過去 */
const spot = (t: PlacedTile) => ({
  x: t.cx,
  y: t.cy,
  z: 0,
  width: t.cw,
  height: t.ch,
  locked: true,
  freezed: true,
});

export async function buildSplitRoomZip(
  o: RoomZipInput,
  { now = Date.now(), newId = newRoomEntityId, token, mtime }: RoomZipOptions = {},
): Promise<BuiltSplitRoom> {
  const images: RoomImageFile[] = [];
  const urls: string[] = [];
  for (const t of o.tiles) {
    const img = await packRoomImage(t.bytes, t.mime);
    images.push(img);
    urls.push(img.name);
  }
  /* 以秒為基準：之後讀入的排在先前讀入的後面（同 scenario-text） */
  const base = Math.floor(now / 1000);
  let data: CcfoliaAppendRoomData;
  if (o.kind === 'scene') {
    const markers: Record<string, CcfoliaMarker> = {};
    o.tiles.forEach((t, i) => {
      markers[newId()] = createMarker({ ...spot(t), text: '', imageUrl: urls[i] });
    });
    const field = fieldCells(o.origin, o.totalCells);
    const scene: CcfoliaScene = createScene({
      name: o.name,
      order: base,
      fieldWidth: field.width,
      fieldHeight: field.height,
      displayGrid: false,
      gridSize: 1,
      markers,
    });
    data = createAppendRoomData({ scenes: { [newId()]: scene } });
  } else {
    const items: Record<string, CcfoliaItem> = {};
    o.tiles.forEach((t, i) => {
      items[newId()] = createItem({
        ...spot(t),
        order: base + i,
        memo: `${o.name} ${tileNumber(i, o.tiles.length)}`,
        imageUrl: urls[i],
      });
    });
    data = createAppendRoomData({ items });
  }
  const built = buildRoomZip(data, images, { token, ...(mtime ? { mtime } : {}) });
  return { bytes: built.bytes, data: built.data };
}
