// @vitest-environment jsdom
/**
 * `@/core/storage` 的 createPendingWork（2026-12-09，套用後馬上匯出的同類問題）：
 * 登記的工作結束（成功或失敗）之前 settled() 不結束；等的期間又登記的也一起等；沒有工作時馬上結束；
 * busy() 與 subscribe（usePendingBusy）在「沒事 ↔ 有事」時通知；
 * 上限（驗證後追加）：永遠不結束的工作等到 timeoutMs 就不再等（settled() 回傳 false、status 'stalled'），做完後回到 idle。
 */
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  createPendingWork,
  imageSavesToWait,
  isPromiseLike,
  PENDING_TIMEOUT_MS,
  pageImageSaves,
  usePendingBusy,
  usePendingStatus,
} from '@/core/storage';

function deferred<T = void>() {
  let resolve: (v: T) => void = () => {};
  let reject: (e: unknown) => void = () => {};
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** 讓目前排著的微任務都跑完 */
const flush = () => new Promise<void>((r) => setTimeout(r, 0));

describe('createPendingWork', () => {
  it('沒有工作時 settled() 馬上結束（不必等計時器）', async () => {
    const p = createPendingWork();
    expect(p.busy()).toBe(false);
    let done = false;
    void p.settled().then(() => {
      done = true;
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(done).toBe(true);
  });

  it('等登記的工作結束；track 回傳原本的 promise', async () => {
    const p = createPendingWork();
    const a = deferred<number>();
    const tracked = p.track(a.promise);
    expect(tracked).toBe(a.promise);
    expect(p.busy()).toBe(true);
    let done = false;
    void p.settled().then(() => {
      done = true;
    });
    await flush();
    expect(done).toBe(false);
    a.resolve(1);
    await flush();
    expect(done).toBe(true);
    expect(p.busy()).toBe(false);
  });

  it('等的期間又登記的也一起等；失敗也算結束（不卡住）', async () => {
    const p = createPendingWork();
    const a = deferred();
    const b = deferred();
    void p.track(a.promise);
    let done = false;
    void p.settled().then(() => {
      done = true;
    });
    void p.track(b.promise).catch(() => {});
    a.resolve();
    await flush();
    expect(done).toBe(false);
    b.reject(new Error('存不進去'));
    await flush();
    expect(done).toBe(true);
    expect(p.busy()).toBe(false);
  });

  it('subscribe：從沒事變有事、從有事變沒事各通知一次；取消訂閱後不再通知', async () => {
    const p = createPendingWork();
    const f = vi.fn();
    const off = p.subscribe(f);
    const a = deferred();
    const b = deferred();
    void p.track(a.promise);
    void p.track(b.promise);
    expect(f).toHaveBeenCalledTimes(1);
    a.resolve();
    await flush();
    expect(f).toHaveBeenCalledTimes(1);
    b.resolve();
    await flush();
    expect(f).toHaveBeenCalledTimes(2);
    off();
    void p.track(Promise.resolve());
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('usePendingBusy：工作開始時 true、結束時 false', async () => {
    const p = createPendingWork();
    const { result } = renderHook(() => usePendingBusy(p));
    expect(result.current).toBe(false);
    const a = deferred();
    act(() => {
      void p.track(a.promise);
    });
    expect(result.current).toBe(true);
    await act(async () => {
      a.resolve();
      await flush();
    });
    expect(result.current).toBe(false);
  });
  it('上限：工作永遠不結束時等到 timeoutMs 就照常結束（回傳 false、stalled），做完後回到 idle', async () => {
    expect(PENDING_TIMEOUT_MS).toBe(30_000);
    const p = createPendingWork({ timeoutMs: 40 });
    const never = deferred();
    const f = vi.fn();
    p.subscribe(f);
    void p.track(never.promise);
    expect(p.status()).toBe('busy');
    const t0 = Date.now();
    expect(await p.settled()).toBe(false);
    expect(Date.now() - t0).toBeGreaterThanOrEqual(30);
    expect(p.busy()).toBe(false);
    expect(p.status()).toBe('stalled');
    /* 超過上限的還沒結束：之後的 settled() 馬上回傳 false（輸出照常、再提示一次） */
    expect(await p.settled()).toBe(false);
    /* 上限內的新工作照樣等 */
    const ok = deferred();
    void p.track(ok.promise);
    expect(p.status()).toBe('busy');
    setTimeout(() => ok.resolve(), 5);
    expect(await p.settled()).toBe(false);
    /* 卡住的那段終於做完 */
    never.resolve();
    await flush();
    expect(p.status()).toBe('idle');
    expect(await p.settled()).toBe(true);
    /* idle → busy → stalled → busy → stalled → idle */
    expect(f).toHaveBeenCalledTimes(5);
  });

  it('上限前做完的工作：計時器取消、不算 stalled；usePendingStatus 跟著變', async () => {
    const p = createPendingWork({ timeoutMs: 40 });
    const { result } = renderHook(() => usePendingStatus(p));
    const a = deferred();
    act(() => {
      void p.track(a.promise);
    });
    expect(result.current).toBe('busy');
    await act(async () => {
      a.resolve();
      await flush();
    });
    expect(result.current).toBe('idle');
    await new Promise((r) => setTimeout(r, 60));
    expect(p.status()).toBe('idle');
    const b = deferred();
    act(() => {
      void p.track(b.promise);
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 60));
    });
    expect(result.current).toBe('stalled');
    await act(async () => {
      b.reject(new Error('存不進去'));
      await flush();
    });
    expect(result.current).toBe('idle');
  });
});

describe('pageImageSaves、imageSavesToWait（沒有對話框的加圖，2026-12-10）', () => {
  it('這一頁共用同一份；沒有工作時 imageSavesToWait 回傳 null（呼叫的人照舊同步輸出）', async () => {
    expect(pageImageSaves()).toBe(pageImageSaves());
    expect(imageSavesToWait()).toBeNull();
    const a = deferred();
    void pageImageSaves().track(a.promise);
    const wait = imageSavesToWait();
    expect(wait).toBeInstanceOf(Promise);
    let done: boolean | null = null;
    void wait?.then((v) => {
      done = v;
    });
    await flush();
    expect(done).toBeNull();
    a.resolve();
    await flush();
    expect(done).toBe(true);
    expect(imageSavesToWait()).toBeNull();
  });

  it('等到上限（30 秒）還沒存好：imageSavesToWait 回傳 false，之後只要那段還沒結束就馬上回傳 false', async () => {
    vi.useFakeTimers();
    try {
      const never = deferred();
      void pageImageSaves().track(never.promise);
      const wait = imageSavesToWait();
      expect(wait).not.toBeNull();
      await vi.advanceTimersByTimeAsync(PENDING_TIMEOUT_MS);
      expect(await wait).toBe(false);
      expect(pageImageSaves().status()).toBe('stalled');
      expect(await imageSavesToWait()).toBe(false);
      never.resolve();
      await vi.advanceTimersByTimeAsync(0);
      expect(pageImageSaves().status()).toBe('idle');
      expect(imageSavesToWait()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('isPromiseLike：拖放區只登記回呼回傳的 promise（undefined、一般的值不算）', () => {
    expect(isPromiseLike(Promise.resolve())).toBe(true);
    // biome-ignore lint/suspicious/noThenProperty: 測試「有 then 的物件」也算 promise
    expect(isPromiseLike({ then: () => {} })).toBe(true);
    expect(isPromiseLike(undefined)).toBe(false);
    expect(isPromiseLike(null)).toBe(false);
    expect(isPromiseLike(3)).toBe(false);
    // biome-ignore lint/suspicious/noThenProperty: then 不是函式的不算
    expect(isPromiseLike({ then: 1 })).toBe(false);
  });
});
