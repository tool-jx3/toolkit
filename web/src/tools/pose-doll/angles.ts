/** 鏡頭的角度（規格 3.7）。純計算。 */
import type { Look } from './stage';

export const ANGLES = [
  { id: 'front', yaw: 0, pitch: 4 },
  { id: 'quarter', yaw: 38, pitch: 6 },
  { id: 'side', yaw: 90, pitch: 4 },
  { id: 'rear', yaw: 142, pitch: 6 },
  { id: 'back', yaw: 180, pitch: 4 },
  { id: 'high', yaw: 32, pitch: 38 },
  { id: 'top', yaw: 0, pitch: 86 },
  { id: 'low', yaw: 32, pitch: -20 },
] as const;
/** now＝預覽現在的角度 */
export type AngleId = (typeof ANGLES)[number]['id'] | 'now';
export const ANGLE_IDS: readonly AngleId[] = ['now', ...ANGLES.map((a) => a.id)];

export function angleOf(id: AngleId, flip: boolean): Pick<Look, 'yaw' | 'pitch'> | null {
  const a = ANGLES.find((v) => v.id === id);
  if (!a) return null;
  return { yaw: flip && a.yaw !== 180 ? -a.yaw || 0 : a.yaw, pitch: a.pitch };
}
/** −180～180 */
export const wrap = (deg: number): number => {
  const v = ((((deg + 180) % 360) + 360) % 360) - 180;
  return v === -180 ? 180 : v;
};
/** 現在最接近哪一個角度（差太多是 null）：按鈕亮起來用 */
export function nearAngle(look: Pick<Look, 'yaw' | 'pitch'> | null): AngleId | null {
  if (!look) return null;
  for (const a of ANGLES)
    for (const k of [1, -1])
      if (Math.abs(wrap(look.yaw - a.yaw * k)) < 2.5 && Math.abs(look.pitch - a.pitch) < 2.5)
        return a.id;
  return null;
}
