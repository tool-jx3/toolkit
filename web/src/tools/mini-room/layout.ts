/** 東西放在房間的哪裡（規格 1.4）：貼牆、放在桌上、跟著桌子走。只算數字，不碰畫面。 */
import { type PieceKind, pieceOf } from './furniture';
import type { Item, Room } from './model';

/** 牆：n 後（z 最小）、s 前、w 左、e 右 */
export type Side = 'n' | 's' | 'w' | 'e';
export const SIDES: readonly Side[] = ['n', 's', 'w', 'e'];
export const THICK = 0.18;
const FACE: Record<Side, number> = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 };

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** 弧度 */
  turn: number;
  scale: number;
  side: Side | null;
}
const clamp = (v: number, lo: number, hi: number) =>
  lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));

/** 離哪一面牆最近（公尺） */
export function nearestSide(x: number, z: number, room: Room): Side {
  const far: Record<Side, number> = {
    n: z + room.d / 2,
    s: room.d / 2 - z,
    w: x + room.w / 2,
    e: room.w / 2 - x,
  };
  return SIDES.reduce((a, b) => (far[b] < far[a] ? b : a));
}
/** 換成公尺（原點在地板正中間）；掛牆的貼到最近的牆上，不超出牆的兩端 */
export function poseOf(item: Item, room: Room): Pose {
  const p = pieceOf(item.kind);
  const scale = item.size / 100;
  const x = (item.x - 0.5) * room.w;
  const z = (item.z - 0.5) * room.d;
  const y = item.raise / 100;
  if (p.wall === undefined)
    return { x, y, z, turn: (item.turn * Math.PI) / 180, scale, side: null };
  const side = nearestSide(x, z, room);
  const half = (p.w * scale) / 2;
  const along = side === 'n' || side === 's';
  return {
    x: along
      ? clamp(x, half - room.w / 2, room.w / 2 - half)
      : (side === 'e' ? 0.5 : -0.5) * room.w,
    z: along
      ? (side === 's' ? 0.5 : -0.5) * room.d
      : clamp(z, half - room.d / 2, room.d / 2 - half),
    y,
    turn: FACE[side],
    scale,
    side,
  };
}
const round = (v: number) => Math.round(v * 10000) / 10000;
/** 公尺 → 0～1；掛牆的貼到牆上，地上的留在房間裡 */
export function toSpot(
  kind: PieceKind,
  size: number,
  x: number,
  z: number,
  room: Room,
): { x: number; z: number } {
  const at = { x: clamp(x / room.w + 0.5, 0, 1), z: clamp(z / room.d + 0.5, 0, 1) };
  if (pieceOf(kind).wall === undefined) return { x: round(at.x), z: round(at.z) };
  const p = poseOf({ kind, size, ...at, id: '', raise: 0, turn: 0, color: '', image: null }, room);
  return { x: round(p.x / room.w + 0.5), z: round(p.z / room.d + 0.5) };
}
/** 點 (x, z) 在不在這個東西的底面裡（公尺） */
export function covers(item: Item, room: Room, x: number, z: number): boolean {
  const p = pieceOf(item.kind);
  const q = poseOf(item, room);
  const [dx, dz] = [x - q.x, z - q.z];
  const [c, s] = [Math.cos(q.turn), Math.sin(q.turn)];
  return (
    Math.abs(dx * c - dz * s) <= (p.w * q.scale) / 2 &&
    Math.abs(dx * s + dz * c) <= (p.d * q.scale) / 2
  );
}
/** 放在 (x, z) 時該離地多高（公分）：小東西放到桌面上，其他的站到舞台上 */
export function restHeight(
  kind: PieceKind,
  x: number,
  z: number,
  items: readonly Item[],
  room: Room,
  skip?: string,
): number {
  const me = pieceOf(kind);
  if (me.wall !== undefined) return Math.round(me.wall * 100);
  if (me.hang) return Math.max(0, Math.round((room.h - me.h) * 100));
  let best = 0;
  for (const i of items) {
    if (i.id === skip) continue;
    const p = pieceOf(i.kind);
    if (p.top === undefined || !(me.small || p.platform) || !covers(i, room, x, z)) continue;
    best = Math.max(best, i.raise + p.top * i.size);
  }
  return Math.round(best);
}
/** 放在這個東西上面的小東西（搬桌子時跟著走） */
export function riders(item: Item, items: readonly Item[], room: Room): string[] {
  const p = pieceOf(item.kind);
  if (p.top === undefined) return [];
  const top = item.raise + p.top * item.size;
  return items
    .filter((i) => {
      if (i.id === item.id || pieceOf(i.kind).wall !== undefined) return false;
      if (!pieceOf(i.kind).small && !p.platform) return false;
      const q = poseOf(i, room);
      return Math.abs(i.raise - top) <= 4 && covers(item, room, q.x, q.z);
    })
    .map((i) => i.id);
}
/**
 * 牆露出多少（1 整面、0 不見）：外側朝著鏡頭的牆擋視線，要收掉。
 * toward 是牆的外側和鏡頭方向的夾角的餘弦（只看水平）× 鏡頭有多平。
 */
export function wallShown(toward: number): number {
  const t = clamp((toward - 0.03) / 0.17, 0, 1);
  return 1 - t * t * (3 - 2 * t);
}
export const OUT: Record<Side, readonly [number, number]> = {
  n: [0, -1],
  s: [0, 1],
  w: [-1, 0],
  e: [1, 0],
};
/**
 * 俯視地圖幾格：從地板的左上角開始算，除不盡時右邊、下面多出不到一格的空白，格子永遠是正方形。
 * 有牆時四邊各多一格的邊。
 */
export function mapGrid(d: Room & { mapUnit: number; mapWalls: boolean }): {
  cols: number;
  rows: number;
  margin: number;
} {
  const count = (m: number) => Math.max(1, Math.ceil(m / d.mapUnit - 0.02));
  return { cols: count(d.w), rows: count(d.d), margin: d.mapWalls ? 1 : 0 };
}
