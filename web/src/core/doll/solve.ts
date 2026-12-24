/**
 * 姿勢的寫法與換算（規格 3.2）：手碰到哪裡、腳踩在哪裡、膝蓋朝哪邊 → 每個關節的角度。純計算。
 *
 * 位置用「立正時的座標」寫（公分，標準身材）：`by: 'head'` 的 [0, 150, 11] 就是下巴，頭怎麼轉都還是下巴。
 */
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import {
  type Fingers,
  FOOT_H,
  fromQuat,
  gripAt,
  type Joint,
  type Joints,
  type Metrics,
  metricsOf,
  other,
  type Placement,
  placeJoints,
  type Side,
  STANDARD,
  signOf,
  toQuat,
  type V3,
  zeroJoints,
} from './skeleton';

/** 位置寫在哪一節的座標：root＝地面，prop＝另一隻手拿的東西（[左右, 沿著劍身離握把多遠, 往槍口的方向]） */
export type Frame =
  | 'root'
  | 'hips'
  | 'waist'
  | 'chest'
  | 'head'
  | 'thighL'
  | 'thighR'
  | 'shinL'
  | 'shinR'
  | 'handL'
  | 'handR'
  | 'prop';

export interface ArmSpec {
  /** 直接給角度：往前舉、往旁邊張開、往外轉、手肘彎多少 */
  fk?: [number, number, number, number];
  /** 掌心（握著東西時是握把）要到哪裡 */
  at?: V3;
  by?: Frame;
  /** at 是中指的指尖，不是掌心 */
  tip?: boolean;
  /** 手肘朝哪邊（root 的方向） */
  elbow?: V3;
  /** 手指往哪邊伸、大拇指（＝握著的東西）朝哪邊、掌心朝哪邊；方向照 by 的座標 */
  dir?: V3;
  thumb?: V3;
  palm?: V3;
  /** 再加上手腕的角度 */
  wrist?: V3;
}
export interface LegSpec {
  /** 往前抬、往旁邊張開、往外轉、膝蓋彎多少；第五個是腳踝（往下壓是正的） */
  fk?: [number, number, number, number, number?];
  /** 腳踝正下方的腳底在哪裡（y 是離地多高） */
  at?: V3;
  by?: 'root' | 'hips';
  /** 腳尖往外轉幾度 */
  out?: number;
  /** 踮腳：腳跟抬起幾度，腳掌前端不動 */
  tip?: number;
  /** 整隻腳往下壓（腳尖朝下是正的），用在離開地面的腳 */
  pitch?: number;
  /** 腳趾往上翹幾度（踮腳時自己會翹） */
  toe?: number;
  /** 膝蓋朝哪邊 */
  knee?: V3;
  /** 直接給腳尖與腳底的方向（盤腿、側坐），這時 at 是腳踝 */
  toes?: V3;
  sole?: V3;
}
export interface PoseSpec {
  /** 骨盆：[左右, 高度, 前後]；高度 null＝讓腿剛好伸直 */
  hips?: [number, number | null, number];
  /** 高度是 null 時再往下蹲多少 */
  sink?: number;
  /** 骨盆的角度：往前彎、往左轉、往右倒 */
  tilt?: V3;
  /** 腰到胸口一共彎多少（同上） */
  bend?: V3;
  /** 脖子到頭一共轉多少（低頭是正的） */
  head?: V3;
  /** 肩膀：[抬高, 往前] */
  clavL?: [number, number];
  clavR?: [number, number];
  L?: ArmSpec;
  R?: ArmSpec;
  /** 兩隻手對稱（照左手寫，左邊是 +x） */
  arms?: ArmSpec;
  legL?: LegSpec;
  legR?: LegSpec;
  legs?: LegSpec;
  /** 最低的地方離地多高（跳、飄浮） */
  lift?: number;
}
export interface Solved {
  joints: Joints;
  /** 骨盆離中心多遠（公分，還沒乘身高） */
  hip: [number, number];
  lift: number;
}

