/** 小人的骨架與動作（規格 1.3）：0～1 一輪的姿勢 → 每個部位在世界的哪裡 → 畫上去。 */
import type { Body, Hold } from './look';
import { GRIP } from './look';
import {
  along,
  type Buffer,
  drawPart,
  type Frame,
  HOME,
  joint,
  toWorld,
  twoBone,
  type View,
} from './vox';

export const ACTIONS = [
  'stand',
  'walk',
  'run',
  'sneak',
  'jump',
  'float',
  'wave',
  'cheer',
  'dance',
  'clap',
  'bow',
  'point',
  'think',
  'swing',
  'shoot',
  'cast',
  'guard',
  'sit',
  'sleep',
  'fall',
] as const;
export type Action = (typeof ACTIONS)[number];
/** 兩拍裡做幾次 */
export const RATE: Record<Action, number> = {
  stand: 1,
  walk: 2,
  run: 3,
  sneak: 1,
  jump: 2,
  float: 1,
  wave: 2,
  cheer: 2,
  dance: 1,
  clap: 3,
  bow: 1,
  point: 1,
  think: 1,
  swing: 2,
  shoot: 2,
  cast: 1,
  guard: 1,
  sit: 1,
  sleep: 1,
  fall: 1,
};

interface Arm {
  /** 往前抬、往外張、手肘彎（弧度） */
  f: number;
  o: number;
  b: number;
}
interface Foot {
  x: number;
  z: number;
  /** 往外 */
  y: number;
  p: number;
}
export interface Pose {
  z: number;
  /** 整個人往前倒 */
  pitch: number;
  /** 髖部比站直低多少（0～1 腿長） */
  drop: number;
  lean: number;
  side: number;
  hips: number;
  chest: number;
  head: { w: number; p: number; r: number };
  arms: [Arm, Arm];
  feet: [Foot, Foot];
  /** 膝蓋往上彎（坐） */
  up: boolean;
  /** 披風、頭髮、尾巴飄起來多少 */
  blow: number;
  sway: number;
  flap: number;
}
const TAU = Math.PI * 2;
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** p 從 a 走到 b 的進度（0～1，頭尾慢） */
const span = (p: number, a: number, b: number) => ease(clamp01((p - a) / (b - a)));

const still = (): Pose => ({
  z: 0,
  pitch: 0,
  drop: 0.02,
  lean: 0,
  side: 0,
  hips: 0,
  chest: 0,
  head: { w: 0, p: 0, r: 0 },
  arms: [
    { f: 0.05, o: 0.16, b: 0.22 },
    { f: 0.05, o: 0.16, b: 0.22 },
  ],
  feet: [
    { x: 0, z: 0, y: 0, p: 0 },
    { x: 0, z: 0, y: 0, p: 0 },
  ],
  up: false,
  blow: 0.08,
  sway: 0,
  flap: 0,
});

/** 一步踩在地上的時候走多遠（× 腿長）、踩著的時間佔多少 */
const GAIT: Partial<Record<Action, { stride: number; duty: number; lift: number }>> = {
  walk: { stride: 0.95, duty: 0.6, lift: 0.24 },
  run: { stride: 1.25, duty: 0.42, lift: 0.5 },
  sneak: { stride: 0.8, duty: 0.66, lift: 0.34 },
};
/** 做一次往前走多遠（× 腿長）；不走路的是 0 */
export const advance = (a: Action): number => {
  const g = GAIT[a];
  return g ? g.stride / g.duty : 0;
};

