/**
 * core/encode/cancel：匯出的取消與進度的小工具（2026-12 共用層小修）。
 */
import { describe, expect, it, vi } from 'vitest';
import {
  abortable,
  abortError,
  batchProgress,
  isAbortError,
  progressRange,
  throwIfAborted,
} from '@/core/encode';
import { aborted as imagefxAborted } from '@/core/imagefx/export';

describe('取消', () => {
  it('abortError：DOMException、name AbortError、訊息「已取消」（和共用的編碼器、匯出區相同）', () => {
    const e = abortError();
    expect(e).toBeInstanceOf(DOMException);
    expect(e.name).toBe('AbortError');
    expect(e.message).toBe('已取消');
    /* core/imagefx 以前自己寫的 aborted 改成同一個 */
    expect(imagefxAborted().name).toBe('AbortError');
  });

  it('isAbortError：AbortError（DOMException 或只剩 name 的錯誤）、或 signal 已經取消', () => {
    const ctl = new AbortController();
    expect(isAbortError(abortError())).toBe(true);
    expect(isAbortError({ name: 'AbortError', message: 'x' })).toBe(true);
    expect(isAbortError(new Error('壞了'))).toBe(false);
    expect(isAbortError(null)).toBe(false);
    expect(isAbortError('AbortError')).toBe(false);
    expect(isAbortError(new Error('壞了'), ctl.signal)).toBe(false);
    ctl.abort();
    expect(isAbortError(new Error('取消之後才丟出的錯誤'), ctl.signal)).toBe(true);
  });

  it('throwIfAborted', () => {
    const ctl = new AbortController();
    expect(() => throwIfAborted(ctl.signal)).not.toThrow();
    expect(() => throwIfAborted(undefined)).not.toThrow();
    ctl.abort();
    expect(() => throwIfAborted(ctl.signal)).toThrow(DOMException);
  });

  it('abortable：取消時立刻 reject；沒取消時照原本的結果；沒有 signal 時原樣', async () => {
    const ctl = new AbortController();
    let resolve!: (v: number) => void;
    const slow = new Promise<number>((r) => {
      resolve = r;
    });
    const p = abortable(slow, ctl.signal);
    ctl.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
    resolve(1);
    await expect(abortable(Promise.resolve(2), new AbortController().signal)).resolves.toBe(2);
    await expect(
      abortable(Promise.reject(new Error('x')), new AbortController().signal),
    ).rejects.toThrow('x');
    const done = Promise.resolve(3);
    expect(abortable(done)).toBe(done);
    await expect(abortable(Promise.resolve(4), ctl.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});

describe('進度', () => {
  it('progressRange：0～1 換算到 from～to、夾回、帶著 label；沒有回呼時什麼都不做', () => {
    const fn = vi.fn();
    const sub = progressRange(fn, 0.2, 0.6);
    sub(0);
    sub(0.5, '編碼');
    sub(2);
    sub(-1);
    expect(fn.mock.calls).toEqual([
      [0.2, undefined],
      [0.4, '編碼'],
      [0.6, undefined],
      [0.2, undefined],
    ]);
    expect(() => progressRange(undefined, 0, 1)(0.5)).not.toThrow();
  });

  it('batchProgress：第 i 個佔 i／n～(i＋1)／n', () => {
    const fn = vi.fn();
    batchProgress(fn, 1, 4)(0.5, '第 2 個');
    expect(fn).toHaveBeenCalledWith(0.375, '第 2 個');
    batchProgress(fn, 0, 0)(1);
    expect(fn).toHaveBeenLastCalledWith(1, undefined);
  });
});
