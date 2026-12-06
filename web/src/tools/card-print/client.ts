/**
 * 產生 PDF：環境支援就開一個 Worker（每次匯出一個，做完或取消就結束），開不起來時同一份程式在主執行緒跑。
 * Worker 丟回來的錯誤只剩 name 與 message，這裡還原成 CardsPdfError／BookletPdfError。
 *
 * **進度可能比結果晚到**：Worker 回報進度走 Comlink 的 proxy（另一條 MessagePort），結果走 Worker 本身的通道，
 * 兩條通道之間沒有先後保證。機器忙的時候最後一頁的進度會在結果之後才送到，匯出區被改回「產生中」、
 * 下載按鈕一直停用（驗證時 e2e 偶發失敗；CPU 減速 8 倍時重現得到）。所以一次匯出結束（完成、失敗、取消）之後
 * 收到的進度一律丟掉（`settledProgress`）。
 */
import { abortable, abortError, isAbortError, throwIfAborted } from '@/core/encode/cancel';
import {
  canUseWorker,
  proxy,
  WorkerFailedError,
  type WorkerHandle,
  wrapWorker,
} from '@/core/worker';
import { BookletPdfError, buildBookletPdf } from './bookletPdf';
import { buildCalibrationPdf, type CalibrationInput } from './calibrationPdf';
import { buildCardsPdf, CardsPdfError, type CardsPdfInput } from './cardsPdf';
import type { BookletSettings } from './model';
import type { CardPrintWorkerApi } from './pdf.worker';
import { blobImageSource } from './raster';

export type Progress = (done: number, total: number) => void;
type Api = WorkerHandle<CardPrintWorkerApi>['api'];

function revive(e: unknown): unknown {
  const err = e as { name?: string; message?: string } | null;
  if (err?.name === 'CardsPdfError' && (err.message === 'no-cards' || err.message === 'no-fit'))
    return new CardsPdfError(err.message);
  if (
    err?.name === 'BookletPdfError' &&
    (err.message === 'encrypted' || err.message === 'broken' || err.message === 'empty')
  )
    return new BookletPdfError(err.message);
  return e;
}

/** 進度的回呼：close() 之後再呼叫都不做事（晚到的進度） */
export function settledProgress(onProgress?: Progress): {
  call: Progress | undefined;
  close: () => void;
} {
  let open = true;
  return {
    call: onProgress
      ? (done, total) => {
          if (open) onProgress(done, total);
        }
      : undefined,
    close: () => {
      open = false;
    },
  };
}

function startWorker(): WorkerHandle<CardPrintWorkerApi> {
  return wrapWorker<CardPrintWorkerApi>(
    new Worker(new URL('./pdf.worker.ts', import.meta.url), {
      type: 'module',
      name: '卡牌與小冊子列印',
    }),
  );
}

export interface RunOptions<T> {
  signal?: AbortSignal;
  onProgress?: Progress;
  /** Worker 裡做（progress 是已經包好、結束後不再作用的回呼） */
  inWorker: (api: Api, progress: Progress | undefined) => Promise<T>;
  /** Worker 不能用時在主執行緒做 */
  onMain: (progress: Progress | undefined) => Promise<T>;
  /** 開 Worker（單元測試換成假的）；null＝不用 Worker；不給時環境支援就開 */
  start?: (() => WorkerHandle<CardPrintWorkerApi>) | null;
}

/**
 * 跑一次匯出：取消時立刻結束 Worker 並丟 abortError()（Worker 被結束後還在等的呼叫不會自己結束，用 abortable 不等它）；
 * Worker 開不起來、載不到、執行時壞掉（WorkerFailedError）時改在主執行緒做；結束之後的進度都丟掉。
 */
export async function runExport<T>(o: RunOptions<T>): Promise<T> {
  throwIfAborted(o.signal);
  const progress = settledProgress(o.onProgress);
  try {
    const start = o.start === undefined ? (canUseWorker() ? startWorker : null) : o.start;
    if (start) {
      let handle: WorkerHandle<CardPrintWorkerApi> | null = null;
      const onAbort = () => handle?.terminate();
      try {
        handle = start();
        o.signal?.addEventListener('abort', onAbort, { once: true });
        return await abortable(o.inWorker(handle.api, progress.call), o.signal);
      } catch (e) {
        if (isAbortError(e, o.signal)) throw abortError();
        /* `new Worker` 同步丟例外（handle 是 null）或 Worker 壞掉：改在主執行緒做；其他錯誤照樣丟出 */
        if (!(e instanceof WorkerFailedError) && handle) throw revive(e);
      } finally {
        o.signal?.removeEventListener('abort', onAbort);
        handle?.terminate();
      }
    }
    return await o.onMain(progress.call);
  } finally {
    progress.close();
  }
}

export function makeCardsPdf(
  input: CardsPdfInput,
  blobs: Map<string, Blob>,
  { signal, onProgress }: { signal?: AbortSignal; onProgress?: Progress } = {},
): Promise<Uint8Array> {
  return runExport({
    signal,
    onProgress,
    inWorker: (api, p) => api.cards(input, blobs, p ? proxy(p) : undefined),
    onMain: (p) => buildCardsPdf(input, blobImageSource(blobs), { signal, onProgress: p }),
  });
}

export function makeBookletPdf(
  source: Blob,
  settings: BookletSettings,
  title: string,
  { signal, onProgress }: { signal?: AbortSignal; onProgress?: Progress } = {},
): Promise<Uint8Array> {
  return runExport({
    signal,
    onProgress,
    inWorker: (api, p) => api.booklet(source, settings, title, p ? proxy(p) : undefined),
    onMain: async (p) =>
      buildBookletPdf(new Uint8Array(await source.arrayBuffer()), settings, title, {
        signal,
        onProgress: p,
      }),
  });
}

export function makeCalibrationPdf(input: CalibrationInput): Promise<Uint8Array> {
  return runExport({
    inWorker: (api) => api.calibration(input),
    onMain: () => buildCalibrationPdf(input),
  });
}
