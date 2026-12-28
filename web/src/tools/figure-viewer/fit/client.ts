/** 找關節、算份量：能用 Worker 就在背景做 */
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import type { FitApi } from './fit.worker';
import type { Shape } from './grid';
import type { Points } from './joints';
import type { Weights } from './weigh';
import { type Found, findIn, weighIn } from './work';

let worker: WorkerHandle<FitApi> | null = null;
const spawn = (): WorkerHandle<FitApi> | null => {
  if (!canUseWorker()) return null;
  try {
    return wrapWorker<FitApi>(
      new Worker(new URL('./fit.worker.ts', import.meta.url), { type: 'module', name: '裝骨架' }),
    );
  } catch {
    return null;
  }
};
export async function find(shape: Shape): Promise<Found> {
  worker ??= spawn();
  return worker ? ((await worker.api.find(shape)) as Found) : findIn(shape);
}
export async function weights(shape: Shape, points: Points): Promise<Weights> {
  worker ??= spawn();
  return worker ? ((await worker.api.weigh(shape, points)) as Weights) : weighIn(shape, points);
}
