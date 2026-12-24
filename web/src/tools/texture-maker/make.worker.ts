import { exposeApi, transfer } from '@/core/worker';
import { MAPS, type Made, make, type Photo, type Recipe } from './make';

const api = {
  make(recipe: Recipe, size: number, photo: Photo | null): Made {
    const m = make(recipe, size, photo);
    return transfer(
      m,
      MAPS.map((id) => m[id].buffer as ArrayBuffer),
    );
  },
};
export type MakeWorkerApi = typeof api;
exposeApi(api);
