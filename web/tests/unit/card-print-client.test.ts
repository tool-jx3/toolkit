/**
 * 卡牌與小冊子列印（card-print）的匯出流程（runExport）：用假的 Worker 測——
 * 結果之後才到的進度丟掉（驗證時 e2e 偶發「下載按鈕一直停用」的原因）、取消時立刻結束並結束 Worker、
 * Worker 開不起來或壞掉時改在主執行緒做、Worker 丟回來的錯誤還原成原本的錯誤類別。
 */
import { describe, expect, it, vi } from 'vitest';
import { WorkerFailedError } from '../../src/core/worker';
import { BookletPdfError } from '../../src/tools/card-print/bookletPdf';
import { CardsPdfError } from '../../src/tools/card-print/cardsPdf';
import { runExport, settledProgress } from '../../src/tools/card-print/client';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

function fakeWorker() {
  const terminate = vi.fn();
  return { terminate, start: () => ({ api: {} as never, terminate }) };
}

describe('runExport', () => {
  it('結果先到、最後一頁的進度晚到：晚到的丟掉（匯出區不會被改回「產生中」）', async () => {
    const calls: number[][] = [];
    const w = fakeWorker();
    const r = await runExport({
      start: w.start,
      onProgress: (d, t) => calls.push([d, t]),
      inWorker: async (_api, p) => {
        p?.(1, 2);
        /* 進度走另一條通道：在結果之後才送到 */
        setTimeout(() => p?.(2, 2), 0);
        return 'ok';
      },
      onMain: async () => 'main',
    });
    expect(r).toBe('ok');
    await tick(5);
    expect(calls).toEqual([[1, 2]]);
    expect(w.terminate).toHaveBeenCalledTimes(1);
  });

  it('取消：立刻丟 AbortError、結束 Worker；之後的進度也丟掉', async () => {
    const calls: number[][] = [];
    const w = fakeWorker();
    const ac = new AbortController();
    let late: ((d: number, t: number) => void) | undefined;
    const p = runExport({
      signal: ac.signal,
      start: w.start,
      onProgress: (d, t) => calls.push([d, t]),
      inWorker: (_api, prog) => {
        late = prog;
        prog?.(1, 10);
        /* Worker 被結束後這個呼叫永遠不會回來 */
        return new Promise<string>(() => undefined);
      },
      onMain: async () => 'main',
    });
    await tick();
    ac.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError', message: '已取消' });
    expect(w.terminate).toHaveBeenCalled();
    late?.(2, 10);
    expect(calls).toEqual([[1, 10]]);
  });

  it('已經取消時不開 Worker', async () => {
    const ac = new AbortController();
    ac.abort();
    const start = vi.fn();
    await expect(
      runExport({ signal: ac.signal, start, inWorker: async () => 1, onMain: async () => 2 }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(start).not.toHaveBeenCalled();
  });

  it('Worker 壞掉、開不起來、不能用：改在主執行緒做（進度照常）', async () => {
    const w = fakeWorker();
    const calls: number[][] = [];
    expect(
      await runExport({
        start: w.start,
        onProgress: (d, t) => calls.push([d, t]),
        inWorker: async () => {
          throw new WorkerFailedError();
        },
        onMain: async (p) => {
          p?.(1, 1);
          return 'main';
        },
      }),
    ).toBe('main');
    expect(calls).toEqual([[1, 1]]);
    expect(w.terminate).toHaveBeenCalled();
    expect(
      await runExport({
        start: () => {
          throw new Error('Worker 不能開');
        },
        inWorker: async () => 'worker',
        onMain: async () => 'main',
      }),
    ).toBe('main');
    expect(
      await runExport({ start: null, inWorker: async () => 'w', onMain: async () => 'm' }),
    ).toBe('m');
  });

  it('Worker 丟回來的錯誤（只剩 name 與 message）還原成原本的類別；其他錯誤照樣丟出', async () => {
    const thrown = (name: string, message: string) =>
      runExport({
        start: fakeWorker().start,
        inWorker: async () => {
          throw Object.assign(new Error(message), { name });
        },
        onMain: async () => 'main',
      });
    await expect(thrown('BookletPdfError', 'encrypted')).rejects.toBeInstanceOf(BookletPdfError);
    await expect(thrown('CardsPdfError', 'no-fit')).rejects.toBeInstanceOf(CardsPdfError);
    await expect(thrown('TypeError', 'x')).rejects.toMatchObject({
      name: 'TypeError',
      message: 'x',
    });
  });

  it('settledProgress：close 之後的呼叫不做事', () => {
    const f = vi.fn();
    const g = settledProgress(f);
    g.call?.(1, 2);
    g.close();
    g.call?.(2, 2);
    expect(f).toHaveBeenCalledTimes(1);
    expect(settledProgress().call).toBeUndefined();
  });
});
