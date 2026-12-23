/**
 * 動畫作畫風的特效（爆炸、火焰、水花、閃電、斬擊……）與場面轉換，用 WebGL2 算出來，沒有圖片素材。
 * 改寫自 koukaniFX（852wa，Apache-2.0；https://github.com/852wa/koukaniFX）。
 * 用法：paintCels(ctx, [{ recipe: preset('boom'), start: 0, x: 0, y: 0, scale: 1, laps: 1 }], 第幾格, 寬, 高)
 */

export { FLAME_BURN, FLAME_FROM } from './flame';
export * from './kinds';
export {
  END_IDS,
  ENDS,
  type EndId,
  FORM_IDS,
  FORMS,
  type FormId,
  MOVE_IDS,
  MOVES,
  type Motion,
  type MoveId,
} from './motion';
export {
  type Cel,
  celFrames,
  celPainter,
  celsKey,
  loops,
  MAX_TOTAL,
  paintCels,
  totalFrames,
} from './paint';
export { DUOS, PALETTE_IDS, PALETTES, type PaletteId, TONE_NAMES } from './palettes';
export * from './recipe';
export { sakugaRenderer } from './renderer';
export { ECHOES, echo, STAGINGS, type StagingOptions, stage } from './staging';
export { LOOK_KEYS, type Look, SIGNED } from './types';
export { HOLDS, WAYS, type WipePath } from './wipe';
