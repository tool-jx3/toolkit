/** 在背景捏草模（規格 3.3） */
import { exposeApi, transfer } from '@/core/worker';
import type { Pose2 } from './check';
import { buildDraft, type Draft, type HullOptions } from './hull';

const api = {
  build(views: Pose2[], o: HullOptions): Draft {
    const d = buildDraft(views, o);
    return transfer(d, [d.position.buffer, d.normal.buffer, d.uv.buffer, d.index.buffer]);
  },
};
export type HullApi = typeof api;
exposeApi(api);
