/** 逐像素工作的入口：能開 Worker 就在 Worker 裡做（畫面不卡），不能就在主執行緒做，結果相同 */
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { createPixelApi, type PixelApi } from './pixelApi';

export class StoppedError extends Error {
  constructor() {
    super('已取消。');
    this.name = 'StoppedError';
  }
}

export class PixelWorker {
  private handle: WorkerHandle<PixelApi> | null = null;
  private local: PixelApi | null = null;
  private broken = !canUseWorker();
  /** 還沒算完的（停下時讓它們以取消結束：Worker 結束後不會再回覆） */
  private readonly waiting = new Set<(e: unknown) => void>();

  async call<K extends keyof PixelApi>(
    name: K,
    ...args: Parameters<PixelApi[K]>
  ): Promise<ReturnType<PixelApi[K]>> {
    if (!this.broken) {
      try {
        if (!this.handle) {
          const w = new Worker(new URL('./pixels.worker.ts', import.meta.url), {
            type: 'module',
            name: '插圖調整',
          });
          w.addEventListener('error', () => {
            this.broken = true;
          });
          this.handle = wrapWorker<PixelApi>(w);
        }
        const run = this.handle.api[name] as unknown as (
          ...a: Parameters<PixelApi[K]>
        ) => Promise<ReturnType<PixelApi[K]>>;
        return await new Promise<ReturnType<PixelApi[K]>>((resolve, reject) => {
          this.waiting.add(reject);
          run(...args)
            .then(resolve, reject)
            .finally(() => this.waiting.delete(reject));
        });
      } catch (e) {
        if (!this.broken || e instanceof StoppedError) throw e;
      }
    }
    this.local ??= createPixelApi();
    const run = this.local[name] as (...a: Parameters<PixelApi[K]>) => ReturnType<PixelApi[K]>;
    return run(...args);
  }
  /** 停下正在算的（下次用時重開） */
  stop(): void {
    this.handle?.terminate();
    this.handle = null;
    const list = [...this.waiting];
    this.waiting.clear();
    for (const reject of list) reject(new StoppedError());
  }
}
