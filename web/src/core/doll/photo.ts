/**
 * 照片裡的人 → 人偶的角度與鏡頭（姿勢參考規格 3.10）。純計算，不碰模型與畫面；找關節點在 detect.ts。
 *
 * 照片的關節點是 MediaPipe 的 33 點：`world` 是公尺、以骨盆為中心、x 往畫面右邊、y 往下、z 往遠處；
 * `image` 是照片上的 0～1。這裡先換成「鏡頭的座標」（右、上、朝鏡頭；公分），再轉成人面向 +z 的舞台座標。
 * 手腳只取方向，長度用人偶自己的，所以小孩、Q 版的體型也套得上。
 */
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { hand } from './hands';
import {
  type Body,
  type Fingers,
  FORE,
  fingerBones,
  type Joint,
  type Joints,
  metricsOf,
  other,
  placeJoints,
  SHIN,
  SIDES,
  type Side,
  STANDARD,
  signOf,
  THIGH,
  toQuat,
  UPPER,
  type V3,
  zeroJoints,
} from './skeleton';
import { setHand, setWorld, twoBone } from './solve';

/** 一個關節點；v＝看得多清楚（0～1） */
export interface Spot {
  x: number;
  y: number;
  z: number;
  v: number;
}
export interface Person {
  /** 照片上的 0～1 */
  image: Spot[];
  world: Spot[];
  /** 手的 21 個點（公尺，方向同 world）；沒看到是 null */
  hands: Record<Side, Spot[] | null>;
}
const P = {
  nose: 0,
  earL: 7,
  earR: 8,
  armL: 11,
  armR: 12,
  foreL: 13,
  foreR: 14,
  handL: 15,
  handR: 16,
  pinkyL: 17,
  pinkyR: 18,
  indexL: 19,
  indexR: 20,
  thighL: 23,
  thighR: 24,
  shinL: 25,
  shinR: 26,
  footL: 27,
  footR: 28,
  heelL: 29,
  heelR: 30,
  toeL: 31,
  toeR: 32,
} as const;
/** 找得到這幾個點，才算有一個人 */
export const POINTS = 33;
/** 比這個還不清楚就當作沒拍到 */
export const SEEN = 0.35;

/** 照片上一公尺有多少像素（把人當成平平地投影） */
export function pixelsPerMetre(
  image: readonly Spot[],
  world: readonly Spot[],
  w: number,
  h: number,
): number {
  const seen = world.map((_, i) => i).filter((i) => image[i]!.v > 0.4);
  const list = seen.length > 3 ? seen : world.map((_, i) => i);
  const spread = (get: (i: number) => number) => {
    const m = list.reduce((a, i) => a + get(i), 0) / list.length;
    return list.reduce((a, i) => a + (get(i) - m) ** 2, 0);
  };
  const a = spread((i) => world[i]!.x) + spread((i) => world[i]!.y);
  const b = spread((i) => image[i]!.x * w) + spread((i) => image[i]!.y * h);
  return Math.sqrt(b / Math.max(a, 1e-6));
}
/**
 * 左右、上下改用照片上的位置，只有遠近留著模型猜的：模型給的立體位置常常整個人歪十幾度
 * （肩膀最明顯），照片上的位置準得多，人偶才疊得上去。
 */
export function firm(image: readonly Spot[], world: readonly Spot[], w: number, h: number): Spot[] {
  const k = pixelsPerMetre(image, world, w, h);
  return world.map((s, i) => ({
    x: (image[i]!.x * w) / k,
    y: (image[i]!.y * h) / k,
    z: s.z,
    v: image[i]!.v,
  }));
}

