/**
 * 現成的動作（規格 3.13）：給 0～1 的進度，回傳那一刻的姿勢；0 和 1 一定一樣，可以一直循環。
 * 「over」加在現在的姿勢上（呼吸、點頭）；「whole」整個身體都換掉（走路、出拳）。純計算。
 */
import { EMPTY, type Figure, type Hold, plainFigure } from './doc';
import { standing } from './figures';
import { type HandShape, hand } from './hands';
import { poseOf } from './library';
import { castEntry, inPocket } from './poses/kit';
import { FOOT_H, type Joint, type V3 } from './skeleton';
import { type ArmSpec, type LegSpec, type PoseSpec, solvePose } from './solve';
import { type Beat, beatAt, between, type Moment, mix, momentOf, smooth } from './tween';

const TAU = Math.PI * 2;
const wave = (p: number) => Math.sin(p * TAU);
const swing = (p: number) => Math.cos(p * TAU);
const turnOf = (p: number) => p - Math.floor(p);
/** 0 → 1 → 0，中間停一下 */
const bump = (p: number, a: number, b: number, c: number, d: number) =>
  p < a || p > d
    ? 0
    : p < b
      ? smooth((p - a) / (b - a))
      : p <= c
        ? 1
        : 1 - smooth((p - c) / (d - c));

type Bends = Partial<Record<Joint, V3>>;
interface Over {
  kind: 'over';
  /** 每個關節再加幾度、離地再加幾公分、再轉幾度 */
  add: (p: number, k: number) => { bends?: Bends; lift?: number; turn?: number };
}
/** ride：骨盆離地多高（公分）；兩隻腳都離地的那一刻才不會掉下去 */
type Acting = PoseSpec & { hands?: HandShape; ride?: number };
interface Whole {
  kind: 'whole';
  spec: (p: number, k: number) => Acting;
}
/** 照順序播姿勢庫裡的幾個姿勢 */
interface Chain {
  kind: 'chain';
  poses: readonly (readonly [id: string, stay: number, go: number])[];
}
export interface Motion {
  id: string;
  name: string;
  /** 給提示詞用的英文 */
  en: string;
  /** 一輪幾秒 */
  seconds: number;
  make: Over | Whole | Chain;
}

/* ---------- 走路這一類：腳踩在地上往後退 ---------- */

/** 踮起來多高時，腳踝比踩平的時候高多少、往前多少（以腳掌前端為軸） */
const TOE_OFF = 36;
const heelUp = (() => {
  const [c, s] = [Math.cos((TOE_OFF * Math.PI) / 180), Math.sin((TOE_OFF * Math.PI) / 180)];
  return { y: FOOT_H * (c - 1) + 12.5 * s + 0.6, z: FOOT_H * s + 12.5 * (1 - c) };
})();
/** 一隻腳：踩著的時候往後，抬起來的時候往前；p＝0 是腳跟剛踩到 */
function pace(p: number, side: 1 | -1, reach: number, high: number, wide = 6): LegSpec {
  const t = turnOf(p);
  if (t < 0.6) {
    const u = t / 0.6;
    const z = reach * (1 - 2 * u);
    if (u < 0.2) return { at: [wide * side, 0, z], pitch: -15 * (1 - u / 0.2), out: 6 };
    return { at: [wide * side, 0, z], tip: TOE_OFF * smooth((u - 0.55) / 0.45), out: 6 };
  }
  const u = (t - 0.6) / 0.4;
  return {
    at: [
      wide * side,
      high * Math.sin(Math.PI * u) + heelUp.y * (1 - smooth(u)),
      mix(heelUp.z - reach, reach, smooth(u)),
    ],
    pitch: mix(TOE_OFF, -15, smooth(u)),
    toe: TOE_OFF * (1 - smooth(u * 2.5)),
    out: 6,
  };
}
const walk = (p: number, k: number): Acting => {
  const c = swing(p);
  return {
    hips: [1.6 * wave(p), null, 1],
    sink: 1.2,
    tilt: [2, 6 * c * k, -2 * wave(p)],
    bend: [2, -10 * c * k, 2 * wave(p)],
    head: [0, 4 * c * k, 0],
    legL: pace(p, 1, 27 * k, 7),
    legR: pace(p + 0.5, -1, 27 * k, 7),
    L: { fk: [2 - 24 * c * k, 8, 0, 18 - 5 * c] },
    R: { fk: [2 + 24 * c * k, 8, 0, 18 + 5 * c] },
  };
};
const run = (p: number, k: number): Acting => {
  const leg = (q: number): LegSpec => {
    const c = swing(q);
    return { fk: [24 + 48 * c * k, 2, 0, Math.max(8, 62 - 46 * wave(q)), 12 - 18 * c] };
  };
  const c = swing(p);
  return {
    hips: [0, 90, 4],
    tilt: [12, 11 * c * k, 0],
    bend: [4, -21 * c * k, 0],
    head: [-10, 9 * c * k, 0],
    legL: leg(p),
    legR: leg(p + 0.5),
    L: { fk: [-2 - 46 * c * k, 10, 0, 86] },
    R: { fk: [-2 + 46 * c * k, 10, 0, 86] },
    ride: 90 + 5 * Math.max(0, swing(p * 2)) * k,
    hands: 'loose',
  };
};
const march = (p: number, k: number): Acting => {
  const up = (q: number) => Math.max(0, wave(q)) ** 1.3;
  const leg = (q: number): LegSpec => ({ fk: [72 * up(q) * k, 1, 0, 84 * up(q) * k, 14 * up(q)] });
  return {
    hips: [1.5 * -wave(p), 90, 0],
    legL: leg(p),
    legR: leg(p + 0.5),
    L: { fk: [-34 * wave(p) * k, 6, 0, 12] },
    R: { fk: [34 * wave(p) * k, 6, 0, 12] },
  };
};
const tiptoe = (p: number, k: number): Acting => {
  const c = swing(p);
  const paw = (s: 1 | -1): ArmSpec => ({
    fk: [44 + 12 * c * s, 16, 0, 92 - 14 * c * s],
    wrist: [48, 0, 0],
  });
  return {
    hips: [3 * wave(p), null, 0],
    sink: 13,
    tilt: [16, 5 * c, 0],
    bend: [16, -6 * c, 0],
    head: [-20, 26 * wave(p), 0],
    legL: pace(p, 1, 22 * k, 20),
    legR: pace(p + 0.5, -1, 22 * k, 20),
    L: paw(-1),
    R: paw(1),
  };
};

