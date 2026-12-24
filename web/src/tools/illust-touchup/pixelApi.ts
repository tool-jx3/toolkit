/** 逐像素的工作：調整、補圖、融色。Worker 裡跑，不能開 Worker 時在主執行緒跑（同一份程式） */
import {
  type AutoKind,
  autoLook,
  developImage,
  type LightStats,
  type Look,
} from '@/core/image/develop';
import { blendHole, growHole, patchFill } from '@/core/image/heal';
import { resizeLinear } from '@/core/image/resample';
import { transfer } from '@/core/worker';
import { fromLamaOutput, scaleDown, toLamaInput } from './lama';

export interface Crop {
  rgba: Uint8ClampedArray;
  /** 塗過的地方（非 0） */
  mask: Uint8Array;
  width: number;
  height: number;
  /** 塗的範圍往外多補幾個像素 */
  edge: number;
  /** 把顏色差融進去 */
  match: boolean;
}
/** 固定的數值，或照圖的明暗自動決定 */
export type LookPlan = { look: Look } | { auto: AutoKind; amount: number; stats: LightStats };
export const lookFor = (p: LookPlan): Look =>
  'look' in p ? p.look : autoLook(p.auto, p.amount, p.stats);

export interface PixelApi {
  /** 記住一張底圖 */
  setBase(key: string, rgba: Uint8ClampedArray, w: number, h: number): void;
  /** 用記住的底圖調整；不記得了回傳 null */
  develop(key: string, plan: LookPlan): Uint8ClampedArray<ArrayBuffer> | null;
  forget(keepKeys: readonly string[]): void;
  /** 不用模型的補圖，直接得到接好的一塊；長邊超過 max 的縮小了算 */
  patch(c: Crop, max: number): Uint8ClampedArray<ArrayBuffer>;
  lamaInput(c: Crop): Float32Array;
  /** 模型的結果接回原圖 */
  lamaBlend(c: Crop, pred: Float32Array): Uint8ClampedArray<ArrayBuffer>;
}

const send = <T extends Uint8ClampedArray<ArrayBuffer> | Float32Array>(v: T): T =>
  transfer(v, [v.buffer as ArrayBuffer]);

function quickFill({ rgba, width, height }: Crop, hole: Uint8Array, max: number): Float32Array {
  const k = max / Math.max(width, height);
  if (k >= 1) return patchFill(rgba, hole, width, height);
  const to = { w: Math.max(1, Math.round(width * k)), h: Math.max(1, Math.round(height * k)) };
  const small = scaleDown(Float32Array.from(rgba), width, height, to);
  const holes = new Float32Array(width * height * 4);
  for (let i = 0; i < hole.length; i++) holes[i * 4] = hole[i]!;
  const spread = scaleDown(holes, width, height, to);
  const mask = new Uint8Array(to.w * to.h);
  for (let i = 0; i < mask.length; i++) mask[i] = spread[i * 4]! > 0.02 ? 1 : 0;
  const filled = patchFill(Uint8ClampedArray.from(small), mask, to.w, to.h);
  return resizeLinear(filled, to.w, to.h, 3, width, height);
}

export function createPixelApi(): PixelApi {
  const bases = new Map<string, { rgba: Uint8ClampedArray; w: number; h: number }>();
  return {
    setBase(key, rgba, w, h) {
      bases.set(key, { rgba, w, h });
    },
    develop(key, plan) {
      const b = bases.get(key);
      return b ? send(developImage(b.rgba, b.w, b.h, lookFor(plan))) : null;
    },
    forget(keep) {
      for (const k of [...bases.keys()]) if (!keep.includes(k)) bases.delete(k);
    },
    patch(c, max) {
      const grown = growHole(c.mask, c.width, c.height, c.edge + 1);
      const filled = quickFill(c, grown, max);
      return send(blendHole(c.rgba, filled, c.mask, c.width, c.height, c));
    },
    lamaInput(c) {
      return send(
        toLamaInput(c.rgba, growHole(c.mask, c.width, c.height, c.edge), c.width, c.height),
      );
    },
    lamaBlend(c, pred) {
      const filled = fromLamaOutput(pred, c.width, c.height);
      return send(blendHole(c.rgba, filled, c.mask, c.width, c.height, c));
    },
  };
}
