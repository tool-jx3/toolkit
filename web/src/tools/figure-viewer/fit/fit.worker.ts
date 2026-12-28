/** 在背景找關節、算份量（規格 3.10） */
import { exposeApi, transfer } from '@/core/worker';
import type { Shape } from './grid';
import type { Points } from './joints';
import { type Found, findIn, weighIn } from './work';

const api = {
  find: (shape: Shape): Found => findIn(shape),
  weigh(shape: Shape, points: Points) {
    const w = weighIn(shape, points);
    return transfer(w, [w.skinIndex.buffer, w.skinWeight.buffer]);
  },
};
export type FitApi = typeof api;
exposeApi(api);
