/** 按鈕、快捷鍵、畫面共用的動作（改作業的都在這裡；畫布上的塗在 engine.ts）。 */
import { addImageFile, ImageLoadError } from '@/core/assets';
import type { HandoffRooms } from '@/core/handoff';
import { pageImageSaves } from '@/core/storage';
import {
  type Cell,
  cellKey,
  cellsAround,
  type Direction,
  insideImage,
  placeGrid,
  snapCenter,
  stepCell,
} from './cells';
import {
  bakeFog,
  fillAll,
  fillBox,
  fillCells,
  fillPolygon,
  isRoomShown,
  surfaceNow,
} from './engine';
import { encodeFog, maskSizeOf, paintLoops } from './fog';
import {
  GRID_MAX,
  GRID_MIN,
  IMAGE_MAX_SIDE,
  MAPS_MAX,
  MARKS_MAX,
  type MapDoc,
  type MapRoom,
  type Mark,
  nameFromFile,
  newId,
  newMap,
  TOOL_ID,
  type XY,
} from './model';
import { gridOriginOf, roomBox, roomsFromHandoff } from './rooms';
import type { SampleMap } from './sample';
import { currentMap, docNow, edit, editMap, mapAssets, patchView, viewNow } from './store';

export const IMAGE_ACCEPT =
  'image/png,image/jpeg,image/webp,image/avif,.png,.jpg,.jpeg,.webp,.avif';
export const isMapImage = (f: File): boolean =>
  /^image\/(png|jpeg|webp|avif)$/.test(f.type) || /\.(png|jpe?g|webp|avif)$/i.test(f.name);

/* ---------- 地圖 ---------- */

/** 換一張地圖；設定「換地圖時先切到黑畫面」時玩家那邊先變黑 */
export function openMap(id: string): void {
  const v = viewNow();
  if (currentMap()?.id === id) return;
  patchView({ map: id, mark: '', ...(v.blackOnSwitch ? { black: true } : {}) });
}

export interface AddedMaps {
  added: number;
  failed: string[];
  notSaved: boolean;
  tooMany: boolean;
}

/** 放進一張圖（存進資產庫；解碼後的整張大圖不留在記憶體） */
async function storeImage(blob: Blob, name: string) {
  const r = await addImageFile(mapAssets, blob, { name, maxSide: IMAGE_MAX_SIDE });
  mapAssets.releaseBitmap(r.ref.id);
  return r;
}

/** 加入一張地圖並切換過去（一步復原） */
function putMap(map: MapDoc): void {
  edit((d) => {
    d.maps.push(map);
  });
  openMap(map.id);
}

/** 選的、拖進來的圖片：每一張是一張地圖（照選的順序） */
export function addMapFiles(files: readonly File[]): Promise<AddedMaps> {
  return pageImageSaves().track(
    (async () => {
      const usable = files.filter(isMapImage);
      const out: AddedMaps = {
        added: 0,
        failed: files.filter((f) => !isMapImage(f)).map((f) => f.name),
        notSaved: false,
        tooMany: false,
      };
      const maps: MapDoc[] = [];
      for (const f of usable) {
        if (docNow().maps.length + maps.length >= MAPS_MAX) {
          out.tooMany = true;
          break;
        }
        try {
          const r = await storeImage(f, f.name);
          if (!r.persisted) out.notSaved = true;
          maps.push(newMap(r.ref, nameFromFile(f.name)));
        } catch (e) {
          out.failed.push(e instanceof ImageLoadError ? e.fileName || f.name : f.name);
        }
      }
      if (maps.length) {
        edit((d) => {
          d.maps.push(...maps);
        });
        openMap(maps[0].id);
        out.added = maps.length;
      }
      return out;
    })(),
  );
}

/** 圖片不見了：重新放進同樣大小的圖（揭開的範圍、標記留著）；大小不同時不換、回傳 false */
export async function reselectImage(map: MapDoc, file: File): Promise<boolean> {
  const r = await pageImageSaves().track(storeImage(file, file.name));
  const same = r.ref.width === map.image.width && r.ref.height === map.image.height;
  if (!same) return false;
  editMap((m) => {
    m.image = r.ref;
  }, map.id);
  return true;
}

