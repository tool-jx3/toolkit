/** 人物的骨架站在底座上：每個關節在世界座標（mm）的位置。純計算。 */
import { Quaternion, Vector3 } from 'three';
import { HANDS, type HandShape } from '@/core/doll/hands';
import {
  type Body,
  gripAt,
  type Joint,
  lowest,
  type Metrics,
  metricsOf,
  outlineOf,
  type Placement,
  placeJoints,
  type Side,
  STANDARD,
  signOf,
  toQuat,
} from '@/core/doll/skeleton';
import { setHand, setWorld, twoBone } from '@/core/doll/solve';
import { type Frame, type P3, spin, toWorld } from '@/core/sdf';
import { anglesOf, poseOf } from './poses';

export interface Rig {
  body: Body;
  m: Metrics;
  place: Placement;
  /** mm ÷ 公分 */
  s: number;
  /** 腳底的高度（mm） */
  floor: number;
  frame(j: Joint, grow?: number): Frame;
  /** 關節座標 → 世界（mm） */
  at(j: Joint, p?: P3): P3;
  /** 握著的東西：y＝大拇指的方向、z＝手指的方向 */
  grip(side: Side): Frame;
  /** 世界方向、跟著骨盆左右轉的座標（裙子、披風）；原點在骨盆正下方的地面 */
  ground: Frame;
  hands: Record<Side, HandShape>;
}

export function rigOf(
  body: Body,
  pose: string,
  hands: Record<Side, HandShape>,
  /** 標準身高的人（172 公分）是幾 mm */
  human: number,
  floor: number,
): Rig {
  const m = metricsOf(body);
  const s = (human / STANDARD.height) * m.scale;
  const spec = poseOf(pose);
  const { joints: base, hip } = anglesOf(pose);
  const joints = { ...base };
  const at = new Vector3(hip[0], 0, hip[1]);
  let place = placeJoints(m, joints, at);
  if (spec.two) {
    /* 手臂長短不同時，左手重新握到同一根東西上 */
    const far = spec.L?.at?.[1] ?? -12;
    const R = place.handR;
    const size = body.hand / 100;
    const target = gripAt('R')
      .multiplyScalar(size)
      .add(new Vector3(0, 0, far))
      .applyQuaternion(R.q)
      .add(R.p);
    const q = place.handL.q;
    const wrist = target.clone().sub(gripAt('L').multiplyScalar(size).applyQuaternion(q));
    const elbow = new Vector3(...((spec.L?.elbow ?? [1, -1, 0]) as [number, number, number]));
    const r = twoBone(place.armL.p, wrist, m.upper, m.fore, elbow, true);
    setWorld(joints, 'armL', place.clavL.q, r.first);
    setHand(joints, 'L', place.clavL.q.clone().multiply(toQuat('armL', joints.armL)), q, r.bend);
    place = placeJoints(m, joints, at);
  }
  const spheres = outlineOf(body, place, { L: HANDS[hands.L], R: HANDS[hands.R] });
  const feet = spheres.filter((v) => /^(foot|toe|shin)/.test(v.joint));
  const up = -lowest(feet);
  for (const v of Object.values(place)) v.p.y += up;
  /* 兩隻腳的中間放在底座中央 */
  const mid = place.footL.p.clone().add(place.footR.p).multiplyScalar(0.5);
  const body0 = place.hips.p;
  const [cx, cz] = [(mid.x + body0.x) / 2, (mid.z + body0.z) / 2];
  for (const v of Object.values(place)) {
    v.p.x -= cx;
    v.p.z -= cz;
  }
  const frame = (j: Joint, grow = 1): Frame => {
    const { p, q } = place[j];
    return { p: [p.x * s, p.y * s + floor, p.z * s], q: [q.x, q.y, q.z, q.w], s: s * grow };
  };
  const front = new Vector3(0, 0, 1).applyQuaternion(place.hips.q);
  const yaw = (Math.atan2(front.x, front.z) * 180) / Math.PI;
  const turn = new Quaternion(...spin(90, 0, 0));
  return {
    body,
    m,
    place,
    s,
    floor,
    frame,
    hands,
    at: (j, p = [0, 0, 0]) => toWorld(frame(j), p),
    grip: (side) => {
      const h = frame(`hand${side}`);
      const g = gripAt(side).multiplyScalar(body.hand / 100);
      const q = new Quaternion(...h.q).multiply(turn);
      return { p: toWorld(h, [g.x, g.y, g.z]), q: [q.x, q.y, q.z, q.w], s };
    },
    ground: { p: [body0.x * s, floor, body0.z * s], q: spin(0, yaw, 0), s },
  };
}
export const sideSign = signOf;
