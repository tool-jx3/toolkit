// @vitest-environment jsdom
/**
 * `@/core/storage` 的 createPendingWork（2026-12-09，套用後馬上匯出的同類問題）：
 * 登記的工作結束（成功或失敗）之前 settled() 不結束；等的期間又登記的也一起等；沒有工作時馬上結束；
 * busy() 與 subscribe（usePendingBusy）在「沒事 ↔ 有事」時通知。
 */
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createPendingWork, usePendingBusy } from '@/core/storage';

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
});