/** 別的工具送來的一張圖（core/handoff）：加在後面、切換過去；有房間的範圍與「1 格幾 px」時一起放 */
export async function addHandoffMap(
  blob: Blob,
  name: string,
  { gridPx, rooms }: { gridPx?: number; rooms?: HandoffRooms | null },
): Promise<{ rooms: number; notSaved: boolean }> {
  const r = await pageImageSaves().track(storeImage(blob, name));
  const map = newMap(r.ref, nameFromFile(`${name}.x`));
  if (rooms) map.rooms = roomsFromHandoff(rooms, r.ref.width, r.ref.height);
  if (gridPx && gridPx >= GRID_MIN && gridPx <= GRID_MAX) {
    const size = rooms ? (gridPx * r.ref.width) / rooms.width : gridPx;
    map.grid = { kind: 'square', size, ...gridOriginOf(map.rooms, size) };
  }
  putMap(map);
  if (map.rooms.length) patchView({ tool: 'rooms', tab: 'reveal' });
  return { rooms: map.rooms.length, notSaved: !r.persisted };
}

/** 範例地圖（圖在這裡才畫） */
export async function addSample(name: string): Promise<void> {
  const { drawSample } = await import('./sample');
  const s: SampleMap = await drawSample();
  const r = await pageImageSaves().track(storeImage(s.blob, `${TOOL_ID}-sample.png`));
  const map: MapDoc = {
    ...newMap(r.ref, name),
    grid: s.grid,
    rooms: s.rooms,
    marks: s.marks,
    party: s.start,
  };
  /* 起點周圍已經揭開；畫布還沒有這張圖，直接算遮罩 */
  const size = maskSizeOf(map.image.width, map.image.height);
  const mask = new Uint8Array(size.width * size.height);
  const grid = placeGrid(map.grid);
  for (const c of cellsAround(map.grid, grid.cellAt(s.start), docNow().play.sight)) {
    const loop = grid.corners(c).map(([x, y]) => [x * size.kx, y * size.ky] as const);
    paintLoops(mask, size.width, size.height, [loop], 1);
  }
  putMap({ ...map, fog: encodeFog(mask) });
}

export function removeMap(id: string): void {
  const maps = docNow().maps;
  const at = maps.findIndex((m) => m.id === id);
  if (at < 0) return;
  const next = maps[at + 1] ?? maps[at - 1];
  const current = currentMap()?.id === id;
  edit((d) => {
    d.maps.splice(at, 1);
  });
  if (current && next) openMap(next.id);
}

export function moveMap(from: number, to: number): void {
  edit((d) => {
    const [m] = d.maps.splice(from, 1);
    d.maps.splice(to, 0, m);
  });
}

/* ---------- 揭開 ---------- */

/** 把畫布上塗好的樣子寫進作業（一步復原）；`also` 是同一步裡的其他變更 */
export function commitFog(also?: (m: MapDoc) => void): void {
  const s = surfaceNow();
  if (!s) return;
  const fog = bakeFog();
  if (fog === null) return;
  const map = docNow().maps.find((m) => m.id === s.map);
  if (!map || (map.fog === fog && !also)) return;
  editMap((m) => {
    m.fog = fog;
    also?.(m);
  }, s.map);
}

export function revealAll(show: boolean): void {
  fillAll(show);
  commitFog();
}

/** 一個方塊、一圈多邊形 */
export function applyBox(
  box: { x: number; y: number; width: number; height: number },
  show: boolean,
): void {
  fillBox(box, show);
  commitFog();
}
export function applyPolygon(pts: readonly XY[], show: boolean): void {
  if (pts.length < 3) return;
  fillPolygon(
    pts.map((p) => [p.x, p.y] as const),
    show,
  );
  commitFog();
}

/** 這些格子與它們周圍 around 格 */
export function paintCells(
  map: MapDoc,
  cells: readonly Cell[],
  around: number,
  show: boolean,
): void {
  const seen = new Map<string, Cell>();
  for (const c of cells) for (const n of cellsAround(map.grid, c, around)) seen.set(cellKey(n), n);
  fillCells(placeGrid(map.grid), [...seen.values()], show);
}

/** 房間外擴多少（格）：牆的一半，揭開時看得到自己的牆 */
const WALL = 0.12;

/** 房間外形往外擴 d px（每條邊往外移、相鄰的邊取交點；平行的邊直接位移） */
export function growRoom(pts: readonly [number, number][], d: number): [number, number][] {
  let twice = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++)
    twice += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  /* 畫面座標（y 往下）裡面積為正＝順時針：往外是行進方向的左邊 */
  const out = twice > 0 ? d : -d;
  const edges = pts
    .map((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return { p, len, ux: (q[0] - p[0]) / len, uy: (q[1] - p[1]) / len };
    })
    .filter((e) => e.len > 1e-6);
  return edges.map((b, i) => {
    const a = edges[(i + edges.length - 1) % edges.length];
    const [x, y] = b.p;
    /* 兩條邊外法線（uy, −ux）的角平分：位移 d ÷ (1 ＋ cosθ)；很尖的角夾住，不要飛出去 */
    const dot = Math.max(-0.75, a.ux * b.ux + a.uy * b.uy);
    const k = out / (1 + dot);
    return [x + (a.uy + b.uy) * k, y - (a.ux + b.ux) * k];
  });
}

