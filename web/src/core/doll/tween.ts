/** 兩個姿勢中間的樣子、把幾個姿勢接成一段動畫（規格 3.13）。純計算。 */
import { Quaternion } from 'three';
import { wrap } from './angles';
import type { Figure, Hold } from './doc';
import { type Fingers, fromQuat, JOINTS, type Joints, SIDES, toQuat, type V3 } from './skeleton';

export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** 慢慢開始、慢慢停 */
export const smooth = (k: number): number => {
  const t = Math.min(1, Math.max(0, k));
  return t * t * (3 - 2 * t);
};

const [qa, qb] = [new Quaternion(), new Quaternion()];
/** 每個關節各自走最近的路轉過去 */
export function mixJoints(a: Joints, b: Joints, k: number): Joints {
  return Object.fromEntries(
    JOINTS.map((j) => {
      const [u, v] = [a[j], b[j]];
      if (u.every((x, i) => x === v[i])) return [j, [...u]];
      return [j, fromQuat(j, toQuat(j, u, qa).slerp(toQuat(j, v, qb), k))];
    }),
  ) as Joints;
}
export const mixFingers = (a: Fingers, b: Fingers, k: number): Fingers =>
  Object.fromEntries(
    (Object.keys(a) as (keyof Fingers)[]).map((f) => [f, mix(a[f], b[f], k)]),
  ) as unknown as Fingers;
/** 手上的東西：同一種就慢慢轉，不同的在中間換 */
function mixHold(a: Hold, b: Hold, k: number): Hold {
  if (a.kind !== b.kind) return k < 0.5 ? a : b;
  return {
    kind: a.kind,
    size: mix(a.size, b.size, k),
    slide: mix(a.slide, b.slide, k),
    turn: a.turn.map((v, i) => v + wrap(b.turn[i]! - v) * k) as V3,
    pull: mix(a.pull, b.pull, k),
  };
}

/** 一個人在某個時刻擺成什麼樣子（身材與顏色不算） */
export type Moment = Pick<
  Figure,
  'x' | 'z' | 'turn' | 'lift' | 'hip' | 'joints' | 'hands' | 'held' | 'pose'
>;
export const momentOf = (f: Figure): Moment => ({
  pose: f.pose,
  x: f.x,
  z: f.z,
  turn: f.turn,
  lift: f.lift,
  hip: f.hip,
  joints: f.joints,
  hands: f.hands,
  held: f.held,
});
export function between(a: Moment, b: Moment, k: number): Moment {
  if (k <= 0) return a;
  if (k >= 1) return b;
  return {
    pose: k < 0.5 ? a.pose : b.pose,
    x: mix(a.x, b.x, k),
    z: mix(a.z, b.z, k),
    turn: a.turn + wrap(b.turn - a.turn) * k,
    lift: mix(a.lift, b.lift, k),
    hip: [mix(a.hip[0], b.hip[0], k), mix(a.hip[1], b.hip[1], k)],
    joints: mixJoints(a.joints, b.joints, k),
    hands: Object.fromEntries(
      SIDES.map((s) => [s, mixFingers(a.hands[s], b.hands[s], k)]),
    ) as Moment['hands'],
    held: Object.fromEntries(
      SIDES.map((s) => [s, mixHold(a.held[s], b.held[s], k)]),
    ) as Moment['held'],
  };
}

/* ---------- 接起來 ---------- */

export interface Beat {
  /** 停在這個姿勢幾秒 */
  stay: number;
  /** 換到下一個花幾秒 */
  go: number;
}
export const ENDS = ['loop', 'back', 'stop'] as const;
/** 最後一個之後：接回第一個、倒著播回去、停住 */
export type End = (typeof ENDS)[number];

/** 照順序播到的每一段：從第幾個到第幾個 */
function legs(beats: readonly Beat[], end: End): { from: number; to: number; time: number }[] {
  const n = beats.length;
  const out: { from: number; to: number; time: number }[] = [];
  const stay = (i: number) => {
    if (beats[i]!.stay > 0) out.push({ from: i, to: i, time: beats[i]!.stay });
  };
  const go = (from: number, to: number) =>
    out.push({ from, to, time: Math.max(0.05, beats[Math.min(from, to)]!.go) });
  if (!n) return out;
  for (let i = 0; i < n; i++) {
    stay(i);
    if (i < n - 1) go(i, i + 1);
  }
  if (n > 1 && end === 'loop')
    out.push({ from: n - 1, to: 0, time: Math.max(0.05, beats[n - 1]!.go) });
  if (n > 1 && end === 'back')
    for (let i = n - 1; i > 0; i--) {
      go(i, i - 1);
      if (i > 1) stay(i - 1);
    }
  return out;
}
export const beatsLength = (beats: readonly Beat[], end: End): number =>
  legs(beats, end).reduce((v, l) => v + l.time, 0);
/** 某個時間在哪兩個姿勢中間 */
export function beatAt(
  beats: readonly Beat[],
  end: End,
  time: number,
): { from: number; to: number; k: number } {
  const list = legs(beats, end);
  let t = Math.max(0, time);
  for (const l of list) {
    if (t < l.time) return { from: l.from, to: l.to, k: t / l.time };
    t -= l.time;
  }
  const last = end === 'stop' ? Math.max(0, beats.length - 1) : 0;
  return { from: last, to: last, k: 0 };
}
