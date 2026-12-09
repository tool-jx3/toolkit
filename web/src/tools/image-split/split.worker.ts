/**
 * 大圖分割的 Worker（pool.ts 開）：編一塊（一次一塊，做完回傳檔案的位元組）、解碼原圖（大圖不卡畫面）。
 */
import { exposeApi, transfer } from '@/core/worker';
import { encodeTile, type TileJob, type TileResult } from './encodeTile';
import { type DecodeOutcome, readSource, SourceError } from './source';

const api = {
  async encode(job: TileJob): Promise<TileResult> {
    const r = await encodeTile(job);
    return r.ok ? transfer(r, [r.bytes.buffer]) : r;
  },
  /** 解碼原圖：影格轉移回主執行緒（不複製）；讀不了時回傳原因（Error 的自訂欄位過不了 Worker） */
  async decode(file: Blob, maxBytes: number): Promise<DecodeOutcome> {
    try {
      const source = await readSource(file, maxBytes);
      return transfer(
        { ok: true, source },
        source.frames.map((f) => f.buffer),
      );
    } catch (e) {
      if (e instanceof SourceError) return { ok: false, code: e.code, problem: e.problem };
      return { ok: false, code: 'decode' };
    }
  },
};

export type SplitWorkerApi = typeof api;

exposeApi(api);
