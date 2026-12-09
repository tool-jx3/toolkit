/**
 * 換行字元（規格 3.2）：CCFOLIA 的骰子 BCDice 用 Ruby 的 `/\R/` 切行，CRLF、CR、LF、VT、FF、NEL（U+0085）、
 * LS（U+2028）、PS（U+2029）都算換行。結果裡的這些字元一律當成換行（指令裡寫成 `\n` 兩個字）；
 * 表名、按鈕上的字、副標只有一行，換成空白。
 */

/** 一個換行（CRLF 算一個） */
export const LINE_BREAK = /\r\n|[\n\v\f\r\u0085\u2028\u2029]/g;
/** 連續的換行 */
const LINE_BREAKS = /(?:\r\n|[\n\v\f\r\u0085\u2028\u2029])+/g;

/** 各種換行統一成 LF */
export const normalizeLineBreaks = (s: string): string => String(s ?? '').replace(LINE_BREAK, '\n');

/** 一行的欄位：連續的換行換成一個空白 */
export const oneLine = (s: string): string => String(s ?? '').replace(LINE_BREAKS, ' ');