/** 同一個人被找到好幾次（軀幹幾乎疊在一起）：留下看得最清楚的。大的排前面 */
export function distinct(list: readonly Person[]): Person[] {
  const sure = (p: Person) =>
    p.image.reduce((s, v) => s + (v.x > 0 && v.x < 1 && v.y > 0 && v.y < 1 ? v.v : 0), 0);
  const torso = (p: Person) => [P.armL, P.armR, P.thighL, P.thighR].map((i) => p.image[i]!);
  const tall = (p: Person) => {
    const [a, b, c, d] = torso(p) as [Spot, Spot, Spot, Spot];
    return (
      Math.hypot(a.x + b.x - c.x - d.x, a.y + b.y - c.y - d.y) / 2 +
      Math.hypot(a.x - b.x, a.y - b.y)
    );
  };
  const out: Person[] = [];
  for (const p of [...list].sort((a, b) => sure(b) - sure(a))) {
    const mine = torso(p);
    const same = out.some((q) => {
      const far = torso(q).reduce(
        (s, v, i) => s + Math.hypot(v.x - mine[i]!.x, v.y - mine[i]!.y),
        0,
      );
      return far / 4 < Math.max(tall(p), tall(q)) * 0.4;
    });
    if (!same) out.push(p);
  }
  return out.sort((a, b) => tall(b) - tall(a));
}

const RAD = MathUtils.DEG2RAD;
const UP = new Vector3(0, 1, 0);
const r1 = (v: number) => Math.round(v * 10) / 10 || 0;
const across = (a: Vector3, along: Vector3) => a.clone().addScaledVector(along, -a.dot(along));
const mid = (a: Vector3, b: Vector3) => a.clone().add(b).multiplyScalar(0.5);
/** x 與大概的 y → 旋轉 */
function frameXY(x: Vector3, y: Vector3): Quaternion {
  const a = x.clone().normalize();
  const b = across(y, a).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(a, b, a.clone().cross(b)));
}
/** z 與大概的 y → 旋轉 */
function frameZY(z: Vector3, y: Vector3): Quaternion {
  const c = z.clone().normalize();
  const b = across(y, c).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(b.clone().cross(c), b, c));
}

/** 鏡頭的三個方向（舞台座標）：右、上、往鏡頭 */
export function cameraAxes(yaw: number, pitch: number): [Vector3, Vector3, Vector3] {
  const a = yaw * RAD;
  const b = pitch * RAD;
  const back = new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
  const right = new Vector3(Math.cos(a), 0, -Math.sin(a));
  return [right, back.clone().cross(right), back];
}
/** 關節點換到舞台：yaw、pitch 是鏡頭從哪裡拍 */
const toStage = (list: readonly Spot[], yaw: number, pitch: number): Vector3[] => {
  const [x, y, z] = cameraAxes(yaw, pitch);
  return list.map((s) =>
    x
      .clone()
      .multiplyScalar(s.x * 100)
      .addScaledVector(y, -s.y * 100)
      .addScaledVector(z, -s.z * 100),
  );
};

/** 這個人面向哪裡：鏡頭要在他的哪一邊，才會是照片的樣子 */
export function facingYaw(world: readonly Spot[], pitch: number): number {
  const p = toStage(world, 0, pitch);
  const up = mid(p[P.armL]!, p[P.armR]!).sub(mid(p[P.thighL]!, p[P.thighR]!));
  const out = new Vector3();
  for (const [l, r] of [
    [P.armL, P.armR],
    [P.thighL, P.thighR],
  ] as const)
    out.add(p[l]!.clone().sub(p[r]!).cross(up).normalize());
  /* 躺著、趴著：胸口朝上或朝下，改看頭往哪邊 */
  if (Math.hypot(out.x, out.z) < 0.7) {
    if (Math.hypot(up.x, up.z) < 1) return 0;
    out.copy(up).multiplyScalar(out.y > 0 ? -1 : 1);
  }
  return r1(-Math.atan2(out.x, out.z) / RAD);
}

/**
 * 照片從多高的地方往下拍（度）：兩腳站直的人應該直直站在地上，看起來往鏡頭倒多少就是鏡頭往下看多少。
 * 坐著、跳起來、沒拍到腳的看不出來，當成平平地拍。
 */
