/** 一次演出的安排與長度（秒，特效自己的時間；只有算式，不碰 three） */
import type { Staging } from './staging';

export interface Plan {
  /** 中間維持多久（會自己演完的特效用不到） */
  hold: number;
  /** 飛多遠、光束多長 */
  reach: number;
  /** 飛行的特效：鏡頭跟著它，不看它飛過去 */
  follow: boolean;
  /** 顯示示範用的劍與擋路的東西 */
  props: boolean;
  /** 同一種特效的不同排法 */
  seed: number;
}
/** 飛出去以後，尾巴拉到平常的長度要多久 */
export const SETTLE = 0.7;
export const flightOf = (s: Staging, p: Plan) => p.reach / (s.speed ?? 1);
/** 什麼時候打中、開始收尾 */
export const turnOf = (s: Staging, p: Plan): number => {
  if (s.act === 'once' || s.act === 'screen') return s.seconds;
  return s.act === 'fly' ? (s.form ?? 0) + flightOf(s, p) : (s.rise ?? 0) + p.hold;
};
/** 從頭到尾多長；longer 是「維持多久」之類的設定比原本多幾秒 */
export const lengthOf = (s: Staging, p: Plan, longer = 0): number =>
  s.act === 'once' || s.act === 'screen' ? s.seconds + longer : turnOf(s, p) + s.seconds;
