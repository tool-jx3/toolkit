/**
 * 骨架與「哪個點跟著哪根骨頭」。
 *
 * 身體與衣服都在同一個姿勢做（手往旁邊張開，BUILD_JOINTS），再用骨頭帶到要的姿勢；
 * 關節的位置與姿勢庫和人物姿勢參考共用（core/doll）。單位公分，還沒乘身高（Metrics.scale）。
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { hand } from '@/core/doll/hands';
import {
  type Body,
  type Fingers,
  fingerBones,
  JOINTS,
  type Joint,
  type Joints,
  type Measured,
  type Metrics,
  metricsOf,
  type Placement,
  parentOf,
  placeJoints,
  SIDES,
  type Side,
  STANDARD,
  signOf,
  zeroJoints,
} from '@/core/doll/skeleton';
import type { Frame, P3 } from '@/core/sdf';
import type { Mold } from './anime/mold';

/** 做衣服的姿勢：手張開幾度 */
export const OPEN = 48;
/** 載入的人體腳靠得比較近：稍微分開幾度，褲管、襪子才不會黏在一起 */
const APART = 4;
export const buildJoints = (open = OPEN, apart = 0): Joints => ({
  ...zeroJoints(),
  armL: [0, 0, open],
  armR: [0, 0, open],
  thighL: [0, 0, apart],
  thighR: [0, 0, apart],
  footL: [0, 0, -apart],
  footR: [0, 0, -apart],
});
export const FLAT: Fingers = { ...hand('flat'), spread: 34, thumb: 0 };

const DIGITS = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const;
export type Digit = (typeof DIGITS)[number];
export { DIGITS };
export interface BoneInfo {
  name: string;
  parent: number;
  joint: Joint | null;
  digit: Digit | null;
  side: Side | null;
  part: number;
}
const list: BoneInfo[] = JOINTS.map((j) => ({
  name: j,
  parent: -1,
  joint: j,
  digit: null,
  side: null,
  part: 0,
}));
for (const b of list) {
  const p = parentOf(b.joint as Joint);
  b.parent = p ? JOINTS.indexOf(p) : -1;
}
for (const side of SIDES)
  for (const digit of DIGITS)
    for (let part = 0; part < 3; part++)
      list.push({
        name: `${digit}${part}${side}`,
        parent: part ? list.length - 1 : JOINTS.indexOf(`hand${side}`),
        joint: null,
        digit,
        side,
        part,
      });
/** 全部的骨頭：身體的關節在前面，後面是手指（每根三節） */
export const BONES: readonly BoneInfo[] = list;
export const boneOf = (name: string): number => BONES.findIndex((b) => b.name === name);
export const B = Object.fromEntries(JOINTS.map((j, i) => [j, i])) as Record<Joint, number>;
export const fingerBase = (side: Side, digit: Digit): number =>
  JOINTS.length + (side === 'L' ? 0 : 15) + DIGITS.indexOf(digit) * 3;

const one = new Vector3(1, 1, 1);
/** 每根骨頭現在的位置與方向 */
export function boneMatrices(
  place: Placement,
  hands: Record<Side, Fingers>,
  handSize: number,
  /** 載入的人體：手指的位置照它的 */
  digits?: Mold['digits'],
): Matrix4[] {
  const out = JOINTS.map((j) => new Matrix4().compose(place[j].p, place[j].q, one));
  for (const side of SIDES) {
    const rest = fingerBones(FLAT, side);
    const now = fingerBones(hands[side], side);
    const base = place[`hand${side}`];
    for (const digit of DIGITS) {
      const own = digits?.[digit].map(([x, y, z]) =>
        new Vector3(x * signOf(side), y, z).applyQuaternion(base.q),
      );
      const at = own?.[0]?.clone().add(base.p);
      for (let i = 0; i < 3; i++) {
        const a = rest[digit]?.[i];
        const b = now[digit]?.[i];
        if (!a || !b) continue;
        const turn = new Quaternion().setFromUnitVectors(
          a.b.clone().sub(a.a).normalize(),
          b.b.clone().sub(b.a).normalize(),
        );
        const q = base.q.clone().multiply(turn);
        out.push(
          new Matrix4().compose(
            at?.clone() ?? b.a.clone().multiplyScalar(handSize).applyQuaternion(base.q).add(base.p),
            q,
            one,
          ),
        );
        /* 下一節接在這一節轉過以後的尾端 */
        const [from, to] = [own?.[i], own?.[i + 1]];
        if (at && from && to)
          at.add(to.clone().sub(from).applyQuaternion(base.q.clone().invert()).applyQuaternion(q));
      }
    }
  }
  return out;
}

