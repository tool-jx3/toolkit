/** 分色在背景算，拖滑桿時畫面才不會停住 */
import { exposeApi, transfer } from '@/core/worker';
import { type ToneInput, tonePixels } from './tone';

const api = {
  tone(input: ToneInput) {
    tonePixels(input);
    return transfer(input.data, [input.data.buffer]);
  },
};
export type ToneApi = typeof api;
exposeApi(api);
