/**
 * 摩斯橋打亂長點順序用的排序（規格 3.12、D26）。
 *
 * 原作寫 `長點.slice().sort(() => 亂數 − 0.5)`：比較函式回傳隨機值，排出來的順序（和比較函式被呼叫幾次、吃掉幾個亂數）
 * 全看瀏覽器怎麼排。Chromium 153 起，同一頁裡的排序在 V8 的最佳化編譯器接手前後呼叫比較函式的次數不同，
 * 同一個種子重算就可能得到不同的橋（原作也一樣）。所以本站不用瀏覽器的排序，改用這裡固定的排法；
 * 比較函式被呼叫的順序與次數照 Chromium 沒有最佳化時對短陣列的排法，結果等於原作在 Chromium 141 裡的結果：
 *
 * 從第 2 個開始，一個一個在前面已經排好的部分裡用二分法找位置——和範圍正中間（偶數個時取中間偏右的那個）比，
 * 回傳 < 0 就往左半找、否則往右半找，找到後插進去。比較函式的第一個參數是正在插的那一個，第二個是已經排好的那一個；
 * 回傳值不是數字（NaN）時當成 0。
 *
 * 前提：陣列短於 16 個（2026-12-06 在 Chromium 153、158 不最佳化時，長度 1～15 各 300 組隨機的比較結果，順序與呼叫次數全部相同；
 * 16 個以上 Chromium 換別的排法）。摩斯一個字母的長點最多 6 個，所以一定成立；更長時這裡照樣用二分插入，
 * 結果一樣固定，只是不保證和原作相同。
 */
export function bridgeOrder<T>(
  items: readonly T[],
  compare: (current: T, placed: T) => number,
): T[] {
  const list = items.slice();
  for (let next = 1; next < list.length; next++) {
    const item = list[next];
    let from = 0;
    let to = next;
    while (from < to) {
      const middle = from + ((to - from) >> 1);
      if (Number(compare(item, list[middle])) < 0) to = middle;
      else from = middle + 1;
    }
    list.copyWithin(from + 1, from, next);
    list[from] = item;
  }
  return list;
}
