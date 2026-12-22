/** 一次做完：剪影 → 立體 → 表面 → 謎面角度。Worker 與（Worker 不能用時的）主執行緒都呼叫這一個。 */
import { findHiddenPose, type HiddenPose } from './hide';
import { buildSolid, type SolidOptions, type SolidStats, type Volume } from './solid';
import { buildSurface, type Surface } from './surface';
import type { FaceId, Masks } from './views';

export interface BuildRequest {
  masks: Masks;
  options: SolidOptions;
  smooth: boolean;
}

export interface BuiltSolid {
  volume: Volume;
  stats: SolidStats;
  /** 要的剪影（用到的面） */
  masks: Masks;
  /** 實際看到的剪影 */
  shadows: Record<FaceId, Uint8Array>;
  surface: Surface;
  hidden: HiddenPose;
  smooth: boolean;
  /** 花了多久（ms） */
  ms: number;
}

export function buildAll({ masks, options, smooth }: BuildRequest): BuiltSolid {
  const t0 = performance.now();
  const { volume, stats, shadows } = buildSolid(masks, options);
  const surface = buildSurface(volume.cells, volume.nx, volume.ny, volume.nz, smooth);
  const hidden = findHiddenPose(volume, masks);
  return { volume, stats, masks, shadows, surface, hidden, smooth, ms: performance.now() - t0 };
}
