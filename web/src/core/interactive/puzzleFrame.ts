/**
 * 把一個「給玩家的 HTML」放進另一個互動 HTML 裡玩（2026-12-25，遊戲書、ink 分支劇情放謎題）。
 *
 * 謎題的檔案原樣放進隔離的 iframe（只能跑自己的程式，碰不到外面的網頁與存檔）；放進去時加一小段程式，看到謎題自己標的
 * 「解開了」就告訴外面，高度也一起回報。各工具的標法：`[data-result="win"]`（playerKit 的結束畫面），或根元素的
 * `data-done`、`data-solved`、`data-complete`、`is-solved`。新的謎題照其中一種標就能用。
 */
import { keepFiles } from '@/core/mine/shelf';

/** 這份 HTML 有沒有「解開了」的時候（沒有的只是道具，不能拿來擋路） */
export const hasSolved = (html: string): boolean => {
  const code = html.replace(/<style[\s\S]*?<\/style>/gi, '');
  /* 裡面已經放了謎題的故事不是謎題 */
  if (code.includes('pz-frame')) return false;
  return /["'`]win["'`]|data-done|dataset\.done|data-solved|is-solved|data-complete/.test(code);
};

/** 謎題工具下載玩家的 HTML 時呼叫：有「解開了」的收進「我的謎題」，遊戲書、ink 分支劇情直接拿來用 */
export function keepPuzzle(html: string, name: string): void {
  if (hasSolved(html))
    keepFiles([{ blob: new Blob([html], { type: 'text/html' }), name }], true, 'puzzle');
}

/** 自給自足：匯出時和 `playerKit` 一樣當 `libs` 用 `toString()` 放進 HTML，裡面不可以用到函式外面的東西 */
export function puzzleFrame(o: { html: string; title: string; onSolved?: () => void }): {
  el: HTMLIFrameElement;
  destroy(): void;
} {
  const watch = () => {
    const sel =
      '[data-result="win"],body>[data-done],body>[data-solved],body>[data-complete],body>.is-solved';
    let solved = false;
    let last = 0;
    const tell = () => {
      if (!solved && document.querySelector(sel)) {
        solved = true;
        parent.postMessage({ puzzle: 'solved' }, '*');
      }
      let low = 0;
      for (const e of document.body.children)
        low = Math.max(low, e.getBoundingClientRect().bottom + window.scrollY);
      const h = Math.ceil(low) + 16;
      if (Math.abs(h - last) > 2) {
        last = h;
        parent.postMessage({ puzzle: 'size', h }, '*');
      }
    };
    new MutationObserver(tell).observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
    });
    new ResizeObserver(tell).observe(document.body);
    window.addEventListener('load', tell);
    tell();
  };
  /* 結束標籤拆開寫：這個函式自己也會放在 script 裡 */
  const lt = String.fromCharCode(60);
  const el = document.createElement('iframe');
  el.title = o.title;
  el.className = 'pz-frame';
  el.setAttribute('sandbox', 'allow-scripts');
  el.setAttribute('allow', 'autoplay');
  el.style.cssText = 'display:block;width:100%;height:480px;border:0;border-radius:12px';
  el.srcdoc = `${o.html}${lt}script>(${watch.toString()})();${lt}/script>`;
  const hear = (e: MessageEvent) => {
    if (e.source !== el.contentWindow || !e.data) return;
    if (e.data.puzzle === 'solved') o.onSolved?.();
    else if (e.data.puzzle === 'size' && e.data.h > 0)
      el.style.height = `${Math.max(240, Math.min(1400, e.data.h))}px`;
  };
  window.addEventListener('message', hear);
  return { el, destroy: () => window.removeEventListener('message', hear) };
}
export type PuzzleFrame = typeof puzzleFrame;
