// @vitest-environment jsdom
/** 用到才載入的程式檔載不到（core/loadFailure）：換訊息、通知畫面、分辨是網站更新還是沒有網路 */
import { afterEach, expect, it, vi } from 'vitest';
import {
  LOAD_FAILED_MESSAGE,
  loadFailureCause,
  translateLoadFailure,
  watchLoadFailures,
} from '@/core/loadFailure';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

it('各瀏覽器的載入失敗都換成看得懂的訊息；其他錯誤不動', () => {
  for (const m of [
    'Failed to fetch dynamically imported module: https://x.test/a.js',
    'error loading dynamically imported module: https://x.test/a.js',
    'Importing a module script failed.',
    'Unable to preload CSS for /assets/a.css',
  ]) {
    const e = new TypeError(m);
    expect(translateLoadFailure(e)).toBe(true);
    expect(e.message).toBe(LOAD_FAILED_MESSAGE);
  }
  const other = new Error('檔案太大');
  expect(translateLoadFailure(other)).toBe(false);
  expect(other.message).toBe('檔案太大');
  expect(translateLoadFailure(null)).toBe(false);
});

it('Vite 的載入失敗事件會通知畫面；停止之後不再通知', () => {
  const notify = vi.fn();
  const stop = watchLoadFailures(notify);
  const fire = () => {
    const payload = new TypeError('Failed to fetch dynamically imported module: x');
    window.dispatchEvent(Object.assign(new Event('vite:preloadError'), { payload }));
    return payload.message;
  };
  expect(fire()).toBe(LOAD_FAILED_MESSAGE);
  expect(notify).toHaveBeenCalledTimes(1);
  stop();
  fire();
  expect(notify).toHaveBeenCalledTimes(1);
});

it('分辨原因：主程式換了檔名是網站更新、沒換是不明、連不上是沒有網路', async () => {
  document.body.innerHTML = '<script type="module" src="/assets/old.js"></script>';
  const page = (html: string) => vi.stubGlobal('fetch', async () => new Response(html));
  page('<script type="module" src="/assets/new.js"></script>');
  expect(await loadFailureCause()).toBe('updated');
  page('<script type="module" src="/assets/old.js"></script>');
  expect(await loadFailureCause()).toBe('unknown');
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('Failed to fetch');
  });
  expect(await loadFailureCause()).toBe('offline');
});
