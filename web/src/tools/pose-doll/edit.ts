/** 拖曳關節、雙手握住同一把（規格 3.6）。純計算：給一個人偶與新的位置，回傳改過的人偶。 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { standing } from './figures';
import type { Bond, Figure } from './model';
import {
  type Joint,
  type Joints,
  other,
  type Placement,
  palmAt,
  placeJoints,
  SIDES,
  type Side,
  toQuat,
} from './skeleton';
import { flipJoints, setHand, setWorld, twoBone } from './solve';

export const HANDLES = [
  'hips',
  'chest',
  'head',
  'face',
  'elbowL',
  'elbowR',
  'handL',
  'handR',
  'tipL',
  'tipR',
  'kneeL',
  'kneeR',
  'footL',
  'footR',
  'toeL',
  'toeR',
] as const;
export type Handle = (typeof HANDLES)[number];
/** 這個把手轉的是哪個關節（選到它時，設定欄跟著換） */
export const HANDLE_JOINT: Record<Handle, Joint> = {
  hips: 'hips',
  chest: 'chest',
  head: 'neck',
  face: 'head',
  elbowL: 'armL',
  elbowR: 'armR',
  handL: 'armL',
  handR: 'armR',
  tipL: 'handL',
  tipR: 'handR',
  kneeL: 'thighL',
  kneeR: 'thighR',
  footL: 'thighL',
  footR: 'thighR',
  toeL: 'footL',
  toeR: 'footR',
};
const CHEST = new Vector3(0, 20, 0);
const SKULL = new Vector3(0, 11, 0);
const FACE = new Vector3(0, 9, 19);
const TIP = new Vector3(0, -22, 0);
const TOE = new Vector3(0, -5, 23);

/** 每個把手在人偶座標裡的位置（公分，還沒乘身高） */
export function handlePoint(h: Handle, place: Placement, head = 1): Vector3 {
  const at = (j: Joint, v: Vector3) => v.clone().applyQuaternion(place[j].q).add(place[j].p);
  const side = h.slice(-1) as Side;
  switch (h) {
    case 'hips':
      return place.hips.p.clone();
    case 'chest':
      return at('chest', CHEST);
    case 'head':
      return at('head', SKULL.clone().multiplyScalar(head));
    case 'face':
      return at('head', FACE.clone().multiplyScalar(head));
    case 'elbowL':
    case 'elbowR':
      return place[`fore${side}`].p.clone();
    case 'handL':
    case 'handR':
      return at(`hand${side}`, palmAt());
    case 'tipL':
    case 'tipR':
      return at(`hand${side}`, TIP);
    case 'kneeL':
    case 'kneeR':
      return place[`shin${side}`].p.clone();
    case 'footL':
    case 'footR':
      return place[`foot${side}`].p.clone();
    default:
      return at(`foot${side}`, TOE);
  }
}

const copyJoints = (j: Joints): Joints =>
  Object.fromEntries(Object.entries(j).map(([k, v]) => [k, [...v]])) as unknown as Joints;
const between = (a: Vector3, b: Vector3) =>
  new Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());

/** 手腕放到 wrist、手的方向是 q（人偶的座標） */
function reachArm(
  joints: Joints,
  place: Placement,
  f: Figure,
  side: Side,
  wrist: Vector3,
  q: Quaternion,
  hint: Vector3,
): void {
  const { m } = standing(f);
  const r = twoBone(place[`arm${side}`].p, wrist, m.upper, m.fore, hint, true);
  const parent = place[`clav${side}`].q;
  setWorld(joints, `arm${side}`, parent, r.first);
  setHand(
    joints,
    side,
    parent.clone().multiply(toQuat(`arm${side}`, joints[`arm${side}`])),
    q,
    r.bend,
  );
}
function reachLeg(
  joints: Joints,
  place: Placement,
  f: Figure,
  side: Side,
  ankle: Vector3,
  q: Quaternion,
  hint: Vector3,
): void {
  const { m } = standing(f);
  const r = twoBone(place[`thigh${side}`].p, ankle, m.thigh, m.shin, hint, false);
  setWorld(joints, `thigh${side}`, place.hips.q, r.first);
  joints[`shin${side}`] = [Math.round(r.bend * 10) / 10, 0, 0];
  const shin = place.hips.q
    .clone()
    .multiply(toQuat(`thigh${side}`, joints[`thigh${side}`]))
    .multiply(toQuat(`shin${side}`, joints[`shin${side}`]));
  setWorld(joints, `foot${side}`, shin, q);
}
/** 手肘、膝蓋現在朝哪邊 */
const elbowWay = (p: Placement, s: Side) => new Vector3(0, 0, -1).applyQuaternion(p[`arm${s}`].q);
const kneeWay = (p: Placement, s: Side) => new Vector3(0, 0, 1).applyQuaternion(p[`thigh${s}`].q);

