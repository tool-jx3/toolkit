/** 附的幾段動作（規格 3.5）：開頁就看得到、也能直接套到自己的角色。全部頭尾相接。純計算 */
import { MathUtils } from 'three';
import { type HandShape, hand } from '@/core/doll/hands';
import {
  FINGER_KEYS,
  type Fingers,
  JOINTS,
  type Joint,
  type Side,
  toQuat,
  type V3,
} from '@/core/doll/skeleton';
import { type Clip, FACE_COUNT, FINGER_COUNT, JOINT_COUNT } from './motion';
import { FACE_KEYS, type FaceKey } from './take';

export const SAMPLE_IDS = ['walk', 'wave', 'idle', 'dance', 'jump', 'bow', 'cast'] as const;
export type SampleId = (typeof SAMPLE_IDS)[number];

interface Beat {
  joints: Partial<Record<Joint, V3>>;
  /** 左右、離地（公分） */
  x?: number;
  lift?: number;
  hands?: Partial<Record<Side, HandShape>>;
  face?: Partial<Record<FaceKey, number>>;
}
interface Sample {
  seconds: number;
  at: (t: number) => Beat;
}
const FPS = 30;
const TAU = Math.PI * 2;

/** 幾個關鍵的樣子之間慢慢換過去；at 是 0～1，最後接回第一個 */
function keyed(keys: readonly (Beat & { at: number })[]): (t: number) => Beat {
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  return (t) => {
    let i = keys.length - 1;
    while (i > 0 && keys[i]!.at > t) i--;
    const a = keys[i]!;
    const b = keys[(i + 1) % keys.length]!;
    const span = (i + 1 < keys.length ? b.at : 1 + keys[0]!.at) - a.at;
    const k = MathUtils.smootherstep((t - a.at) / span, 0, 1);
    const names = new Set([...Object.keys(a.joints), ...Object.keys(b.joints)]) as Set<Joint>;
    const joints: Beat['joints'] = {};
    for (const j of names) {
      const p = a.joints[j] ?? [0, 0, 0];
      const q = b.joints[j] ?? [0, 0, 0];
      joints[j] = [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)];
    }
    const face: Beat['face'] = {};
    for (const f of new Set([...Object.keys(a.face ?? {}), ...Object.keys(b.face ?? {})]))
      face[f as FaceKey] = mix(a.face?.[f as FaceKey] ?? 0, b.face?.[f as FaceKey] ?? 0, k);
    return {
      joints,
      x: mix(a.x ?? 0, b.x ?? 0, k),
      lift: mix(a.lift ?? 0, b.lift ?? 0, k),
      hands: k < 0.5 ? a.hands : b.hands,
      face,
    };
  };
}
const STAND: Beat['joints'] = {
  armL: [2, 0, 9],
  armR: [2, 0, 9],
  foreL: [-14, 0, 0],
  foreR: [-14, 0, 0],
  thighL: [0, 6, 4],
  thighR: [0, 6, 4],
};
const both = (j: Beat['joints']): Beat['joints'] => ({ ...STAND, ...j });