/** 骨架要的身材（沒有肌肉、脂肪：那兩項只改人體的外形，不動骨架） */
type Build = Omit<Body, 'muscle' | 'fat'> & { mold?: Mold };
/** 交給 core/doll 時補上標準的肌肉與脂肪 */
export const dollBody = (b: Build): Body & Measured => ({
  ...b,
  muscle: STANDARD.muscle,
  fat: STANDARD.fat,
  ...(b.mold ? { metrics: b.mold.metrics } : {}),
});
export interface Rig {
  body: Build;
  m: Metrics;
  /** 做衣服的姿勢 */
  place: Placement;
  /** 骨盆在做衣服的姿勢裡的高度（腳底是 0） */
  matrices: Matrix4[];
  inverse: Matrix4[];
  /** 關節 → 形狀的座標 */
  frame(j: Joint, scale?: number): Frame;
  at(j: Joint): P3;
}
const cache = new Map<string, Rig>();
/** 載入的人體原本的 T 字站姿：每根骨頭在哪裡 */
export const tMatrices = (mold: Mold): Matrix4[] =>
  boneMatrices(
    placeJoints(mold.metrics, buildJoints(90), mold.metrics.rest.hips.clone()),
    { L: FLAT, R: FLAT },
    1,
    mold.digits,
  );
export function rigOf(body: Build): Rig {
  const key = body.mold?.id ?? JSON.stringify(body);
  const hit = cache.get(key);
  if (hit) return hit;
  const m = metricsOf(dollBody(body));
  const place = placeJoints(m, buildJoints(OPEN, body.mold ? APART : 0), m.rest.hips.clone());
  const matrices = boneMatrices(place, { L: FLAT, R: FLAT }, body.hand / 100, body.mold?.digits);
  const rig: Rig = {
    body,
    m,
    place,
    matrices,
    inverse: matrices.map((v) => v.clone().invert()),
    frame: (j, s = 1) => {
      const { p, q } = place[j];
      return { p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w], s };
    },
    at: (j) => {
      const { p } = place[j];
      return [p.x, p.y, p.z];
    },
  };
  if (cache.size > 12) cache.clear();
  cache.set(key, rig);
  return rig;
}

/* ---------- 權重 ---------- */

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export type Weights = [bone: number, w: number][];
/** 只留最大的四根 */
export function best(list: Weights): Weights {
  const sum = new Map<number, number>();
  for (const [b, w] of list) if (w > 1e-3) sum.set(b, (sum.get(b) ?? 0) + w);
  const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const all = top.reduce((s, v) => s + v[1], 0) || 1;
  return top.map(([b, w]) => [b, w / all]);
}
export const only = (bone: number): Weights => [[bone, 1]];

export interface Binder {
  /** 身體、貼身的衣服 */
  body(x: number, y: number, z: number): Weights;
  trunk(x: number, y: number, z: number): Weights;
  arm(side: Side, x: number, y: number, z: number): Weights;
  leg(side: Side, x: number, y: number, z: number): Weights;
  /** 裙子、大衣的下襬：swing＝跟著腿多少（0～1） */
  skirt(swing?: number): (x: number, y: number, z: number) => Weights;
  hand(side: Side, x: number, y: number, z: number): Weights;
}
const dot = (a: Vector3, x: number, y: number, z: number, o: Vector3) =>
  a.x * (x - o.x) + a.y * (y - o.y) + a.z * (z - o.z);

