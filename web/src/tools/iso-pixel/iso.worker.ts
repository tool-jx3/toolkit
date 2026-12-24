import { exposeApi, transfer } from '@/core/worker';
import { type Rendered, render, type SceneInput } from './render';

const api = {
  render(s: SceneInput): Rendered {
    const r = render(s);
    return transfer(r, [r.rgba.buffer as ArrayBuffer]);
  },
};
export type IsoWorkerApi = typeof api;
exposeApi(api);
