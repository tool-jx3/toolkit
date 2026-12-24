/** 復古招牌字：任何字型 → 中心線 → 平頭粗線、筆畫中間挖一條細線。說明見 docs/refactor/reference/core-text.md。 */
export * from './glyph';
export * from './inline';
export { type LetteredLine, type Lettering, loadLettering, PEN_FACES } from './line';
export type { Bitmap, Pt, Stroke } from './skeleton';