export function guessPitch({ world, image }: Person): number {
  const feet = [P.footL, P.footR, P.shinL, P.shinR];
  if (feet.some((i) => image[i]!.v < 0.5)) return 0;
  const p = toStage(world, 0, 0);
  const hip = mid(p[P.thighL]!, p[P.thighR]!);
  const arm = mid(p[P.armL]!, p[P.armR]!);
  const foot = mid(p[P.footL]!, p[P.footR]!);
  const torso = arm.clone().sub(hip);
  for (const s of SIDES) {
    const thigh = p[P[`shin${s}`]]!.clone().sub(p[P[`thigh${s}`]]!);
    const shin = p[P[`foot${s}`]]!.clone().sub(p[P[`shin${s}`]]!);
    if (thigh.angleTo(shin) > 45 * RAD || thigh.negate().angleTo(torso) > 45 * RAD) return 0;
  }
  const line = arm.sub(foot);
  if (Math.abs(line.x) > line.y * 0.35) return 0;
  return Math.round(MathUtils.clamp(Math.atan2(line.z, line.y) / RAD, -15, 45));
}

/* ---------- 手指 ---------- */

const CHAINS = {
  thumb: [1, 2, 3, 4],
  index: [5, 6, 7, 8],
  middle: [9, 10, 11, 12],
  ring: [13, 14, 15, 16],
  pinky: [17, 18, 19, 20],
} as const;
type FingerName = keyof typeof CHAINS;

/** 手的方向：手指往 −y、大拇指那邊是 +z */
function palmTurn(wrist: Vector3, index: Vector3, pinky: Vector3, tip: Vector3): Quaternion {
  const y = wrist.clone().sub(tip).normalize();
  const z = across(index.clone().sub(pinky), y).normalize();
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(y.clone().cross(z).normalize(), y, z),
  );
}
/** 手的 21 個點（已經轉到手掌的座標）→ 每根手指彎多少 */
export function fingersFrom(points: readonly Vector3[], side: Side): Fingers {
  const out = hand('relax');
  const dirs = (list: readonly number[]) =>
    list.slice(1).map((n, i) => points[n]!.clone().sub(points[list[i]!]!).normalize());
  const miss = (f: Fingers, name: FingerName, want: Vector3[]) => {
    const bones = fingerBones(f, side)[name]!;
    return bones.reduce(
      (sum, b, i) => sum + b.b.clone().sub(b.a).normalize().distanceTo(want[i]!),
      0,
    );
  };
  const want = Object.fromEntries(Object.entries(CHAINS).map(([k, v]) => [k, dirs(v)])) as Record<
    FingerName,
    Vector3[]
  >;
  const four = ['index', 'middle', 'ring', 'pinky'] as const;
  let best = Number.POSITIVE_INFINITY;
  let done = out;
  for (const spread of [0, 25, 50, 75, 100])
    for (const hook of [0, 50, 100]) {
      const f = { ...out, spread, hook };
      let sum = hook * 0.001;
      for (const name of four) {
        let low = Number.POSITIVE_INFINITY;
        let at = 0;
        for (let v = 0; v <= 100; v += 5) {
          const e = miss({ ...f, [name]: v }, name, want[name]);
          if (e < low) {
            low = e;
            at = v;
          }
        }
        f[name] = at;
        sum += low;
      }
      if (sum < best) {
        best = sum;
        done = f;
      }
    }
  let low = Number.POSITIVE_INFINITY;
  for (let v = -100; v <= 100; v += 10) {
    const e = miss({ ...done, thumb: v }, 'thumb', want.thumb);
    if (e < low) {
      low = e;
      done = { ...done, thumb: v };
    }
  }
  return done;
}

