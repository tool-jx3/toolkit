/** 畫面這邊的素材庫：能用 Worker 就在背景讀檔 */
import { canUseWorker, proxy, wrapWorker } from '@/core/worker';
import { type DazApi, makeApi } from './api';

export interface DazClient extends DazApi {
  dispose(): void;
}
export function createDazClient(): DazClient {
  if (!canUseWorker()) return { ...makeApi(), dispose: () => undefined };
  const w = wrapWorker<DazApi>(
    new Worker(new URL('./daz.worker.ts', import.meta.url), { type: 'module', name: 'DAZ' }),
  );
  const { api } = w;
  return {
    open: (files, onProgress) => api.open(files, proxy(onProgress)),
    load: (path) => api.load(path),
    bytes: (url) => api.bytes(url),
    morphFiles: (folder) => api.morphFiles(folder),
    morphs: (paths) => api.morphs(paths),
    offsets: (file, id) => api.offsets(file, id),
    pose: (path) => api.pose(path),
    look: (path) => api.look(path),
    dispose: () => w.terminate(),
  } as DazClient;
}
