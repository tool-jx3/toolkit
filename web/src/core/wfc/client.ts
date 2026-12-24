/** 在 Worker 裡長；同一時間只留最後一次（換了設定，前一次就不算了） */
import { type WorkerHandle, wrapWorker } from '@/core/worker';
import type { GrowRequest, GrowWorkerApi } from './grow.worker';
import type { Grown, LearnProblem } from './index';

export type { GrowRequest } from './grow.worker';

let worker: WorkerHandle<GrowWorkerApi> | null = null;
let busy = 0;
export async function growAway(job: GrowRequest): Promise<Grown | LearnProblem> {
  /* 前一次還沒好：關掉重開，不用等它 */
  if (busy && worker) {
    worker.terminate();
    worker = null;
    busy = 0;
  }
  worker ??= wrapWorker<GrowWorkerApi>(
    new Worker(new URL('./grow.worker.ts', import.meta.url), { type: 'module', name: 'grow' }),
  );
  const mine = worker;
  busy++;
  try {
    return await mine.api.grow(job);
  } catch (e) {
    if (worker === mine) worker = null;
    throw e;
  } finally {
    if (worker === mine) busy--;
  }
}
