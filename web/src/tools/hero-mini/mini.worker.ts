/** 在背景做模型 */
import { type Meshed, stlOf } from '@/core/sdf';
import { exposeApi, transfer } from '@/core/worker';
import type { Plate } from './base';
import { type MiniSpec, meshOf } from './figure';

const buffers = ({ mesh }: Meshed) => [
  mesh.position.buffer,
  mesh.normal.buffer,
  mesh.index.buffer,
  mesh.tone.buffer,
  mesh.shade.buffer,
];
const api = {
  mesh(spec: MiniSpec, cell: number, plate: Plate | null): Meshed {
    const out = meshOf(spec, cell, plate);
    return transfer(out, buffers(out));
  },
  stl(spec: MiniSpec, cell: number, plate: Plate | null) {
    const { mesh, stats } = meshOf(spec, cell, plate);
    const bytes = stlOf(mesh, 'hero-mini (mm, Z up)');
    return transfer({ bytes, stats, faces: mesh.index.length / 3 }, [bytes.buffer]);
  },
};
export type MiniWorkerApi = typeof api;
exposeApi(api);