/** 第 p（0～1）格的姿勢；leg 是腿長 */
export function poseOf(action: Action, p: number, leg: number): Pose {
  const q = still();
  const s = Math.sin(p * TAU);
  const c = Math.cos(p * TAU);
  const [R, L] = q.arms;
  q.sway = s * 0.12;
  q.flap = s * 0.16;
  const g = GAIT[action];
  if (g) {
    q.feet.forEach((f, i) => {
      const u = (p + i * 0.5) % 1;
      const reach = g.stride * leg;
      if (u < g.duty) f.x = reach * (0.5 - u / g.duty);
      else {
        const v = (u - g.duty) / (1 - g.duty);
        f.x = reach * (ease(v) - 0.5);
        f.z = g.lift * leg * Math.sin(Math.PI * v) ** 0.9;
        f.p = Math.sin(v * Math.PI * 2) * (action === 'run' ? 0.7 : 0.4);
      }
    });
  }
  switch (action) {
    case 'stand':
      q.drop = 0.02 + 0.03 * (0.5 - c * 0.5);
      q.lean = 0.02 * s;
      q.arms = [
        { f: 0.04 + 0.03 * s, o: 0.17 + 0.03 * s, b: 0.25 },
        { f: 0.04 + 0.03 * s, o: 0.17 + 0.03 * s, b: 0.25 },
      ];
      break;
    case 'walk':
      q.drop = 0.05 + 0.03 * Math.cos(p * TAU * 2);
      q.hips = 0.16 * c;
      q.chest = -0.2 * c;
      q.head.w = 0.06 * c;
      q.lean = 0.05;
      R.f = -0.62 * c;
      L.f = 0.62 * c;
      R.b = 0.35 + 0.15 * -c;
      L.b = 0.35 + 0.15 * c;
      q.blow = 0.3 + 0.05 * Math.sin(p * TAU * 2);
      break;
    case 'run':
      q.drop = 0.1;
      q.z = Math.max(0, Math.sin(p * TAU * 2 + 0.6)) * leg * 0.12;
      q.lean = 0.3;
      q.hips = 0.2 * c;
      q.chest = -0.3 * c;
      q.head.p = -0.18;
      R.f = -1.05 * c;
      L.f = 1.05 * c;
      R.b = 1.5;
      L.b = 1.5;
      q.blow = 0.8 + 0.1 * Math.sin(p * TAU * 2);
      break;
    case 'sneak':
      q.drop = 0.27 + 0.03 * Math.cos(p * TAU * 2);
      q.lean = 0.5;
      q.head.p = -0.38;
      q.head.w = 0.3 * s;
      q.hips = 0.1 * c;
      R.f = 0.5 - 0.25 * c;
      L.f = 0.5 + 0.25 * c;
      R.b = 1.2;
      L.b = 1.2;
      q.blow = 0.2;
      break;
    case 'jump': {
      const down = span(p, 0, 0.16) - span(p, 0.16, 0.28) + span(p, 0.72, 0.82) - span(p, 0.82, 1);
      const air = clamp01((p - 0.24) / 0.5);
      const h = air > 0 && air < 1 ? 4 * air * (1 - air) : 0;
      q.drop = 0.04 + 0.34 * down;
      q.z = h * leg * 1.1;
      q.lean = 0.3 * down;
      for (const a of q.arms) {
        a.f = -0.7 * down + 2.4 * h;
        a.o = 0.2 + 0.5 * h;
      }
      for (const f of q.feet) {
        f.x = -leg * 0.25 * h;
        f.z = leg * 0.24 * h;
        f.p = 0.5 * h;
      }
      q.blow = 0.1 + 0.2 * h;
      q.flap = 0.5 * h;
      break;
    }
    case 'float':
      q.z = leg * 0.75 + s * 1.2;
      q.feet[0] = { x: -1.6, z: 1.6, y: 0, p: 0.7 };
      q.feet[1] = { x: -3, z: 2.8, y: 0, p: 0.8 };
      q.lean = 0.12;
      q.arms = [
        { f: 0.2 + 0.08 * s, o: 0.75 + 0.12 * s, b: 0.3 },
        { f: 0.2 + 0.08 * s, o: 0.75 + 0.12 * s, b: 0.3 },
      ];
      q.blow = 0.34 + 0.06 * s;
      q.flap = 0.55 * Math.sin(p * TAU * 3);
      break;
    case 'wave':
      R.o = 2.5;
      R.f = 0.1;
      R.b = 0.35 + 0.45 * s;
      q.arms[0].o = 2.45 + 0.28 * s;
      q.side = -0.05;
      q.head.r = 0.1;
      break;
    case 'cheer': {
      const up = Math.abs(Math.sin(p * Math.PI));
      q.z = up * leg * 0.35;
      q.drop = 0.16 * (1 - up);
      q.arms = [
        { f: 0.2, o: 2.5 + 0.25 * up, b: 0.3 * (1 - up) },
        { f: 0.2, o: 2.5 + 0.25 * up, b: 0.3 * (1 - up) },
      ];
      q.head.p = -0.14;
      q.flap = 0.5 * s;
      break;
    }
    case 'dance': {
      const s2 = Math.sin(p * TAU * 2);
      q.hips = 0.35 * s;
      q.chest = -0.2 * s;
      q.side = 0.16 * s;
      q.head.r = -0.16 * s;
      q.drop = 0.08 + 0.08 * Math.abs(s2);
      q.arms = [
        { f: 0.5, o: 1.1 + 1.1 * s, b: 0.6 },
        { f: 0.5, o: 1.1 - 1.1 * s, b: 0.6 },
      ];
      q.feet[0].z = Math.max(0, -s) * leg * 0.2;
      q.feet[1].z = Math.max(0, s) * leg * 0.2;
      q.feet[0].y = Math.max(0, -s) * 1.6;
      q.feet[1].y = Math.max(0, s) * 1.6;
      q.sway = 0.4 * s;
      break;
    }
    case 'clap': {
      const k = 0.5 + 0.5 * c;
      q.arms = [
        { f: 1.05, o: -0.3 + 0.6 * (1 - k), b: 0.7 },
        { f: 1.05, o: -0.3 + 0.6 * (1 - k), b: 0.7 },
      ];
      q.drop = 0.03 + 0.03 * k;
      q.head.p = 0.06;
      break;
    }
    case 'bow': {
      const k = span(p, 0.05, 0.3) - span(p, 0.65, 0.9);
      q.lean = 0.95 * k;
      q.head.p = 0.2 * k;
      for (const a of q.arms) a.f = 0.85 * k;
      break;
    }
    case 'point': {
      R.f = 1.5 + 0.06 * s;
      R.o = 0.02;
      R.b = 0.02;
      L.f = -0.1;
      L.o = 0.55;
      L.b = 1.5;
      q.chest = 0.22;
      q.head.w = -0.1;
      q.feet[0].x = 1.6;
      q.feet[1].x = -1.6;
      q.drop = 0.06;
      break;
    }
    case 'think':
      R.f = 0.75;
      R.o = -0.32;
      R.b = 1.95 + 0.05 * s;
      L.f = 0.5;
      L.o = -0.3;
      L.b = 1.2;
      q.head.p = 0.12 + 0.04 * s;
      q.head.r = 0.12;
      break;
    case 'swing': {
      const wind = span(p, 0, 0.36);
      const cut = span(p, 0.4, 0.54);
      const back = span(p, 0.7, 1);
      R.f = 0.3 + 2.3 * wind * (1 - cut) + 0.6 * cut * (1 - back);
      R.o = 0.2 + 0.5 * wind * (1 - cut) - 0.35 * cut * (1 - back);
      R.b = 0.3 + 0.9 * wind * (1 - cut);
      L.f = -0.3 * cut * (1 - back) + 0.3;
      L.o = 0.5;
      L.b = 0.9;
      q.chest = -0.5 * wind * (1 - cut) + 0.6 * cut * (1 - back);
      q.lean = -0.1 * wind * (1 - cut) + 0.35 * cut * (1 - back);
      q.drop = 0.05 + 0.13 * cut * (1 - back);
      q.feet[0].x = -1 + 0.5 * wind;
      q.feet[1].x = 2.4 * wind * (1 - back);
      q.blow = 0.1 + 0.5 * cut * (1 - back);
      break;
    }
    case 'shoot': {
      const kick = clamp01(1 - Math.abs(p - 0.3) / 0.12);
      R.f = 1.5 + 0.35 * kick;
      R.o = -0.12;
      R.b = 0.06 + 0.3 * kick;
      L.f = 1.4 + 0.3 * kick;
      L.o = -0.4;
      L.b = 0.3;
      q.lean = -0.1 * kick;
      q.chest = 0.14;
      q.feet[0].x = -1.8;
      q.feet[1].x = 1.8;
      q.drop = 0.07;
      break;
    }
    case 'cast':
      R.f = 1.9 + 0.18 * s;
      R.o = 0.5;
      R.b = 0.3;
      L.f = 1.1 + 0.18 * s;
      L.o = 0.6;
      L.b = 0.5;
      q.lean = -0.1;
      q.head.p = -0.14;
      q.z = 0.5 + 0.5 * s;
      q.blow = 0.55 + 0.12 * s;
      q.sway = 0.2 * s;
      break;
    case 'guard':
      L.f = 1.25;
      L.o = -0.1;
      L.b = 0.9;
      R.f = 0.2;
      R.o = 0.6;
      R.b = 1.1;
      q.drop = 0.18 + 0.03 * s;
      q.lean = 0.16;
      q.chest = -0.4;
      q.head.w = 0.4;
      q.feet[0].x = -2.4;
      q.feet[1].x = 2.4;
      break;
    case 'sit':
      q.up = true;
      q.drop = 1;
      q.feet[0] = { x: leg * 0.94, z: 0, y: 0.4, p: -0.7 };
      q.feet[1] = { x: leg * 0.8, z: 0, y: 0.4, p: -0.7 };
      q.arms = [
        { f: -0.35, o: 0.3, b: 0.06 },
        { f: -0.35, o: 0.3, b: 0.06 },
      ];
      q.lean = -0.12 + 0.02 * s;
      q.head.r = 0.08 * s;
      break;
    case 'sleep':
      q.pitch = -Math.PI / 2;
      q.arms = [
        { f: 0.5, o: -0.2, b: 1.6 + 0.05 * s },
        { f: 0, o: 0.5, b: 0.2 },
      ];
      q.head.r = 0.2;
      q.drop = 0.01;
      q.z = 0.2 + 0.2 * s;
      q.feet[1].x = 0.6;
      break;
    case 'fall': {
      const hit = span(p, 0, 0.1);
      const down = clamp01((p - 0.1) / 0.24) ** 2;
      const rise = span(p, 0.84, 1);
      const k = down * (1 - rise);
      q.pitch = -(Math.PI / 2) * k - 0.2 * hit * (1 - down);
      q.z = Math.sin(clamp01((p - 0.34) / 0.12) * Math.PI) * 0.9;
      q.arms = [
        { f: 1.4 * hit * (1 - down) + 0.1, o: 0.3 + 0.9 * k, b: 0.3 },
        { f: 1.4 * hit * (1 - down) + 0.1, o: 0.3 + 0.9 * k, b: 0.3 },
      ];
      q.head.p = -0.2 * hit * (1 - rise);
      q.feet[0].x = 1.6 * hit * (1 - rise);
      q.blow = 0.5 * hit * (1 - down);
      break;
    }
  }
  return q;
}

