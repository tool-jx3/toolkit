// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost/tools/coc-sheet/", "runScripts": "outside-only" }
/** 頁面打不開時的救援畫面（build/rescueInit.ts）：畫面是空的才出現，畫面還在時的錯誤不管。 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RESCUE_INIT } from '../../build/rescueInit';

const fail = (message: string) => window.dispatchEvent(new ErrorEvent('error', { message }));
const rescue = () => document.getElementById('rescue');

/* 真的頁面只執行一次；每個測試共用同一組監聽 */
new Function(RESCUE_INIT)();

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="root"></div>';
});
afterEach(() => vi.useRealTimers());

it('整頁空白時的錯誤：顯示說明，連到這個工具的「存檔與備份」', () => {
  fail('壞了');
  expect(rescue()).toBeNull();
  vi.advanceTimersByTime(1000);
  expect(rescue()?.textContent).toContain('這一頁沒有打開');
  expect(rescue()?.textContent).toContain('壞了');
  expect(rescue()?.querySelector('a')?.getAttribute('href')).toBe('../../saves/?tool=coc-sheet');
});

it('畫面還在時的錯誤不顯示', () => {
  document.getElementById('root')?.append('內容');
  fail('按鈕出錯');
  vi.advanceTimersByTime(1000);
  expect(rescue()).toBeNull();
});

it('之後載入好了就拿掉', async () => {
  fail('慢');
  vi.advanceTimersByTime(1000);
  expect(rescue()).not.toBeNull();
  document.getElementById('root')?.append('內容');
  await Promise.resolve();
  await Promise.resolve();
  expect(rescue()).toBeNull();
});
