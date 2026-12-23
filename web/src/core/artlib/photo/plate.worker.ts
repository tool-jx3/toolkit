/** 在背景算程式畫的景（工廠那種要一秒多，不可以卡住畫面） */
import { exposeApi, transfer } from '@/core/worker';
import { makePlate } from '.';

const api = {
  /** 灰階＋不透明度的像素 */
  plate(id: string, seed: number) {
    const p = makePlate(id, seed);
    if (!p) return null;
    const data = new Uint8ClampedArray(p.width * p.height * 4);
    for (let i = 0; i < p.light.length; i++) {
      const v = p.light[i]! * 255;
      data[i * 4] = v;
      data[i * 4 + 1] = v;
      data[i * 4 + 2] = v;
      data[i * 4 + 3] = p.alpha[i]! * 255;
    }
    return transfer({ width: p.width, height: p.height, data }, [data.buffer]);
  },
};
export type PlateApi = typeof api;
exposeApi(api);