const inPalm = (f: readonly Vector3[], palm: Quaternion, side: Side): Fingers => {
  const inv = palm.clone().invert();
  return fingersFrom(
    f.map((v) => v.clone().sub(f[0]!).applyQuaternion(inv)),
    side,
  );
};
/** 手的 21 個點 → 每根手指彎多少（和手朝哪邊無關） */
export function handFingers(points: readonly Spot[], side: Side): Fingers {
  const f = toStage(points, 0, 0);
  return inPalm(f, palmTurn(f[0]!, f[5]!, f[17]!, mid(f[9]!, f[13]!)), side);
}

/* ---------- 全身 ---------- */

export interface PhotoPose {
  joints: Joints;
  hip: [number, number];
  hands: Record<Side, Fingers>;
  /** 鏡頭從哪裡拍（人面向 +z） */
  yaw: number;
  pitch: number;
  /** 沒拍到、用站著的樣子補的 */
  guessed: { legs: boolean; arms: boolean };
}
export interface PhotoOptions {
  /** 照片是從多高的地方往下拍的（度） */
  pitch: number;
  body: Body;
  /** 已經算好的手指（影片一格一格套用時先用 `handFingers` 算一次）；不給就從 person.hands 算 */
  fingers?: Record<Side, Fingers | null>;
}

/** 兩個旋轉的中間 */
const part = (q: Quaternion, t: number) => new Quaternion().slerp(q, t);
const limit = (v: V3, x: number, y: number, z: number): V3 => [
  MathUtils.clamp(v[0], -x, x),
  MathUtils.clamp(v[1], -y, y),
  MathUtils.clamp(v[2], -z, z),
];

