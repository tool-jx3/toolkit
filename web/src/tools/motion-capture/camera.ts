/** 鏡頭：整段取景、跟著人走 */
import { aspectOf } from '@/core/doll/doc';
import { type Crop, FOV, type Look } from '@/core/doll/stage';
import { tool } from './model';
import { type Clip, type Moment, momentAt } from './motion';
import { live, patchView, viewNow } from './session';

/** 跟著人走時，鏡頭看的地方加上（減掉）人站的位置 */
export const offsetBy = (l: Look, [x, z]: readonly [number, number], k: 1 | -1): Look => ({
  ...l,
  at: [l.at[0] + x * k, l.at[1], l.at[2] + z * k],
});
/** l 是「跟著人」的座標（沒有跟著時就是舞台的） */
export function look(l: Look, spot: readonly [number, number] = [0, 0]): void {
  live().actor?.setLook(viewNow().follow ? offsetBy(l, spot, 1) : l);
  patchView({ look: l });
}
/** 整段動作平均取幾格 */
export function sampled(clip: Clip, n: number): Moment[] {
  const count = Math.min(n, clip.count);
  return Array.from({ length: count }, (_, i) => momentAt(clip, (i * clip.count) / count, false));
}
export const START_ANGLE = { yaw: 25, pitch: 6, fov: FOV };
/** 讓整段都在畫面裡；沒給的照現在的 */
export function frame(
  clip: Clip,
  v: { yaw?: number; pitch?: number; fov?: number; crop?: Crop; follow?: boolean } = {},
): void {
  const { actor } = live();
  const now = viewNow();
  const crop = v.crop ?? now.crop;
  const follow = v.follow ?? now.follow;
  const base = now.look ?? START_ANGLE;
  if (!actor) {
    patchView({ look: null, crop, follow });
    return;
  }
  const d = tool.now();
  const moments = sampled(clip, 40).map((m) =>
    follow ? { ...m, root: [0, 0, m.root[2]] as Moment['root'] } : m,
  );
  const l = actor.fit(
    d,
    moments,
    { yaw: v.yaw ?? base.yaw, pitch: v.pitch ?? base.pitch, fov: v.fov ?? base.fov },
    aspectOf(d.aspect),
    crop,
  );
  patchView({ look: l, crop, follow });
  if (!follow) actor.setLook(l);
}
