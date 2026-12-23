/** 混音的 Worker：一首三分鐘的曲子要算一兩秒，放在背景，畫面不會卡住 */
import { exposeApi, transfer } from '@/core/worker';
import type { Song } from './compose';
import { type Mix, renderSong } from './render';

const api = {
  async render(song: Song, mix: Mix) {
    const pcm = await renderSong(song, mix);
    return transfer(
      pcm,
      pcm.channels.map((c) => c.buffer as ArrayBuffer),
    );
  },
};
export type BgmWorkerApi = typeof api;
exposeApi(api);
