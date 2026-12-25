/** 在背景把衣服縫起來、讓它垂好 */
import { exposeApi, transfer } from '@/core/worker';
import { createHost, type Job } from './sim';

const host = createHost();
const api = {
  load: (job: Job) => host.load(job),
  frame(most: number, budget: number) {
    const f = host.frame(most, budget);
    return f && transfer(f, [f.x.buffer]);
  },
};
export type SimApi = typeof api;
exposeApi(api);
