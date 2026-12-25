/** 在背景長髮絲、做造型、算晃動 */
import { exposeApi } from '@/core/worker';
import { desk } from './desk';

const api = desk();
export type HairApi = typeof api;
exposeApi(api);
