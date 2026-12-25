/**
 * core/sessions：跑團紀錄的資料模型（G6 的跑團紀錄簿 session-log 與團報產生器 session-report 共用）。
 *
 * - model：一團的欄位（`SessionRow`）、系統／狀態／生還的正規值（日文）與繁中顯示名稱、匯入別名、身分分組、
 *   人名拆分與正規化、自己的名字、同團玩家、時間、劇本計數鍵
 * - dates：日期清單整理、主要日期（最晚一天）、彈性日期解讀、本地日期
 * - report：紀錄簿 → 團報產生器的交接資料（localStorage 固定鍵名，格式沿用舊版）
 * - log：團期行事曆 → 紀錄簿的交接資料（localStorage 固定鍵名，格式沿用原作的卓準備カレンダー）
 *
 * - book：「帶入一團」：兩邊的團整理成同一種樣子，給別的工具填欄位（`ui/SessionPickButton`）
 *
 * 規格：docs/refactor/specs/session-log.md 第 3.1～3.6、3.9 節。
 */

export * from './book';
export * from './dates';
export * from './log';
export * from './model';
export * from './report';
