/**
 * 建築的格子模型（一個樓層）：每一格的地板，加上格線上的「邊」（牆、門、窗）。
 * 規則照 eugea-map-maker 的 model.ts（MIT）：有地板與沒地板的格子之間自動是外牆（邊是門、窗時改成門、窗）；
 * 兩格都有地板時，邊明確標成牆、門、窗才有。最後轉成地圖編輯器用的牆段與門窗（extractLevel）。
 */
import {
  FLOORS,
  type FloorId,
  type Opening,
  type PlanLevel,
  type PlanProp,
  type WallRun,
} from './types';

export const EDGE = { NONE: 0, WALL: 1, DOOR: 2, WINDOW: 3 } as const;
export type EdgeType = (typeof EDGE)[keyof typeof EDGE];

export class LevelGrid {
  readonly cells: Uint8Array;
  /** 橫的邊：格子 (x, y) 的上緣（y＝0…rows），索引 y × cols ＋ x */
  readonly h: Uint8Array;
  /** 直的邊：格子 (x, y) 的左緣（x＝0…cols），索引 y × (cols＋1) ＋ x */
  readonly v: Uint8Array;
  readonly props: PlanProp[] = [];
  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.cells = new Uint8Array(cols * rows);
    this.h = new Uint8Array((rows + 1) * cols);
    this.v = new Uint8Array(rows * (cols + 1));
  }
  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }
  setFloor(x: number, y: number, f: FloorId): void {
    if (this.inBounds(x, y)) this.cells[y * this.cols + x] = FLOORS.indexOf(f) + 1;
  }
  floorAt(x: number, y: number): FloorId | null {
    if (!this.inBounds(x, y)) return null;
    const v = this.cells[y * this.cols + x];
    return v ? (FLOORS[v - 1] ?? null) : null;
  }
  /** 格子 (x, y) 上緣的邊 */
  setH(x: number, y: number, t: EdgeType): void {
    if (x >= 0 && x < this.cols && y >= 0 && y <= this.rows) this.h[y * this.cols + x] = t;
  }
  /** 格子 (x, y) 左緣的邊 */
  setV(x: number, y: number, t: EdgeType): void {
    if (x >= 0 && x <= this.cols && y >= 0 && y < this.rows) this.v[y * (this.cols + 1) + x] = t;
  }
  getH(x: number, y: number): number {
    return x >= 0 && x < this.cols && y >= 0 && y <= this.rows ? this.h[y * this.cols + x] : 0;
  }
  getV(x: number, y: number): number {
    return x >= 0 && x <= this.cols && y >= 0 && y < this.rows
      ? this.v[y * (this.cols + 1) + x]
      : 0;
  }
}

/** 一條邊實際是什麼（兩側的地板與邊的標記） */
export function edgeKind(a: boolean, b: boolean, t: number): 'wall' | 'door' | 'window' | null {
  if (!a && !b) return null;
  if (a !== b) return t === EDGE.DOOR ? 'door' : t === EDGE.WINDOW ? 'window' : 'wall';
  if (t === EDGE.WALL) return 'wall';
  if (t === EDGE.DOOR) return 'door';
  if (t === EDGE.WINDOW) return 'window';
  return null;
}

/**
 * 取出範圍 [x0, x0＋w) × [y0, y0＋h) 的樓層：地板（依種類）、牆（同一條線上連續的合成一段）、門窗，
 * 加上這個樓層的擺設。
 */
export function extractLevel(
  g: LevelGrid,
  x0: number,
  y0: number,
  w: number,
  h: number,
  props: readonly PlanProp[],
): PlanLevel {
  const floors = new Map<FloorId, { col: number; row: number }[]>();
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) {
      const f = g.floorAt(x, y);
      if (!f) continue;
      let list = floors.get(f);
      if (!list) {
        list = [];
        floors.set(f, list);
      }
      list.push({ col: x, row: y });
    }
  const walls: WallRun[] = [];
  const openings: Opening[] = [];
  const has = (x: number, y: number) => g.floorAt(x, y) !== null;
  /* 橫的邊 */
  for (let y = y0; y <= y0 + h; y++) {
    let start = -1;
    for (let x = x0; x <= x0 + w; x++) {
      const k = x < x0 + w ? edgeKind(has(x, y - 1), has(x, y), g.getH(x, y)) : null;
      if (k === 'wall') {
        if (start < 0) start = x;
        continue;
      }
      if (start >= 0) walls.push({ x1: start, y1: y, x2: x, y2: y });
      start = -1;
      if (k === 'door' || k === 'window')
        openings.push({ kind: k, x: x + 0.5, y, horizontal: true });
    }
  }
  /* 直的邊 */
  for (let x = x0; x <= x0 + w; x++) {
    let start = -1;
    for (let y = y0; y <= y0 + h; y++) {
      const k = y < y0 + h ? edgeKind(has(x - 1, y), has(x, y), g.getV(x, y)) : null;
      if (k === 'wall') {
        if (start < 0) start = y;
        continue;
      }
      if (start >= 0) walls.push({ x1: x, y1: start, x2: x, y2: y });
      start = -1;
      if (k === 'door' || k === 'window')
        openings.push({ kind: k, x, y: y + 0.5, horizontal: false });
    }
  }
  return {
    floors: [...floors].map(([floor, cells]) => ({ floor, cells })),
    walls,
    openings,
    props: [...props],
  };
}