const ANKLE = 1.9;
/** 地面 → 站在 (x, y)、朝 h 的小人；h＝0 面對看的人，往右手邊的畫面轉是正的 */
export const standAt = (x: number, y: number, h: number): Frame => ({
  m: [Math.sin(h), Math.cos(h), 0, Math.cos(h), -Math.sin(h), 0, 0, 0, 1],
  t: [x, y, 0],
});

export function drawBody(
  b: Buffer,
  view: View,
  body: Body,
  hold: { right: Hold; left: Hold },
  ground: Frame,
  action: Action,
  p: number,
): void {
  const s = body.size;
  const leg = s.thigh + s.shin;
  const q = poseOf(action, p, leg);
  const lying = Math.sin(-q.pitch);
  const hip = Math.max(s.deep * 0.8, (leg - 0.3) * (1 - q.drop) + ANKLE);
  const floor = q.up ? s.deep * 0.55 : hip;
  /* 往後倒時以腳跟為軸，背才會貼在地上 */
  const root = joint(ground, 0, 0, q.z + Math.max(0, lying) * (s.deep + 0.6), { p: q.pitch });
  const pelvis = joint(root, 0, 0, floor, { w: q.hips });
  const torso = joint(root, 0, 0, floor, { w: q.chest, p: q.lean, r: q.side });
  const put = (part: Body['tail'], f: Frame) => part && drawPart(b, view, part, f);

  const forward: [number, number, number] = [root.m[0], root.m[3], root.m[6]];
  const leftward: [number, number, number] = [root.m[1], root.m[4], root.m[7]];
  const upward: [number, number, number] = [root.m[2], root.m[5], root.m[8]];
  q.feet.forEach((f, i) => {
    const k = i ? 1 : -1;
    const from = toWorld(pelvis, 0, k * s.hip, 0.4);
    const y = k * (s.hip + f.y);
    const to = toWorld(root, f.x, y, f.z + ANKLE);
    const bend = twoBone(from, to, s.thigh, s.shin, q.up ? upward : forward);
    drawPart(b, view, body.thigh, along(from, bend.mid, leftward));
    drawPart(b, view, body.shin, along(bend.mid, bend.end, leftward));
    const shoe = joint({ m: root.m, t: bend.end }, 0, 0, 0, { p: f.p });
    drawPart(b, view, body.shoe, joint(shoe, 0, 0, -ANKLE));
  });
  put(body.skirt, joint(pelvis, 0, 0, 0.6, { p: q.up ? -1.1 : q.blow * 0.18, r: q.sway * 0.3 }));
  drawPart(b, view, body.torso, torso);

  const top = s.torso;
  q.arms.forEach((a, i) => {
    const k = i ? 1 : -1;
    const upper = joint(torso, 0, k * (s.wide + 0.9), top - 1.5, { p: -a.f, r: k * a.o });
    drawPart(b, view, body.upper, upper);
    const lower = joint(upper, 0, 0, -s.arm, { p: -a.b });
    drawPart(b, view, body.lower, lower);
    const kind = i ? hold.left : hold.right;
    const part = i ? body.left : body.right;
    if (kind === 'none' || !part) return;
    const hand = toWorld(lower, 0, 0, -s.arm * 0.96);
    const flat: Frame = { m: root.m, t: hand };
    const grip = GRIP[kind];
    drawPart(
      b,
      view,
      part,
      grip === 'blade'
        ? joint({ m: lower.m, t: hand }, 0, 0, 0, { p: 1.15 })
        : grip === 'front'
          ? joint(flat, 1.6, 0, 0)
          : grip === 'guard'
            ? joint(flat, 1.4, 0, 0, { w: q.chest * 0.5 })
            : flat,
    );
  });

  const head = joint(torso, 0.2, 0, top + 0.1, q.head);
  drawPart(b, view, body.head, head);
  const hair = q.blow * 0.7;
  put(body.tail, joint(head, -5, 0, 5, { p: 0.06 + hair, r: q.sway * 0.5 }));
  for (const k of [-1, 1])
    put(body.twin, joint(head, -1.4, k * 7, 8, { p: hair * 0.8, r: k * 0.28 + q.sway * 0.6 }));

  put(body.back, joint(torso, -s.deep + 0.2, 0, 0));
  put(
    body.cape,
    joint(torso, -s.deep - 0.9, 0, top - 0.4, {
      p: 0.1 + q.blow * 0.75 - q.lean * 0.6,
      r: q.sway * 0.25,
    }),
  );
  if (body.wing)
    for (const k of [-1, 1]) {
      const f = joint(torso, -s.deep - 0.4, k * 0.8, top * 0.62, { w: k * (0.5 + q.flap) });
      const m = [...f.m];
      if (k < 0) for (const n of [1, 4, 7]) m[n] = -m[n];
      drawPart(b, view, body.wing, { m, t: f.t });
    }
  let tail = joint(pelvis, -s.deep + 0.4, 0, 1.4, { w: q.sway * 1.4, p: 0.95 });
  for (const part of body.fur) {
    drawPart(b, view, part, tail);
    tail = joint(tail, 0, 0, -4.2, { p: 0.42 + q.sway * 0.4, w: q.sway });
  }
  for (const k of [-1, 1])
    put(
      body.scarf,
      joint(torso, -s.deep - 0.2, k * 1.7, top + 0.4, {
        p: 0.35 + q.blow * 1.1,
        r: k * 0.14 + q.sway * 0.6,
      }),
    );
}
export { HOME };
