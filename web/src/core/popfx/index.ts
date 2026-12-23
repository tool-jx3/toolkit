/**
 * core/popfx：動畫風的平塗特效（2026-12-23，動畫風特效 anime-fx；可以疊到別的工具的畫面上）。
 * 十類 86 種動作（圖案、情緒、閃亮、衝擊、狀態、怪異、轉場、普普、軟煙、液體）、43 種圖案或自己打的字；`popMarks` 是純計算，`drawPopFx` 疊到畫布上。
 */
export { popMarks } from './motions';
export { defaultPopLook, drawPopFx, type PopLook, paintMarks, paintPopFx } from './paint';
export { outline, POP_SHAPES, type PopShape, popShapeName, popShapePath } from './shapes';
export {
  AIMED,
  defaultPopFx,
  LOOPS,
  MARKED,
  type Mark,
  POP_GROUPS,
  POP_KINDS,
  POP_LABEL,
  POP_SECONDS,
  type PopFx,
  type PopGroup,
  type PopKind,
  popGroup,
  popLoops,
  WIDE,
} from './sheet';
