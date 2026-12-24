/** 立體預覽的執行者：能用 Worker 就在背景算；設定又變了就換成新的那一件，舊的不再顯示。 */
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { createHost, type Garment, type Job, type Shown } from './sim';
import type { SimApi } from './sim.worker';

interface Api {
  load(job: Job): Promise<Garment>;
  frame(most: number, budget: number): Promise<Shown | null>;
}
function spawn(): WorkerHandle<SimApi> | null {
  if (!canUseWorker()) return null;
  try {
    return wrapWorker<SimApi>(
      new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module', name: '服裝紙型' }),
    );
  } catch {
    return null;
  }
}
function local(): Api {
  const host = createHost();
  return { load: async (j) => host.load(j), frame: async (m, b) => host.frame(m, b) };
}
export interface Dresser {
  want(job: Job): void;
  dispose(): void;
}
/** 衣服剛縫好、還沒貼到身上的樣子不好看：先算這麼多格才換上去 */
const HIDDEN = 34;

export function createDresser(on: {
  start: () => void;
  garment: (g: Garment, f: Shown) => void;
  frame: (f: Shown) => void;
  fail: (e: unknown) => void;
}): Dresser {
  let handle = spawn();
  let api: Api = handle ? (handle.api as unknown as Api) : local();
  let turn = 0;
  let want: Job | null = null;
  let running = false;
  let gone = false;
  const run = async () => {
    if (running) return;
    running = true;
    while (want && !gone) {
      const job: Job = want;
      want = null;
      const mine = turn;
      try {
        const g = await api.load(job);
        let f: Shown | null = null;
        if (mine === turn) f = await api.frame(HIDDEN, 1500);
        if (mine !== turn || !f || gone) continue;
        on.garment(g, f);
        while (!f.still && mine === turn && !gone) {
          f = await api.frame(6, 45);
          if (!f || mine !== turn || gone) break;
          on.frame(f);
          /* 不在背景算的時候，讓畫面喘口氣 */
          if (!handle) await new Promise((r) => setTimeout(r, 4));
        }
      } catch (e) {
        if (gone) break;
        handle?.terminate();
        handle = null;
        api = local();
        if (mine === turn) on.fail(e);
      }
    }
    running = false;
  };
  return {
    want(job) {
      turn++;
      want = job;
      on.start();
      void run();
    },
    dispose() {
      gone = true;
      handle?.terminate();
    },
  };
}
