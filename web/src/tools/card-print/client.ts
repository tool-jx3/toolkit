/**
 * 產生 PDF：環境支援就開一個 Worker（每次匯出一個，做完或取消就結束），開不起來時同一份程式在主執行緒跑。
 * Worker 丟回來的錯誤只剩 name 與 message，這裡還原成 CardsPdfError／BookletPdfError。
 */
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

export class AbortedError extends Error {
  constructor() {
    super('aborted');
    this.name = 'AbortError';
  }
}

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

async function run<T>(
  signal: AbortSignal | undefined,
  inWorker: (api: WorkerHandle<CardPrintWorkerApi>['api']) => Promise<T>,
  onMain: () => Promise<T>,
): Promise<T> {
  signal?.throwIfAborted();
  if (canUseWorker()) {
    let handle: WorkerHandle<CardPrintWorkerApi> | null = null;
    try {
      handle = wrapWorker<CardPrintWorkerApi>(
        new Worker(new URL('./pdf.worker.ts', import.meta.url), {
          type: 'module',
          name: '卡牌與小冊子列印',
        }),
      );
      const h = handle;
      const aborted = new Promise<never>((_, reject) => {
        const stop = () => {
          h.terminate();
          reject(new AbortedError());
        };
        if (signal?.aborted) stop();
        signal?.addEventListener('abort', stop, { once: true });
      });
      return await Promise.race([inWorker(h.api), aborted]);
    } catch (e) {
      if (e instanceof AbortedError || signal?.aborted) throw new AbortedError();
      /* Worker 載不到、執行時出錯：改在主執行緒做；其他錯誤照樣丟出 */
      if (!(e instanceof WorkerFailedError)) throw revive(e);
    } finally {
      handle?.terminate();
    }
  }
  return onMain();
}

type Progress = (done: number, total: number) => void;

export function makeCardsPdf(
  input: CardsPdfInput,
  blobs: Map<string, Blob>,
  { signal, onProgress }: { signal?: AbortSignal; onProgress?: Progress } = {},
): Promise<Uint8Array> {
  return run(
    signal,
    (api) => api.cards(input, blobs, onProgress ? proxy(onProgress) : undefined),
    () => buildCardsPdf(input, blobImageSource(blobs), { signal, onProgress }),
  );
}

export function makeBookletPdf(
  source: Blob,
  settings: BookletSettings,
  title: string,
  { signal, onProgress }: { signal?: AbortSignal; onProgress?: Progress } = {},
): Promise<Uint8Array> {
  return run(
    signal,
    (api) => api.booklet(source, settings, title, onProgress ? proxy(onProgress) : undefined),
    async () =>
      buildBookletPdf(new Uint8Array(await source.arrayBuffer()), settings, title, {
        signal,
        onProgress,
      }),
  );
}

export function makeCalibrationPdf(input: CalibrationInput): Promise<Uint8Array> {
  return run(
    undefined,
    (api) => api.calibration(input),
    () => buildCalibrationPdf(input),
  );
}
