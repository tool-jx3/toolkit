/** 捏草模的執行者：能用 Worker 就在背景做，一次一個，只做最新的那一個 */
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import type { Pose2 } from './check';
import { buildDraft, type Draft, type HullOptions } from './hull';
import type { HullApi } from './hull.worker';

let worker: WorkerHandle<HullApi> | null = null;
const spawn = (): WorkerHandle<HullApi> | null => {
  if (!canUseWorker()) return null;
  try {
    return wrapWorker<HullApi>(
      new Worker(new URL('./hull.worker.ts', import.meta.url), { type: 'module', name: '捏草模' }),
    );
  } catch {
    return null;
  }
};
export async function makeDraft(views: readonly Pose2[], o: HullOptions): Promise<Draft> {
  worker ??= spawn();
  if (!worker) {
    await new Promise((r) => setTimeout(r, 16));
    return buildDraft(views, o);
  }
  return (await worker.api.build([...views], o)) as Draft;
}