/** 記住另一隻手和這隻手的關係 */
export function bondFrom(f: Figure, side: Side): Bond {
  const { place } = standing(f);
  const main = place[`hand${side}`];
  const off = place[`hand${other(side)}`];
  const inv = main.q.clone().invert();
  const p = off.p.clone().sub(main.p).applyQuaternion(inv);
  const q = inv.multiply(off.q);
  const r = (v: number) => Math.round(v * 1e4) / 1e4 || 0;
  return { side, p: [r(p.x), r(p.y), r(p.z)], q: [r(q.x), r(q.y), r(q.z), r(q.w)] };
}
/** 雙手握同一把：主手動了，另一隻手跟上 */
export function follow(f: Figure): Figure {
  if (!f.bond) return f;
  const { side, p, q } = f.bond;
  const off = other(side);
  const { place } = standing(f);
  const main = place[`hand${side}`];
  const joints = copyJoints(f.joints);
  reachArm(
    joints,
    place,
    f,
    off,
    new Vector3(...p).applyQuaternion(main.q).add(main.p),
    main.q.clone().multiply(new Quaternion(...q).normalize()),
    elbowWay(place, off),
  );
  return { ...f, joints };
}

/** 拖曳開始時記下來：釘住的手腳在舞台的哪裡 */
export interface Grab {
  handle: Handle;
  pins: Partial<Record<`foot${Side}` | `hand${Side}`, { p: Vector3; q: Quaternion }>>;
  /** 手肘、膝蓋釘住時只轉方向 */
  swivel: boolean;
}
export function grab(f: Figure, handle: Handle, pin: { feet: boolean; hands: boolean }): Grab {
  const { place } = standing(f);
  const pins: Grab['pins'] = {};
  for (const s of SIDES) {
    for (const [on, j] of [
      [pin.feet, `foot${s}`],
      [pin.hands, `hand${s}`],
    ] as const)
      if (on) pins[j] = { p: place[j].p.clone(), q: place[j].q.clone() };
  }
  return {
    handle,
    pins,
    swivel: handle.startsWith('elbow') ? pin.hands : handle.startsWith('knee') ? pin.feet : false,
  };
}

