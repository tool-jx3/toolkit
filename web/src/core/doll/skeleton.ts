/**
 * 人偶的骨架：關節、身材、由關節角度算出每一節的位置（規格 3.1）。純計算，不碰畫面。
 *
 * - 單位是公分，標準身高 172。人面向 +z、上面是 +y，所以自己的左手在 +x。
 * - 角度全部是 0 的時候＝立正（手貼著身體、掌心朝內），每一節的座標軸都和地面座標平行。
 * - 左右共用同一種正負號（照左邊寫）：右邊套用時把 y、z 的角度反過來，所以左右同一組數字就是對稱的姿勢。
 */
import { Euler, MathUtils, Quaternion, Vector3 } from 'three';

export const SIDES = ['L', 'R'] as const;
export type Side = (typeof SIDES)[number];
export const other = (s: Side): Side => (s === 'L' ? 'R' : 'L');
/** 左邊 1、右邊 −1 */
export const signOf = (s: Side): 1 | -1 => (s === 'L' ? 1 : -1);

const CORE = ['hips', 'waist', 'chest', 'neck', 'head'] as const;
const LIMBS = ['clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe'] as const;
export type Core = (typeof CORE)[number];
export type Limb = (typeof LIMBS)[number];
export type Joint = Core | `${Limb}${Side}`;
/** 父節點一定排在前面 */
export const JOINTS: readonly Joint[] = [
  ...CORE,
  ...LIMBS.map((l) => `${l}L` as Joint),
  ...LIMBS.map((l) => `${l}R` as Joint),
];
export const sideOf = (j: Joint): Side | null =>
  (CORE as readonly string[]).includes(j) ? null : (j.slice(-1) as Side);
export const limbOf = (j: Joint): Core | Limb => (sideOf(j) ? j.slice(0, -1) : j) as Core | Limb;
const PARENT: Record<Core | Limb, Core | Limb | null> = {
  hips: null,
  waist: 'hips',
  chest: 'waist',
  neck: 'chest',
  head: 'neck',
  clav: 'chest',
  arm: 'clav',
  fore: 'arm',
  hand: 'fore',
  thigh: 'hips',
  shin: 'thigh',
  foot: 'shin',
  toe: 'foot',
};
export function parentOf(j: Joint): Joint | null {
  const p = PARENT[limbOf(j)];
  if (!p) return null;
  return ((CORE as readonly string[]).includes(p) ? p : `${p}${sideOf(j)}`) as Joint;
}

export type V3 = [number, number, number];
export type Joints = Record<Joint, V3>;
export const zeroJoints = (): Joints =>
  Object.fromEntries(JOINTS.map((j) => [j, [0, 0, 0]])) as unknown as Joints;

/* ---------- 身材 ---------- */

/** 身高是公分，其他是百分比（100＝標準） */
export interface Body {
  height: number;
  head: number;
  shoulder: number;
  chest: number;
  waist: number;
  hip: number;
  arm: number;
  leg: number;
  limb: number;
  hand: number;
  /** 下面三個只有「人體」的樣子看得出來：肌肉、脂肪（100＝標準）、胸部（0＝平） */
  muscle: number;
  fat: number;
  bust: number;
}
export const BODY_KEYS = [
  'height',
  'head',
  'shoulder',
  'chest',
  'waist',
  'hip',
  'arm',
  'leg',
  'limb',
  'hand',
  'muscle',
  'fat',
  'bust',
] as const satisfies readonly (keyof Body)[];
export const STANDARD: Body = {
  height: 172,
  head: 100,
  shoulder: 100,
  chest: 100,
  waist: 100,
  hip: 100,
  arm: 100,
  leg: 100,
  limb: 100,
  hand: 100,
  muscle: 100,
  fat: 100,
  bust: 0,
};

/** 手腳與腳掌的厚薄（公分） */
export const FOOT_H = 7.5;
export const THIGH = 43;
export const SHIN = 39.5;
export const UPPER = 29;
export const FORE = 25.5;

