/**
 * 手的骨架（規格 3.1）：手腕＋五根手指各三節，單位 mm。
 * 一律用右手算：x 往指尖、y 往大拇指、z 往手背；左手是 z 翻過去的鏡像。尺寸照原作（Handcraft，MIT）。
 */
import { Quaternion, Vector3 } from 'three';

export const FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'] as const;
export type Finger = (typeof FINGERS)[number];
export type Side = 'r' | 'l';
export const other = (s: Side): Side => (s === 'r' ? 'l' : 'r');

interface Root {
  at: readonly [number, number, number];
  q: readonly [number, number, number, number];
  /** 三節的長度，最後一節到指尖 */
  long: readonly [number, number, number];
  /** 第二、三節本來就彎一點（度） */
  set: readonly [number, number];
}
/** 手張開、手指伸直時 */
export const BIND: Record<Finger, Root> = {
  index: { at: [98, 30, -1.9], q: [0, 0, 0.0314108, 0.9995066], long: [40, 24, 23], set: [0, 0] },
  middle: { at: [102, 9, 0.2], q: [0, 0, 0.0026, 0.9999966], long: [44, 27, 24], set: [0, 0] },
  ring: {
    at: [98, -11.4, -1.2],
    q: [0, 0, -0.0314108, 0.9995066],
    long: [41, 26, 23.5],
    set: [0, 0],
  },
  pinky: {
    at: [89, -30.8, -5.4],
    q: [0, 0, -0.0750702, 0.9971783],
    long: [33, 20, 20.5],
    set: [0, 0],
  },
  thumb: {
    at: [34, 25.7, -11.9],
    q: [-0.31, -0.059, 0.45, 0.8354],
    long: [43, 31, 28],
    set: [5.04, 5.96],
  },
};
const Y = new Vector3(0, 1, 0);
const RAD = Math.PI / 180;
/** 每一節相對上一節的旋轉（手指伸直時），照 FINGERS × 三節 */
export const BIND_JOINTS: readonly Quaternion[] = FINGERS.flatMap((f) => {
  const b = BIND[f];
  return [
    new Quaternion(...b.q).normalize(),
    new Quaternion().setFromAxisAngle(Y, b.set[0] * RAD),
    new Quaternion().setFromAxisAngle(Y, b.set[1] * RAD),
  ];
});
/** 骨頭的編號：0 前臂、1 手掌，2 起是手指 */
export const BONE_COUNT = 17;
export const boneOf = (finger: number, k: number): number => 2 + finger * 3 + k;

export interface Bone {
  p: Vector3;
  q: Quaternion;
}
export const bones = (): Bone[] =>
  Array.from({ length: BONE_COUNT }, () => ({ p: new Vector3(), q: new Quaternion() }));
const step = new Vector3();
/** 手掌座標裡每根骨頭在哪裡（右手） */
export function layBones(joints: readonly Quaternion[], fore: Quaternion, out = bones()): Bone[] {
  out[0]!.p.set(0, 0, 0);
  out[0]!.q.copy(fore);
  out[1]!.p.set(0, 0, 0);
  out[1]!.q.identity();
  FINGERS.forEach((f, i) => {
    const b = BIND[f];
    const [a, m, t] = [out[boneOf(i, 0)]!, out[boneOf(i, 1)]!, out[boneOf(i, 2)]!];
    a.p.set(...b.at);
    a.q.copy(joints[i * 3]!);
    m.p.copy(a.p).add(step.set(b.long[0], 0, 0).applyQuaternion(a.q));
    m.q.copy(a.q).multiply(joints[i * 3 + 1]!);
    t.p.copy(m.p).add(step.set(b.long[1], 0, 0).applyQuaternion(m.q));
    t.q.copy(m.q).multiply(joints[i * 3 + 2]!);
  });
  return out;
}
/** 指尖（手掌座標、右手） */
export const tipOf = (list: readonly Bone[], finger: number): Vector3 => {
  const b = list[boneOf(finger, 2)]!;
  return new Vector3(BIND[FINGERS[finger]!].long[2] - 4, 0, 0).applyQuaternion(b.q).add(b.p);
};

/** 右手的旋轉 ↔ 左手的旋轉 */
export const flipQ = (q: Quaternion): Quaternion => q.set(-q.x, -q.y, q.z, q.w);

/* ---------- 用角度彎手指 ---------- */

/** 一根手指：根部彎、左右張開、中節、末節（度）；大拇指的「張開」是離開手掌 */
export interface Bend {
  root: number;
  spread: number;
  mid: number;
  tip: number;
  /** 大拇指轉向掌心 */
  roll: number;
}
export const STRAIGHT: Bend = { root: 0, spread: 0, mid: 0, tip: 0, roll: 0 };
const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const turn = (axis: Vector3, deg: number) => new Quaternion().setFromAxisAngle(axis, deg * RAD);
/** 角度 → 三節的旋轉 */
export function bendJoints(finger: number, b: Bend): [Quaternion, Quaternion, Quaternion] {
  const at = finger * 3;
  const root = BIND_JOINTS[at]!.clone();
  if (FINGERS[finger] === 'thumb')
    root.premultiply(turn(X, -b.roll)).multiply(turn(Z, b.spread)).multiply(turn(Y, b.root));
  else root.multiply(turn(Z, b.spread)).multiply(turn(Y, b.root));
  return [
    root,
    BIND_JOINTS[at + 1]!.clone().multiply(turn(Y, b.mid)),
    BIND_JOINTS[at + 2]!.clone().multiply(turn(Y, b.tip)),
  ];
}
/** 在原來的動作上再彎多少（自己調的） */
export function addBend(joints: Quaternion[], finger: number, b: Bend): void {
  const at = finger * 3;
  const root = joints[at]!;
  if (b.roll) root.premultiply(turn(X, -b.roll));
  if (b.spread) root.multiply(turn(Z, b.spread));
  if (b.root) root.multiply(turn(Y, b.root));
  if (b.mid) joints[at + 1]!.multiply(turn(Y, b.mid));
  if (b.tip) joints[at + 2]!.multiply(turn(Y, b.tip));
}
/** 手腕：往掌心彎、往小指歪、扭轉（度）→ 前臂相對手掌多轉多少 */
export const wristTurn = ([bend, lean, twist]: readonly [number, number, number]): Quaternion =>
  turn(Z, lean).multiply(turn(Y, bend)).multiply(turn(X, twist)).invert();
