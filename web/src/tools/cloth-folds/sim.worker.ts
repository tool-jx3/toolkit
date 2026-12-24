/** 在背景算布 */
import type { Wind } from '@/core/cloth';
import type { Figure, Thing } from '@/core/doll/doc';
import { exposeApi, transfer } from '@/core/worker';
import { createHost } from './host';
import type { Job, Motion } from './play';

const host = createHost();
const api = {
  load: (job: Job, wind: Wind, motion: Motion) => host.load(job, wind, motion),
  frame(most: number, budget: number) {
    const f = host.frame(most, budget);
    return f && transfer(f, [f.x.buffer, f.pose.buffer]);
  },
  moveTo: (f: Figure, things: readonly Thing[]) => host.moveTo(f, things),
  setWind: (w: Wind) => host.setWind(w),
  setMotion: (m: Motion) => host.setMotion(m),
  grab: (id: string, i: number) => host.grab(id, i),
  drag: (id: string, to: [number, number, number]) => host.drag(id, to),
  release: (id?: string) => host.release(id),
};
export type SimApi = typeof api;
exposeApi(api);
