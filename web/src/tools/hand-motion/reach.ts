/** 指尖去碰指定的地方、手指合到碰到東西為止（規格 3.6）。都在手掌的座標（右手的寫法）裡算。 */
import { Quaternion, type Triangle, Vector3 } from 'three';
import {
  addBend,
  type Bend,
  BIND,
  BIND_JOINTS,
  type Bone,
  bendJoints,
  boneOf,
  bones,
  FINGERS,
  layBones,
  STRAIGHT,
  tipOf,
} from './rig';

/** 每根手指能動的範圍（度） */
export const LIMITS: Record<'finger' | 'thumb', Record<keyof Bend, readonly [number, number]>> = {
  finger: { root: [-30, 95], spread: [-22, 22], mid: [-5, 115], tip: [-10, 85], roll: [0, 0] },
  thumb: { root: [-35, 65], spread: [-45, 50], mid: [-15, 70], tip: [-25, 80], roll: [-40, 95] },
};
export const limitsOf = (finger: number) =>
  LIMITS[FINGERS[finger] === 'thumb' ? 'thumb' : 'finger'];
const KEYS = ['root', 'spread', 'mid', 'tip', 'roll'] as const;
const still = new Quaternion();

/** 從 from 開始調五個角度，讓 aim 越來越接近零；weak＝不想動的程度 */
function settle(
  finger: number,
  from: Bend,
  aim: (b: Bend) => number[],
  weak: Record<keyof Bend, number>,
  steps = 26,
  free?: Record<keyof Bend, readonly [number, number]>,
): Bend {
  const lim = free ?? limitsOf(finger);
  const keys = KEYS.filter((k) => lim[k][0] < lim[k][1]);
  const x = { ...from };
  for (let s = 0; s < steps; s++) {
    const e = aim(x);
    if (Math.hypot(...e) < 0.15) break;
    const slope = keys.map((k) => {
      const y = aim({ ...x, [k]: x[k] + 0.5 });
      return y.map((v, i) => (v - e[i]!) / 0.5);
    });
    /* 阻尼最小平方：(JᵀJ＋λ) d＝−Jᵀe */
    const n = keys.length;
    const a = keys.map((k, i) => {
      const row = keys.map((_, j) => slope[i]!.reduce((t, v, m) => t + v * slope[j]![m]!, 0));
      row[i]! += 0.02 + weak[k];
      let r = -slope[i]!.reduce((t, v, m) => t + v * e[m]!, 0);
      r -= weak[k] * (x[k] - from[k]) * 0.12;
      return [...row, r];
    });
    for (let i = 0; i < n; i++) {
      const d = a[i]![i]!;
      for (let j = i; j <= n; j++) a[i]![j]! /= d;
      for (let m = 0; m < n; m++) {
        if (m === i) continue;
        const f = a[m]![i]!;
        for (let j = i; j <= n; j++) a[m]![j]! -= f * a[i]![j]!;
      }
    }
    keys.forEach((k, i) => {
      const d = Math.max(-14, Math.min(14, a[i]![n]!));
      x[k] = Math.max(lim[k][0], Math.min(lim[k][1], x[k] + d));
    });
  }
  return x;
}
const EASY = { root: 0.02, spread: 0.3, mid: 0.02, tip: 0.12, roll: 0.05 };

/** 指腹的位置：指尖往掌心那一面 */
export function padOf(list: readonly Bone[], finger: number, deep = 6): Vector3 {
  const b = list[boneOf(finger, 2)]!;
  return new Vector3(BIND[FINGERS[finger]!].long[2] - 9, 0, -deep).applyQuaternion(b.q).add(b.p);
}
const scratch = bones();
const layOne = (finger: number, joints: readonly Quaternion[]) => {
  const all = Array.from({ length: 15 }, () => still);
  joints.forEach((q, i) => {
    all[finger * 3 + i] = q as Quaternion;
  });
  return layBones(all, still, scratch);
};
/** 彎這根手指，讓指腹碰到 target */
export function touch(finger: number, from: Bend, target: Vector3, deep = 6): Bend {
  return settle(
    finger,
    from,
    (b) => {
      const v = padOf(layOne(finger, bendJoints(finger, b)), finger, deep).sub(target);
      return [v.x, v.y, v.z];
    },
    EASY,
    40,
  );
}
/** 自己加彎的範圍（度）；拇指以外的手指不會自己轉向 */
export const OFFSETS: Record<'finger' | 'thumb', Record<keyof Bend, readonly [number, number]>> = {
  finger: { root: [-90, 90], spread: [-25, 25], mid: [-90, 90], tip: [-70, 70], roll: [0, 0] },
  thumb: { root: [-60, 60], spread: [-45, 45], mid: [-70, 70], tip: [-70, 70], roll: [-60, 60] },
};
export const offsetsOf = (finger: number) =>
  OFFSETS[FINGERS[finger] === 'thumb' ? 'thumb' : 'finger'];
