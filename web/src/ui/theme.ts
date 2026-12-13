/**
 * 深／淺色主題。深色為預設；選擇記在 localStorage（所有工具共用）。
 * 頁面載入時的初始化在 build/plugins.ts 的 THEME_INIT（避免閃爍）。
 *
 * 2026-12-13（介面質感第一批）：沒有存過偏好時照系統的 `prefers-color-scheme`（第一次造訪）；系統的深淺色改了、
 * 使用者又沒選過時即時跟著換（THEME_INIT 與這裡的 `useTheme` 都聽同一個媒體查詢，套用同樣的規則 `preferredTheme`）。
 * 使用者用頁首的按鈕切過一次（`setTheme`）就記住，之後不再跟系統。
 */
import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'trpg-toolkit:theme';

/** 系統偏好淺色的媒體查詢 */
export const SYSTEM_LIGHT_QUERY = '(prefers-color-scheme: light)';

const listeners = new Set<() => void>();

export function getTheme(): Theme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/** 使用者存過的選擇（沒有存過、讀不到時 null） */
export function storedTheme(): Theme | null {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    return t === 'light' || t === 'dark' ? t : null;
  } catch {
    return null;
  }
}

/**
 * 該套用的主題：存過的優先，沒有存過照系統（系統淺色 → light；深色或不知道 → null，也就是不設屬性、用預設的深色）。
 * 和 THEME_INIT 的規則相同。
 */
export function preferredTheme(systemLight: boolean): Theme | null {
  return storedTheme() ?? (systemLight ? 'light' : null);
}

/** 照 preferredTheme 設 `<html data-theme>`（null 時拿掉，和第一次載入時一樣） */
function applyPreferred(systemLight: boolean) {
  const t = preferredTheme(systemLight);
  const root = document.documentElement;
  if (t) root.dataset.theme = t;
  else delete root.dataset.theme;
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* 無法存就只套用這次 */
  }
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
      document.documentElement.dataset.theme = e.newValue;
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  /* 系統的深淺色改了：沒有存過偏好時跟著換（存過的照存的，applyPreferred 不會改） */
  const system =
    typeof window.matchMedia === 'function' ? window.matchMedia(SYSTEM_LIGHT_QUERY) : null;
  const onSystem = (e: MediaQueryListEvent) => {
    applyPreferred(e.matches);
    cb();
  };
  system?.addEventListener?.('change', onSystem);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
    system?.removeEventListener?.('change', onSystem);
  };
}

/** 目前主題與切換函式 */
export function useTheme(): [Theme, (t: Theme) => void] {
  const theme = useSyncExternalStore(subscribe, getTheme, () => 'dark' as Theme);
  return [theme, setTheme];
}