/* ---------- 原地的 ---------- */

const jump = (p: number, k: number): Acting => {
  const low = Math.max(bump(p, 0, 0.2, 0.22, 0.33), bump(p, 0.65, 0.74, 0.76, 0.96));
  const air = p > 0.33 && p < 0.65 ? (p - 0.33) / 0.32 : 0;
  const high = 4 * air * (1 - air);
  const push = bump(p, 0.24, 0.33, 0.65, 0.72);
  const arms = mix(-46 * low, 165, bump(p, 0.26, 0.4, 0.52, 0.72));
  const leg = (x: number): LegSpec =>
    air
      ? { fk: [7 + 15 * high, 1, 8, 15 + 25 * high, 32], toe: 40 * (1 - high) }
      : { at: [x, 0, 0], out: 8, tip: 40 * push };
  return {
    hips: [0, null, -5 * low],
    sink: 26 * low * Math.min(1.3, k),
    tilt: [24 * low, 0, 0],
    bend: [12 * low - 8 * push, 0, 0],
    head: [-16 * low, 0, 0],
    legL: leg(9),
    legR: leg(-9),
    arms: { fk: [arms, 12, 0, 12 + 20 * low] },
    lift: 34 * high * k,
  };
};
const squat = (p: number, k: number): Acting => {
  const low = bump(p, 0.05, 0.42, 0.52, 0.92);
  return {
    hips: [0, null, -14 * low],
    sink: 40 * low * Math.min(1.25, k),
    tilt: [30 * low, 0, 0],
    bend: [6 * low, 0, 0],
    head: [-24 * low, 0, 0],
    legs: { at: [13, 0, 0], out: 22 },
    arms: { fk: [4 + 82 * low, 8, 0, 10] },
    hands: 'flat',
  };
};
const bow = (p: number, k: number): Acting => {
  const low = bump(p, 0.08, 0.36, 0.6, 0.92);
  return {
    hips: [0, null, -8 * low * k],
    tilt: [30 * low * k, 0, 0],
    bend: [26 * low * k, 0, 0],
    head: [14 * low, 0, 0],
    legs: { at: [6, 0, 0], out: 10 },
    arms: { fk: [4 + 50 * low * k, 5, 0, 8] },
    hands: 'flat',
  };
};
const hello = (p: number, k: number): Acting => ({
  hips: [-3, null, 0],
  tilt: [0, 0, 3],
  bend: [0, 0, -6 + 2 * wave(p * 2)],
  head: [0, -6, 5 * wave(p * 2)],
  R: {
    at: [-33 - 6 * wave(p * 2) * k, 168, 14],
    by: 'chest',
    elbow: [-0.7, -1, 0.1],
    dir: [-0.42 * wave(p * 2) * k, 1, 0.05],
    palm: [0, 0, 1],
  },
  L: { fk: [2, 10, 0, 14] },
  hands: 'open',
});
const clap = (p: number, k: number): Acting => {
  const gap = 1.6 + 15 * (0.5 - 0.5 * swing(p * 2)) * k;
  return {
    sink: 0.6 * (1 + swing(p * 2)),
    head: [4, 0, 4 * wave(p)],
    arms: {
      at: [gap, 126, 27],
      by: 'chest',
      elbow: [0.8, -1, -0.1],
      dir: [-0.15, 0.75, 0.6],
      palm: [-1, 0, 0],
    },
    hands: 'flat',
  };
};
const cheer = (p: number, k: number): Acting => {
  const up = 0.5 - 0.5 * swing(p * 2);
  return {
    hips: [0, null, 0],
    sink: 8 * (1 - up) * k,
    bend: [-6 * up, 0, 0],
    head: [-10 * up, 0, 6 * wave(p)],
    legs: { at: [11, 0, 0], out: 14, tip: 22 * up },
    arms: { fk: [mix(96, 168, up), mix(34, 18, up), 0, mix(96, 14, up)] },
    hands: 'fist',
  };
};
const stepDance = (p: number, k: number): Acting => {
  const w = wave(p);
  const s = swing(p * 2);
  return {
    hips: [9 * w * k, null, 0],
    sink: 5 + 3 * s,
    tilt: [0, 12 * w * k, -7 * w * k],
    bend: [2, -20 * w * k, 14 * w * k],
    head: [0, 8 * w, -8 * w],
    legL: { at: [15, 0, 2], out: 14, tip: 30 * Math.max(0, -w) },
    legR: { at: [-15, 0, 2], out: 14, tip: 30 * Math.max(0, w) },
    L: { fk: [46 + 30 * w * k, 24, 0, 92 - 20 * w] },
    R: { fk: [46 - 30 * w * k, 24, 0, 92 + 20 * w] },
    hands: 'loose',
  };
};
const armDance = (p: number, k: number): Acting => {
  const w = wave(p);
  const s = wave(p * 2);
  return {
    hips: [7 * w * k, null, 0],
    sink: 4,
    tilt: [0, 0, -6 * w * k],
    bend: [0, -8 * w, 16 * w * k],
    head: [-4, 14 * w, -10 * w],
    legL: { at: [13, 0, 0], out: 18, tip: 26 * Math.max(0, -w) },
    legR: { at: [-13, 0, 0], out: 18, tip: 26 * Math.max(0, w) },
    L: { fk: [30, 118 + 34 * w * k, -10, 40 + 16 * s] },
    R: { fk: [30, 118 - 34 * w * k, -10, 40 - 16 * s] },
    hands: 'relax',
  };
};
const ready = (p: number, k: number): Acting => {
  const s = 0.5 + 0.5 * swing(p * 2);
  const w = wave(p);
  return {
    hips: [2 * w, null, 0],
    sink: 7 + 4 * s * k,
    tilt: [8, -34, 0],
    bend: [10, 14 + 4 * w, 0],
    head: [-8, 20, 0],
    legL: { at: [8, 0, 17], out: 4 },
    legR: { at: [-12, 0, -17], out: 44, tip: 14 + 6 * s },
    L: { fk: [66 + 3 * w, 16, 0, 112 - 5 * s] },
    R: { fk: [44 - 3 * w, 14, 0, 134 - 4 * s] },
    hands: 'fist',
  };
};
const stroll = (p: number, k: number): Acting => ({
  ...walk(p, 0.8 * k),
  arms: inPocket,
  L: undefined,
  R: undefined,
  hands: 'loose',
});