/** 這一節現在彎幾度（繞著彎的軸） */
const bentBy = (q: Quaternion): number => {
  const a = (Math.atan2(q.y, q.w) * 360) / Math.PI;
  return a > 180 ? a - 360 : a < -180 ? a + 360 : a;
};
/** 在現在的關節上再彎多少，指尖才會到 target（用滑鼠拖指尖）；彎的總量不會超過手指做得到的 */
export function dragTip(
  joints: readonly Quaternion[],
  finger: number,
  from: Bend,
  target: Vector3,
): Bend {
  const own = joints.slice(finger * 3, finger * 3 + 3);
  const thumb = FINGERS[finger] === 'thumb';
  const range = { ...offsetsOf(finger) } as Record<keyof Bend, readonly [number, number]>;
  if (!thumb)
    for (const [i, k] of (['root', 'mid', 'tip'] as const).entries()) {
      const base = bentBy(own[i]!) - bentBy(BIND_JOINTS[finger * 3 + i]!);
      const [lo, hi] = limitsOf(finger)[k];
      range[k] = [
        Math.min(from[k], Math.max(range[k][0], lo - base)),
        Math.max(from[k], Math.min(range[k][1], hi - base)),
      ];
    }
  return settle(
    finger,
    from,
    (b) => {
      const all = Array.from({ length: 15 }, () => still.clone());
      own.forEach((q, i) => {
        all[finger * 3 + i] = q.clone();
      });
      addBend(all, finger, b);
      const v = tipOf(layBones(all, still, scratch), finger).sub(target);
      /* 末節跟著中節一起彎 */
      return [v.x, v.y, v.z, thumb ? 0 : (b.tip - b.mid * 0.6) * 0.25];
    },
    { root: 0.01, spread: 0.05, mid: 0.02, tip: 0.02, roll: 0.03 },
    12,
    range,
  );
}

/* ---------- 握住東西 ---------- */

/** 三節各取幾個點的粗細（mm） */
const FAT: Record<string, readonly [number, number, number]> = {
  index: [9.8, 8.6, 7.6],
  middle: [10, 8.8, 7.8],
  ring: [9.5, 8.3, 7.4],
  pinky: [8.4, 7.2, 6.5],
  thumb: [11.5, 10, 9],
};
export type Tris = readonly Triangle[];
const spot = new Vector3();
const near = new Vector3();
/** 這一節碰到東西了嗎 */
function hits(list: readonly Bone[], finger: number, k: number, tris: Tris, gap: number): boolean {
  const f = FINGERS[finger]!;
  const b = list[boneOf(finger, k)]!;
  const long = BIND[f].long[k]! - (k === 2 ? 8 : 0);
  const r = FAT[f]![k]! + gap;
  for (const t of k === 0 ? [0.45, 0.72, 1] : [0.2, 0.5, 0.8, 1]) {
    spot
      .set(long * t, 0, 0)
      .applyQuaternion(b.q)
      .add(b.p);
    for (const tri of tris)
      if (tri.closestPointToPoint(spot, near).distanceToSquared(spot) < r * r) return true;
  }
  return false;
}
/** 從 open 往 shut 慢慢合起來，碰到的那一節停住，後面的節繼續包上去 */
export function closeOn(finger: number, open: Bend, shut: Bend, tris: Tris, gap = 0): Bend {
  const x = { ...open };
  const STEPS = 60;
  let from = 0;
  const parts: (keyof Bend)[][] = [['root', 'spread', 'roll'], ['mid'], ['tip']];
  for (let s = 1; s <= STEPS; s++) {
    const next = { ...x };
    for (let k = from; k < 3; k++)
      for (const key of parts[k]!) next[key] = open[key] + ((shut[key] - open[key]) * s) / STEPS;
    const list = layOne(finger, bendJoints(finger, next));
    let stop = from;
    for (let k = from; k < 3; k++) if (hits(list, finger, k, tris, gap)) stop = k + 1;
    if (stop > from) {
      from = stop;
      if (from >= 3) return x;
      /* 停住的那幾節退回上一步，後面的這一步照走 */
      for (let k = from; k < 3; k++) for (const key of parts[k]!) x[key] = next[key];
      continue;
    }
    Object.assign(x, next);
  }
  return x;
}
export const flat = (b: Partial<Bend> = {}): Bend => ({ ...STRAIGHT, ...b });
