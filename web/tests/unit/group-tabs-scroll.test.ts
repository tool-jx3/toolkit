/**
 * 群組分頁開頁時捲到哪裡（`tabScrollTarget`，2026-12-13 介面質感第二批）：
 * 左端對齊到一個完整的分頁——淡出範圍（24 px）裡只剩分頁之間的空白，不露出前一個分頁的半個字；
 * 目前的分頁整個看得到；捲不到時在尾端補空白。
 */
import { describe, expect, it } from 'vitest';
import { type TabBox, tabScrollTarget } from '@/ui/GroupTabs';

/** 分頁：內距 10 px、間距 4 px（GroupTabs 的 px-2.5、gap-1） */
function row(widths: number[]): TabBox[] {
  const out: TabBox[] = [];
  let x = 0;
  for (const w of widths) {
    out.push({ left: x, width: w, padLeft: 10, padRight: 10 });
    x += w + 4;
  }
  return out;
}

const FADE = 24;

/** 捲到 scroll 時，每個分頁的字（外框扣掉內距）在可見範圍裡的位置 */
function textBoxes(tabs: TabBox[], scroll: number) {
  return tabs.map((t) => ({
    from: t.left + t.padLeft - scroll,
    to: t.left + t.width - t.padRight - scroll,
  }));
}

/** 左端淡出範圍 [0, FADE) 裡沒有任何字（字整個在左端外面，或從淡出範圍的右邊開始） */
function leftEdgeClean(tabs: TabBox[], scroll: number) {
  if (scroll === 0) return true;
  return textBoxes(tabs, scroll).every((b) => b.to <= 0.5 || b.from >= FADE - 0.5);
}

describe('tabScrollTarget', () => {
  const tabs = row([120, 150, 90, 160, 110, 130, 100]);
  const content = tabs[6].left + tabs[6].width;

  it('放得下：不捲', () => {
    expect(tabScrollTarget(tabs, 6, content + 10, FADE)).toEqual({ scroll: 0, tail: 0 });
  });

  it('目前的分頁不捲就看得到：不捲（右端的淡出範圍也算進去）', () => {
    expect(tabScrollTarget(tabs, 1, 400, FADE)).toEqual({ scroll: 0, tail: 0 });
    /* 第 3 個（90 寬）的字的右端在 120+4+150+4+90-10＝358，加上右端淡出 24＝382：可見寬度 380 時要捲 */
    expect(tabScrollTarget(tabs, 2, 382, FADE).scroll).toBe(0);
    expect(tabScrollTarget(tabs, 2, 380, FADE).scroll).toBeGreaterThan(0);
  });

  it('最後一個：左端對齊到完整的分頁，目前的分頁整個看得到，尾端補空白', () => {
    for (const view of [250, 300, 366, 381, 420, 607]) {
      const { scroll, tail } = tabScrollTarget(tabs, 6, view, FADE);
      expect(leftEdgeClean(tabs, scroll), `view ${view}`).toBe(true);
      const cur = textBoxes(tabs, scroll)[6];
      expect(cur.from).toBeGreaterThanOrEqual(0);
      expect(cur.to).toBeLessThanOrEqual(view);
      /* 捲得到：內容加上尾端的空白 ≥ 捲動位置＋可見寬度 */
      expect(content + tail).toBeGreaterThanOrEqual(scroll + view);
      /* 只補需要的空白 */
      expect(content + tail - (scroll + view)).toBeLessThan(1);
    }
  });

  it('中間的分頁：只捲到剛好看得到（取最小的對齊位置），右端照樣淡出', () => {
    const view = 300;
    const { scroll, tail } = tabScrollTarget(tabs, 3, view, FADE);
    expect(leftEdgeClean(tabs, scroll)).toBe(true);
    const cur = textBoxes(tabs, scroll)[3];
    /* 後面還有分頁：字的右端留在右端淡出範圍的左邊 */
    expect(cur.to + FADE).toBeLessThanOrEqual(view);
    expect(tail).toBe(0);
    /* 再往左一個對齊位置就放不下 */
    const earlier = tabs.slice(1, 3).map((t) => t.left + t.padLeft - FADE);
    for (const e of earlier.filter((e) => e < scroll)) {
      expect(textBoxes(tabs, e)[3].to + FADE).toBeGreaterThan(view);
    }
  });

  it('目前的分頁比可見寬度還寬：字從淡出範圍的右邊開始', () => {
    const wide = row([100, 500, 100]);
    const { scroll } = tabScrollTarget(wide, 1, 200, FADE);
    expect(textBoxes(wide, scroll)[1].from).toBe(FADE);
  });

  it('找不到目前的分頁、清單是空的：不捲', () => {
    expect(tabScrollTarget([], 0, 300, FADE)).toEqual({ scroll: 0, tail: 0 });
    expect(tabScrollTarget(tabs, -1, 300, FADE)).toEqual({ scroll: 0, tail: 0 });
  });
});