const DOWN = new Vector3(0, -1, 0);
const vec = (v: V3) => new Vector3(v[0], v[1], v[2]);
const mirror = (v: V3 | undefined): V3 | undefined => v && [-v[0], v[1], v[2]];
const mirrorArm = (a: ArmSpec): ArmSpec => ({
  ...a,
  at: mirror(a.at),
  elbow: mirror(a.elbow),
  dir: mirror(a.dir),
  thumb: mirror(a.thumb),
  palm: mirror(a.palm),
});
const mirrorLeg = (a: LegSpec): LegSpec => ({
  ...a,
  at: mirror(a.at),
  knee: mirror(a.knee),
  toes: mirror(a.toes),
  sole: mirror(a.sole),
});

/** 三個方向（要互相垂直）→ 旋轉 */
function basis(x: Vector3, y: Vector3, z: Vector3): Quaternion {
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}
/** a 裡面和 along 垂直的部分；幾乎平行時用 spare */
function across(a: Vector3, along: Vector3, spare: Vector3): Vector3 {
  const v = a.clone().addScaledVector(along, -a.dot(along));
  if (v.lengthSq() < 1e-4) {
    v.copy(spare).addScaledVector(along, -spare.dot(along));
    if (v.lengthSq() < 1e-4)
      v.set(along.y, along.z, along.x).addScaledVector(
        along,
        -(along.y * along.x + along.z * along.y + along.x * along.z),
      );
  }
  return v.normalize();
}

/**
 * 兩節的手腳：從 from 到 to，中間的關節朝 hint。回傳兩節的世界方向（四元數）。
 * back：手肘朝後（−z）、膝蓋朝前（+z）。
 */
export function twoBone(
  from: Vector3,
  to: Vector3,
  a: number,
  b: number,
  hint: Vector3,
  back: boolean,
): { first: Quaternion; second: Quaternion; bend: number } {
  const line = to.clone().sub(from);
  const far = MathUtils.clamp(line.length(), Math.abs(a - b) + 0.5, (a + b) * 0.9995);
  const along = line.lengthSq() < 1e-6 ? new Vector3(0, -1, 0) : line.normalize();
  const side = across(hint, along, new Vector3(0, 0, back ? -1 : 1));
  const cos = MathUtils.clamp((a * a + far * far - b * b) / (2 * a * far), -1, 1);
  const mid = along
    .clone()
    .multiplyScalar(cos)
    .addScaledVector(side, Math.sqrt(1 - cos * cos));
  const end = along.clone().multiplyScalar(far).addScaledVector(mid, -a).normalize();
  /* 手肘（膝蓋）尖端的方向＝和第一節垂直、靠 hint 的那一邊 */
  const tipDir = across(side, mid, side);
  const z = back ? tipDir.negate() : tipDir;
  const y = mid.clone().negate();
  const x = y.clone().cross(z).normalize();
  const first = basis(x, y, z);
  const inner = MathUtils.clamp(mid.dot(end), -1, 1);
  const bend = Math.acos(inner);
  const second = first
    .clone()
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), back ? -bend : bend));
  return { first, second, bend: bend * MathUtils.RAD2DEG };
}

/** 把世界方向換成某個關節的角度 */
export function setWorld(joints: Joints, j: Joint, parent: Quaternion, world: Quaternion): void {
  joints[j] = fromQuat(j, parent.clone().invert().multiply(world));
}

/** 手的方向：先滿足 dir，再滿足 thumb 或 palm */
function handTurn(
  side: Side,
  dir: Vector3 | null,
  thumb: Vector3 | null,
  palm: Vector3 | null,
  fore: Quaternion,
  /** 大拇指優先（握著東西） */
  gripFirst: boolean,
): Quaternion {
  const foreDir = new Vector3(0, -1, 0).applyQuaternion(fore);
  const foreThumb = new Vector3(0, 0, 1).applyQuaternion(fore);
  const s = signOf(side);
  /* 掌心 = −x·s；x = y × z */
  if (thumb && (gripFirst || !dir)) {
    const z = thumb.clone().normalize();
    let y: Vector3;
    if (dir) y = across(dir, z, foreDir).negate();
    else if (palm) {
      const x = across(palm, z, foreDir).multiplyScalar(-s);
      y = z.clone().cross(x).normalize();
    } else y = across(foreDir, z, foreThumb).negate();
    return basis(y.clone().cross(z).normalize(), y, z);
  }
  const y = (dir ? dir.clone().normalize() : foreDir.clone()).negate();
  if (palm) {
    const x = across(palm, y, foreThumb).multiplyScalar(-s);
    return basis(x, y, x.clone().cross(y).normalize());
  }
  const z = across(thumb ?? foreThumb, y, foreThumb);
  return basis(y.clone().cross(z).normalize(), y, z);
}

