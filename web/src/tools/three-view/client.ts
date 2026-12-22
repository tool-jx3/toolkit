/**
 * 做立體的執行者：在 Worker 裡做，新的要求來了、按了取消就結束舊的 Worker 重開（真的停下來）。
 * Worker 不能用（極舊的瀏覽器、被擋）時在主執行緒做，結果相同。
 */
import { abortError } from '@/core/encode/cancel';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { type BuildRequest, type BuiltSolid, buildAll } from './build';
import type { SolidWorkerApi } from './solid.worker';

let handle: WorkerHandle<SolidWorkerApi> | null = null;
let busy = false;
let broken = !canUseWorker();
/** 進行中的那一次被換掉、取消時叫它 */
let giveUp: (() => void) | null = null;

function spawn(): WorkerHandle<SolidWorkerApi> {
  return wrapWorker<SolidWorkerApi>(
    new Worker(new URL('./solid.worker.ts', import.meta.url), {
      type: 'module',
      name: '三視錯視立體',
    }),
  );
}

/** 停下進行中的（沒有時不做事） */
export function cancelBuild(): void {
  if (!busy) return;
  handle?.terminate();
  handle = null;
  busy = false;
  giveUp?.();
  giveUp = null;
}

export async function requestBuild(request: BuildRequest): Promise<BuiltSolid> {
  cancelBuild();
  if (!broken) {
    let mine: WorkerHandle<SolidWorkerApi> | null = null;
    try {
      handle ??= spawn();
      mine = handle;
      busy = true;
      const stopped = new Promise<never>((_, reject) => {
        giveUp = () => reject(abortError());
      });
      const built = await Promise.race([mine.api.build(request) as Promise<BuiltSolid>, stopped]);
      busy = false;
      giveUp = null;
      return built;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') throw e;
      /* Worker 載不到、出錯：之後都在主執行緒做 */
      broken = true;
      busy = false;
      giveUp = null;
      if (mine === handle) handle = null;
      mine?.terminate();
    }
  }
  return buildAll(request);
}