export interface Metrics {
  /** 每個關節在父關節座標裡的位置（公分，還沒乘上身高） */
  offset: Record<Joint, Vector3>;
  thigh: number;
  shin: number;
  upper: number;
  fore: number;
  /** 立正時每個關節的位置 */
  rest: Record<Joint, Vector3>;
  /** 整個人再乘上這個，才會是設定的身高 */
  scale: number;
}
/** 關節的位置已經照別的模型量好了（立體捏角色載入的人體）：身材的比例就不用算 */
export interface Measured {
  metrics?: Metrics;
}
const metricsCache = new Map<string, Metrics>();
export function metricsOf(b: Body & Measured): Metrics {
  if (b.metrics) return b.metrics;
  const key = BODY_KEYS.map((k) => b[k]).join();
  const hit = metricsCache.get(key);
  if (hit) return hit;
  const k = (v: number) => v / 100;
  const leg = k(b.leg);
  const arm = k(b.arm);
  const thigh = THIGH * leg;
  const shin = SHIN * leg;
  const upper = UPPER * arm;
  const fore = FORE * arm;
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const one: Record<Core | Limb, Vector3> = {
    hips: v(0, FOOT_H + shin + thigh + 3, 0),
    waist: v(0, 8, 0),
    chest: v(0, 12, 0),
    neck: v(0, 30, -1),
    head: v(0, 7.5, 1.2),
    clav: v(3, 27, -0.5),
    arm: v(18.2 * k(b.shoulder) - 3, -1.6, 0),
    fore: v(0, -upper, 0),
    hand: v(0, -fore, 0),
    thigh: v(9 * (0.4 + 0.6 * k(b.hip)), -3, 0),
    shin: v(0, -thigh, 0),
    foot: v(0, -shin, 0),
    toe: v(0, -5.6, 12.5),
  };
  const offset = {} as Record<Joint, Vector3>;
  const rest = {} as Record<Joint, Vector3>;
  for (const j of JOINTS) {
    const o = one[limbOf(j)].clone();
    if (sideOf(j) === 'R') o.x = -o.x;
    offset[j] = o;
    const p = parentOf(j);
    rest[j] = p ? rest[p].clone().add(o) : o.clone();
  }
  /* 頭頂 */
  const tall = rest.head.y + 21.9 * k(b.head);
  const m: Metrics = { offset, thigh, shin, upper, fore, rest, scale: b.height / tall };
  if (metricsCache.size > 60) metricsCache.clear();
  metricsCache.set(key, m);
  return m;
}

/* ---------- 角度 ---------- */

/** 軀幹先左右轉再前後彎；四肢先前後擺、再往旁邊張開，最後才是自己轉 */
const orderOf = (j: Joint) => (sideOf(j) && limbOf(j) !== 'clav' ? 'XZY' : 'YXZ');
const euler = new Euler();
export function toQuat(j: Joint, [x, y, z]: V3, out = new Quaternion()): Quaternion {
  const s = sideOf(j) === 'R' ? -1 : 1;
  return out.setFromEuler(
    euler.set(
      x * MathUtils.DEG2RAD,
      y * s * MathUtils.DEG2RAD,
      z * s * MathUtils.DEG2RAD,
      orderOf(j),
    ),
  );
}
const tidy = (v: number) => {
  const r = Math.round(v * MathUtils.RAD2DEG * 10) / 10;
  return r === 0 ? 0 : r;
};
export function fromQuat(j: Joint, q: Quaternion): V3 {
  const s = sideOf(j) === 'R' ? -1 : 1;
  euler.setFromQuaternion(q, orderOf(j));
  return [tidy(euler.x), tidy(euler.y * s) || 0, tidy(euler.z * s) || 0];
}

/* ---------- 由角度算位置 ---------- */

export interface Placed {
  p: Vector3;
  q: Quaternion;
}
export type Placement = Record<Joint, Placed>;

/** 骨盆放在 at（公分，還沒乘身高）；其他照角度接下去 */
export function placeJoints(m: Metrics, joints: Joints, at: Vector3): Placement {
  const out = {} as Placement;
  for (const j of JOINTS) {
    const parent = parentOf(j);
    const q = toQuat(j, joints[j]);
    if (!parent) {
      out[j] = { p: at.clone(), q };
      continue;
    }
    const base = out[parent];
    out[j] = {
      p: m.offset[j].clone().applyQuaternion(base.q).add(base.p),
      q: base.q.clone().multiply(q),
    };
  }
  return out;
}