/** 整間揭開或蓋住；蓋住時旁邊已經揭開的房間把共用的牆補回來 */
export function paintRooms(map: MapDoc, rooms: readonly MapRoom[], show: boolean): void {
  if (!surfaceNow() || !rooms.length) return;
  const wall = map.grid.size * WALL;
  const ids = new Set(rooms.map((r) => r.id));
  const near = show
    ? []
    : map.rooms.filter((r) => !ids.has(r.id) && rooms.some((x) => touching(r, x, wall * 3)));
  const open = near.filter(isRoomShown);
  for (const r of rooms) fillPolygon(growRoom(r.pts, wall), show);
  for (const r of open) fillPolygon(growRoom(r.pts, wall), true);
  /* 補牆時多擴的一點會伸進剛蓋住的房間裡：再把裡面蓋一次 */
  if (open.length) for (const r of rooms) fillPolygon(growRoom(r.pts, -wall), false);
  commitFog();
}

function touching(a: MapRoom, b: MapRoom, gap: number): boolean {
  const p = roomBox(a);
  const q = roomBox(b);
  return (
    p.x - gap <= q.x + q.width &&
    q.x - gap <= p.x + p.width &&
    p.y - gap <= q.y + q.height &&
    q.y - gap <= p.y + p.height
  );
}

/* ---------- 隊伍 ---------- */

/** 隊伍走到這裡（貼齊格子時是格子中心）；設定自動揭開時周圍一起揭開，同一步復原 */
export function moveParty(
  to: XY,
  { reveal = docNow().play.autoReveal, trail = [] as readonly Cell[] } = {},
): void {
  const map = currentMap();
  if (!map) return;
  const { width: w, height: h } = map.image;
  const grid = placeGrid(map.grid);
  const at = viewNow().snap ? snapCenter(grid, to, w, h) : insideImage(to, w, h);
  const ready = surfaceNow()?.map === map.id;
  const same = map.party && map.party.x === at.x && map.party.y === at.y;
  if (!reveal || !ready) {
    if (!same)
      editMap((m) => {
        m.party = at;
      });
    return;
  }
  const cells = [...(docNow().play.trail ? trail : []), grid.cellAt(at)];
  paintCells(map, cells, docNow().play.sight, true);
  if (same) commitFog();
  else
    commitFog((m) => {
      m.party = at;
    });
}

/** 方向鍵走一格（走出圖外時不動） */
export function stepParty(dir: Direction): void {
  const map = currentMap();
  if (!map?.party) return;
  const grid = placeGrid(map.grid);
  const c = grid.center(stepCell(map.grid.kind, grid.cellAt(map.party), dir));
  if (c.x < 0 || c.y < 0 || c.x > map.image.width || c.y > map.image.height) return;
  moveParty(c);
}

/* ---------- 標記 ---------- */

/** 放一個標記並選取；滿了時 null */
export function addMark(at: XY): Mark | null {
  const map = currentMap();
  if (!map || map.marks.length >= MARKS_MAX) return null;
  const mark: Mark = {
    id: newId('k', new Set(map.marks.map((m) => m.id))),
    ...insideImage(at, map.image.width, map.image.height),
    icon: 'pin',
    name: '',
    note: '',
    show: 'name',
  };
  editMap((m) => {
    m.marks.push(mark);
  });
  patchView({ mark: mark.id, tab: 'marks' });
  return mark;
}

export function moveMark(id: string, to: XY): void {
  editMap((m) => {
    const k = m.marks.find((x) => x.id === id);
    if (k) Object.assign(k, insideImage(to, m.image.width, m.image.height));
  });
}

export function editMark(id: string, patch: Partial<Omit<Mark, 'id'>>): void {
  editMap((m) => {
    const k = m.marks.find((x) => x.id === id);
    if (k) Object.assign(k, patch);
  });
}

export function removeMark(id: string): void {
  editMap((m) => {
    m.marks = m.marks.filter((k) => k.id !== id);
  });
  if (viewNow().mark === id) patchView({ mark: '' });
}
