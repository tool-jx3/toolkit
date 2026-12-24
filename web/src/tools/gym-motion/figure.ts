/** 骨架上的點（規格 3.6）：骨架圖的 18 點、給別的工具的 33 點。純計算，長度公分。 */
import { Vector3 } from 'three';
import { KEYPOINTS, type Keypoint } from '@/core/doll/openpose';
import { type Person, POINTS, type Spot } from '@/core/doll/photo';
import { FRAME, type Sex } from './library';
import type { Pose } from './pose';

type Side = 'L' | 'R';
type Three = readonly [number, number, number];
/** 站直時臉、手腕、腳尖在哪裡（本人的左邊） */
const MARKS: Record<
  Sex,
  Record<'nose' | 'eye' | 'ear' | 'mouth' | 'wrist' | 'toe' | 'heel', Three>
> = {
  male: {
    nose: [0, 165.9, 12],
    eye: [3.2, 169.6, 9.2],
    ear: [8.8, 167, -2],
    mouth: [2.4, 162, 9.6],
    wrist: [38.6, 94.6, -0.7],
    toe: [17.5, 2.5, 12],
    heel: [13.6, 2, -11],
  },
  female: {
    nose: [0, 160.2, 7.1],
    eye: [3, 163.4, 4.9],
    ear: [7.8, 160.4, -4.8],
    mouth: [2.2, 156.6, 5],
    wrist: [31.5, 92.5, 0],
    toe: [12.5, 2.5, 12],
    heel: [10, 2, -9],
  },
};
/** 站直時手腕在哪裡 */
export const wristOf = (sex: Sex, side: Side): Vector3 => {
  const [x, y, z] = MARKS[sex].wrist;
  return new Vector3(side === 'L' ? x : -x, y, z);
};
const JOINT = new Map(FRAME.joints.map((name, i) => [name, i]));
const carried = (pose: Pose, joint: string, at: Vector3): Vector3 => {
  const j = JOINT.get(joint)!;
  return at.applyQuaternion(pose.q[j]!).add(pose.p[j]!);
};

export type Marks = Record<
  | 'neck'
  | 'nose'
  | `${'shoulder' | 'elbow' | 'wrist' | 'palm' | 'hip' | 'knee' | 'ankle' | 'eye' | 'ear' | 'mouth' | 'toe' | 'heel' | 'index' | 'pinky'}${Side}`,
  Vector3
>;
/** open＝手掌攤開的那兩種手：拇指在左手的 +x 那一邊，握著的在 −x（從皮的形狀量的） */
export function marksOf(pose: Pose, sex: Sex, open: boolean): Marks {
  const m = MARKS[sex];
  const at = (joint: string) => pose.spot[JOINT.get(joint)!]!.clone();
  const out: Partial<Marks> = { nose: carried(pose, 'head', new Vector3(...m.nose)) };
  for (const s of ['L', 'R'] as const) {
    const on = (joint: string, [x, y, z]: Three) =>
      carried(pose, joint, new Vector3(s === 'L' ? x : -x, y, z));
    out[`shoulder${s}`] = at(`upper${s}`);
    out[`elbow${s}`] = at(`fore0${s}`);
    out[`wrist${s}`] = on(`fore2${s}`, m.wrist);
    out[`palm${s}`] = at(`grip${s}`);
    const across = new Vector3(open === (s === 'L') ? 3 : -3, 0, 0).applyQuaternion(
      pose.q[JOINT.get(`grip${s}`)!]!,
    );
    out[`index${s}`] = at(`grip${s}`).add(across);
    out[`pinky${s}`] = at(`grip${s}`).sub(across);
    out[`hip${s}`] = at(`thigh${s}`);
    out[`knee${s}`] = at(`shin${s}`);
    out[`ankle${s}`] = at(`foot${s}`);
    out[`toe${s}`] = on(`foot${s}`, m.toe);
    out[`heel${s}`] = on(`foot${s}`, m.heel);
    for (const k of ['eye', 'ear', 'mouth'] as const) out[`${k}${s}`] = on('head', m[k]);
  }
  out.neck = out.shoulderL!.clone().add(out.shoulderR!).multiplyScalar(0.5);
  return out as Marks;
}
/** 左右相反 */
export function flip(m: Marks): Marks {
  const out = {} as Marks;
  for (const [k, v] of Object.entries(m) as [keyof Marks, Vector3][]) {
    const to = k.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L')) as keyof Marks;
    out[to] = v.clone().setX(-v.x);
  }
  return out;
}

/** OpenPose 的 18 點；從鏡頭看不到的臉是 null */
export function openPose(m: Marks, eye: Vector3): (Vector3 | null)[] {
  const across = m.earL.clone().sub(m.earR).normalize();
  const middle = m.earL.clone().add(m.earR).multiplyScalar(0.5);
  const ahead = m.nose.clone().sub(middle);
  ahead.addScaledVector(across, -ahead.dot(across)).normalize();
  const view = eye.clone().sub(middle).normalize();
  const front = ahead.dot(view);
  const side = across.dot(view);
  const seen = (k: Keypoint): boolean => {
    if (k === 'nose') return front > -0.05;
    if (k === 'eyeL') return front + side * 0.3 > 0;
    if (k === 'eyeR') return front - side * 0.3 > 0;
    if (k === 'earL') return side > -0.12;
    if (k === 'earR') return side < 0.12;
    return true;
  };
  return KEYPOINTS.map((k) => (seen(k) ? m[k].clone() : null));
}

/** 動作偵測用的 33 點（公尺，從正面看）：給人物姿勢參考換成人偶的關節 */
export function personOf(m: Marks): Person {
  const list: (Vector3 | undefined)[] = [
    m.nose,
    m.eyeL,
    m.eyeL,
    m.eyeL,
    m.eyeR,
    m.eyeR,
    m.eyeR,
    m.earL,
    m.earR,
    m.mouthL,
    m.mouthR,
    m.shoulderL,
    m.shoulderR,
    m.elbowL,
    m.elbowR,
    m.wristL,
    m.wristR,
    m.pinkyL,
    m.pinkyR,
    m.indexL,
    m.indexR,
    m.palmL,
    m.palmR,
    m.hipL,
    m.hipR,
    m.kneeL,
    m.kneeR,
    m.ankleL,
    m.ankleR,
    m.heelL,
    m.heelR,
    m.toeL,
    m.toeR,
  ];
  const middle = m.hipL.clone().add(m.hipR).multiplyScalar(0.5);
  const spot = (p: Vector3): Spot => ({
    x: (p.x - middle.x) / 100,
    y: (middle.y - p.y) / 100,
    z: (middle.z - p.z) / 100,
    v: 1,
  });
  const world = Array.from({ length: POINTS }, (_, i) => spot(list[i] ?? middle));
  return {
    world,
    image: world.map(() => ({ x: 0.5, y: 0.5, z: 0, v: 1 })),
    hands: { L: null, R: null },
  };
}
