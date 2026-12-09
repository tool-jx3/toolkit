/**
 * 編碼的 Worker 池：最多 size 個 Worker 同時編（每個一次一塊）。Worker 開不起來、載不到、執行時壞掉（WorkerFailedError）時
 * 改在主執行緒編（之後的塊也是）。close() 結束所有 Worker（取消時）。
 */
import { abortable, abortError } from '@/core/encode';
import {
  canUseWorker,
  transfer,
  WorkerFailedError,
  type WorkerHandle,
  wrapWorker,
} from '@/core/worker';
import { encodeTile, type TileJob, type TileResult } from './encodeTile';
import { type DecodeOutcome, readSource, SourceError, type SourceImage } from './source';
import type { SplitWorkerApi } from './split.worker';

export interface TilePool {
  /** 同時能編幾塊 */
  readonly size: number;
  encode(job: TileJob, signal?: AbortSignal): Promise<TileResult>;
  close(): void;
}

/** 同時幾個 Worker：核心數 − 1，1～3 個 */
export function poolSize(cores = globalThis.navigator?.hardwareConcurrency ?? 2): number {
  return Math.max(1, Math.min(3, (cores || 2) - 1));
}

function startWorker(): WorkerHandle<SplitWorkerApi> {
  return wrapWorker<SplitWorkerApi>(
    new Worker(new URL('./split.worker.ts', import.meta.url), { type: 'module', name: '大圖分割' }),
  );
}

/** 主執行緒版（測試、不能開 Worker 的環境） */
export function mainThreadPool(size = 1): TilePool {
  return {
    size,
    encode: (job, signal) => abortable(encodeTile(job), signal),
    close() {},
  };
}

export function openPool(size = poolSize()): TilePool {
  if (!canUseWorker()) return mainThreadPool(1);
  const idle: WorkerHandle<SplitWorkerApi>[] = [];
  const all: WorkerHandle<SplitWorkerApi>[] = [];
  let broken = false;
  let closed = false;
  const take = (): WorkerHandle<SplitWorkerApi> => {
    const w = idle.pop();
    if (w) return w;
    const n = startWorker();
    all.push(n);
    return n;
  };
  return {
    size,
    async encode(job, signal) {
      if (closed || signal?.aborted) throw abortError();
      if (broken) return abortable(encodeTile(job), signal);
      let w: WorkerHandle<SplitWorkerApi>;
      try {
        w = take();
      } catch {
        broken = true;
        return abortable(encodeTile(job), signal);
      }
      /* 影格轉移給 Worker（不複製）：Worker 壞掉時這份影格就拿不回來了，呼叫端重切一次再交給主執行緒（WorkerFailedError） */
      try {
        const moved = transfer(
          job,
          job.frames.map((f) => f.buffer),
        );
        const r = await abortable(w.api.encode(moved) as Promise<TileResult>, signal);
        idle.push(w);
        return r;
      } catch (e) {
        if (e instanceof WorkerFailedError) {
          broken = true;
          w.terminate();
          throw e;
        }
        if (!closed) idle.push(w);
        throw e;
      }
    },
    close() {
      closed = true;
      for (const w of all) w.terminate();
      all.length = 0;
      idle.length = 0;
    },
  };
}

/**
 * 在 Worker 裡讀檔、解碼原圖（8,000 × 8,000 的 PNG 約好幾秒，不卡畫面）；Worker 開不起來或壞掉時在主執行緒解碼。
 * 讀不了時丟 SourceError（和主執行緒版相同）。
 */
export async function readSourceOffThread(file: Blob, maxBytes: number): Promise<SourceImage> {
  if (!canUseWorker()) return readSource(file, maxBytes);
  let w: WorkerHandle<SplitWorkerApi>;
  try {
    w = startWorker();
  } catch {
    return readSource(file, maxBytes);
  }
  let r: DecodeOutcome;
  try {
    r = (await w.api.decode(file, maxBytes)) as DecodeOutcome;
  } catch {
    return readSource(file, maxBytes);
  } finally {
    w.terminate();
  }
  if (r.ok) return r.source;
  throw new SourceError(r.code, r.problem);
}
