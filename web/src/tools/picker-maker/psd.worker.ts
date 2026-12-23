/** 在背景讀 PSD：大的檔案要好幾秒，畫面不要停住 */
import { type PsdDocument, readPsdLayers } from '@/core/decode';
import { exposeApi, transfer } from '@/core/worker';

const api = {
  async read(bytes: ArrayBuffer): Promise<PsdDocument> {
    const doc = await readPsdLayers(bytes);
    const buffers = new Set<ArrayBuffer>();
    for (const l of doc.layers) {
      buffers.add(l.rgba.buffer);
      if (l.mask) buffers.add(l.mask.values.buffer as ArrayBuffer);
    }
    return transfer(doc, [...buffers]);
  },
};
export type PsdApi = typeof api;
exposeApi(api);
