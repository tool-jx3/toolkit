/** 分析與合成的 Worker：歌聲留在這裡，換設定時只傳設定 */
import type { PcmAudio } from '@/core/audio';
import { exposeApi, transfer } from '@/core/worker';
import { createEngine, type Progress, type RenderAsk, type Song } from './engine';

const engine = createEngine();
const api = {
  load: (song: Song, onProgress?: Progress) => engine.load(song, onProgress),
  plan: engine.plan,
  render(ask: RenderAsk): PcmAudio {
    const out = engine.render(ask);
    return transfer(
      out,
      out.channels.map((c) => c.buffer as ArrayBuffer),
    );
  },
};
export type HarmonyWorkerApi = typeof api;
exposeApi(api);
