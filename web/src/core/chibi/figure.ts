/** 把零件疊成一個人 */
import type { Shape } from '@/core/vector';
import { arms, behind, legs, neckwear, outfit, straps } from './body';
import type { Pen } from './brush';
import type { Character } from './character';
import { brows, ears, eyes, face, mouth, over } from './face';
import { backHair, bangs, sides, tops } from './hair';
import { gear, glasses, halo, hat, horns, LOW_GLASSES } from './head';
import type { Mood, PoseId } from './parts';

export type Who = Pick<Character, 'look' | 'colors'>;
export interface Acting {
  mood: Mood;
  /** none＝不畫手（自己另外畫） */
  pose: PoseId | 'none';
  /** 手勢左右對調 */
  flip: boolean;
  /** 轉頭 -100～100 */
  turn: number;
  eyeSize: number;
}
/** 一個人（中心是臉，還沒放大） */
export function figure(who: Who, act: Acting, lineWidth: number): Shape[] {
  const { look, colors } = who;
  const k: Pen = { c: colors, o: lineWidth };
  const t = act.turn / 100;
  const cap = hat(k, look);
  const o = outfit(k, look);
  const { low, high } =
    act.pose === 'none' ? { low: [], high: [] } : arms(k, look, act.pose, act.flip);
  const wear = glasses(k, look, t);
  const under = LOW_GLASSES.includes(look.glasses);
  const blind = look.glasses === 'blindfold';
  return [
    ...behind(k, look),
    ...(cap.back ?? []),
    ...backHair(k, look),
    ...legs(k, look, o),
    ...low,
    ...(o.skirt ?? []),
    ...o.body,
    ...neckwear(k, look),
    ...straps(k, look),
    ...ears(k, look),
    ...horns(k, look),
    ...tops(k, look),
    ...face(k, look, act.mood, t),
    ...(blind ? [] : eyes(k, look, act.mood, t, act.eyeSize / 100)),
    ...mouth(k, act.mood, t),
    ...over(k, act.mood, t),
    ...(under ? wear : []),
    ...sides(k, look),
    ...bangs(k, look, cap.shade ?? null),
    ...brows(k, act.mood, t),
    ...(under || look.glasses === 'fox' ? [] : wear),
    ...cap.front,
    ...gear(k, look),
    ...(look.glasses === 'fox' ? wear : []),
    ...halo(k, look),
    ...high,
  ];
}
