/** 零件庫：要用的零件交給 Worker 做，做好的留著。不能用 Worker 就在主執行緒一件一件做。 */
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import type { BoothWorkerApi } from './booth.worker';
import { makeAll } from './catalog';
import { dropGeometry } from './doll';
import type { Made } from './kit';

/** 最多留幾件，超過就丟掉最久沒用的 */
const KEEP = 260;
const spawn = (): WorkerHandle<BoothWorkerApi> | null => {
  if (!canUseWorker()) return null;
  try {
    return wrapWorker<BoothWorkerApi>(
      new Worker(new URL('./booth.worker.ts', import.meta.url), {
        type: 'module',
        name: '動物玩偶',
      }),
    );
  } catch {
    return null;
  }
};
export class PartStore {
  private made = new Map<string, readonly Made[]>();
  private failed = new Set<string>();
  private queue: string[] = [];
  private doing = new Set<string>();
  private workers: (WorkerHandle<BoothWorkerApi> | null)[];
  private free: number[];
  private wake = new Set<() => void>();
  /** 每做好一件加一 */
  version = 0;

  constructor() {
    const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
    const first = spawn();
    this.workers = first ? [first, ...Array.from({ length: n - 1 }, spawn)] : [null];
    this.free = this.workers.map((_, i) => i);
  }
  /** 拿一件；還沒做就排進去 */
  get = (key: string): readonly Made[] | undefined => {
    const hit = this.made.get(key);
    if (hit) {
      this.made.delete(key);
      this.made.set(key, hit);
      return hit;
    }
    if (!this.doing.has(key) && !this.queue.includes(key)) {
      this.queue.push(key);
      queueMicrotask(this.next);
    }
    return undefined;
  };
  has = (key: string): boolean => this.made.has(key);
  /** 還在做幾件 */
  get waiting(): number {
    return this.queue.length + this.doing.size;
  }
  /** 只做這些；之前排的不要了（正在做的做完） */
  only(keys: ReadonlySet<string>): void {
    this.queue = this.queue.filter((k) => keys.has(k));
  }
  subscribe = (f: () => void): (() => void) => {
    this.wake.add(f);
    return () => this.wake.delete(f);
  };
  private next = (): void => {
    while (this.free.length && this.queue.length) {
      const who = this.free.shift() as number;
      const key = this.queue.shift() as string;
      this.doing.add(key);
      void this.run(who, key);
    }
  };
  private async run(who: number, key: string): Promise<void> {
    let out: readonly Made[] = [];
    try {
      const w = this.workers[who];
      if (w) out = (await w.api.make(key)) as Made[];
      else {
        await new Promise((r) => setTimeout(r, 0));
        out = makeAll(key);
      }
    } catch {
      /* 這一件做不出來：當作沒有，其他的照樣 */
      if (!this.failed.has(key)) {
        this.failed.add(key);
        this.queue.push(key);
        this.doing.delete(key);
        this.free.push(who);
        this.next();
        return;
      }
    }
    this.doing.delete(key);
    this.free.push(who);
    this.made.set(key, out);
    this.version++;
    this.next();
    for (const f of this.wake) f();
  }
  /** 太多就丟；needed 是現在畫面上的 */
  trim(needed: ReadonlySet<string>): void {
    for (const [k, list] of this.made) {
      if (this.made.size <= KEEP) return;
      if (needed.has(k)) continue;
      this.made.delete(k);
      for (const m of list) dropGeometry(m);
    }
  }
  /** 等這些全部做好 */
  async ready(keys: Iterable<string>, signal?: AbortSignal): Promise<void> {
    const all = [...keys];
    while (all.some((k) => !this.get(k))) {
      if (signal?.aborted) throw new DOMException('取消', 'AbortError');
      await new Promise<void>((ok) => {
        const off = this.subscribe(() => {
          off();
          ok();
        });
      });
    }
  }
  dispose(): void {
    for (const w of this.workers) w?.terminate();
    this.workers = [null];
    this.queue = [];
    this.wake.clear();
  }
}
