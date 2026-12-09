/**
 * 切法（規格 3.2）、依檔案大小多切的下一個格子（3.3）、盤面的座標（3.4）。純函式。
 */
import { MAX_TILES } from './model';

/** 切法的輸入：縮放後的圖、格子的單位、補邊、每塊的上限（px） */
export interface GridInput {
  width: number;
  height: number;
  /** 格子的單位（對齊整格時＝1 格的 px，否則 1） */
  unit: number;
  pad: boolean;
  maxWidth: number;
  maxHeight: number;
}

/** 一個軸的切法 */
export interface AxisPlan {
  /** 單位數（⌈長度 ÷ 單位⌉） */
  units: number;
  /** 整張圖在這個軸的長度（補邊後） */
  total: number;
  /** 每塊幾個單位 */
  per: number;
  /** 塊數 */
  count: number;
}

export interface Grid {
  x: AxisPlan;
  y: AxisPlan;
}

export interface TileRect {
  /** 從 0 起算的編號（列優先） */
  index: number;
  row: number;
  col: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 一個軸：長度 len、單位 u、要 n 塊 → 實際的切法（均分，最後一塊可能比較短） */
export function axisPlan(len: number, unit: number, pad: boolean, n: number): AxisPlan {
  const units = Math.max(1, Math.ceil(len / unit));
  const total = pad ? units * unit : len;
  const want = Math.min(units, Math.max(1, Math.floor(n)));
  const per = Math.ceil(units / want);
  return { units, total, per, count: Math.ceil(units / per) };
}

/** 每塊最多幾個單位（0＝單位比上限還大，切不了） */
export const maxUnits = (max: number, unit: number): number => Math.floor(max / unit);

/** 切法能不能做（單位不大於上限） */
export const gridPossible = (g: GridInput): boolean =>
  maxUnits(g.maxWidth, g.unit) >= 1 && maxUnits(g.maxHeight, g.unit) >= 1;

/** 依尺寸的切法（3.2 的 c₀、r₀） */
export function initialGrid(g: GridInput): Grid {
  const ux = Math.max(1, Math.ceil(g.width / g.unit));
  const uy = Math.max(1, Math.ceil(g.height / g.unit));
  const c0 = Math.ceil(ux / Math.max(1, maxUnits(g.maxWidth, g.unit)));
  const r0 = Math.ceil(uy / Math.max(1, maxUnits(g.maxHeight, g.unit)));
  return {
    x: axisPlan(g.width, g.unit, g.pad, c0),
    y: axisPlan(g.height, g.unit, g.pad, r0),
  };
}

export const tileCount = (grid: Grid): number => grid.x.count * grid.y.count;

/** 一個軸的第 i 塊：起點與長度 */
export function axisSpan(a: AxisPlan, unit: number, i: number): { start: number; size: number } {
  const start = i * a.per * unit;
  return { start, size: Math.min(a.per * unit, a.total - start) };
}

/** 每一塊的範圍（補邊後的座標；列優先） */
export function gridTiles(grid: Grid, unit: number): TileRect[] {
  const out: TileRect[] = [];
  for (let r = 0; r < grid.y.count; r++) {
    const ys = axisSpan(grid.y, unit, r);
    for (let c = 0; c < grid.x.count; c++) {
      const xs = axisSpan(grid.x, unit, c);
      out.push({
        index: out.length,
        row: r,
        col: c,
        x: xs.start,
        y: ys.start,
        w: xs.size,
        h: ys.size,
      });
    }
  }
  return out;
}

/** 最大的一塊（第一塊）的寬高 */
export const maxTileSize = (grid: Grid, unit: number): { w: number; h: number } => ({
  w: Math.min(grid.x.per * unit, grid.x.total),
  h: Math.min(grid.y.per * unit, grid.y.total),
});

/* ---------- 依檔案大小多切（3.3） ---------- */

/** 每一輪留一點餘裕（實際大小不會剛好照比例） */
export const DENSITY_MARGIN = 0.92;
export const MAX_PASSES = 12;

export interface TileSize {
  /** 塊的像素數（寬 × 高） */
  pixels: number;
  /** 實際（或提早停下時估計）的位元組 */
  bytes: number;
}

/**
 * 有塊超過上限時的下一個格子：最密的塊的「位元組 ÷ 像素」算出目標面積，找最大塊不超過目標面積、塊數最少的格子
 * （同樣塊數時長寬比最接近上限的長寬比）；塊數一定比目前多。找不到（超過 maxTiles）時 null。
 */
export function nextGrid(
  g: GridInput,
  current: Grid,
  sizes: readonly TileSize[],
  limit: number,
  maxTiles = MAX_TILES,
): Grid | null {
  let density = 0;
  for (const s of sizes) if (s.pixels > 0) density = Math.max(density, s.bytes / s.pixels);
  const target = density > 0 ? (DENSITY_MARGIN * limit) / density : Number.POSITIVE_INFINITY;
  const start = initialGrid(g);
  const now = tileCount(current);
  const wantAspect = g.maxWidth / g.maxHeight;
  /** 放得下的：塊數最少、再來長寬比接近上限的 */
  let fit: { grid: Grid; count: number; skew: number } | null = null;
  /** 都放不下時：最大的塊最小的（塊數少的優先） */
  let small: { grid: Grid; count: number; area: number } | null = null;
  const ux = start.x.units;
  const uy = start.y.units;
  for (let c = start.x.count; c <= ux && c * start.y.count <= maxTiles; c++) {
    const ax = axisPlan(g.width, g.unit, g.pad, c);
    if (ax.count !== c) continue; // 同一種切法只看一次
    for (let r = start.y.count; r <= uy; r++) {
      const ay = axisPlan(g.height, g.unit, g.pad, r);
      if (ay.count !== r) continue;
      const count = ax.count * ay.count;
      if (count > maxTiles) break;
      if (count <= now) continue;
      const grid = { x: ax, y: ay };
      const t = maxTileSize(grid, g.unit);
      const area = t.w * t.h;
      if (area <= target) {
        const skew = Math.abs(Math.log(t.w / t.h / wantAspect));
        if (!fit || count < fit.count || (count === fit.count && skew < fit.skew))
          fit = { grid, count, skew };
        /* 這個 c 底下 r 再大只會更多塊：已經放得下就不用再看 */
        break;
      }
      if (!small || area < small.area || (area === small.area && count < small.count))
        small = { grid, count, area };
    }
  }
  /* 都放不下時用最細的（下一輪實際編過再看）；連塊數比目前多的都沒有（到了 maxTiles）時 null */
  return fit?.grid ?? small?.grid ?? null;
}

/* ---------- 盤面的座標（3.4） ---------- */

/** 不小於 v 的最小偶數 */
export const ceilEven = (v: number): number => 2 * Math.ceil(v / 2 - 1e-9);

/** 整張圖的左上角（格）：盤面中央或自訂 */
export function originCells(
  totalCells: { w: number; h: number },
  origin: { mode: 'center' | 'custom'; x: number; y: number },
): { x: number; y: number } {
  if (origin.mode === 'custom') return { x: origin.x, y: origin.y };
  return { x: -ceilEven(totalCells.w) / 2 || 0, y: -ceilEven(totalCells.h) / 2 || 0 };
}

/** 場景的盤面大小：能放下整張圖、以盤面中央為原點的最小偶數格（至少 2） */
export function fieldCells(
  origin: { x: number; y: number },
  totalCells: { w: number; h: number },
): { width: number; height: number } {
  const side = (o: number, len: number) =>
    Math.max(2, 2 * Math.ceil(Math.max(-o, o + len, 1) - 1e-9));
  return { width: side(origin.x, totalCells.w), height: side(origin.y, totalCells.h) };
}

/** 小數最多兩位、去掉多餘的 0（-0 → 0） */
export function cellText(v: number): string {
  const r = Math.round(v * 100) / 100;
  return String(Object.is(r, -0) ? 0 : r);
}

/** 兩位小數取整（座標、大小的數值；和文字一致） */
export const round2 = (v: number): number => {
  const r = Math.round(v * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
};

export interface PlacedTile extends TileRect {
  /** 盤面上的左上角與大小（格；最多兩位小數） */
  cx: number;
  cy: number;
  cw: number;
  ch: number;
}

/** 每一塊在盤面上的位置與大小 */
export function placeTiles(
  tiles: readonly TileRect[],
  cellPx: number,
  origin: { x: number; y: number },
): PlacedTile[] {
  return tiles.map((t) => ({
    ...t,
    cx: round2(origin.x + t.x / cellPx),
    cy: round2(origin.y + t.y / cellPx),
    cw: round2(t.w / cellPx),
    ch: round2(t.h / cellPx),
  }));
}
