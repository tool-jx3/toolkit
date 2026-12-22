/**
 * 送到玩家視窗的東西（core/mirror 的 BroadcastChannel）：只有「玩家看得到的」。
 *
 * - 地圖切成 512 px 以下的小塊送（塗的時候只送改到的那一小塊），沒揭開的像素在送出之前就已經擦掉（RGBA 全是 0）；
 *   整塊都蓋著的只說「這裡是空的」。原圖、遮罩、地圖的名字與檔名都不送。
 * - 標記：還沒揭開的、只有 GM 看得到的完全不送；備註不送；「只有圖示」的不送名字。
 * - 黑畫面的時候只送「現在是黑的」。
 */
import type { Rect } from '@/core/image';
import type { Area } from './fog';
import type { Doc, GridSettings, MapDoc, MarkIcon, XY } from './model';

/** 給玩家的圖最多這麼大（長邊、像素數；GM 的畫面也用同一張） */
export const WORK_SIDE = 4096;
export const WORK_PIXELS = 12_000_000;
export const TILE = 512;

/** 原圖 → 工作用的圖的大小 */
export function workSizeOf(w: number, h: number): { width: number; height: number } {
  const k = Math.min(1, WORK_SIDE / Math.max(w, h), Math.sqrt(WORK_PIXELS / (w * h)));
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

export interface Tiles {
  cols: number;
  rows: number;
  width: number;
  height: number;
}

export const tilesFor = (width: number, height: number): Tiles => ({
  cols: Math.ceil(width / TILE),
  rows: Math.ceil(height / TILE),
  width,
  height,
});

/** 遮罩上改到的範圍 → 工作用的圖上的範圍（往外多 1 格遮罩：放大時的內插會用到） */
export function workArea(t: Tiles, a: Area, maskW: number, maskH: number): Area {
  const kx = t.width / maskW;
  const ky = t.height / maskH;
  return {
    x0: Math.max(0, Math.floor((a.x0 - 1) * kx)),
    y0: Math.max(0, Math.floor((a.y0 - 1) * ky)),
    x1: Math.min(t.width, Math.ceil((a.x1 + 1) * kx)),
    y1: Math.min(t.height, Math.ceil((a.y1 + 1) * ky)),
  };
}

/** 把一個範圍分到各個小塊：[第幾塊, 那一塊裡的部分] */
export function splitArea(t: Tiles, a: Area): [number, Area][] {
  const out: [number, Area][] = [];
  for (let r = Math.floor(a.y0 / TILE); r * TILE < a.y1; r++)
    for (let c = Math.floor(a.x0 / TILE); c * TILE < a.x1; c++) {
      const part = {
        x0: Math.max(a.x0, c * TILE),
        y0: Math.max(a.y0, r * TILE),
        x1: Math.min(a.x1, (c + 1) * TILE, t.width),
        y1: Math.min(a.y1, (r + 1) * TILE, t.height),
      };
      if (part.x1 > part.x0 && part.y1 > part.y0) out.push([r * t.cols + c, part]);
    }
  return out;
}

/* ---------- 訊息 ---------- */

export type PlayerView = 'all' | 'follow' | 'frame' | 'free';
export const PLAYER_VIEWS: readonly PlayerView[] = ['all', 'follow', 'frame', 'free'];

export interface PlayerMark extends XY {
  icon: MarkIcon;
  name: string;
}

/** 小塊以外的東西（座標是原圖的 px） */
export interface PlayerState {
  black: boolean;
  fogColor: string;
  fade: number;
  /** 1 格幾 px（標記的大小照它） */
  cell: number;
  grid: (GridSettings & { color: string }) | null;
  marks: PlayerMark[];
  party: XY | null;
  /** 'free'：玩家視窗自己移動；'all'：整張；{ rect }：停在這個範圍 */
  camera: 'all' | 'free' | Rect;
}

/** 拼圖的一小塊（座標是工作用的圖的 px）：蓋掉那個範圍原本的樣子 */
export interface Patch {
  x: number;
  y: number;
  w: number;
  h: number;
  /** RGBA（列優先，w × h × 4 位元組；沒揭開的像素全是 0）；null＝整塊都蓋著 */
  rgba: ArrayBuffer | null;
}

export type PlayerMessage =
  /** 新的地圖（或玩家視窗剛打開）：接著會收到每一塊 */
  | {
      v: 1;
      kind: 'scene';
      /** 這一次的編號：之後的訊息都帶著；對不上的不要用 */
      epoch: string;
      /** 同一張地圖（GM 重新整理之後）時一樣：留著原本的畫面等新的蓋上去，不會閃黑 */
      map: string;
      /** 原圖的大小（座標系）與小塊拼起來的大小 */
      size: { width: number; height: number };
      sheet: { width: number; height: number };
      state: PlayerState;
    }
  | { v: 1; kind: 'patches'; epoch: string; list: Patch[] }
  | { v: 1; kind: 'state'; epoch: string; state: PlayerState }
  /** 還沒有地圖、或黑畫面中不能說是哪一張 */
  | { v: 1; kind: 'black'; fogColor: string };

export function isPlayerMessage(v: unknown): v is PlayerMessage {
  if (!v || typeof v !== 'object') return false;
  const m = v as { v?: unknown; kind?: unknown };
  return m.v === 1 && ['scene', 'patches', 'state', 'black'].includes(m.kind as string);
}

export interface LiveView {
  black: boolean;
  view: PlayerView;
  /** GM 的畫面看得到的範圍（view 是 'follow' 時用） */
  gmRect: Rect | null;
}

const px = (v: number) => Math.round(v * 100) / 100;

/** 玩家視窗要停在哪裡 */
export function cameraOf(map: MapDoc, live: LiveView): PlayerState['camera'] {
  if (live.view === 'free') return 'free';
  const r = live.view === 'follow' ? live.gmRect : live.view === 'frame' ? map.frame : null;
  return r ? { x: px(r.x), y: px(r.y), width: px(r.width), height: px(r.height) } : 'all';
}

/** GM 的作業 → 玩家看得到的（`shown`：圖上的這一點揭開了沒有） */
export function playerState(
  doc: Doc,
  map: MapDoc,
  live: LiveView,
  shown: (p: XY) => boolean,
): PlayerState {
  const { play } = doc;
  const base = { fogColor: play.fogColor, fade: play.fade, cell: map.grid.size };
  if (live.black)
    return { ...base, black: true, grid: null, marks: [], party: null, camera: 'all' };
  return {
    ...base,
    black: false,
    grid: play.showGrid ? { ...map.grid, color: play.gridColor } : null,
    marks: map.marks
      .filter((m) => m.show !== 'gm' && shown(m))
      .map((m) => ({ x: m.x, y: m.y, icon: m.icon, name: m.show === 'name' ? m.name : '' })),
    party: play.showParty && map.party ? { x: map.party.x, y: map.party.y } : null,
    camera: cameraOf(map, live),
  };
}
