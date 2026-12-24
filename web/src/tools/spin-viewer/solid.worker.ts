/** 在背景做立體、一張一張轉（規格 3.3） */
import { exposeApi, transfer } from '@/core/worker';
import {
  buildSolid,
  type Plane,
  renderSolid,
  type Solid,
  type SolidInput,
  type SolidLook,
} from './solid';

let solid: Solid | null = null;
const api = {
  build(input: SolidInput, look: SolidLook): { reach: number } {
    solid = buildSolid(input, look);
    return { reach: solid.reach };
  },
  frame(yaw: number): Plane {
    if (!solid) throw new Error('還沒有立體。');
    const p = renderSolid(solid, yaw);
    return transfer(p, [p.data.buffer]);
  },
};
export type SolidWorkerApi = typeof api;
exposeApi(api);
