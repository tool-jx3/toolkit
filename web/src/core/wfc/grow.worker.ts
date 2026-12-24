import { exposeApi } from '@/core/worker';
import {
  type Grid,
  type Grown,
  type GrowOptions,
  grow,
  type LearnOptions,
  type LearnProblem,
  learn,
} from './index';

export interface GrowRequest {
  sample: Grid;
  learn: LearnOptions;
  grow: GrowOptions;
}
const api = {
  grow(job: GrowRequest): Grown | LearnProblem {
    const k = learn(job.sample, job.learn);
    return typeof k === 'string' ? k : grow(k, job.grow);
  },
};
export type GrowWorkerApi = typeof api;
exposeApi(api);