/** 前臂分掉一部分的轉動，手腕只留彎的部分 */
export function setHand(
  joints: Joints,
  side: Side,
  armWorld: Quaternion,
  handWorld: Quaternion,
  bend: number,
): void {
  const fore: Joint = `fore${side}`;
  const plain = armWorld.clone().multiply(toQuat(fore, [-bend, 0, 0]));
  const rel = plain.clone().invert().multiply(handWorld);
  const twist = new Quaternion(0, rel.y, 0, rel.w);
  if (twist.lengthSq() < 1e-8) twist.identity();
  twist.normalize();
  const deg = 2 * Math.atan2(twist.y, twist.w) * MathUtils.RAD2DEG;
  const turn = MathUtils.euclideanModulo(deg + 180, 360) - 180;
  joints[fore] = [Math.round(-bend * 10) / 10, Math.round(turn * signOf(side) * 10) / 10, 0];
  setWorld(joints, `hand${side}`, armWorld.clone().multiply(toQuat(fore, joints[fore])), handWorld);
}

/** 立正時的座標 → 現在的位置 */
function follow(m: Metrics, place: Placement, frame: Joint, at: Vector3): Vector3 {
  const { p, q } = place[frame];
  return at.clone().sub(m.rest[frame]).applyQuaternion(q).add(p);
}

/** 掌心到手腕 */
const PALM = 7.5;
const FINGERTIP = 18.5;

/** 舉高、往前伸的時候肩膀跟著動 */
function shrug(joints: Joints, side: Side, m: Metrics, place: Placement, target: Vector3): void {
  const chest = place.chest;
  const from = chest.p
    .clone()
    .add(m.offset[`clav${side}`].clone().add(m.offset[`arm${side}`]).applyQuaternion(chest.q));
  const d = target.clone().sub(from).applyQuaternion(chest.q.clone().invert());
  const far = d.length() / (m.upper + m.fore);
  d.normalize();
  const up = MathUtils.clamp(d.y, 0, 1) * 26;
  const ahead = MathUtils.clamp(d.z, 0, 1) * MathUtils.clamp(far * 1.6 - 0.7, 0, 1) * 12;
  const cross = MathUtils.clamp(-d.x * signOf(side), 0, 1) * 12;
  joints[`clav${side}`] = [0, -Math.round(ahead + cross), Math.round(up)];
}