/* ---------- 加在現在的姿勢上 ---------- */

const over = (add: Over['add']): Over => ({ kind: 'over', add });
const whole = (spec: Whole['spec']): Whole => ({ kind: 'whole', spec });
const chain = (...poses: Chain['poses']): Chain => ({ kind: 'chain', poses });

export const MOTIONS = [
  {
    id: 'breathe',
    name: '呼吸',
    en: 'breathing gently',
    seconds: 3.2,
    make: over((p, k) => {
      const s = (0.5 - 0.5 * swing(p)) * k;
      return {
        bends: {
          chest: [-2.4 * s, 0, 0],
          waist: [0.6 * s, 0, 0],
          neck: [1.2 * s, 0, 0],
          clavL: [0, 0, 2.6 * s],
          clavR: [0, 0, 2.6 * s],
          armL: [0, 0, 1.4 * s],
          armR: [0, 0, 1.4 * s],
        },
      };
    }),
  },
  {
    id: 'sway',
    name: '左右搖晃',
    en: 'swaying from side to side',
    seconds: 2.4,
    make: over((p, k) => {
      const w = wave(p) * k;
      return {
        bends: {
          waist: [0, 0, 5 * w],
          chest: [0, 0, 5 * w],
          neck: [0, 0, -4 * w],
          head: [0, 0, 6 * wave(p - 0.12) * k],
        },
      };
    }),
  },
  {
    id: 'look',
    name: '東張西望',
    en: 'looking around',
    seconds: 4,
    make: over((p, k) => {
      const a = (bump(p, 0.04, 0.18, 0.36, 0.5) - bump(p, 0.52, 0.68, 0.84, 0.98)) * k;
      return {
        bends: { chest: [0, 8 * a, 0], neck: [0, 20 * a, 0], head: [2 * Math.abs(a), 30 * a, 0] },
      };
    }),
  },
  {
    id: 'nod',
    name: '點頭',
    en: 'nodding',
    seconds: 1.6,
    make: over((p, k) => {
      const a = (bump(p, 0.05, 0.2, 0.22, 0.4) + 0.75 * bump(p, 0.4, 0.55, 0.57, 0.75)) * k;
      return { bends: { neck: [9 * a, 0, 0], head: [16 * a, 0, 0] } };
    }),
  },
  {
    id: 'shake',
    name: '搖頭',
    en: 'shaking the head',
    seconds: 1.6,
    make: over((p, k) => {
      const a = wave(p * 2) * bump(p, 0, 0.2, 0.7, 1) * k;
      return { bends: { neck: [0, 12 * a, 0], head: [0, 20 * a, 0] } };
    }),
  },
  {
    id: 'hover',
    name: '飄在空中',
    en: 'hovering in the air',
    seconds: 3,
    make: over((p, k) => ({
      lift: 14 + 7 * wave(p) * k,
      bends: {
        footL: [22, 0, 0],
        footR: [26, 0, 0],
        shinL: [5 + 4 * wave(p - 0.2) * k, 0, 0],
        shinR: [9 + 5 * wave(p - 0.3) * k, 0, 0],
        armL: [0, 0, 8 + 4 * wave(p - 0.15) * k],
        armR: [0, 0, 8 + 4 * wave(p - 0.15) * k],
      },
    })),
  },
  {
    id: 'shiver',
    name: '發抖',
    en: 'shivering',
    seconds: 1,
    make: over((p, k) => {
      const w = wave(p * 11) * k;
      const v = wave(p * 13) * k;
      return {
        bends: {
          chest: [4 + 0.8 * w, 1.2 * v, 0],
          head: [3, 1.6 * w, 1.1 * v],
          clavL: [0, 0, 5 + w],
          clavR: [0, 0, 5 - w],
          foreL: [1.6 * v, 0, 0],
          foreR: [-1.6 * v, 0, 0],
        },
      };
    }),
  },
  {
    id: 'spin',
    name: '原地轉一圈',
    en: 'turning around once',
    seconds: 4,
    make: over((p) => ({ turn: 360 * p })),
  },
  { id: 'walk', name: '走路', en: 'walking', seconds: 1.1, make: whole(walk) },
  {
    id: 'stroll',
    name: '插口袋散步',
    en: 'strolling, hands in pockets',
    seconds: 1.4,
    make: whole(stroll),
  },
  { id: 'run', name: '奔跑', en: 'running', seconds: 0.7, make: whole(run) },
  { id: 'march', name: '原地踏步', en: 'marching in place', seconds: 1.2, make: whole(march) },
  { id: 'tiptoe', name: '躡手躡腳', en: 'sneaking on tiptoe', seconds: 2.2, make: whole(tiptoe) },
  { id: 'jump', name: '跳起來', en: 'jumping up', seconds: 1.5, make: whole(jump) },
  { id: 'squat', name: '深蹲', en: 'doing squats', seconds: 2.2, make: whole(squat) },
  { id: 'bow', name: '鞠躬', en: 'bowing', seconds: 2.6, make: whole(bow) },
  { id: 'hello', name: '揮手', en: 'waving hello', seconds: 1.4, make: whole(hello) },
  { id: 'clap', name: '拍手', en: 'clapping', seconds: 0.9, make: whole(clap) },
  { id: 'cheer', name: '歡呼', en: 'cheering', seconds: 1.4, make: whole(cheer) },
  {
    id: 'step',
    name: '左右踩步跳舞',
    en: 'dancing with side steps',
    seconds: 1.6,
    make: whole(stepDance),
  },
  {
    id: 'arms',
    name: '舉手搖擺跳舞',
    en: 'dancing with arms swaying overhead',
    seconds: 2,
    make: whole(armDance),
  },
  {
    id: 'ready',
    name: '戰鬥待機',
    en: 'bouncing in a fighting stance',
    seconds: 1.4,
    make: whole(ready),
  },
  {
    id: 'punch',
    name: '出拳',
    en: 'throwing punches',
    seconds: 1.5,
    make: chain(
      ['boxing', 0.3, 0.12],
      ['punch', 0.12, 0.25],
      ['boxing', 0.1, 0.12],
      ['uppercut', 0.14, 0.35],
    ),
  },
  {
    id: 'kick',
    name: '踢腿',
    en: 'kicking',
    seconds: 1.8,
    make: chain(
      ['boxing', 0.3, 0.2],
      ['kick-front', 0.12, 0.3],
      ['boxing', 0.1, 0.2],
      ['kick-high', 0.14, 0.4],
    ),
  },
  {
    id: 'slash',
    name: '揮劍',
    en: 'swinging a sword',
    seconds: 1.8,
    make: chain(['sword-mid', 0.25, 0.35], ['sword-high', 0.12, 0.14], ['sword-slash', 0.3, 0.5]),
  },
  {
    id: 'cast',
    name: '施法',
    en: 'casting a spell',
    seconds: 2.6,
    make: chain(['charge-orb', 0.5, 0.25], ['cast-both', 0.7, 0.5]),
  },
] as const satisfies readonly Motion[];
export type MotionId = (typeof MOTIONS)[number]['id'];
export const MOTION_IDS = MOTIONS.map((m) => m.id) as readonly MotionId[];
export const motionOf = (id: MotionId): Motion => MOTIONS.find((m) => m.id === id)!;

