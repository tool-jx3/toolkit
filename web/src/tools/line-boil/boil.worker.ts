/**
 * 抖動的 Worker：分析原圖、畫每一張都在這裡做，主畫面不會卡住（規格 4、D7）。
 * 作業圖與遮罩各記最新的一份（key 對不上的要求回傳 null，呼叫端會重送）。
 */
import { exposeApi, transfer } from '@/core/worker';
import { type Analysis, analyze } from './analysis';
import { renderFrame } from './frame';
import type { BoilParams } from './model';

let work: { key: string; analysis: Analysis } | null = null;
let mask: { key: string; data: Uint8Array | null } = { key: '', data: null };

export interface FrameJob {
  workKey: string;
  maskKey: string;
  params: BoilParams;
  seed: number;
  frame: number;
}

export interface FrameResult {
  frame: number;
  rgba: Uint8ClampedArray<ArrayBuffer>;
  /** 這一張花的時間（毫秒；第一次用到線稿訊號、塗色層時含分析） */
  ms: number;
}

const api = {
  /** 換作業圖：分析一次 */
  load(key: string, width: number, height: number, rgba: Uint8ClampedArray): number {
    const t0 = performance.now();
    work = { key, analysis: analyze({ width, height, rgba }) };
    return performance.now() - t0;
  },
  setMask(key: string, data: Uint8Array | null): void {
    mask = { key, data };
  },
  render(job: FrameJob): FrameResult | null {
    if (!work || work.key !== job.workKey || mask.key !== job.maskKey) return null;
    const t0 = performance.now();
    const rgba = renderFrame(work.analysis, job.params, job.seed, job.frame, { mask: mask.data });
    return transfer({ frame: job.frame, rgba, ms: performance.now() - t0 }, [rgba.buffer]);
  },
};

export type BoilWorkerApi = typeof api;

exposeApi(api);
