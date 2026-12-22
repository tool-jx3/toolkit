/** 產生聲音與頻譜圖的 Worker */
import { renderAmbience } from '@/core/audio/ambience';
import { exposeApi, transfer } from '@/core/worker';
import { type JobInput, type JobResult, job } from './job';

const api = {
  run(p: JobInput): JobResult {
    const r = job(p, renderAmbience);
    return transfer(r, [r.pcm.buffer, r.image.buffer]);
  },
};
export type SpectroWorkerApi = typeof api;
exposeApi(api);