export function poseFromPerson(person: Person, o: PhotoOptions): PhotoPose {
  const { world } = person;
  const yaw = facingYaw(world, o.pitch);
  const p = toStage(world, yaw, o.pitch);
  const at = (k: keyof typeof P) => p[P[k]]!;
  /* 被擋住但在照片裡的，模型猜的位置多半合理；在照片外面的就不信 */
  const sees = (...keys: (keyof typeof P)[]) =>
    keys.every((k) => {
      const s = person.image[P[k]]!;
      return s.v >= SEEN || (s.x > 0 && s.x < 1 && s.y > 0 && s.y < 1);
    });
  const m = metricsOf(o.body);
  const joints = zeroJoints();
  const legs = sees('shinL') || sees('shinR');
  const arms = sees('foreL') || sees('foreR');
  const hips = sees('thighL', 'thighR');
  const up = mid(at('armL'), at('armR')).sub(mid(at('thighL'), at('thighR')));
  /* 半身照看不到骨盆，往前傾多少只是猜的：留三成 */
  if (!hips) {
    const back = cameraAxes(yaw, o.pitch)[2];
    up.addScaledVector(back, -up.dot(back) * 0.7);
  }

  /* 軀幹：骨盆照兩邊大腿根、胸口照兩邊肩膀，中間平分 */
  const chestQ = frameXY(at('armL').clone().sub(at('armR')), up);
  const hipQ = hips && legs ? frameXY(at('thighL').clone().sub(at('thighR')), up) : chestQ.clone();
  if (!legs) {
    /* 沒拍到腿：骨盆不要跟著彎太多，才站得住 */
    const side = new Vector3(1, 0, 0).applyQuaternion(chestQ).setY(0);
    const upright = frameXY(side.lengthSq() > 0.05 ? side : new Vector3(1, 0, 0), UP);
    if (upright.angleTo(chestQ) < 70 * RAD) hipQ.slerp(upright, 0.7);
  }
  setWorld(joints, 'hips', new Quaternion(), hipQ);
  const twist = hipQ.clone().invert().multiply(chestQ);
  setWorld(joints, 'waist', new Quaternion(), part(twist, 0.5));
  setWorld(joints, 'chest', new Quaternion(), part(twist, 0.5));
  let place = placeJoints(m, joints, new Vector3());

  /* 頭：左右轉多少看兩耳的連線（模型猜的鼻子遠近常常不夠深，側臉會變成斜的），抬頭低頭看鼻子；鼻尖比耳朵低一點 */
  const ears = at('earL').clone().sub(at('earR'));
  const nose = at('nose')
    .clone()
    .sub(mid(at('earL'), at('earR')));
  const headQ = frameXY(ears, nose.cross(ears));
  headQ.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -NOSE_DROP * RAD));
  const turn = place.chest.q.clone().invert().multiply(headQ);
  setWorld(joints, 'neck', new Quaternion(), part(turn, 0.45));
  joints.neck = limit(joints.neck, 40, 45, 30);
  setWorld(joints, 'head', toQuat('neck', joints.neck), turn);
  joints.head = limit(joints.head, 50, 60, 35);

  /* 腿 */
  for (const s of SIDES) {
    const thigh = at(`thigh${s}`);
    const shin = at(`shin${s}`);
    const foot = at(`foot${s}`);
    if (!sees(`shin${s}`)) {
      /* 沒拍到就站直；只有一條沒拍到時，下面照抄另一條 */
      const out = new Quaternion().setFromAxisAngle(UP, 10 * signOf(s) * RAD);
      const face = frameXY(new Vector3(1, 0, 0).applyQuaternion(hipQ).setY(0), UP).multiply(out);
      setWorld(joints, `thigh${s}`, hipQ, face);
      continue;
    }
    const a = shin.clone().sub(thigh).normalize().multiplyScalar(m.thigh);
    const b = sees(`foot${s}`)
      ? foot.clone().sub(shin).normalize().multiplyScalar(m.shin)
      : new Vector3(0, -m.shin, 0);
    const ahead = new Vector3(0, 0, 1).applyQuaternion(hipQ);
    const toes = at(`toe${s}`)
      .clone()
      .sub(at(`heel${s}`));
    const r = twoBone(
      new Vector3(),
      a.clone().add(b),
      m.thigh,
      m.shin,
      straight(a, b) ? ahead.add(toes.clone().normalize()) : a,
      false,
    );
    setWorld(joints, `thigh${s}`, hipQ, r.first);
    joints[`shin${s}`] = [r1(r.bend), 0, 0];
    if (!sees(`foot${s}`)) continue;
    const shinQ = hipQ
      .clone()
      .multiply(toQuat(`thigh${s}`, joints[`thigh${s}`]))
      .multiply(toQuat(`shin${s}`, joints[`shin${s}`]));
    setWorld(joints, `foot${s}`, shinQ, frameZY(toes, b.clone().negate()));
    joints[`foot${s}`] = limit(joints[`foot${s}`], 60, 45, 35);
  }

  for (const s of SIDES)
    if (legs && !sees(`shin${s}`))
      for (const l of ['thigh', 'shin', 'foot'] as const)
        joints[`${l}${s}`] = [...joints[`${l}${other(s)}`]];

  /* 手 */
  const hands = { L: hand('relax'), R: hand('relax') };
  for (const s of SIDES) {
    if (!sees(`fore${s}`)) {
      joints[`arm${s}`] = [-4, 0, 9];
      joints[`fore${s}`] = [-12, 0, 0];
      continue;
    }
    const upper = at(`fore${s}`)
      .clone()
      .sub(at(`arm${s}`))
      .normalize();
    /* 舉高時肩膀跟著抬 */
    const inner = upper.clone().applyQuaternion(place.chest.q.clone().invert());
    joints[`clav${s}`] = [
      0,
      -Math.round(MathUtils.clamp(-inner.x * signOf(s), 0, 1) * 10) || 0,
      Math.round(MathUtils.clamp(inner.y + 0.1, 0, 1) * 24),
    ];
  }
  place = placeJoints(m, joints, new Vector3());
  for (const s of SIDES) {
    if (!sees(`fore${s}`)) continue;
    const a = at(`fore${s}`)
      .clone()
      .sub(at(`arm${s}`))
      .normalize()
      .multiplyScalar(m.upper);
    const seesHand = sees(`hand${s}`);
    const b = seesHand
      ? at(`hand${s}`)
          .clone()
          .sub(at(`fore${s}`))
          .normalize()
          .multiplyScalar(m.fore)
      : a.clone().normalize().multiplyScalar(m.fore);
    const back = new Vector3(0, 0, -1).applyQuaternion(place.chest.q);
    const r = twoBone(
      new Vector3(),
      a.clone().add(b),
      m.upper,
      m.fore,
      straight(a, b) ? back : a,
      true,
    );
    const clav = place[`clav${s}`].q;
    setWorld(joints, `arm${s}`, clav, r.first);
    joints[`fore${s}`] = [-r1(r.bend), 0, 0];
    if (!seesHand) continue;
    const armQ = clav.clone().multiply(toQuat(`arm${s}`, joints[`arm${s}`]));
    const fine = person.hands[s];
    let q: Quaternion;
    if (fine) {
      const f = toStage(fine, yaw, o.pitch);
      q = palmTurn(f[0]!, f[5]!, f[17]!, mid(f[9]!, f[13]!));
      hands[s] = o.fingers?.[s] ?? inPalm(f, q, s);
    } else
      q = palmTurn(
        at(`hand${s}`),
        at(`index${s}`),
        at(`pinky${s}`),
        mid(at(`index${s}`), at(`pinky${s}`)),
      );
    setHand(joints, s, armQ, q, r.bend);
    joints[`hand${s}`] = limit(joints[`hand${s}`], fine ? 80 : 55, 30, fine ? 85 : 60);
  }
  for (const j of Object.keys(joints) as Joint[]) joints[j] = joints[j].map(r1) as V3;
  return {
    joints,
    hip: [0, 0],
    hands,
    yaw,
    pitch: o.pitch,
    guessed: { legs: !legs, arms: !arms },
  };
}
/** 鼻尖比耳洞低多少度 */
const NOSE_DROP = 8;
/** 幾乎伸直：手肘、膝蓋朝哪邊看不出來 */
const straight = (a: Vector3, b: Vector3) => a.angleTo(b) < 14 * RAD;

