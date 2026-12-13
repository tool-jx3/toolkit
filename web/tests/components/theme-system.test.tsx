// @vitest-environment jsdom
/**
 * 第一次造訪跟隨系統的深淺色（2026-12-13 介面質感第一批）：
 * - build/plugins.ts 的 THEME_INIT（`<head>` 裡同步執行）：存過的優先；沒有存過時系統淺色 → `data-theme="light"`、
 *   深色 → 不設（深色是預設）；讀不到 localStorage、沒有 matchMedia 時不出錯；系統改了、沒存過時即時跟著。
 * - ui/theme.ts 的 useTheme（頁首的切換按鈕）：系統改了跟著更新；使用者按過一次就記住，之後不再跟系統。
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getTheme, ThemeToggle, UiProvider } from '@/ui';
import { preferredTheme, storedTheme, THEME_STORAGE_KEY } from '@/ui/theme';
import { THEME_INIT } from '../../build/themeInit';

const LIGHT_QUERY = '(prefers-color-scheme: light)';

/** 假的系統設定：每次 matchMedia 都給一個新的物件（和瀏覽器一樣），改設定時通知所有監聽 */
function fakeSystem(light: boolean) {
  let matches = light;
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const matchMedia = vi.fn((query: string) => ({
    media: query,
    get matches() {
      return query === LIGHT_QUERY ? matches : false;
    },
    addEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
    removeEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) =>
      listeners.delete(cb),
  }));
  vi.stubGlobal('matchMedia', matchMedia);
  return {
    set(v: boolean) {
      matches = v;
      for (const cb of [...listeners])
        cb({ matches: v, media: LIGHT_QUERY } as MediaQueryListEvent);
    },
    listenerCount: () => listeners.size,
  };
}

/** 照建置後的頁面那樣執行 `<head>` 裡的那段（字串本身就是會送到瀏覽器的程式） */
function runThemeInit() {
  new Function(THEME_INIT)();
}

const attr = () => document.documentElement.getAttribute('data-theme');

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-theme');
  localStorage.clear();
});

describe('THEME_INIT（第一次繪製前）', () => {
  it('沒有存過、系統是淺色：設 data-theme="light"', () => {
    fakeSystem(true);
    runThemeInit();
    expect(attr()).toBe('light');
    expect(getTheme()).toBe('light');
  });

  it('沒有存過、系統是深色：不設屬性（深色是預設，和改版前一樣）', () => {
    fakeSystem(false);
    runThemeInit();
    expect(attr()).toBeNull();
    expect(getTheme()).toBe('dark');
  });

  it('存過的優先：存 dark、系統淺色 → dark；存 light、系統深色 → light', () => {
    fakeSystem(true);
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    runThemeInit();
    expect(attr()).toBe('dark');

    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('data-theme');
    fakeSystem(false);
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    runThemeInit();
    expect(attr()).toBe('light');
  });

  it('存的值不認得時當成沒有存過', () => {
    fakeSystem(true);
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    runThemeInit();
    expect(attr()).toBe('light');
  });

  it('讀不到 localStorage 時照系統；沒有 matchMedia 時退回深色，都不出錯', () => {
    fakeSystem(true);
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => runThemeInit()).not.toThrow();
    expect(attr()).toBe('light');
    spy.mockRestore();

    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('data-theme');
    vi.stubGlobal('matchMedia', undefined);
    expect(() => runThemeInit()).not.toThrow();
    expect(attr()).toBeNull();
  });

  it('系統的深淺色改了、沒有存過：即時跟著（不必等 React）', () => {
    const sys = fakeSystem(false);
    runThemeInit();
    expect(attr()).toBeNull();
    sys.set(true);
    expect(attr()).toBe('light');
    sys.set(false);
    expect(attr()).toBeNull();
  });

  it('存過之後系統改了不跟', () => {
    const sys = fakeSystem(false);
    runThemeInit();
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    sys.set(true);
    expect(attr()).not.toBe('light');
  });
});

describe('preferredTheme／storedTheme（ui/theme.ts 和 THEME_INIT 同一套規則）', () => {
  it('存過的優先，沒有存過照系統', () => {
    expect(storedTheme()).toBeNull();
    expect(preferredTheme(true)).toBe('light');
    expect(preferredTheme(false)).toBeNull();
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(storedTheme()).toBe('dark');
    expect(preferredTheme(true)).toBe('dark');
  });
});

describe('useTheme（頁首的切換按鈕）', () => {
  it('沒有存過時跟著系統即時更新；按過一次就記住，之後不再跟系統', () => {
    const sys = fakeSystem(false);
    const { unmount } = render(
      <UiProvider>
        <ThemeToggle />
      </UiProvider>,
    );
    expect(screen.getByRole('button', { name: '切換成淺色' })).toBeTruthy();

    act(() => sys.set(true));
    expect(attr()).toBe('light');
    expect(screen.getByRole('button', { name: '切換成深色' })).toBeTruthy();

    act(() => sys.set(false));
    expect(attr()).toBeNull();
    expect(screen.getByRole('button', { name: '切換成淺色' })).toBeTruthy();

    /* 使用者選了淺色：記住，系統改成深色也不跟 */
    fireEvent.click(screen.getByRole('button', { name: '切換成淺色' }));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    act(() => sys.set(true));
    act(() => sys.set(false));
    expect(attr()).toBe('light');
    expect(screen.getByRole('button', { name: '切換成深色' })).toBeTruthy();

    /* 卸下時拿掉監聽 */
    unmount();
    expect(sys.listenerCount()).toBe(0);
  });
});
