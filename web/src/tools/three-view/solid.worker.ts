/** 做立體的 Worker：解析度高的時候要好幾秒，畫面照樣可以動、可以取消（主執行緒直接結束這個 Worker）。 */
import { exposeApi, transfer } from '@/core/worker';
import { type BuildRequest, type BuiltSolid, buildAll } from './build';

const api = {
  build(request: BuildRequest): BuiltSolid {
    const r = buildAll(request);
    return transfer(r, [
      r.volume.cells.buffer as ArrayBuffer,
      r.surface.position.buffer,
      r.surface.normal.buffer,
      r.surface.plinth.buffer,
      r.surface.index.buffer,
    ]);
  },
};

export type SolidWorkerApi = typeof api;

exposeApi(api);
