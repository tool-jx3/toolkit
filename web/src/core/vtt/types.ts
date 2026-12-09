/**
 * VTT 用的地圖資料（牆、門、窗、光源）的型別。座標的單位由呼叫端決定（地圖編輯器是世界座標 px，
 * `.dd2vtt` 匯出時換成圖片的 px 再換成格）。
 */

export interface Vec {
  x: number;
  y: number;
}

/** 擋東西的線：牆（擋視線與移動）、門（關著時擋、開著時不擋視線）、窗（不擋視線、擋移動） */
export type BarrierKind = 'wall' | 'door' | 'window';

export const BARRIER_KINDS: readonly BarrierKind[] = ['wall', 'door', 'window'];

/** 一段牆（或門、窗）：兩個端點 */
export interface Barrier {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: BarrierKind;
  /** 門開著（只有門才有意義） */
  open?: boolean;
}

/** 光源：位置、照亮的半徑（格）、顏色 `#rrggbb` */
export interface Lamp {
  x: number;
  y: number;
  /** 半徑（格） */
  range: number;
  color: string;
}

/** 世界座標的矩形 */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 座標取到小數 2 位（存檔、比對用） */
export const toCenti = (v: number): number => Math.round(v * 100) / 100;

export const segLength = (b: Barrier): number => Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
