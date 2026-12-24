/** 做好的人體（規格 3.12）：同一個體型只做一次；細的在 Worker 裡做，還沒好時先給粗的。 */
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { BIND_HAND, bindPose, buildHuman, type Human } from './human';
import type { HumanWorker } from './human.worker';
import { BODY_KEYS, type Body, metricsOf } from './skeleton';
import type { Skin } from './skin';

export type { Human } from './human';

const KEEP = 8;
/** 體型停下來多久才開始做細的（毫秒） */
const REST = 160;
const fine = new Map<string, Human>();
const rough = new Map<string, Human>();

const keyOf = (b: Body) => BODY_KEYS.map((k) => b[k]).join();
function keep(map: Map<string, Human>, key: string, body: Body, skins: readonly Skin[]): Human {
  const m = metricsOf(body);
  const out: Human = { m, bind: bindPose(m), fingers: BIND_HAND, skins };
  map.delete(key);
  if (map.size >= KEEP) map.delete(map.keys().next().value!);
  map.set(key, out);
  return out;
}
/** 最近用到的放在後面，不會先被丟掉 */
function recent(map: Map<string, Human>, key: string): Human | null {
  const v = map.get(key);
  if (!v) return null;
  map.delete(key);
  map.set(key, v);
  return v;
}

/** 一定是細的（匯出）：沒有就當場做 */
export function humanOf(body: Body): Human {
  const key = keyOf(body);
  return recent(fine, key) ?? keep(fine, key, body, buildHuman(body));
}

let worker: WorkerHandle<HumanWorker> | null = null;
let broken = false;
async function inWorker(body: Body): Promise<Skin[]> {
  if (!broken && canUseWorker()) {
    try {
      worker ??= wrapWorker<HumanWorker>(
        new Worker(new URL('./human.worker.ts', import.meta.url), {
          type: 'module',
          name: '做人體',
        }),
      );
      return await worker.api.build(body);
    } catch {
      broken = true;
      worker?.terminate();
      worker = null;
    }
  }
  return buildHuman(body);
}

/** 預覽用：馬上給現在有的，細的做好了再叫 `ready` */
export class HumanMaker {
  private readonly waiting = new Map<string, number>();
  private readonly making = new Set<string>();
  private off = false;
  constructor(private readonly ready: () => void) {}

  get(body: Body): Human {
    const key = keyOf(body);
    const done = recent(fine, key);
    if (done) return done;
    if (!this.waiting.has(key) && !this.making.has(key)) {
      /* 還在拖滑桿：前一個體型不用做細的了 */
      for (const [k, t] of this.waiting) {
        window.clearTimeout(t);
        this.waiting.delete(k);
      }
      this.waiting.set(
        key,
        window.setTimeout(() => {
          this.waiting.delete(key);
          void this.make(key, { ...body });
        }, REST),
      );
    }
    return recent(rough, key) ?? keep(rough, key, body, buildHuman(body, true));
  }
  private async make(key: string, body: Body): Promise<void> {
    this.making.add(key);
    const skins = await inWorker(body);
    this.making.delete(key);
    if (!fine.has(key)) keep(fine, key, body, skins);
    if (!this.off) this.ready();
  }
  dispose(): void {
    this.off = true;
    for (const t of this.waiting.values()) window.clearTimeout(t);
    this.waiting.clear();
  }
}
