/**
 * 用到才載入的程式檔載不到（2026-12-24）。
 *
 * 網站更新之後，舊的程式檔（檔名帶內容雜湊）就不在了；更新前就開著的頁面這時才要載入某個功能，會載入失敗，
 * 瀏覽器給的訊息是英文（`Failed to fetch dynamically imported module: …`）。這裡把訊息換成看得懂的，
 * 並通知畫面（`@/ui` 的 LoadFailureToast，ToolShell 已放好）請使用者重新整理。各工具照舊顯示錯誤的 message 就好。
 *
 * - 頁面裡的 `import()`：Vite 發出 `vite:preloadError`，事件裡的錯誤就是之後丟給呼叫端的那一個。
 * - Worker 裡的 `import()`：錯誤經過 `@/core/worker` 傳回來時處理。
 */
export const LOAD_FAILED_MESSAGE = '這個功能的檔案載入失敗，請重新整理頁面再試一次。';

/** 各瀏覽器載入程式檔失敗的訊息（Chrome、Firefox、Safari、Vite 的樣式預先載入） */
const PATTERN =
  /dynamically imported module|importing a module script failed|unable to preload css/i;

const listeners = new Set<() => void>();

/** 錯誤是載入程式檔失敗：把訊息換成看得懂的、通知畫面，回傳 true；其他錯誤不動 */
export function translateLoadFailure(error: unknown): boolean {
  const e = error as { message?: unknown } | null;
  if (typeof e?.message !== 'string' || !PATTERN.test(e.message)) return false;
  try {
    e.message = LOAD_FAILED_MESSAGE;
  } catch {
    /* 改不了的錯誤物件：照原本的訊息 */
  }
  for (const f of listeners) f();
  return true;
}

/** 開始接載入失敗，傳回停止的函式 */
export function watchLoadFailures(notify: () => void): () => void {
  const on = (e: Event) => translateLoadFailure((e as Event & { payload?: unknown }).payload);
  listeners.add(notify);
  window.addEventListener('vite:preloadError', on);
  return () => {
    listeners.delete(notify);
    window.removeEventListener('vite:preloadError', on);
  };
}

export type LoadFailureCause = 'updated' | 'offline' | 'unknown';

/** 為什麼載不到：重新拿一次這一頁，看它用的主程式還是不是現在開著的這一份 */
export async function loadFailureCause(): Promise<LoadFailureCause> {
  if (navigator.onLine === false) return 'offline';
  const entry = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  try {
    const res = await fetch(location.pathname + location.search, { cache: 'no-store' });
    if (!res.ok || !entry) return 'unknown';
    return (await res.text()).includes(entry) ? 'unknown' : 'updated';
  } catch {
    return 'offline';
  }
}