export function binder(rig: Rig): Binder {
  const { place, m } = rig;
  const y = (j: Joint) => place[j].p.y;
  const limb = rig.body.limb / 100;
  const blend = (parts: readonly [number, Weights][]): Weights =>
    best(
      parts.flatMap(([k, w]) =>
        k > 1e-3 ? w.map(([b, v]) => [b, v * k] as [number, number]) : [],
      ),
    );
  const trunk = (_x: number, py: number, _z: number): Weights => {
    const waist = smooth(y('waist') - 5, y('waist') + 5, py);
    const chest = smooth(y('chest') - 5, y('chest') + 5, py);
    const neck = smooth(y('neck') - 3, y('neck') + 3, py);
    const head = smooth(y('head') - 2, y('head') + 4, py);
    return best([
      [B.hips, 1 - waist],
      [B.waist, waist * (1 - chest)],
      [B.chest, chest * (1 - neck)],
      [B.neck, neck * (1 - head)],
      [B.head, head],
    ]);
  };
  const axis = (a: Joint, b: Joint) => place[b].p.clone().sub(place[a].p).normalize();
  const arms = {
    L: { u: axis('armL', 'foreL'), f: axis('foreL', 'handL') },
    R: { u: axis('armR', 'foreR'), f: axis('foreR', 'handR') },
  };
  const arm = (side: Side, x: number, py: number, z: number, sleeve = true): Weights => {
    const s = side;
    const t = dot(arms[s].u, x, py, z, place[`fore${s}`].p);
    const h = dot(arms[s].f, x, py, z, place[`hand${s}`].p);
    const fore = smooth(-3.6 * limb, 3.6 * limb, t);
    /* 寬袖口離手腕很遠：不跟著手掌轉 */
    const w = place[`hand${s}`].p;
    const off = Math.sqrt(Math.max(0, (x - w.x) ** 2 + (py - w.y) ** 2 + (z - w.z) ** 2 - h * h));
    const hd = smooth(-2.4, 1.6, h) * (sleeve ? 1 - smooth(4.2, 7, off) : 1);
    return best([
      [B[`arm${s}`], 1 - fore],
      [B[`fore${s}`], fore * (1 - hd)],
      [B[`hand${s}`], fore * hd],
    ]);
  };
  const leg = (side: Side, _x: number, py: number, z: number): Weights => {
    const s = side;
    const k = 1 - smooth(y(`shin${s}`) - 5, y(`shin${s}`) + 5, py);
    const f = 1 - smooth(y(`foot${s}`) - 1.5, y(`foot${s}`) + 3, py);
    const toe = f * smooth(place[`toe${s}`].p.z - 2, place[`toe${s}`].p.z + 2, z);
    return best([
      [B[`thigh${s}`], 1 - k],
      [B[`shin${s}`], k * (1 - f)],
      [B[`foot${s}`], k * f * (1 - toe)],
      [B[`toe${s}`], k * toe],
    ]);
  };
  const shoulderY = y('armL');
  const armX = place.armL.p.x;
  const top = y('thighL');
  return {
    trunk,
    arm,
    leg,
    body(x, py, z) {
      const side: Side = x >= 0 ? 'L' : 'R';
      const s = signOf(side);
      /* 手臂：沿著手臂的方向過了肩膀多少，而且要離手臂的中線夠近（腋下、身側不算） */
      const o = place[`arm${side}`].p;
      const u = arms[side].u;
      const t = dot(u, x, py, z, o);
      const off = Math.sqrt(Math.max(0, (x - o.x) ** 2 + (py - o.y) ** 2 + (z - o.z) ** 2 - t * t));
      const near = 1 - smooth(6.5 * limb + 1.5, 10.5 * limb + 5, off - Math.max(0, t) * 0.16);
      const a = smooth(-4.5, 4.5, t) * near;
      const list: [number, Weights][] = [];
      if (a > 0) list.push([a, arm(side, x, py, z)]);
      /* 腿 */
      const down = 1 - smooth(top - 9, top + 3, py);
      if (down > 0) {
        const l = smooth(-2.2, 2.2, x);
        list.push([(1 - a) * down * l, leg('L', x, py, z)]);
        list.push([(1 - a) * down * (1 - l), leg('R', x, py, z)]);
      }
      const rest = (1 - a) * (1 - down);
      if (rest > 0) {
        /* 鎖骨：肩膀附近跟著聳肩 */
        const c =
          smooth(armX * 0.35, armX * 0.85, x * s) * smooth(shoulderY - 9, shoulderY - 1, py) * 0.75;
        list.push([rest * (1 - c), trunk(x, py, z)]);
        list.push([rest * c, only(B[`clav${side}`])]);
      }
      return blend(list);
    },
    skirt: (swing = 0.75) => {
      /* 本來就不太跟著腿的（護甲、外套下襬）照舊 */
      const tight = smooth(0.7, 0.8, swing);
      return (x, py, z) => {
        /* 大腿正前、正後方的布完全跟著腿，抬腿時裡面的才不會從裙子穿出來 */
        const over = swing + (0.98 - swing) * smooth(1.5, 7, Math.abs(x)) * tight;
        const k = (1 - smooth(top - m.thigh * 0.4, y('hips') + 3, py)) * over;
        const l = smooth(-8, 8, x);
        const low = 1 - smooth(y('shinL') - 14, y('shinL') + 8, py);
        return blend([
          [1 - k, trunk(x, Math.min(py, y('waist') + 20), z)],
          [k * l * (1 - low * 0.55), only(B.thighL)],
          [k * (1 - l) * (1 - low * 0.55), only(B.thighR)],
          [k * l * low * 0.55, only(B.shinL)],
          [k * (1 - l) * low * 0.55, only(B.shinR)],
        ]);
      };
    },
    hand(side, x, py, z) {
      const inv = rig.inverse[B[`hand${side}`]] as Matrix4;
      const v = new Vector3(x, py, z).applyMatrix4(inv).divideScalar(rig.body.hand / 100);
      const rest = fingerBones(FLAT, side);
      let near = Number.POSITIVE_INFINITY;
      let hit: Digit = 'index';
      for (const d of DIGITS)
        for (const b of rest[d] ?? []) {
          const ab = b.b.clone().sub(b.a);
          const t = Math.min(1, Math.max(0, v.clone().sub(b.a).dot(ab) / ab.lengthSq()));
          const e = v.distanceTo(b.a.clone().addScaledVector(ab, t)) - b.r;
          if (e < near) {
            near = e;
            hit = d;
          }
        }
      const chain = rest[hit] ?? [];
      const base = fingerBase(side, hit);
      const list: Weights = [];
      /* 離手指遠的是手掌的邊，不跟著彎（不然大拇指根會拉出一塊尖角） */
      const far = smooth(0.15, 1.1, near);
      let left = 1 - far;
      for (let i = 2; i >= 0; i--) {
        const b = chain[i];
        if (!b) continue;
        const dir = b.b.clone().sub(b.a).normalize();
        const k = smooth(-0.7, 0.7, v.clone().sub(b.a).dot(dir));
        list.push([base + i, left * k]);
        left *= 1 - k;
      }
      list.push([B[`hand${side}`], left + far]);
      /* 張開的大拇指離手腕也很遠，不可以當成袖口 */
      const wrist = arm(side, x, py, z, false);
      const on = wrist.find(([b]) => b === B[`hand${side}`])?.[1] ?? 0;
      return best([
        ...list.map(([b, w]) => [b, w * on] as [number, number]),
        ...wrist.filter(([b]) => b !== B[`hand${side}`]),
      ]);
    },
  };
}
export interface Skin {
  bones: Uint8Array;
  weights: Float32Array;
}
export function skinOf(
  position: Float32Array,
  f: (x: number, y: number, z: number) => Weights,
): Skin {
  const n = position.length / 3;
  const bones = new Uint8Array(n * 4);
  const weights = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const w = f(
      position[i * 3] as number,
      position[i * 3 + 1] as number,
      position[i * 3 + 2] as number,
    );
    for (let j = 0; j < w.length && j < 4; j++) {
      const [b, v] = w[j] as [number, number];
      bones[i * 4 + j] = b;
      weights[i * 4 + j] = v;
    }
  }
  return { bones, weights };
}