/** 手上拿的：姿勢庫的姿勢自己有就用那個，不然留著原本的 */
const keepHold = (now: Hold, own: Hold): Hold => (own.kind === EMPTY.kind ? now : own);

/** 這個人在進度 p（0～1）的樣子；power 是幅度（1＝標準） */
export function moving(f: Figure, m: Motion, p: number, power = 1): Moment {
  const base = momentOf(f);
  const t = turnOf(p);
  if (m.make.kind === 'over') {
    const { bends = {}, lift = 0, turn = 0 } = m.make.add(t, power);
    const joints = { ...f.joints };
    for (const [j, v] of Object.entries(bends) as [Joint, V3][])
      joints[j] = joints[j].map((x, i) => x + v[i]!) as V3;
    return { ...base, joints, lift: f.lift + lift, turn: f.turn + turn };
  }
  if (m.make.kind === 'whole') {
    const { hands, ride, ...spec } = m.make.spec(t, power);
    const { joints, hip, lift: up } = solvePose(spec);
    const lift = ride ? Math.max(0, ride - rideOf(joints, hip)) : up;
    const fingers = (s: 'L' | 'R') =>
      f.held[s].kind === 'none' ? hand(hands ?? 'relax') : f.hands[s];
    return { ...base, joints, hip, lift, hands: { L: fingers('L'), R: fingers('R') } };
  }
  const { poses } = m.make;
  const beats = poses.map(([, stay, go]): Beat => ({ stay, go }));
  const total = beats.reduce((v, b) => v + b.stay + b.go, 0);
  const at = beatAt(beats, 'loop', t * total);
  const [a, b] = [at.from, at.to].map((i) => keyOf(poses[i]![0]));
  const now = between(a!, b!, smooth(at.k));
  return {
    ...now,
    x: base.x + now.x,
    z: base.z + now.z,
    turn: base.turn + now.turn,
    held: { L: keepHold(base.held.L, now.held.L), R: keepHold(base.held.R, now.held.R) },
  };
}
/** 最低的地方踩在地上時，骨盆多高（標準身材） */
function rideOf(joints: Moment['joints'], hip: Moment['hip']): number {
  const f = { ...plainFigure(''), joints, hip };
  const s = standing(f);
  return s.place.hips.p.y;
}
const keys = new Map<string, Moment>();
function keyOf(id: string): Moment {
  const hit = keys.get(id);
  if (hit) return hit;
  const out = momentOf(castEntry(poseOf(id)!)[0]!);
  keys.set(id, out);
  return out;
}
