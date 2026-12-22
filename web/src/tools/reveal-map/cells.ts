/**
 * 對齊地圖的格子：共用的 `mapGrid`（core/grid）加上位移（格線的起點），以及「周圍幾格」、方向鍵走一步、量距離。
 * 格子用 { col, row }：方格是欄列，六角格是軸座標（q, r）。
 */
import {
  axialDistance,
  type Cell,
  type MapGrid,
  mapGrid,
  type SquareDistanceMethod,
  squareDistance,
} from '@/core/grid';
import type { Rect } from '@/core/image';
import type { P2 } from './fog';
import { GRID_MAX, GRID_MIN, type GridSettings, type PlaySettings, type XY } from './model';

export type { Cell };

/** 加了位移的格子 */
export interface PlacedGrid {
  base: MapGrid;
  settings: GridSettings;
  cellAt: (p: XY) => Cell;
  center: (c: Cell) => XY;
  corners: (c: Cell) => P2[];
}

export function placeGrid(g: GridSettings): PlacedGrid {
  const base = mapGrid(g.kind, g.size);
  return {
    base,
    settings: g,
    cellAt: (p) => base.cellAt(p.x - g.x, p.y - g.y),
    center: (c) => {
      const p = base.cellCenter(c.col, c.row);
      return { x: p.x + g.x, y: p.y + g.y };
    },
    corners: (c) => base.cellCorners(c.col, c.row).map((p) => [p.x + g.x, p.y + g.y] as const),
  };
}

/** 位移的週期：移動這麼多之後格線和原本完全重疊 */
export function gridPeriod(g: Pick<GridSettings, 'kind' | 'size'>): XY {
  if (g.kind === 'square') return { x: g.size, y: g.size };
  const long = g.size * Math.sqrt(3);
  return g.kind === 'hex-flat' ? { x: long, y: g.size } : { x: g.size, y: long };
}

const mod = (v: number, n: number) => ((v % n) + n) % n;
const round2 = (v: number) => Math.round(v * 100) / 100;

/** 位移收進一個週期裡（格線不變，數字比較小、好讀） */
export function tidyGrid(g: GridSettings): GridSettings {
  const p = gridPeriod(g);
  return { ...g, x: round2(mod(g.x, p.x)), y: round2(mod(g.y, p.y)) };
}

/** 兩格的距離（格）：方格照選的算法，六角格是步數 */
export function cellDistance(
  g: GridSettings,
  a: Cell,
  b: Cell,
  method: SquareDistanceMethod,
): number {
  if (g.kind === 'square') return squareDistance(b.col - a.col, b.row - a.row, method);
  return axialDistance({ q: a.col, r: a.row }, { q: b.col, r: b.row });
}

/** `c` 周圍 n 格以內的格子（含自己）；方格用四捨五入的直線距離（角落是圓的），六角格用步數 */
export function cellsAround(g: GridSettings, c: Cell, n: number): Cell[] {
  const out: Cell[] = [];
  for (let dr = -n; dr <= n; dr++)
    for (let dc = -n; dc <= n; dc++) {
      const b = { col: c.col + dc, row: c.row + dr };
      if (cellDistance(g, c, b, 'round') <= n) out.push(b);
    }
  return out;
}

/** 從 a 到 b 直線經過的格子（含兩端，照順序；拖得快時中間不會漏） */
export function cellsBetween(grid: PlacedGrid, a: Cell, b: Cell): Cell[] {
  const p = grid.center(a);
  const q = grid.center(b);
  const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (grid.settings.size / 2)));
  const seen = new Set<string>();
  const out: Cell[] = [];
  for (let i = 0; i <= steps; i++) {
    const c =
      i === steps
        ? b
        : grid.cellAt({
            x: p.x + ((q.x - p.x) * i) / steps,
            y: p.y + ((q.y - p.y) * i) / steps,
          });
    const key = cellKey(c);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

export const cellKey = (c: Cell): string => `${c.col},${c.row}`;

export type Direction = 'up' | 'down' | 'left' | 'right';

/**
 * 方向鍵走一步。六角格沒有正對的方向時（平頂的左右、尖頂的上下）看欄（列）的奇偶輪流往兩邊偏，
 * 一直按同一個方向會維持在同一條水平（垂直）線附近。
 */
export function stepCell(kind: GridSettings['kind'], c: Cell, dir: Direction): Cell {
  const { col, row } = c;
  if (kind === 'square') {
    if (dir === 'up') return { col, row: row - 1 };
    if (dir === 'down') return { col, row: row + 1 };
    return { col: col + (dir === 'left' ? -1 : 1), row };
  }
  /* 平頂：直的方向正對；尖頂把欄列與方向對調就是同一套 */
  const flat = kind === 'hex-flat';
  const [a, b] = flat ? [col, row] : [row, col];
  const straight = flat ? dir === 'up' || dir === 'down' : dir === 'left' || dir === 'right';
  const back = dir === 'up' || dir === 'left';
  let next: [number, number];
  if (straight) next = [a, b + (back ? -1 : 1)];
  else {
    const odd = mod(a, 2) === 1;
    /* 軸座標：往一邊走時 r 要不要跟著補，看這一步是往上偏還是往下偏 */
    if (back) next = [a - 1, odd ? b : b + 1];
    else next = [a + 1, odd ? b - 1 : b];
  }
  return flat ? { col: next[0], row: next[1] } : { col: next[1], row: next[0] };
}

/** 夾在圖裡的點 */
export const insideImage = (p: XY, w: number, h: number): XY => ({
  x: Math.min(w, Math.max(0, p.x)),
  y: Math.min(h, Math.max(0, p.y)),
});

/** 貼齊格子的中心（中心在圖外時留在原位） */
export function snapCenter(grid: PlacedGrid, p: XY, w: number, h: number): XY {
  const c = grid.center(grid.cellAt(p));
  return c.x < 0 || c.y < 0 || c.x > w || c.y > h ? insideImage(p, w, h) : c;
}

/** 貼齊最近的格線交點（六角格是角） */
export function snapCorner(grid: PlacedGrid, p: XY): XY {
  const { x, y } = grid.settings;
  let best: XY | null = null;
  let d = Number.POSITIVE_INFINITY;
  for (const s of grid.base.snapPoints(p.x - x, p.y - y)) {
    if (s.type !== 'intersection') continue;
    const at = Math.hypot(s.x + x - p.x, s.y + y - p.y);
    if (at < d) {
      d = at;
      best = { x: s.x + x, y: s.y + y };
    }
  }
  return best ?? p;
}

/** 框了 n × n 格的方框 → 格子的大小與起點（方格） */
export function gridFromBox(g: GridSettings, box: Rect, n: number): GridSettings {
  const side = (box.width + box.height) / 2 / Math.max(1, n);
  const size = round2(Math.min(GRID_MAX, Math.max(GRID_MIN, side)));
  return tidyGrid({ ...g, size, x: box.x, y: box.y });
}

const trim = (n: number) => String(Math.round(n * 100) / 100);

/** 量距離的文字：「6 格」；1 格代表別的單位時「6 格（30 呎）」 */
export function distanceText(cells: number, play: Pick<PlaySettings, 'unit' | 'unitName'>): string {
  const name = play.unitName.trim();
  const base = `${trim(cells)} 格`;
  return !name || (name === '格' && play.unit === 1)
    ? base
    : `${base}（${trim(cells * play.unit)} ${name}）`;
}