/** 把手拖到 target（舞台座標） */
export function drag(f: Figure, g: Grab, target: Vector3): Figure {
  const s = standing(f);
  const { place, m } = s;
  const to = target.clone().applyMatrix4(s.inverse);
  const joints = copyJoints(f.joints);
  const side = g.handle.slice(-1) as Side;
  const h = g.handle;
  const out: Figure = { ...f, joints };
  const turnTo = (j: Joint, parent: Joint, pivot: Vector3, from: Vector3) => {
    const d = between(from.clone().sub(pivot), to.clone().sub(pivot));
    setWorld(joints, j, place[parent].q, d.multiply(place[j].q));
  };
  /* 釘住的手腳留在原地（軀幹動過之後） */
  const holdPins = (at: Vector3, feet: boolean) => {
    const now = placeJoints(m, joints, at);
    for (const v of SIDES) {
      const foot = g.pins[`foot${v}`];
      if (feet && foot) reachLeg(joints, now, f, v, foot.p, foot.q, kneeWay(place, v));
      const hand = g.pins[`hand${v}`];
      if (hand && f.bond?.side !== other(v))
        reachArm(joints, now, f, v, hand.p, hand.q, elbowWay(now, v));
    }
  };
  if (h === 'hips') {
    out.hip = [Math.round(to.x * 10) / 10, Math.round(to.z * 10) / 10];
    holdPins(to, true);
  } else if (h === 'chest') {
    turnTo('waist', 'hips', place.waist.p, handlePoint('chest', place));
    holdPins(place.hips.p, false);
  } else if (h === 'head') {
    turnTo('neck', 'chest', place.neck.p, handlePoint('head', place, f.body.head / 100));
  } else if (h === 'face') {
    const middle = handlePoint('head', place, f.body.head / 100);
    const z = to.clone().sub(middle).normalize();
    const up = new Vector3(0, 1, 0).applyQuaternion(place.neck.q);
    const x = up.cross(z);
    if (x.lengthSq() > 1e-3) {
      x.normalize();
      setWorld(
        joints,
        'head',
        place.neck.q,
        new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z)),
      );
    }
  } else if (h.startsWith('hand')) {
    /* 手掌跟著前臂走，手腕的角度不變；手的方向會跟著變，所以多算幾輪，一次拖很遠也到得了 */
    const way = elbowWay(place, side);
    let now = place;
    for (let i = 0; i < 6; i += 1) {
      const palm = palmAt().applyQuaternion(now[`hand${side}`].q);
      const r = twoBone(place[`arm${side}`].p, to.clone().sub(palm), m.upper, m.fore, way, true);
      setWorld(joints, `arm${side}`, place[`clav${side}`].q, r.first);
      joints[`fore${side}`] = [-Math.round(r.bend * 10) / 10, joints[`fore${side}`][1], 0];
      now = placeJoints(m, joints, place.hips.p);
      if (handlePoint(h, now).distanceTo(to) < 0.1) break;
    }
  } else if (h.startsWith('elbow')) {
    if (g.swivel) {
      const hand = place[`hand${side}`];
      reachArm(joints, place, f, side, hand.p, hand.q, to.clone().sub(place[`arm${side}`].p));
    } else turnTo(`arm${side}`, `clav${side}`, place[`arm${side}`].p, place[`fore${side}`].p);
  } else if (h.startsWith('tip')) {
    turnTo(`hand${side}`, `fore${side}`, place[`hand${side}`].p, handlePoint(h, place));
  } else if (h.startsWith('knee')) {
    if (g.swivel) {
      const foot = place[`foot${side}`];
      reachLeg(joints, place, f, side, foot.p, foot.q, to.clone().sub(place[`thigh${side}`].p));
    } else turnTo(`thigh${side}`, 'hips', place[`thigh${side}`].p, place[`shin${side}`].p);
  } else if (h.startsWith('foot')) {
    reachLeg(joints, place, f, side, to, place[`foot${side}`].q, kneeWay(place, side));
  } else {
    turnTo(`foot${side}`, `shin${side}`, place[`foot${side}`].p, handlePoint(h, place));
  }
  /* 拖的是跟著的那隻手：關係重新記 */
  if (
    f.bond &&
    (h.startsWith('hand') || h.startsWith('tip') || h.startsWith('elbow')) &&
    side !== f.bond.side
  )
    return { ...out, bond: bondFrom(out, f.bond.side) };
  return follow(out);
}

/** 左右相反 */
export function mirrored(f: Figure): Figure {
  const bond = f.bond;
  const out: Figure = {
    ...f,
    hip: [-f.hip[0] || 0, f.hip[1]],
    joints: flipJoints(f.joints),
    hands: { L: f.hands.R, R: f.hands.L },
    held: { L: turnHold(f.held.R), R: turnHold(f.held.L) },
    bond: null,
  };
  return bond ? { ...out, bond: bondFrom(out, other(bond.side)) } : out;
}
const turnHold = (h: Figure['held']['L']) => ({
  ...h,
  turn: [h.turn[0], -h.turn[1] || 0, -h.turn[2] || 0] as [number, number, number],
});

/** 把一邊的手或腳照抄到另一邊 */
export function copySide(f: Figure, from: Side, what: 'arm' | 'leg'): Figure {
  const flip = mirrored(f);
  const to = other(from);
  const joints = copyJoints(f.joints);
  for (const l of what === 'arm'
    ? (['clav', 'arm', 'fore', 'hand'] as const)
    : (['thigh', 'shin', 'foot', 'toe'] as const))
    joints[`${l}${to}`] = [...flip.joints[`${l}${to}`]];
  if (what === 'leg') return { ...f, joints };
  return { ...f, joints, hands: { ...f.hands, [to]: { ...f.hands[from] } }, bond: null };
}
