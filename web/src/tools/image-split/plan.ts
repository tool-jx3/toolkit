/**
 * 從狀態算出這次的切法（純計算，預覽即時用；規格 3.2、3.4、3.5）與結果是否還有效（F33）。
 */
import {
  type Grid,
  type GridInput,
  gridPossible,
  initialGrid,
  originCells,
  tileCount,
} from './grid';
import {
  limitBytes,
  MAX_TILES,
  type ResolvedFormat,
  resolveFormat,
  type Size,
  type SizeProblem,
  type SplitImageRef,
  type SplitState,
  scaledSize,
  sizeProblem,
} from './model';
import { filePrefix } from './text';

export interface Plan {
  image: SplitImageRef;
  /** 縮放後 */
  scaled: Size;
  problem: SizeProblem | null;
  input: GridInput;
  /** 1 格比上限大，切不了（grid、count、totalCells 沒有意義，畫面不顯示） */
  impossible: boolean;
  /** 依尺寸的切法 */
  grid: Grid;
  count: number;
  /** 依尺寸就超過塊數的上限 */
  tooMany: boolean;
  format: ResolvedFormat;
  cellPx: number;
  /** 整張圖（補邊後）的大小（格） */
  totalCells: { w: number; h: number };
  /** 整張圖的左上角（格） */
  origin: { x: number; y: number };
  prefix: string;
  limit: number;
  /** 編碼會用到的設定（和結果的 key 比，不同時結果失效） */
  key: string;
  /** 可以切割 */
  ready: boolean;
}

export function makePlan(state: SplitState, webpOk: boolean): Plan | null {
  const image = state.image;
  if (!image) return null;
  const s = state.settings;
  const scaled = scaledSize(image, s.resize);
  const problem = sizeProblem(scaled, image.animated ? image.frames : 1);
  const unit = s.board.align ? s.board.cellPx : 1;
  const input: GridInput = {
    width: scaled.width,
    height: scaled.height,
    unit,
    pad: s.board.align && s.board.pad,
    maxWidth: s.limit.width,
    maxHeight: s.limit.height,
  };
  const impossible = !gridPossible(input);
  const grid = initialGrid(impossible ? { ...input, unit: 1 } : input);
  const count = tileCount(grid);
  const format = resolveFormat(image, s.output, webpOk);
  const totalCells = { w: grid.x.total / s.board.cellPx, h: grid.y.total / s.board.cellPx };
  const origin = originCells(totalCells, {
    mode: s.board.origin,
    x: s.board.x,
    y: s.board.y,
  });
  const key = JSON.stringify([
    image.id,
    scaled,
    input,
    format.format,
    format.quality,
    format.format === 'jpeg' ? s.output.background : '',
    s.limit.kb,
  ]);
  return {
    image,
    scaled,
    problem,
    input,
    impossible,
    grid,
    count,
    tooMany: !impossible && count > MAX_TILES,
    format,
    cellPx: s.board.cellPx,
    totalCells,
    origin,
    prefix: filePrefix(s.output.prefix, image.name),
    limit: limitBytes(s),
    key,
    ready: !problem && !impossible && count <= MAX_TILES,
  };
}
