/** 開擲骰的 Worker、等結果、卡住時重開；系統的說明載過一次就記著（不存檔） */
import { create } from 'zustand';
import { WorkerFailedError, type WorkerHandle, wrapWorker } from '@/core/worker';
import type { DiceWorkerApi } from './dice.worker';

export interface Guide {
  help: string;
  commands: string[];
}
export const useGuides = create<{
  /** 系統 id → 說明 */
  guides: Record<string, Guide>;
  loading: string | null;
  error: string | null;
}>(() => ({ guides: {}, loading: null, error: null }));

let worker: WorkerHandle<DiceWorkerApi> | null = null;
const start = () =>
  wrapWorker<DiceWorkerApi>(
    new Worker(new URL('./dice.worker.ts', import.meta.url), { type: 'module', name: 'bcdice' }),
  );
/** 做一件事；太久沒回來（指令太大）就關掉 Worker，下一次重新開 */
export async function askDice<T>(
  job: (api: WorkerHandle<DiceWorkerApi>['api']) => Promise<T>,
  seconds = 30,
): Promise<T> {
  worker ??= start();
  const mine = worker;
  let timer = 0;
  try {
    return await Promise.race([
      job(mine.api),
      new Promise<never>((_, fail) => {
        timer = window.setTimeout(() => {
          mine.terminate();
          if (worker === mine) worker = null;
          fail(new Error('等太久了，先停下來。骰子數量或次數少一點再試一次。'));
        }, seconds * 1000);
      }),
    ]);
  } catch (e) {
    if (e instanceof WorkerFailedError && worker === mine) worker = null;
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
export async function openSystem(id: string): Promise<void> {
  if (useGuides.getState().guides[id]) return;
  useGuides.setState({ loading: id, error: null });
  try {
    const guide = await askDice((api) => api.open(id), 60);
    useGuides.setState((s) => ({ guides: { ...s.guides, [id]: guide } }));
  } catch {
    useGuides.setState({ error: '這個系統的檔案下載不到，請檢查網路再試一次。' });
  } finally {
    useGuides.setState((s) => (s.loading === id ? { loading: null } : {}));
  }
}
