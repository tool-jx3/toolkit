/** 計算的工作台：記住上一次長出來的髮絲，後面的造型、晃動、髮片都從它做。Worker 與沒有 Worker 時共用。 */
import { type Fibers, finish, type Style } from './finish';
import { type Baked, bake, type MotionOptions } from './motion';
import { type Model, makeSample } from './sampleMesh';
import { sampleOf } from './samples';
import { makeShell, type Shell, type ShellOptions } from './shell';
import {
  type GrowOptions,
  grow,
  intoFrame,
  type Progress,
  type Strands,
  scalpOf,
} from './solve/groom';
import type { RawMesh } from './solve/surface';

export interface Grown {
  strands: Strands;
  /** 換過座標的頭與頭皮的顏色（沒有頭的模型時 null） */
  head: { pos: Float32Array; idx: Uint32Array; scalp: Float32Array | null } | null;
}

export function desk() {
  let strands: Strands | null = null;
  let body: RawMesh | null = null;
  let fibers: Fibers | null = null;
  const need = <T>(v: T | null): T => {
    if (!v) throw new Error('not ready');
    return v;
  };
  return {
    sample: (id: string): Model => makeSample(sampleOf(id)),
    grow(input: { hair: RawMesh; head: RawMesh | null }, o: GrowOptions, tell?: Progress): Grown {
      const s = grow(input, o, tell);
      strands = s;
      fibers = null;
      body = input.head && {
        pos: intoFrame(input.head.pos.slice(), s.frame),
        idx: input.head.idx,
      };
      return {
        strands: s,
        head: body && {
          pos: body.pos,
          idx: body.idx,
          scalp: o.kind === 'hair' ? scalpOf(body.pos, s) : null,
        },
      };
    },
    finish(style: Style, seed: number): Fibers {
      fibers = finish(need(strands), style, seed);
      return fibers;
    },
    bake: (o: MotionOptions): Baked | null => bake(need(strands), o, body),
    shell: (o: ShellOptions): Shell => makeShell(need(strands), need(fibers), o),
  };
}
