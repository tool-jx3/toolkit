/** 做衣服的執行者：能用 Worker 就在背景做；設定一直變時先給粗的，停下來再給細的。 */
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import type { Figure } from './body';
import { dressUp, type Wardrobe } from './dress';
import type { DressApi } from './dress.worker';
import type { Outfit } from './wear';

export interface Order {
  body: Figure;
  outfit: Outfit;
}
export interface Dresser {
  want(o: Order): void;
  dispose(): void;
}
const spawn = (): WorkerHandle<DressApi> | null => {
  if (!canUseWorker()) return null;
  try {
    return wrapWorker<DressApi>(
      new Worker(new URL('./dress.worker.ts', import.meta.url), { type: 'module', name: '做衣服' }),
    );
  } catch {
    return null;
  }
};
const pause = () => new Promise((r) => setTimeout(r, 16));

export function createDresser(
  onDone: (o: Order, w: Wardrobe, fine: boolean) => void,
  onError: (e: unknown) => void,
): Dresser {
  let worker = spawn();
  let next: Order | null = null;
  let running = false;
  let dead = false;
  const make = async (o: Order, coarse: boolean): Promise<Wardrobe> => {
    if (worker) return (await worker.api.dress(o.body, o.outfit, coarse)) as Wardrobe;
    await pause();
    return dressUp(o.body, o.outfit, coarse);
  };
  const run = async () => {
    if (running) return;
    running = true;
    try {
      while (next && !dead) {
        const o: Order = next;
        next = null;
        try {
          const quick = await make(o, true);
          if (dead) return;
          onDone(o, quick, false);
          /* 還在拖滑桿：細的先不做 */
          if (next) continue;
          const fine = await make(o, false);
          if (!dead && !next) onDone(o, fine, true);
        } catch (e) {
          if (!dead) onError(e);
        }
      }
    } finally {
      running = false;
    }
  };
  return {
    want(o) {
      next = o;
      void run();
    },
    dispose() {
      dead = true;
      worker?.terminate();
      worker = null;
    },
  };
}
