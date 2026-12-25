/** 手與腿的姿勢：左右手各自選，位置照體型算 */

import { bar, fill, group } from '@/core/flat/draw';
import type { Shape } from '@/core/vector';
import { mix, type Pt } from '@/core/vector/kit';
import { type Body, type Limb, legSway, limb } from './body';

export const ARMS = [
  'down',
  'relax',
  'hip',
  'behind',
  'pocket',
  'hold',
  'carry',
  'chest',
  'cross',
  'raise',
  'out',
  'point',
  'chin',
  'salute',
  'up',
] as const;
export type ArmId = (typeof ARMS)[number];
export const PALMS = ['relax', 'open', 'fist', 'point', 'peace', 'none'] as const;
export type PalmId = (typeof PALMS)[number];
export const LEGS = ['stand', 'close', 'wide', 'relax', 'cross', 'step'] as const;
export type LegId = (typeof LEGS)[number];

export interface ArmPose {
  /** 手肘、手腕（右手的座標；左手鏡像） */
  elbow: Pt;
  wrist: Pt;
  palm: PalmId;
  /** 手掌再轉幾度（以前臂的方向為準） */
  bend: number;
  /** behind＝身體後面、front＝身體前面、face＝臉的前面 */
  layer: 'behind' | 'front' | 'face';
}
export function armPose(b: Body, id: ArmId): ArmPose {
  const x = b.wShoulder - b.arm[0] * 0.36;
  const y = b.shoulder + b.arm[0] * 0.55;
  const [u, f] = [b.upper, b.fore];
  /** 從肩膀往某個方向走上臂、前臂（度：0＝往下、正數往外） */
  const go = (a: number, c: number, uk = 1, fk = 1): { elbow: Pt; wrist: Pt } => {
    const [p, q] = [(a * Math.PI) / 180, (c * Math.PI) / 180];
    const elbow: Pt = [x + Math.sin(p) * u * uk, y + Math.cos(p) * u * uk];
    return { elbow, wrist: [elbow[0] + Math.sin(q) * f * fk, elbow[1] + Math.cos(q) * f * fk] };
  };
  const at = (
    o: { elbow: Pt; wrist: Pt },
    palm: PalmId = 'relax',
    bend = 0,
    layer: ArmPose['layer'] = 'front',
  ): ArmPose => ({
    ...o,
    palm,
    bend,
    layer,
  });
  switch (id) {
    case 'down':
      return at(go(5, 3));
    case 'relax':
      return at(go(13, 6));
    case 'hip': {
      const o = go(46, -40, 0.95, 0.9);
      return at({ elbow: o.elbow, wrist: [b.wWaist + 26, b.waist + 46] }, 'fist', 34);
    }
    case 'behind':
      return at(
        { elbow: go(20, 0).elbow, wrist: [b.wWaist * 0.2, b.waist + 60] },
        'none',
        0,
        'behind',
      );
    case 'pocket':
      return at({ elbow: go(22, 0, 0.98).elbow, wrist: [b.wHip * 0.98, b.hip + 6] }, 'none');
    case 'hold':
      return at(go(12, 52, 0.96, 0.82), 'fist', -40);
    case 'carry':
      return at(go(8, 118, 0.94, 0.7), 'open', 0);
    case 'chest':
      return at(
        { elbow: go(14, 0, 0.92).elbow, wrist: [b.wChest * 0.34, b.bust + 20] },
        'fist',
        20,
      );
    case 'cross':
      return at(
        { elbow: go(10, 0, 0.94).elbow, wrist: [-b.wChest * 0.72, b.bust + 118] },
        'relax',
        -10,
      );
    case 'raise':
      return at(go(38, 166, 0.86, 0.96), 'open', 6);
    case 'out':
      return at(go(44, 74, 0.94, 0.92), 'open', 0);
    case 'point':
      return at(go(60, 92, 0.9, 0.94), 'point', 0);
    case 'chin':
      return at(
        { elbow: go(4, 0, 0.94).elbow, wrist: [b.wNeck * 1.15, b.neck + 84] },
        'fist',
        26,
        'face',
      );
    case 'salute':
      return at({ elbow: go(74, 0, 0.98).elbow, wrist: [258, 20] }, 'open', -30, 'face');
    case 'up':
      return at(go(150, 176, 0.86, 0.9), 'open', 0, 'behind');
  }
}
export interface Arm extends ArmPose {
  limb: Limb;
}
/** side：1＝畫面右邊、-1＝左邊 */
export function makeArm(b: Body, id: ArmId, side: 1 | -1): Arm {
  const p = armPose(b, id);
  const m = ([x, y]: Pt): Pt => [x * side, y];
  const from: Pt = [b.wShoulder - b.arm[0] * 0.36, b.shoulder + b.arm[0] * 0.42];
  return {
    ...p,
    elbow: m(p.elbow),
    wrist: m(p.wrist),
    limb: limb(m(from), m(p.elbow), m(p.wrist)),
  };
}
/** 兩條腿：髖、膝蓋、腳踝；腳尖朝哪邊（度） */
export function makeLegs(b: Body, id: LegId): { limb: Limb; toe: number }[] {
  const hip = b.wHip - b.leg[0] * 0.52;
  const top = b.crotch - (b.crotch - b.hip) * 0.6;
  const leg = (s: 1 | -1, knee: Pt, ankle: Pt, toe: number) => ({
    limb: limb([hip * s, top], [knee[0] * s, knee[1]], [ankle[0] * s, ankle[1]], legSway(b, s)),
    toe: toe * s,
  });
  const k = b.leg[1] / 2;
  const both = (kx: number, ax: number, toe: number) =>
    ([1, -1] as const).map((s) => leg(s, [kx, b.knee], [ax, b.ankle], toe));
  switch (id) {
    case 'stand':
      return [
        leg(1, [hip * 1.02, b.knee - 6], [hip * 1.14, b.ankle - 4], 16),
        leg(-1, [hip * 0.84, b.knee], [hip * 0.74, b.ankle], 7),
      ];
    case 'close':
      return both(k + 9, b.leg[3] / 2 + 20, 6);
    case 'wide':
      return both(hip + b.wHip * 0.36, hip + b.wHip * 0.74, 20);
    case 'relax':
      return [
        leg(1, [hip + b.wHip * 0.26, b.knee - 14], [hip + b.wHip * 0.34, b.ankle - 10], 30),
        leg(-1, [hip * 0.86, b.knee], [hip * 0.66, b.ankle], 6),
      ];
    case 'cross':
      return [
        leg(-1, [hip * 0.62, b.knee], [-hip * 0.2, b.ankle - 6], -18),
        leg(1, [hip * 0.5, b.knee], [-hip * 0.36, b.ankle], 0),
      ];
    case 'step':
      return [
        leg(-1, [hip * 0.8, b.knee], [hip * 0.7, b.ankle], 8),
        leg(1, [hip * 0.9, b.knee - 40], [hip * 1.5, b.ankle - 70], 26),
      ];
  }
}

