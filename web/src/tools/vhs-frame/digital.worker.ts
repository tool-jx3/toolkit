/**
 * 數位攝影的 Worker（2026-12-09，規格 F114、D55）：相機、壓縮與預測影格都在這裡一格一格算，主執行緒不卡。
 * 做法在 digitalEngine.ts；算好的格以主執行緒給的 proxy 送回去（畫面的緩衝區轉移，不複製）。
 */
import { exposeApi, transfer } from '@/core/worker';
import { createDigitalEngine, type DigitalEvent, type DigitalWorkerApi } from './digitalEngine';
import { nextTask } from './tasks';

let listener: ((e: DigitalEvent) => unknown) | null = null;

const engine = createDigitalEngine((e, list) => {
  /* proxy 的呼叫回傳 Promise；送不到（主執行緒已經結束這個 Worker）時不理會 */
  void Promise.resolve(listener?.(transfer(e, list))).catch(() => undefined);
}, nextTask);

const api: DigitalWorkerApi = {
  listen(cb) {
    listener = cb;
  },
  run: (job) => engine.run(job),
};

exposeApi(api);
