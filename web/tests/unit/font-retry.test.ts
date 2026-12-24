// @vitest-environment jsdom
/** 斷網時載不到的字型，恢復連線後會再載（core/fonts，2026-12-24） */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

type Face = { family: string; status: string };
let online = false;
let faces: Face[] = [];
let fonts: typeof import('@/core/fonts');

const links = () => [...document.querySelectorAll<HTMLLinkElement>('link[data-toolkit-font]')];
/** 瀏覽器處理剛放進頁面的樣式表 */
const settle = () => {
  for (const l of links()) {
    if (l.dataset.seen) continue;
    l.dataset.seen = '1';
    if (online) {
      faces.push({ family: 'Zen Kurenaido', status: 'loaded' });
      l.dispatchEvent(new Event('load'));
    } else l.dispatchEvent(new Event('error'));
  }
};
const ask = async () => {
  const p = fonts.loadFont('Zen Kurenaido', 400, '永');
  await Promise.resolve();
  settle();
  return p;
};

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  online = false;
  faces = [];
  document.head.innerHTML = '';
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: {
      load: async () => faces,
      check: () => true,
      forEach: (f: (x: Face) => void) => faces.forEach(f),
    },
  });
  fonts = await import('@/core/fonts');
});
afterEach(() => vi.useRealTimers());

it('失敗之後 5 秒內不重複要；過了之後再要就重新載入', async () => {
  expect(await ask()).toBe(false);
  online = true;
  expect(await ask()).toBe(false);
  expect(links()).toHaveLength(1);
  vi.advanceTimersByTime(5000);
  expect(links()).toHaveLength(0);
  expect(await ask()).toBe(true);
  expect(links()).toHaveLength(1);
});

it('恢復連線時自己再載一次', async () => {
  expect(await ask()).toBe(false);
  online = true;
  window.dispatchEvent(new Event('online'));
  await Promise.resolve();
  settle();
  expect(faces).toHaveLength(1);
  expect(await ask()).toBe(true);
});