const SAMPLES: Record<SampleId, Sample> = {
  walk: {
    seconds: 1.1,
    at(t) {
      const w = t * TAU;
      const leg = (p: number): [V3, V3, V3] => {
        /* 腳往後踢的時候膝蓋才彎 */
        const swing = Math.max(0, Math.sin(p - 0.35)) ** 1.4;
        return [
          [-6 + 25 * Math.sin(p - Math.PI / 2 + 0.1) - swing * 8, 3, 1],
          [7 + 54 * swing, 0, 0],
          [-2 + 9 * Math.sin(p - Math.PI / 2) + 6 * swing, 3, 0],
        ];
      };
      const L = leg(w);
      const R = leg(w + Math.PI);
      const s = Math.cos(w);
      return {
        joints: {
          hips: [2, -7 * s, 2.5 * Math.sin(w)],
          waist: [1, 6 * s, -1.5 * Math.sin(w)],
          chest: [1, 7 * s, -1 * Math.sin(w)],
          head: [-2, -5 * s, 0],
          thighL: L[0],
          shinL: L[1],
          footL: L[2],
          thighR: R[0],
          shinR: R[1],
          footR: R[2],
          armL: [24 * s, 0, 7],
          armR: [-24 * s, 0, 7],
          foreL: [-18 + 12 * s, 0, 0],
          foreR: [-18 - 12 * s, 0, 0],
        },
      };
    },
  },
  idle: {
    seconds: 4,
    at(t) {
      const w = t * TAU;
      const b = Math.sin(w);
      return {
        joints: both({
          hips: [0, 3 * Math.sin(w), 2 * Math.sin(w)],
          waist: [1 - b * 0.8, -2 * Math.sin(w), -1.6 * Math.sin(w)],
          chest: [1.5 - 2 * Math.sin(w * 2), 0, 0],
          neck: [0, 3 * Math.sin(w - 0.6), 1.5 * Math.sin(w)],
          clavL: [0, 0, 2 + 2 * Math.sin(w * 2)],
          clavR: [0, 0, 2 + 2 * Math.sin(w * 2)],
          armL: [3 + 2 * b, 0, 10 + 1.5 * Math.sin(w * 2)],
          armR: [3 - 2 * b, 0, 10 + 1.5 * Math.sin(w * 2)],
        }),
        x: 1.5 * Math.sin(w),
      };
    },
  },
  wave: {
    seconds: 2.4,
    at(t) {
      const w = t * TAU;
      return {
        joints: both({
          hips: [0, 0, 3],
          waist: [0, -3, -4 + 2 * Math.sin(w)],
          chest: [0, -3, -3 + 2 * Math.sin(w)],
          head: [0, 4, 5 + 3 * Math.sin(w)],
          clavR: [0, 0, 6],
          armR: [-12, 82, 58],
          foreR: [-112 + 17 * Math.sin(w * 3), 0, 0],
        }),
        hands: { R: 'open' },
        face: { smile: 0.8 },
      };
    },
  },
  dance: {
    seconds: 2,
    at(t) {
      const w = t * TAU;
      const s = Math.sin(w);
      const dip = Math.abs(Math.cos(w));
      const knee = 16 + 22 * dip;
      const arm = (side: number): [V3, V3] => {
        const up = MathUtils.smoothstep(side * s, -0.7, 0.8);
        return [
          [-20, 20 + 60 * up, 28 + 42 * up],
          [-92 - 18 * up, 0, 0],
        ];
      };
      const L = arm(1);
      const R = arm(-1);
      return {
        joints: {
          hips: [4, 16 * s, 9 * s],
          waist: [2, -8 * s, -9 * s],
          chest: [0, -8 * s, -7 * s],
          neck: [0, 4 * s, 4 * s],
          head: [4 * dip, 4 * s, 4 * s],
          thighL: [-knee * 0.55, 10, 9 + 6 * s],
          thighR: [-knee * 0.55, 10, 9 - 6 * s],
          shinL: [knee, 0, 0],
          shinR: [knee, 0, 0],
          footL: [-knee * 0.45, 6, -4],
          footR: [-knee * 0.45, 6, -4],
          armL: L[0],
          armR: R[0],
          foreL: L[1],
          foreR: R[1],
        },
        x: 9 * s,
        hands: { L: 'open', R: 'open' },
        face: { smile: 0.7, jaw: 0.25 * dip },
      };
    },
  },
  jump: {
    seconds: 1.8,
    at: keyed([
      { at: 0, joints: both({}) },
      {
        at: 0.24,
        joints: both({
          hips: [24, 0, 0],
          waist: [10, 0, 0],
          neck: [-18, 0, 0],
          thighL: [-74, 8, 8],
          thighR: [-74, 8, 8],
          shinL: [82, 0, 0],
          shinR: [82, 0, 0],
          footL: [-34, 0, 0],
          footR: [-34, 0, 0],
          armL: [38, 0, 14],
          armR: [38, 0, 14],
        }),
      },
      {
        at: 0.42,
        lift: 40,
        joints: both({
          waist: [-6, 0, 0],
          neck: [-8, 0, 0],
          thighL: [-12, 6, 12],
          thighR: [8, 6, 12],
          shinL: [40, 0, 0],
          shinR: [46, 0, 0],
          footL: [36, 0, 0],
          footR: [36, 0, 0],
          armL: [-30, 0, 150],
          armR: [-30, 0, 150],
        }),
        hands: { L: 'open', R: 'open' },
        face: { smile: 0.9, jaw: 0.4 },
      },
      {
        at: 0.62,
        joints: both({
          hips: [16, 0, 0],
          waist: [6, 0, 0],
          neck: [-10, 0, 0],
          thighL: [-52, 8, 8],
          thighR: [-52, 8, 8],
          shinL: [60, 0, 0],
          shinR: [60, 0, 0],
          footL: [-24, 0, 0],
          footR: [-24, 0, 0],
          armL: [10, 0, 40],
          armR: [10, 0, 40],
        }),
      },
      { at: 0.84, joints: both({}) },
    ]),
  },
  bow: {
    seconds: 3.4,
    at: keyed([
      { at: 0, joints: both({}) },
      {
        at: 0.3,
        joints: both({
          hips: [34, 0, 0],
          waist: [12, 0, 0],
          chest: [8, 0, 0],
          neck: [10, 0, 0],
          thighL: [-34, 6, 4],
          thighR: [-34, 6, 4],
          armL: [-46, 0, 4],
          armR: [-46, 0, 4],
          foreL: [-16, 0, 0],
          foreR: [-16, 0, 0],
        }),
        face: { blinkL: 1, blinkR: 1 },
      },
      {
        at: 0.52,
        joints: both({
          hips: [36, 0, 0],
          waist: [13, 0, 0],
          chest: [8, 0, 0],
          neck: [12, 0, 0],
          thighL: [-36, 6, 4],
          thighR: [-36, 6, 4],
          armL: [-48, 0, 4],
          armR: [-48, 0, 4],
          foreL: [-16, 0, 0],
          foreR: [-16, 0, 0],
        }),
        face: { blinkL: 1, blinkR: 1 },
      },
      { at: 0.82, joints: both({}), face: { smile: 0.5 } },
    ]),
  },
  cast: {
    seconds: 3,
    at: keyed([
      { at: 0, joints: both({}) },
      {
        at: 0.3,
        joints: both({
          hips: [0, -28, 0],
          waist: [-4, -8, 0],
          chest: [-6, -8, 0],
          neck: [4, 20, 0],
          head: [0, 16, 0],
          armR: [34, 0, 70],
          foreR: [-96, 0, 0],
          armL: [-62, 0, 12],
          foreL: [-28, 0, 0],
          thighL: [-22, 10, 6],
          shinL: [26, 0, 0],
          thighR: [8, 14, 8],
          shinR: [16, 0, 0],
        }),
        hands: { R: 'claw', L: 'open' },
        face: { browDown: 0.8 },
      },
      {
        at: 0.46,
        joints: both({
          hips: [8, 24, 0],
          waist: [8, 10, 0],
          chest: [4, 10, 0],
          neck: [-4, -16, 0],
          head: [0, -14, 0],
          armR: [-88, 0, 6],
          foreR: [-6, 0, 0],
          handR: [-60, 0, 0],
          armL: [30, 0, 34],
          foreL: [-40, 0, 0],
          thighL: [-44, 6, 6],
          shinL: [48, 0, 0],
          thighR: [18, 14, 8],
          shinR: [14, 0, 0],
          footR: [10, 0, 0],
        }),
        hands: { R: 'open' },
        face: { browDown: 0.9, jaw: 0.7 },
      },
      {
        at: 0.68,
        joints: both({
          hips: [8, 22, 0],
          waist: [8, 10, 0],
          chest: [4, 10, 0],
          neck: [-4, -16, 0],
          head: [0, -12, 0],
          armR: [-84, 0, 6],
          foreR: [-10, 0, 0],
          handR: [-56, 0, 0],
          armL: [26, 0, 32],
          foreL: [-36, 0, 0],
          thighL: [-42, 6, 6],
          shinL: [46, 0, 0],
          thighR: [17, 14, 8],
          shinR: [14, 0, 0],
          footR: [10, 0, 0],
        }),
        hands: { R: 'open' },
        face: { browDown: 0.8, jaw: 0.3 },
      },
    ]),
  },
};

