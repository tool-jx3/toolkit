/**
 * 從地圖圖片的兩個參考點求格線，算出「重取樣成整數格」的做法。
 *
 * - 兩個參考點是兩個格子的角（格線的交點）；中間隔了橫 spanX、縱 spanY 格。框一格＝兩點是同一格的對角，span 都是 1。
 * - 一格的寬＝兩點的橫向距離 ÷ spanX（高同理）；「正方形」時寬高取同一個值：(橫距＋縱距) ÷ (spanX＋spanY)
 *   （格數多的方向權重大，比單純平均兩個方向準）。
 * - 偏移＝第一條格線離圖片左（上）緣的距離，0 ≤ 偏移 < 一格。
 * - 重取樣：「只留整格」時從第一條格線切到最後一條完整的格線，輸出剛好 欄 × 每格 px；
 *   不切時整張圖照比例縮放，圖的左上角放在第一條格線往左（上）偏移量的位置。
 */
import type { Vec } from './types';

export interface GridFit {
  /** 一格的寬、高（原圖 px） */
  cellW: number;
  cellH: number;
  /** 第一條格線的位置（原圖 px，0 ≤ 值 < 一格） */
  offsetX: number;
  offsetY: number;
}

/** 兩點至少要隔這麼多 px（太近時算不準） */
export const MIN_SPAN_PX = 4;

export function fitFromCorners(
  a: Vec,
  b: Vec,
  spanX: number,
  spanY: number,
  square: boolean,
): GridFit | null {
  const nx = Math.max(1, Math.round(spanX));
  const ny = Math.max(1, Math.round(spanY));
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  if (dx < MIN_SPAN_PX || dy < MIN_SPAN_PX) return null;
  let cw = dx / nx;
  let ch = dy / ny;
  if (square) {
    cw = (dx + dy) / (nx + ny);
    ch = cw;
  }
  const left = Math.min(a.x, b.x);
  const top = Math.min(a.y, b.y);
  return { cellW: cw, cellH: ch, offsetX: mod(left, cw), offsetY: mod(top, ch) };
}

export const mod = (v: number, m: number): number => ((v % m) + m) % m;

export interface ResamplePlan {
  /** 格數（只留整格時是整數；不切時可能有小數） */
  cols: number;
  rows: number;
  /** 原圖裡要用的範圍 */
  src: { x: number; y: number; w: number; h: number };
  /** 輸出的大小（px） */
  out: { w: number; h: number };
  /** 輸出的圖的左上角，以「格」為單位，相對於第一條格線（不切時是負的偏移） */
  place: { x: number; y: number };
  /** 每格 px */
  cellPx: number;
}

/**
 * @param cellPx 輸出的每格 px（整數，16～512）
 * @param wholeCells 只留整格（切掉頭尾不完整的格）
 */
export function resamplePlan(
  fit: GridFit,
  width: number,
  height: number,
  cellPx: number,
  wholeCells: boolean,
): ResamplePlan {
  const p = Math.min(512, Math.max(16, Math.round(cellPx)));
  const { cellW: cw, cellH: ch, offsetX: ox, offsetY: oy } = fit;
  if (wholeCells) {
    const cols = Math.max(1, Math.floor((width - ox) / cw + 1e-6));
    const rows = Math.max(1, Math.floor((height - oy) / ch + 1e-6));
    return {
      cols,
      rows,
      src: { x: ox, y: oy, w: cols * cw, h: rows * ch },
      out: { w: cols * p, h: rows * p },
      place: { x: 0, y: 0 },
      cellPx: p,
    };
  }
  return {
    cols: width / cw,
    rows: height / ch,
    src: { x: 0, y: 0, w: width, h: height },
    out: {
      w: Math.max(1, Math.round((width / cw) * p)),
      h: Math.max(1, Math.round((height / ch) * p)),
    },
    place: { x: -ox / cw, y: -oy / ch },
    cellPx: p,
  };
}

/** 不重取樣時，照最接近的整數 px 當一格，n 格之後差幾 px（格寬不是整數造成的偏移） */
export function driftAfter(cell: number, cells = 20): number {
  return Math.abs(cell - Math.round(cell)) * cells;
}

/**
 * 依格線放兩個參考點（自動偵測之後、或格線改了之後）：A 在離左上角約 15% 的第一個交點，
 * B 往右下隔幾格（盡量拉開，最多 maxSpan 格，不超出圖的 85%）。
 */
export function cornersForFit(
  fit: GridFit,
  width: number,
  height: number,
  maxSpan = 40,
): { a: Vec; b: Vec; spanX: number; spanY: number } {
  const first = (off: number, cell: number, size: number) =>
    off + Math.max(0, Math.ceil((size * 0.15 - off) / cell)) * cell;
  const ax = first(fit.offsetX, fit.cellW, width);
  const ay = first(fit.offsetY, fit.cellH, height);
  const span = (start: number, cell: number, size: number) =>
    Math.max(1, Math.min(maxSpan, Math.floor((size * 0.85 - start) / cell)));
  const spanX = span(ax, fit.cellW, width);
  const spanY = span(ay, fit.cellH, height);
  return {
    a: { x: ax, y: ay },
    b: { x: ax + spanX * fit.cellW, y: ay + spanY * fit.cellH },
    spanX,
    spanY,
  };
}
