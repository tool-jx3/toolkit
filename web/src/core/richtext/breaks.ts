/**
 * 換行的規則（'word'：英數字詞不拆開、句讀不放行首、左括號不放行尾、空白掛在行尾）。
 * 橫書的 `layoutRich` 與直書的 `layoutVertical`（2026-12-07）共用；2026-12-07 從 index.ts 搬出來，規則與結果不變。
 */

/** 不放在行首的字（句讀、右括號）：遇到時連同前一個字一起換到下一行 */
export const NO_LINE_START = new Set([...'.,!?…:;)]〉》」』】、。，！？：；）．']);

/** 不放在行尾的字（左括號、左引號；'word' 規則用）：後面不換行 */
export const NO_LINE_END = new Set([...'([（【〈《「『“‘']);

/** 英數字詞的字（拉丁、希臘、西里爾字母、數字，以及字詞裡的撇號、連字號） */
export const WORD_CHAR = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Nd}'’\-_]/u;

/** 換行時當作空白的字（半形空白、Tab、不換行空白） */
export const isBreakSpace = (ch: string): boolean => ch === ' ' || ch === '\t' || ch === ' ';

/** 排版的一個單位（一個字；直書的縱中橫是好幾個字一個單位） */
export interface BreakItem {
  ch: string;
}

/** 'word' 規則下，第 i 個單位前面可不可以換行 */
function canBreakBefore(items: readonly BreakItem[], i: number): boolean {
  if (i <= 0 || i >= items.length) return false;
  const cur = items[i].ch;
  const prev = items[i - 1].ch;
  if (isBreakSpace(cur)) return false;
  if (NO_LINE_START.has(cur) || NO_LINE_END.has(prev)) return false;
  if (isBreakSpace(prev)) return true;
  return !(WORD_CHAR.test(prev) && WORD_CHAR.test(cur));
}

/**
 * 一段（'word' 規則）的換行位置：回傳每一行第一個單位的索引（第一行是 0）。
 * fits(from, to, rowIndex) 回答 items[from..to) 放不放得下一行（含縮排）。
 */
export function wordBreaks(
  items: readonly BreakItem[],
  fits: (from: number, to: number, row: number) => boolean,
): number[] {
  const starts = [0];
  let from = 0;
  for (let i = 0; i < items.length; i++) {
    if (i === from) continue;
    if (isBreakSpace(items[i].ch)) continue;
    if (fits(from, i + 1, starts.length - 1)) continue;
    /* 放不下：往前找最後一個可以換行的地方（這一行至少留一個字） */
    let cut = -1;
    for (let j = i; j > from; j--) {
      if (canBreakBefore(items, j)) {
        cut = j;
        break;
      }
    }
    if (cut < 0) {
      /* 一個字詞比整行還寬：逐字切（不把句讀放在行首時，帶前一個字下去） */
      cut = i;
      while (cut > from + 1 && NO_LINE_START.has(items[cut].ch)) cut--;
    }
    starts.push(cut);
    from = cut;
    /* 從新的一行重新檢查 cut..i */
    i = cut;
  }
  return starts;
}
