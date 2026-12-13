/**
 * 主題初始化：在第一次繪製前套用深／淺色，避免閃爍（`<head>` 裡同步執行，比樣式與 JS 早）。
 * - 使用者切過（localStorage `trpg-toolkit:theme` 是 light／dark）：照存的。
 * - 沒有存過：照系統的 `prefers-color-scheme`（2026-12-13 介面質感第一批）；系統是淺色時設 `data-theme="light"`，
 *   深色時不設（和改版前一樣，深色是預設）。
 * - 系統的深淺色改了、使用者又沒選過時，即時跟著換（`change`）；存過的照存的，不跟。React 那邊由 `ui/theme.ts` 的
 *   `useTheme` 訂閱同一個媒體查詢、套用同樣的規則（兩邊都套用，結果相同）。
 * 讀不到 localStorage、沒有 matchMedia 時退回深色，不會出錯。規則改了要和 `ui/theme.ts` 的 `preferredTheme` 一起改。
 *
 * 放在自己的檔（沒有 import）：`build/plugins.ts` 注入每一頁，元件測試 `tests/components/theme-system.test.tsx` 直接執行這段字串。
 */
export const THEME_INIT =
  "(function(){var d=document.documentElement,m=null;function f(){var t=null;try{t=localStorage.getItem('trpg-toolkit:theme')}catch(e){}if(t!=='light'&&t!=='dark')t=m&&m.matches?'light':null;if(t)d.dataset.theme=t;else delete d.dataset.theme}try{m=matchMedia('(prefers-color-scheme: light)')}catch(e){}f();if(m&&m.addEventListener)m.addEventListener('change',f)})()";
