/** 在背景做衣服 */
import { exposeApi } from '@/core/worker';
import type { Figure } from './body';
import { dressUp } from './dress';
import type { Outfit } from './wear';

const api = {
  /** 身體做好會留著下次用，所以用複製的，不把記憶體交出去 */
  dress: (fig: Figure, outfit: Outfit, coarse: boolean) => dressUp(fig, outfit, coarse),
};
export type DressApi = typeof api;
exposeApi(api);