export function solvePose(spec: PoseSpec, m: Metrics = metricsOf(STANDARD)): Solved {
  const joints = zeroJoints();
  const legs: Record<Side, LegSpec> = {
    L: spec.legL ?? spec.legs ?? { at: [9, 0, 0], out: 8 },
    R: spec.legR ?? (spec.legs ? mirrorLeg(spec.legs) : { at: [-9, 0, 0], out: 8 }),
  };
  const arms: Record<Side, ArmSpec> = {
    L: spec.L ?? spec.arms ?? { fk: [4, 9, 0, 12] },
    R: spec.R ?? (spec.arms ? mirrorArm(spec.arms) : { fk: [4, 9, 0, 12] }),
  };
  /* 軀幹 */
  joints.hips = spec.tilt ? [...spec.tilt] : [0, 0, 0];
  const bend = spec.bend ?? [0, 0, 0];
  joints.waist = bend.map((v) => v * 0.5) as V3;
  joints.chest = bend.map((v) => v * 0.5) as V3;
  const head = spec.head ?? [0, 0, 0];
  joints.neck = head.map((v) => v * 0.45) as V3;
  joints.head = head.map((v) => v * 0.55) as V3;

  /* 腳踝的位置與腳掌的方向 */
  const ankle = (side: Side): { p: Vector3; q: Quaternion; bend: number } | null => {
    const l = legs[side];
    if (!l.at) return null;
    if (l.toes) {
      const z = vec(l.toes).normalize();
      const y = across(vec(l.sole ?? [0, -1, 0]), z, DOWN).negate();
      return { p: vec(l.at), q: basis(y.clone().cross(z).normalize(), y, z), bend: 0 };
    }
    const yaw = new Quaternion().setFromAxisAngle(
      new Vector3(0, 1, 0),
      (l.out ?? 0) * signOf(side) * MathUtils.DEG2RAD,
    );
    const pitch = new Quaternion().setFromAxisAngle(
      new Vector3(1, 0, 0),
      (l.tip ?? l.pitch ?? 0) * MathUtils.DEG2RAD,
    );
    const q = yaw.clone().multiply(pitch);
    const p = vec(l.at);
    if (l.tip) {
      /* 以腳掌前端為軸 */
      const ball = new Vector3(0, 0, 12.5);
      p.add(ball.clone().applyQuaternion(yaw));
      p.add(new Vector3(0, FOOT_H, -12.5).applyQuaternion(q));
      p.y += 0.1 * Math.min(6, l.tip);
    } else p.y += FOOT_H;
    return { p, q, bend: l.tip || l.toe || 0 };
  };
  const at = new Vector3(spec.hips?.[0] ?? 0, spec.hips?.[1] ?? 0, spec.hips?.[2] ?? 0);
  if (!spec.hips || spec.hips[1] === null) {
    /* 兩條腿都搆得到的最高處 */
    const reach = (m.thigh + m.shin) * 0.992;
    const q = toQuat('hips', joints.hips);
    let y = Number.POSITIVE_INFINITY;
    for (const side of ['L', 'R'] as const) {
      const a = ankle(side);
      if (!a || legs[side].by === 'hips') continue;
      const o = m.offset[`thigh${side}`].clone().applyQuaternion(q);
      const flat = Math.hypot(a.p.x - at.x - o.x, a.p.z - at.z - o.z);
      y = Math.min(y, a.p.y + Math.sqrt(Math.max(0, reach * reach - flat * flat)) - o.y);
    }
    at.y = (Number.isFinite(y) ? y : m.rest.hips.y) - (spec.sink ?? 0);
  }
  let place = placeJoints(m, joints, at);

  /* 腿 */
  for (const side of ['L', 'R'] as const) {
    const l = legs[side];
    const hip = place.hips.q;
    if (l.fk) {
      const [flex, open, turn, knee, foot = 0] = l.fk;
      joints[`thigh${side}`] = [-flex, turn, open];
      joints[`shin${side}`] = [knee, 0, 0];
      joints[`foot${side}`] = [foot, 0, 0];
      if (l.toe) joints[`toe${side}`] = [-l.toe, 0, 0];
      continue;
    }
    const a = ankle(side)!;
    if (l.by === 'hips') {
      a.p.copy(follow(m, place, 'hips', a.p));
      a.q.premultiply(hip);
    }
    const from = place[`thigh${side}`].p;
    const forward = new Vector3(0, 0, 1).applyQuaternion(hip);
    const toes = new Vector3(0, 0, 1).applyQuaternion(a.q);
    const hint = l.knee ? vec(l.knee) : forward.add(toes.multiplyScalar(0.8));
    const r = twoBone(from, a.p, m.thigh, m.shin, hint, false);
    setWorld(joints, `thigh${side}`, hip, r.first);
    joints[`shin${side}`] = [Math.round(r.bend * 10) / 10, 0, 0];
    const shin = r.first.clone().multiply(toQuat(`shin${side}`, joints[`shin${side}`]));
    setWorld(joints, `foot${side}`, shin, a.q);
    if (a.bend) joints[`toe${side}`] = [-Math.min(a.bend, 60), 0, 0];
  }

  /* 手：跟著另一隻手的後做 */
  const later = (s: Side) => {
    const by = arms[s].by;
    return by === 'prop' || by === `hand${other(s)}`;
  };
  const order: Side[] = later('R') ? ['L', 'R'] : ['R', 'L'];
  for (const side of order) {
    const a = arms[side];
    const clav = side === 'L' ? spec.clavL : spec.clavR;
    if (a.fk) {
      const [flex, open, turn, elbow] = a.fk;
      const up = Math.max(0, Math.max(open, flex) - 80);
      joints[`clav${side}`] = clav ? [0, -clav[1], clav[0]] : [0, 0, Math.round(up * 0.25)];
      joints[`arm${side}`] = [-flex, turn, open];
      joints[`fore${side}`] = [-elbow, 0, 0];
      joints[`hand${side}`] = a.wrist ? [...a.wrist] : [0, 0, 0];
      place = placeJoints(m, joints, at);
      continue;
    }
    place = placeJoints(m, joints, at);
    const by = a.by ?? 'root';
    let frame = new Quaternion();
    let target: Vector3;
    if (by === 'root') target = vec(a.at!);
    else if (by === 'prop') {
      const o = other(side);
      const hand = place[`hand${o}`];
      frame = hand.q;
      /* 東西的座標：y＝大拇指的方向（劍身）、z＝手指的方向（槍口） */
      target = gripAt(o)
        .add(new Vector3(a.at![0], -a.at![2], a.at![1]))
        .applyQuaternion(hand.q)
        .add(hand.p);
    } else {
      frame = place[by].q;
      target = follow(m, place, by, vec(a.at!));
    }
    const turn = (v: V3 | undefined) => (v ? vec(v).applyQuaternion(frame) : null);
    if (clav) joints[`clav${side}`] = [0, -clav[1], clav[0]];
    else shrug(joints, side, m, place, target);
    place = placeJoints(m, joints, at);
    const from = place[`arm${side}`].p;
    const hint = a.elbow
      ? vec(a.elbow)
      : new Vector3(0.45 * signOf(side), -1, -0.45).applyQuaternion(place.chest.q);
    const grip = a.thumb && !a.palm && !a.dir ? true : !!a.thumb && !a.tip;
    const hold = a.tip
      ? DOWN.clone().multiplyScalar(FINGERTIP)
      : a.thumb
        ? gripAt(side)
        : DOWN.clone().multiplyScalar(PALM);
    let r = twoBone(from, target, m.upper, m.fore, hint, true);
    let q = r.second;
    /* 手的方向會影響手腕在哪裡，前臂的方向又會影響手：來回幾次就穩定 */
    for (let i = 0; i < 6; i++) {
      q = handTurn(side, turn(a.dir), turn(a.thumb), turn(a.palm), r.second, grip);
      const wrist = target.clone().sub(hold.clone().applyQuaternion(q));
      r = twoBone(from, wrist, m.upper, m.fore, hint, true);
    }
    setWorld(joints, `arm${side}`, place[`clav${side}`].q, r.first);
    const arm = place[`clav${side}`].q.clone().multiply(toQuat(`arm${side}`, joints[`arm${side}`]));
    setHand(joints, side, arm, q, r.bend);
    if (a.wrist)
      joints[`hand${side}`] = joints[`hand${side}`].map((v, i) => v + a.wrist![i]!) as V3;
    place = placeJoints(m, joints, at);
  }
  for (const j of Object.keys(joints) as Joint[])
    joints[j] = joints[j].map((v) => Math.round(v * 10) / 10 || 0) as V3;
  const r1 = (v: number) => Math.round(v * 10) / 10 || 0;
  return { joints, hip: [r1(at.x), r1(at.z)], lift: spec.lift ?? 0 };
}

/* ---------- 左右相反 ---------- */

export function flipJoints(j: Joints): Joints {
  const out = zeroJoints();
  for (const k of Object.keys(j) as Joint[]) {
    const v = j[k];
    if (k.endsWith('L')) out[`${k.slice(0, -1)}R` as Joint] = [...v];
    else if (k.endsWith('R')) out[`${k.slice(0, -1)}L` as Joint] = [...v];
    else out[k] = [v[0], -v[1] || 0, -v[2] || 0];
  }
  return out;
}

export type Hands = Record<Side, Fingers>;