/* ---------- 手指 ---------- */

/** 0～100：0＝伸直，100＝握緊；大拇指 −100＝往上翹、0＝張開、100＝壓在拳頭上 */
export interface Fingers {
  thumb: number;
  index: number;
  middle: number;
  ring: number;
  pinky: number;
  /** 指縫張開多少 */
  spread: number;
  /** 只彎指節不彎指根（爪子） */
  hook: number;
}
export const FINGER_KEYS = [
  'thumb',
  'index',
  'middle',
  'ring',
  'pinky',
  'spread',
  'hook',
] as const satisfies readonly (keyof Fingers)[];

/** 左手的樣子（掌心朝 −x、大拇指在 +z、手指往 −y）；右手把 x 反過來 */
interface FingerRest {
  at: V3;
  len: V3;
  r: number;
  fan: number;
}
const FINGERS: Record<'index' | 'middle' | 'ring' | 'pinky', FingerRest> = {
  index: { at: [0, -9.2, 2.95], len: [4.3, 2.7, 2.1], r: 0.95, fan: 1 },
  middle: { at: [0.1, -9.6, 0.95], len: [4.7, 3.0, 2.2], r: 0.97, fan: 0.3 },
  ring: { at: [0, -9.2, -1.05], len: [4.3, 2.8, 2.1], r: 0.92, fan: -0.4 },
  pinky: { at: [-0.2, -8.4, -2.9], len: [3.4, 2.1, 1.8], r: 0.82, fan: -1.1 },
};
const THUMB = { at: [-0.9, -1.9, 2.3] as V3, len: [4.4, 3.2, 2.6] as V3, r: 1.1 };
/** 大拇指三節的方向：往上翹、張開、壓在拳頭上 */
const THUMB_KEYS: readonly [V3, V3, V3][] = [
  [
    [-0.1, -0.3, 0.95],
    [-0.02, 0.05, 1],
    [0.05, 0.25, 0.97],
  ],
  [
    [-0.25, -0.62, 0.74],
    [-0.2, -0.72, 0.66],
    [-0.15, -0.8, 0.58],
  ],
  [
    [-0.55, -0.72, 0.42],
    [-0.52, -0.8, -0.3],
    [-0.05, -0.55, -0.83],
  ],
];
export interface Bone {
  a: Vector3;
  b: Vector3;
  r: number;
}
/** 五根手指各三節，在手掌的座標裡（公分，沒有乘手的大小） */
export function fingerBones(f: Fingers, side: Side): Record<string, Bone[]> {
  const s = signOf(side);
  const out: Record<string, Bone[]> = {};
  const k = MathUtils.clamp(f.thumb / 100, -1, 1);
  const [from, to, t] =
    k < 0 ? [THUMB_KEYS[1], THUMB_KEYS[0], -k] : [THUMB_KEYS[1], THUMB_KEYS[2], k];
  let a = new Vector3(THUMB.at[0] * s, THUMB.at[1], THUMB.at[2]);
  out.thumb = THUMB.len.map((len, i) => {
    const d = new Vector3(...from![i]!).lerp(new Vector3(...to![i]!), t).normalize();
    d.x *= s;
    const b = a.clone().addScaledVector(d, len);
    const bone = { a, b, r: THUMB.r - i * 0.09 };
    a = b;
    return bone;
  });
  for (const [name, r] of Object.entries(FINGERS)) {
    const c = f[name as keyof typeof FINGERS] / 100;
    const hook = f.hook / 100;
    const angles = [88 * c * (1 - hook), 102 * c + 25 * hook * (1 - c), 62 * c].map(
      (v) => v * MathUtils.DEG2RAD,
    );
    const fan = r.fan * (2 + (f.spread / 100) * 16) * (1 - c * 0.8) * MathUtils.DEG2RAD;
    let at = new Vector3(r.at[0] * s, r.at[1], r.at[2]);
    let sum = 0;
    out[name] = r.len.map((len, i) => {
      sum += angles[i]!;
      const d = new Vector3(
        -Math.sin(sum) * s,
        -Math.cos(sum) * Math.cos(fan),
        Math.abs(Math.cos(sum)) * Math.sin(fan),
      );
      const b = at.clone().addScaledVector(d, len);
      const bone = { a: at, b, r: r.r - i * 0.06 };
      at = b;
      return bone;
    });
  }
  return out;
}
/** 握著的東西穿過拳頭的位置（手掌的座標，公分） */
export const gripAt = (side: Side): Vector3 => new Vector3(-2.7 * signOf(side), -8.6, 0);
/** 掌心 */
export const palmAt = (): Vector3 => new Vector3(0, -7, 0);

