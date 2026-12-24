/** 做人體的 Worker：細的要半秒，放在這裡畫面才不會頓。 */
import { exposeApi, transfer } from '@/core/worker';
import { buildHuman } from './human';
import type { Body } from './skeleton';
import type { Skin } from './skin';

const buffers = (s: Skin): ArrayBufferLike[] =>
  [s.position, s.normal, s.index, s.bones, s.weights].map((v) => v.buffer);

const api = {
  build(body: Body): Skin[] {
    const skins = buildHuman(body);
    return transfer(skins, [...new Set(skins.flatMap(buffers))] as Transferable[]);
  },
};
export type HumanWorker = typeof api;
exposeApi(api);
