/** 做衣服的執行者：能用 Worker 就在背景做；設定一直變時先給粗的，停下來再給細的。 */
import { Vector3 } from 'three';
import type { Joint } from '@/core/doll/skeleton';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import { setModelFile } from './anime/person';
import { dressUp, type Order, type Wardrobe } from './dress';
import type { DressApi } from './dress.worker';
import type { Raw } from './pieces/raw';
import { setRealFile } from './real/person';
import { setVroidFile } from './vroid/person';
import type { Sex } from './vroid/sizes';

export type { Order };
export interface Dresser {
  want(o: Order): void;
  /** 換人體模型檔（使用者載入的）；null＝拿掉 */
  model(bytes: Uint8Array | null): Promise<void>;
  /** 寫實人體的資料 */
  real(bytes: Uint8Array | null): Promise<void>;
  /** VRoid 素體的資料 */
  vroid(sex: Sex, bytes: Uint8Array): Promise<void>;
  /** 使用者載入的服裝檔；null＝拿掉 */
  piece(id: string, raw: Raw | null): Promise<void>;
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
    if (worker) return settle(o, (await worker.api.dress(o, coarse)) as Wardrobe);
    await pause();
    return dressUp(o, coarse);
  };
  /** 背景傳回來的是複製的：同一個身體用同一份，畫面才知道頭髮不用重做 */
  let last: Wardrobe | null = null;
  const settle = (o: Order, w: Wardrobe): Wardrobe => {
    if (!w.body.mold) return { ...w, body: o.body };
    if (w.body.mold.id === last?.body.mold?.id) return { ...w, body: last.body, face: last.face };
    /* 傳過來的點只剩數字，要換回 three.js 的點才能算 */
    const { metrics } = w.body.mold;
    for (const list of [metrics.rest, metrics.offset])
      for (const [k, p] of Object.entries(list)) list[k as Joint] = new Vector3(p.x, p.y, p.z);
    last = w;
    return w;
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
    async model(bytes) {
      last = null;
      if (worker) await worker.api.model(bytes);
      else setModelFile(bytes);
    },
    async real(bytes) {
      last = null;
      if (worker) await worker.api.real(bytes);
      else setRealFile(bytes);
    },
    async vroid(sex, bytes) {
      last = null;
      if (worker) await worker.api.vroid(sex, bytes);
      else setVroidFile(sex, bytes);
    },
    /* 沒有背景時用畫面這邊的同一份 */
    async piece(id, raw) {
      if (worker) await worker.api.piece(id, raw);
    },
    dispose() {
      dead = true;
      worker?.terminate();
      worker = null;
    },
  };
}