const made = new Map<SampleId, Clip>();
export function sampleClip(id: SampleId): Clip {
  const hit = made.get(id);
  if (hit) return hit;
  const s = SAMPLES[id];
  const count = Math.round(s.seconds * FPS);
  const c: Clip = {
    fps: FPS,
    count,
    turns: new Float32Array(count * JOINT_COUNT * 4),
    root: new Float32Array(count * 3),
    fingers: new Float32Array(count * FINGER_COUNT),
    face: new Float32Array(count * FACE_COUNT),
  };
  let any = false;
  for (let n = 0; n < count; n++) {
    const b = s.at(n / count);
    JOINTS.forEach((j, i) => {
      toQuat(j, b.joints[j] ?? [0, 0, 0]).toArray(c.turns, (n * JOINT_COUNT + i) * 4);
    });
    c.root[n * 3] = b.x ?? 0;
    c.root[n * 3 + 2] = b.lift ?? 0;
    (['L', 'R'] as const).forEach((side, k) => {
      const f: Fingers = hand(b.hands?.[side] ?? 'relax');
      FINGER_KEYS.forEach((key, i) => {
        c.fingers[n * FINGER_COUNT + k * FINGER_KEYS.length + i] = f[key];
      });
    });
    FACE_KEYS.forEach((key, i) => {
      const v = b.face?.[key] ?? 0;
      if (v) any = true;
      c.face![n * FACE_COUNT + i] = v;
    });
  }
  /* 手的樣子換得太突然：抹一下 */
  c.fingers = blurLoop(c.fingers, FINGER_COUNT, 3);
  if (!any) c.face = null;
  made.set(id, c);
  return c;
}
function blurLoop(data: Float32Array, size: number, reach: number): Float32Array {
  const count = data.length / size;
  const out = new Float32Array(data.length);
  for (let n = 0; n < count; n++)
    for (let i = 0; i < size; i++) {
      let sum = 0;
      for (let k = -reach; k <= reach; k++) sum += data[((n + k + count) % count) * size + i]!;
      out[n * size + i] = sum / (reach * 2 + 1);
    }
  return out;
}
