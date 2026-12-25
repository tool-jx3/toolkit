/** 取景 */
import { aspectOf } from '@/core/doll/doc';
import { type Crop, FOV, type Look } from '@/core/doll/stage';
import { tool } from './model';
import type { Move } from './moves';
import { live, patchView, viewNow } from './session';

export const START = { yaw: 25, pitch: 6, fov: FOV };
export function look(l: Look): void {
  live().stage?.setLook(l);
  patchView({ look: l });
}
/** 讓整段動作都在畫面裡；沒給的照現在的 */
export function frame(
  move: Move | null,
  v: { yaw?: number; pitch?: number; fov?: number; crop?: Crop } = {},
): void {
  const { stage } = live();
  const now = viewNow();
  const crop = v.crop ?? now.crop;
  const base = now.look ?? START;
  if (!stage?.body) {
    patchView({ crop });
    return;
  }
  const l = stage.fit(
    move,
    { yaw: v.yaw ?? base.yaw, pitch: v.pitch ?? base.pitch, fov: v.fov ?? base.fov },
    aspectOf(tool.now().aspect),
    crop,
  );
  patchView({ look: l, crop });
  stage.setLook(l);
}