/** 手掌：手腕在 (0, 0)、手指往下；side 1＝右手（拇指在左邊，朝身體） */
export function palm(id: PalmId, color: string): Shape[] {
  const line = mix(color, '#8a3850', 0.32);
  const f = (d: string, w = 17): Shape => bar(d, color, w);
  switch (id) {
    case 'none':
      return [];
    case 'relax':
      return [
        f('M-18 26C-34 44 -36 62 -32 80', 16),
        fill('M-20 -14C-26 20 -26 48 -20 66L22 66C28 44 26 16 20 -14Z', color, 6),
        f('M-13 62L-13 104M0 64L1 114M13 62L13 106', 16),
        f('M22 52L22 88', 14),
        bar('M-6 78V98M7 78V98', line, 3),
      ];
    case 'open':
      return [
        f('M-18 30C-36 38 -52 50 -60 66', 17),
        fill('M-22 -14C-28 20 -28 48 -24 66L26 66C30 44 28 16 22 -14Z', color, 6),
        f('M-18 62L-28 118M-4 64L-6 128M11 64L16 124', 16),
        f('M24 56L38 104', 14),
      ];
    case 'fist':
      return [
        fill('M-20 -14C-34 10 -36 48 -26 68C-10 82 16 82 28 66C36 44 30 8 20 -14Z', color, 6),
        bar('M-12 46V68M2 48V70M15 46V66', line, 3.5),
        f('M-24 26C-8 34 4 36 12 34', 15),
        bar('M-22 36C-8 43 4 44 14 41', line, 3),
      ];
    case 'point':
      return [
        fill('M-20 -14C-32 10 -34 44 -26 62C-10 76 16 76 26 62C34 42 30 8 20 -14Z', color, 6),
        f('M-14 56L-18 126', 17),
        bar('M0 46V68M14 44V64', line, 3.5),
        f('M-24 24C-8 32 6 36 14 34', 14),
      ];
    case 'peace':
      return [
        fill('M-20 -14C-32 10 -34 44 -26 62C-10 76 16 76 26 62C34 42 30 8 20 -14Z', color, 6),
        f('M-14 56L-32 122M4 58L14 126', 16),
        bar('M16 44V62', line, 3.5),
        f('M-24 24C-8 32 6 36 14 34', 14),
      ];
  }
}
/** 手掌擺到手腕上 */
export function putHand(b: Body, arm: Arm, side: 1 | -1, items: readonly Shape[]): Shape {
  const { x, y, turn } = arm.limb.at(2);
  return group(items, {
    x,
    y,
    rotate: turn - arm.bend * side,
    scale: b.hand * 1.16,
    mirror: side < 0,
  });
}
