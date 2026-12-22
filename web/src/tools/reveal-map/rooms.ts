/**
 * 房間：從平面圖帶過來的範圍（core/handoff 的 `meta.rooms`）換成圖上的多邊形，點哪一間、揭開哪一間。
 */
import type { HandoffRoom, HandoffRooms } from '@/core/handoff';
import { pointInPolygon } from '@/core/shapes';
import type { Mask, MaskSize, P2 } from './fog';
import { type MapRoom, NAME_MAX, newId, ROOMS_MAX } from './model';

/** 一間房的外形：曲線的外形優先，其次 L 形（外框缺一角），最後是長方形 */
export function roomOutline(r: HandoffRoom): [number, number][] {
  if (r.poly) return r.poly.map(([x, y]) => [x, y]);
  const { x, y, w, h } = r;
  const box: [number, number][] = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
  if (!r.cut) return box;
  const at = { nw: 0, ne: 1, se: 2, sw: 3 }[r.cut.c];
  const [cx, cy] = box[at];
  const ix = cx === x ? cx + r.cut.w : cx - r.cut.w;
  const iy = cy === y ? cy + r.cut.h : cy - r.cut.h;
  /* 缺的那個角換成三點；先走到哪一點看這個角在順時針的哪一段 */
  const notch: [number, number][] =
    at % 2 === 0
      ? [
          [cx, iy],
          [ix, iy],
          [ix, cy],
        ]
      : [
          [ix, cy],
          [ix, iy],
          [cx, iy],
        ];
  return [...box.slice(0, at), ...notch, ...box.slice(at + 1)];
}

/** 交接資料的房間 → 地圖的房間（座標照存下來的圖換算；圖太大被縮小過時跟著縮） */
export function roomsFromHandoff(rooms: HandoffRooms, width: number, height: number): MapRoom[] {
  const kx = width / rooms.width;
  const ky = height / rooms.height;
  const taken = new Set<string>();
  return rooms.list.slice(0, ROOMS_MAX).map((r) => {
    const id = newId('r', taken);
    taken.add(id);
    return {
      id,
      name: Array.from(r.name).slice(0, NAME_MAX).join(''),
      gm: r.gm === true,
      pts: roomOutline(r).map(([x, y]) => [x * kx, y * ky] as [number, number]),
    };
  });
}

/** 平面圖的格線起點：最左上那間房的角落落在格線上 */
export function gridOriginOf(rooms: readonly MapRoom[], size: number): { x: number; y: number } {
  if (!rooms.length || !(size > 0)) return { x: 0, y: 0 };
  let x = Number.POSITIVE_INFINITY;
  let y = Number.POSITIVE_INFINITY;
  for (const r of rooms)
    for (const p of r.pts) {
      x = Math.min(x, p[0]);
      y = Math.min(y, p[1]);
    }
  const m = (v: number) => Math.round((((v % size) + size) % size) * 100) / 100;
  return { x: m(x), y: m(y) };
}

const area = (pts: readonly P2[]): number => {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++)
    s += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return Math.abs(s) / 2;
};

/** 這一點在哪一間（房間裡還有房間時取小的那一間） */
export function roomAt(rooms: readonly MapRoom[], x: number, y: number): MapRoom | null {
  let best: MapRoom | null = null;
  let size = Number.POSITIVE_INFINITY;
  for (const r of rooms) {
    if (
      !pointInPolygon(
        r.pts.map(([px, py]) => ({ x: px, y: py })),
        x,
        y,
      )
    )
      continue;
    const a = area(r.pts);
    if (a < size) {
      size = a;
      best = r;
    }
  }
  return best;
}

export function roomBox(r: MapRoom): { x: number; y: number; width: number; height: number } {
  const xs = r.pts.map((p) => p[0]);
  const ys = r.pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** 這一間揭開了沒有：看外框裡 9 × 9 個點（在房間裡的），一半以上揭開就算 */
export function roomShown(r: MapRoom, mask: Mask, size: MaskSize): boolean {
  const { width: w, height: h, kx, ky } = size;
  const b = roomBox(r);
  const pts = r.pts.map(([x, y]) => ({ x, y }));
  let inside = 0;
  let shown = 0;
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 9; i++) {
      const x = b.x + (b.width * (i + 0.5)) / 9;
      const y = b.y + (b.height * (j + 0.5)) / 9;
      if (!pointInPolygon(pts, x, y)) continue;
      const mx = Math.floor(x * kx);
      const my = Math.floor(y * ky);
      if (mx < 0 || my < 0 || mx >= w || my >= h) continue;
      inside++;
      shown += mask[my * w + mx];
    }
  return inside > 0 && shown * 2 > inside;
}
