/** 在背景縫零件 */
import { exposeApi, transfer } from '@/core/worker';
import { makeAll } from './catalog';
import type { Made } from './kit';

const api = {
  make(key: string): Made[] {
    const out = makeAll(key);
    return transfer(
      out,
      out.flatMap((m) => [m.position.buffer, m.normal.buffer, m.index.buffer, m.extra.buffer]),
    );
  },
};
export type BoothWorkerApi = typeof api;
exposeApi(api);
