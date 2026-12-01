/**
 * 一個樓層的平面：每一格的地板，加上格線上的記號（牆、門、窗）。
 * 判斷牆的規則參考 eugea-map-maker 的地圖模型（MIT）：有地板與沒地板的格子之間一定是牆（記號是門、窗時改成門、窗）；
 * 兩格都有地板時，要有記號才有牆、門或窗。readStorey 再把它轉成地圖編輯器用的牆段與門窗。
 */
import {
  FLOOR_SEQUENCE,
  type FloorId,
  type Opening,
  type PlanLevel,
  type PlanProp,
  type WallRun,
} from './types';

/** 格線上的記號 */
export const MARK = { none: 0, wall: 1, door: 2, window: 3 } as const;
export type Mark = (typeof MARK)[keyof typeof MARK];

/** 格線：'h' 是格子 (x, y) 上緣那一條、'v' 是左緣那一條 */
export type Line = 'h' | 'v';

const lineKey = (line: Line, x: number, y: number) => `${line}${x},${y}`;

export class StoreyGrid {
  private readonly ground: Uint8Array;
  private readonly marks = new Map<string, Mark>();
  /** 這個樓層放好的擺設 */
  readonly items: PlanProp[] = [];

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.ground = new Uint8Array(width * height);
  }

  private holds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  pave(x: number, y: number, floor: FloorId): void {
    if (this.holds(x, y)) this.ground[y * this.width + x] = FLOOR_SEQUENCE.indexOf(floor) + 1;
  }

  floorOf(x: number, y: number): FloorId | null {
    if (!this.holds(x, y)) return null;
    const code = this.ground[y * this.width + x] as number;
    return code ? (FLOOR_SEQUENCE[code - 1] ?? null) : null;
  }

  mark(line: Line, x: number, y: number, m: Mark): void {
    if (m === MARK.none) this.marks.delete(lineKey(line, x, y));
    else this.marks.set(lineKey(line, x, y), m);
  }

  markOf(line: Line, x: number, y: number): Mark {
    return this.marks.get(lineKey(line, x, y)) ?? MARK.none;
  }
}

/** 一條格線實際是什麼：兩側有沒有地板、線上的記號 */
export function boundaryOf(
  sideA: boolean,
  sideB: boolean,
  m: Mark,
): 'wall' | 'door' | 'window' | null {
  if (!sideA && !sideB) return null;
  if (m === MARK.door) return 'door';
  if (m === MARK.window) return 'window';
  if (sideA !== sideB || m === MARK.wall) return 'wall';
  return null;
}

/** 同一條線上相鄰的單位牆合成一段：座標是「固定的那一軸」與「沿線的起點」 */
function joinRuns(units: Map<number, number[]>, horizontal: boolean): WallRun[] {
  const runs: WallRun[] = [];
  for (const [fixed, starts] of units) {
    starts.sort((p, q) => p - q);
    let from = starts[0] as number;
    let to = from + 1;
    const emitRun = () =>
      runs.push(
        horizontal
          ? { x1: from, y1: fixed, x2: to, y2: fixed }
          : { x1: fixed, y1: from, x2: fixed, y2: to },
      );
    for (const s of starts.slice(1)) {
      if (s === to) to = s + 1;
      else {
        emitRun();
        from = s;
        to = s + 1;
      }
    }
    emitRun();
  }
  return runs;
}

/**
 * 讀出範圍 [left, left＋w) × [top, top＋h) 的樓層：依地板分組的格子、牆段、門窗，以及這個樓層的擺設。
 */
export function readStorey(
  grid: StoreyGrid,
  area: { left: number; top: number; w: number; h: number },
  items: readonly PlanProp[],
): PlanLevel {
  const { left, top, w, h } = area;
  const byFloor = new Map<FloorId, { col: number; row: number }[]>();
  const across = new Map<number, number[]>();
  const down = new Map<number, number[]>();
  const openings: Opening[] = [];
  const paved = (x: number, y: number) => grid.floorOf(x, y) !== null;
  const note = (map: Map<number, number[]>, fixed: number, at: number) => {
    const list = map.get(fixed);
    if (list) list.push(at);
    else map.set(fixed, [at]);
  };
  for (let row = top; row <= top + h; row++)
    for (let col = left; col <= left + w; col++) {
      if (row < top + h && col < left + w) {
        const f = grid.floorOf(col, row);
        if (f) {
          const cells = byFloor.get(f) ?? [];
          cells.push({ col, row });
          byFloor.set(f, cells);
        }
      }
      if (col < left + w) {
        const kind = boundaryOf(paved(col, row - 1), paved(col, row), grid.markOf('h', col, row));
        if (kind === 'wall') note(across, row, col);
        else if (kind) openings.push({ kind, x: col + 0.5, y: row, horizontal: true });
      }
      if (row < top + h) {
        const kind = boundaryOf(paved(col - 1, row), paved(col, row), grid.markOf('v', col, row));
        if (kind === 'wall') note(down, col, row);
        else if (kind) openings.push({ kind, x: col, y: row + 0.5, horizontal: false });
      }
    }
  return {
    floors: [...byFloor].map(([floor, cells]) => ({ floor, cells })),
    walls: [...joinRuns(across, true), ...joinRuns(down, false)],
    openings,
    props: [...items],
  };
}
