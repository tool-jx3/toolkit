/**
 * 做模型的執行者：能用 Worker 就在背景做，不能用就在主執行緒做（結果相同）。
 * 預覽先做粗的、再做細的；設定又變了就放棄舊的，做到一半的 Worker 直接結束。
 */
import { abortError } from '@/core/encode/cancel';
import { type Meshed, stlOf } from '@/core/sdf';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import type { Plate } from './base';
import { type MiniSpec, meshOf } from './figure';
import type { MiniWorkerApi } from './mini.worker';

function spawn(): WorkerHandle<MiniWorkerApi> | null {
  if (!canUseWorker()) return null;
  try {
    return wrapWorker<MiniWorkerApi>(
      new Worker(new URL('./mini.worker.ts', import.meta.url), {
        type: 'module',
        name: '冒險者棋子',
      }),
    );
  } catch {
    return null;
  }
}
const pause = () => new Promise((r) => setTimeout(r, 20));

export interface Job {
  spec: MiniSpec;
  plate: Plate | null;
  /** 先後做哪幾種粗細（mm） */
  cells: readonly number[];
}
export interface Builder {
  want(job: Job): void;
  dispose(): void;
}
export function createBuilder(
  onMesh: (m: Meshed, last: boolean) => void,
  onError: (e: unknown) => void,
): Builder {
  let worker = spawn();
  let turn = 0;
  let working = false;
  const run = async (job: Job) => {
    const mine = ++turn;
    if (working) {
      /* 舊的還在算：不等它 */
      worker?.terminate();
      worker = worker ? spawn() : null;
    }
    working = true;
    try {
      for (const [i, cell] of job.cells.entries()) {
        let m: Meshed;
        if (worker) m = (await worker.api.mesh(job.spec, cell, job.plate)) as Meshed;
        else {
          await pause();
          if (mine !== turn) return;
          m = meshOf(job.spec, cell, job.plate);
        }
        if (mine !== turn) return;
        onMesh(m, i === job.cells.length - 1);
      }
    } catch (e) {
      if (mine === turn) onError(e);
    } finally {
      if (mine === turn) working = false;
    }
  };
  return {
    want: (job) => void run(job),
    dispose: () => {
      turn++;
      worker?.terminate();
      worker = null;
    },
  };
}

/** 開一個新的 Worker 做一件事；取消時直接結束它 */
async function once<R>(
  signal: AbortSignal | undefined,
  far: (api: WorkerHandle<MiniWorkerApi>['api']) => Promise<R>,
  here: () => R,
): Promise<R> {
  if (signal?.aborted) throw abortError();
  const w = spawn();
  if (!w) {
    await pause();
    return here();
  }
  let stop: (() => void) | undefined;
  try {
    return await Promise.race([
      far(w.api),
      new Promise<never>((_, reject) => {
        stop = () => reject(abortError());
        signal?.addEventListener('abort', stop, { once: true });
      }),
    ]);
  } finally {
    if (stop) signal?.removeEventListener('abort', stop);
    w.terminate();
  }
}
export const makeMesh = (spec: MiniSpec, cell: number, plate: Plate | null, signal?: AbortSignal) =>
  once<Meshed>(
    signal,
    (api) => api.mesh(spec, cell, plate) as Promise<Meshed>,
    () => meshOf(spec, cell, plate),
  );
export interface StlResult {
  bytes: Uint8Array<ArrayBuffer>;
  stats: Meshed['stats'];
  faces: number;
}
export const makeStl = (spec: MiniSpec, cell: number, plate: Plate | null, signal?: AbortSignal) =>
  once<StlResult>(
    signal,
    (api) => api.stl(spec, cell, plate) as Promise<StlResult>,
    () => {
      const { mesh, stats } = meshOf(spec, cell, plate);
      return { bytes: stlOf(mesh, 'hero-mini (mm, Z up)'), stats, faces: mesh.index.length / 3 };
    },
  );