/* ---------- 外形的大概範圍（貼地、取景、深度圖的遠近） ---------- */

interface Ball {
  p: V3;
  r: number;
}
const BALLS: Record<Core | Limb, readonly Ball[]> = {
  hips: [
    { p: [8, -2, 0], r: 9.4 },
    { p: [-8, -2, 0], r: 9.4 },
    { p: [0, -7, 0], r: 6 },
  ],
  waist: [{ p: [0, 5, 0], r: 10.5 }],
  chest: [
    { p: [7, 12, 0.5], r: 10.4 },
    { p: [-7, 12, 0.5], r: 10.4 },
    { p: [0, 24, 0], r: 8.6 },
  ],
  neck: [{ p: [0, 4, 0], r: 5 }],
  head: [
    { p: [0, 12.5, -0.4], r: 9.5 },
    { p: [0, 3, 5.5], r: 4.6 },
  ],
  clav: [],
  arm: [{ p: [0, 0, 0], r: 5.4 }],
  fore: [{ p: [0, 0, 0], r: 3.9 }],
  hand: [{ p: [0, 0, 0], r: 2.7 }],
  thigh: [{ p: [0, -4, 0], r: 8.6 }],
  shin: [
    { p: [0, 0, 0.3], r: 5.4 },
    { p: [0, -10, -1], r: 5.4 },
  ],
  foot: [
    { p: [0, -4.8, -3.6], r: 2.7 },
    { p: [2.6, -5.8, 11], r: 1.7 },
    { p: [-2.6, -5.8, 11], r: 1.7 },
  ],
  toe: [
    { p: [2.2, -0.4, 4.2], r: 1.5 },
    { p: [-2.2, -0.4, 4.2], r: 1.5 },
  ],
};
export interface Sphere {
  p: Vector3;
  r: number;
  joint: Joint;
}
/** 整個人的外形，用一串球代替（公分，還沒乘身高） */
export function outlineOf(b: Body, at: Placement, hands: Record<Side, Fingers>): Sphere[] {
  const out: Sphere[] = [];
  const width: Partial<Record<Core | Limb, number>> = {
    hips: b.hip / 100,
    waist: b.waist / 100,
    chest: b.chest / 100,
    head: b.head / 100,
  };
  for (const joint of JOINTS) {
    const limb = limbOf(joint);
    const k = width[limb] ?? (limb === 'foot' || limb === 'toe' ? 1 : b.limb / 100);
    const { p, q } = at[joint];
    for (const ball of BALLS[limb]) {
      const v = new Vector3(ball.p[0] * k, limb === 'head' ? ball.p[1] * k : ball.p[1], ball.p[2]);
      out.push({ p: v.applyQuaternion(q).add(p), r: ball.r * k, joint });
    }
    const side = sideOf(joint);
    if (limb === 'hand' && side) {
      const size = b.hand / 100;
      for (const list of Object.values(fingerBones(hands[side], side)))
        for (const bone of list)
          out.push({
            p: bone.b.clone().multiplyScalar(size).applyQuaternion(q).add(p),
            r: bone.r * size,
            joint,
          });
    }
  }
  return out;
}
export const lowest = (list: readonly Sphere[]): number =>
  list.reduce((v, s) => Math.min(v, s.p.y - s.r), Number.POSITIVE_INFINITY);
