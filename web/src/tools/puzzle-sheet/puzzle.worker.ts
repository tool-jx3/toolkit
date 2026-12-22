/** 產生題目的 Worker：大的找字、專家級數獨、40 × 40 的數織要算一陣子，畫面照常可以操作 */
import { exposeApi } from '@/core/worker';
import { type MakeRequest, makePuzzle } from './make';

const api = { make: (q: MakeRequest) => makePuzzle(q) };
export type PuzzleWorkerApi = typeof api;

exposeApi(api);