/** 肩寬、手長、腿長照照片裡的人（和軀幹比）；太極端的多半是看錯，夾在合理的範圍 */
export function bodyFromPerson({ world, image }: Person, base: Body): Body {
  const p = toStage(world, 0, 0);
  const far = (a: number, b: number) => p[a]!.distanceTo(p[b]!);
  const seen = (...list: number[]) => list.every((i) => image[i]!.v >= 0.5);
  const torso = mid(p[P.armL]!, p[P.armR]!).distanceTo(mid(p[P.thighL]!, p[P.thighR]!));
  if (!seen(P.armL, P.armR, P.thighL, P.thighR) || torso < 1) return base;
  const { rest } = metricsOf(STANDARD);
  const unit = (rest.armL.y - rest.thighL.y) / torso;
  const out = { ...base };
  /** 兩邊看得到的取比較長的：短的是歪掉或縮短的那一邊 */
  const length = (key: 'arm' | 'leg', a: string, b: string, c: string, standard: number) => {
    const list = SIDES.filter((s) =>
      seen(...[a, b, c].map((k) => P[`${k}${s}` as keyof typeof P])),
    );
    const at = (k: string, s: Side) => P[`${k}${s}` as keyof typeof P];
    const long = Math.max(0, ...list.map((s) => far(at(a, s), at(b, s)) + far(at(b, s), at(c, s))));
    if (long) out[key] = Math.round(MathUtils.clamp(((long * unit) / standard) * 100, 75, 125));
  };
  length('arm', 'arm', 'fore', 'hand', UPPER + FORE);
  length('leg', 'thigh', 'shin', 'foot', THIGH + SHIN);
  const wide = (far(P.armL, P.armR) * unit) / (rest.armL.x * 2);
  out.shoulder = Math.round(MathUtils.clamp(wide * 100, 80, 125));
  return out;
}
