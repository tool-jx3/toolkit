/** 出題的 Worker：大房間、困難的題目要試很多次（一兩秒），放在背景做 */
import { exposeApi } from '@/core/worker';
import { generate } from './generate';

const api = { generate };
export type GenerateWorkerApi = typeof api;
exposeApi(api);
