/** 看手的角度：跟著手轉（手背就是手背，不管手朝哪裡）。純計算。 */
import { Vector3 } from 'three';
import { wrap } from '@/core/doll/angles';
import type { Look } from '@/core/doll/stage';
import type { HandPose } from './moves';

/** 手掌座標裡鏡頭在哪一邊（右手的寫法：手指往 +x、手背朝 +z、拇指在 +y） */
const SIDES = {
  back: [0.12, 0, 1],
  palm: [0.12, 0, -1],
  thumb: [0.1, 1, 0.25],
  little: [0.1, -1, 0.25],
  tips: [1, 0, 0.3],
  slant: [0.5, 0.6, 0.75],
} as const;
export type SideId = keyof typeof SIDES;
export const SIDE_IDS = Object.keys(SIDES) as SideId[];
/** now＝預覽現在的角度、best＝這個動作最清楚的角度 */
export type AngleId = 'now' | 'best' | SideId;
export const ANGLE_IDS: readonly AngleId[] = ['now', 'best', ...SIDE_IDS];

export type Turn = Pick<Look, 'yaw' | 'pitch'>;
export function sideTurn(id: SideId, hand: Pick<HandPose, 'side' | 'q'>): Turn {
  const [x, y, z] = SIDES[id];
  const v = new Vector3(x, y, hand.side === 'l' ? -z : z).applyQuaternion(hand.q).normalize();
  const pitch = (Math.asin(v.y) * 180) / Math.PI;
  return {
    yaw: Math.round((Math.atan2(v.x, v.z) * 180) / Math.PI),
    pitch: Math.round(Math.max(-86, Math.min(86, pitch))),
  };
}
const RAD = Math.PI / 180;
const dir = ({ yaw, pitch }: Turn) =>
  new Vector3(
    Math.sin(yaw * RAD) * Math.cos(pitch * RAD),
    Math.sin(pitch * RAD),
    Math.cos(yaw * RAD) * Math.cos(pitch * RAD),
  );
/** 差幾度 */
export const apart = (a: Turn, b: Turn): number =>
  Math.acos(Math.max(-1, Math.min(1, dir(a).dot(dir(b))))) / RAD;
/** 現在是哪一個角度（差太多是 null）：按鈕亮起來用 */
export function nearSide(
  look: Turn | null,
  best: Turn,
  hand: HandPose | undefined,
): AngleId | null {
  if (!look) return null;
  if (apart(look, best) < 3) return 'best';
  return (hand && SIDE_IDS.find((id) => apart(look, sideTurn(id, hand)) < 3)) ?? null;
}
/** 從這個角度主要看到手的哪一面（提示詞用） */
export function facing(look: Turn, hand: Pick<HandPose, 'side' | 'q'>): Exclude<SideId, 'slant'> {
  const v = dir(look).applyQuaternion(hand.q.clone().invert());
  if (hand.side === 'l') v.z = -v.z;
  const [x, y, z] = v.toArray();
  if (Math.abs(z) >= Math.max(Math.abs(x), Math.abs(y)) * 0.8) return z > 0 ? 'back' : 'palm';
  if (x > Math.abs(y)) return 'tips';
  return y > 0 ? 'thumb' : 'little';
}
export const mirrorTurn = (t: Turn): Turn => ({ yaw: wrap(-t.yaw) || 0, pitch: t.pitch });
