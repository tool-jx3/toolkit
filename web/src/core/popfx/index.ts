/**
 * core/popfx：動畫風的平塗特效（2026-12-23，動畫風特效 anime-fx；可以疊到別的工具的畫面上）。
 * 12 種動作 × 31 種圖案或自己打的字；`popMarks` 是純計算，`drawPopFx` 疊到畫布上。
 */
export {
  AIMED,
  defaultPopFx,
  LOOPS,
  type Mark,
  POP_KINDS,
  POP_LABEL,
  POP_SECONDS,
  type PopFx,
  type PopKind,
  popMarks,
  WIDE,
} from './motions';
export { defaultPopLook, drawPopFx, type PopLook, paintMarks, paintPopFx } from './paint';
export { outline, POP_SHAPES, type PopShape, popShapeName, popShapePath } from './shapes';
