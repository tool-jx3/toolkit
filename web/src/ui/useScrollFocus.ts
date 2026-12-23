/**
 * 可以捲動、裡面又沒有能用 Tab 到達的東西的區域（放大後的預覽圖、紙頁）：讓它自己可以取得焦點，
 * 只用鍵盤時才捲得動（WCAG 2.1.1）。內容放得下的時候不加，Tab 不會多停一次。
 */
import { type RefObject, useEffect } from 'react';

const FOCUSABLE =
  'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';

export function useScrollFocus(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const scrolls = el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
      if (scrolls && !el.querySelector(FOCUSABLE)) el.tabIndex = 0;
      else if (document.activeElement !== el) el.removeAttribute('tabindex');
    };
    const ro = new ResizeObserver(update);
    ro.observe(el);
    for (const child of el.children) ro.observe(child);
    update();
    return () => ro.disconnect();
  }, [ref]);
}
