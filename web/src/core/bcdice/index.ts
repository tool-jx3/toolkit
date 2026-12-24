/** BCDice 擲骰：336 個規則系統，在 Worker 裡跑，系統檔用到才下載。用法見 docs/refactor/reference/core-board.md */
export { askDice, type Guide, openSystem, useGuides } from './client';
export type { Outcome, Roll, Trial } from './engine';
export {
  COMMON,
  findSystems,
  isSystem,
  LOCALE_LABEL,
  QUICK,
  type Quick,
  SYSTEMS,
  type System,
  systemOf,
  toChinese,
} from './systems';
