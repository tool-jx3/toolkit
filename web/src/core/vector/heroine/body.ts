/** 小人的身體：姿勢、手腳、手掌。腳底 y＝300、腰 y＝-64、肩膀 y＝-128；武器拿在畫面左邊的手 */
import type { Shape } from '../index';
import { circle, type Pt, path } from '../kit';
import {
  band,
  bandSide,
  cel,
  group,
  SKIN,
  SKIN_INK,
  SKIN_SHADE,
  spine,
  stroke,
  type Tone,
  widths,
} from './kit';

export const FLESH: Tone = { base: SKIN, shade: SKIN_SHADE, light: '#ffffff', ink: SKIN_INK };

export interface LimbPose {
  /** 肩膀、手肘、手腕；髖、膝、腳踝 */
  pts: readonly [Pt, Pt, Pt];
  /** 手掌、腳掌的方向（度；0＝往下） */
  turn: number;
}
export interface Pose {
  /** 拿武器的手（畫面左邊）、另一隻手 */
  hold: LimbPose;
  free: LimbPose & { hand: 'open' | 'hip' | 'chest' };
  /** 先畫的（後面）、後畫的腳 */
  legs: readonly [LimbPose & { side: 1 | -1 }, LimbPose & { side: 1 | -1 }];
  /** 頭往右歪幾度 */
  tilt: number;
  /** 裙子、緞帶往右飄多少 */
  sway: number;
}
export const POSES = {
  /** 武器舉起來、一腳往後勾 */
  cheer: {
    hold: {
      pts: [
        [-33, -124],
        [-86, -104],
        [-124, -164],
      ],
      turn: 160,
    },
    free: {
      pts: [
        [33, -124],
        [72, -94],
        [108, -66],
      ],
      turn: -74,
      hand: 'open',
    },
    legs: [
      {
        pts: [
          [15, -20],
          [37, 112],
          [80, 184],
        ],
        turn: -22,
        side: 1,
      },
      {
        pts: [
          [-13, -20],
          [-20, 132],
          [-12, 262],
        ],
        turn: 4,
        side: -1,
      },
    ],
    tilt: 5,
    sway: 9,
  },
  /** 站開、一手叉腰 */
  stand: {
    hold: {
      pts: [
        [-33, -124],
        [-86, -102],
        [-124, -164],
      ],
      turn: 160,
    },
    free: {
      pts: [
        [33, -124],
        [84, -92],
        [36, -58],
      ],
      turn: 70,
      hand: 'hip',
    },
    legs: [
      {
        pts: [
          [15, -20],
          [38, 130],
          [54, 262],
        ],
        turn: -14,
        side: 1,
      },
      {
        pts: [
          [-15, -20],
          [-34, 130],
          [-52, 262],
        ],
        turn: 14,
        side: -1,
      },
    ],
    tilt: -3,
    sway: 13,
  },
  /** 飄起來、兩腳交叉 */
  float: {
    hold: {
      pts: [
        [-33, -124],
        [-86, -104],
        [-124, -164],
      ],
      turn: 160,
    },
    free: {
      pts: [
        [33, -124],
        [66, -80],
        [14, -96],
      ],
      turn: 100,
      hand: 'chest',
    },
    legs: [
      {
        pts: [
          [15, -20],
          [40, 112],
          [22, 214],
        ],
        turn: 12,
        side: 1,
      },
      {
        pts: [
          [-11, -20],
          [-6, 130],
          [-22, 256],
        ],
        turn: 14,
        side: -1,
      },
    ],
    tilt: 6,
    sway: 11,
  },
} as const satisfies Record<string, Pose>;
export type PoseId = keyof typeof POSES;

const ARM = widths([10.4, 9.6, 8.4, 8.4, 7.2, 6]);
const LEG = widths([20.5, 18, 14.6, 12.6, 13.6, 11.6, 8, 7.2]);
/** 手腳的一段（from～to），比皮膚粗 more */
export function part(
  l: LimbPose,
  kind: 'arm' | 'leg',
  from = 0,
  to = 1,
  more: number | ((t: number) => number) = 0,
): { d: string; dark: string; at: (t: number) => { p: Pt; w: number; turn: number } } {
  const knots = spine(l.pts, 16);
  const last = knots.length - 1;
  const cut = knots.slice(Math.round(from * last), Math.round(to * last) + 1);
  const w0 = kind === 'arm' ? ARM : LEG;
  const add = typeof more === 'number' ? () => more : more;
  const w = (t: number): number => w0(from + (to - from) * t) + add(t);
  const pts = cut.filter((_, i) => i % 4 === 0 || i === cut.length - 1).map((k) => k.p);
  return {
    d: band(pts, w, 1),
    dark: bandSide(pts, w, -0.15, -1.1, 1),
    at: (t) => {
      const k = knots[Math.round(t * last)]!;
      return {
        p: k.p,
        w: w0(t),
        turn: (Math.atan2(k.n[1], k.n[0]) * 180) / Math.PI,
      };
    },
  };
}
/** 手腳的一段：有陰影、有線 */
export const limbCel = (
  l: LimbPose,
  kind: 'arm' | 'leg',
  t: Tone,
  from = 0,
  to = 1,
  more: number | ((t: number) => number) = 0,
): Shape[] => {
  const p = part(l, kind, from, to, more);
  return cel(p.d, t, [path(p.dark, { fill: t.shade, opacity: 0.8 })], 2);
};

/** 手掌：手腕在 (0, 0)、手指往下。每根手指是一條圓頭的線，先描邊再上色 */
export function palm(kind: 'open' | 'hip' | 'chest' | 'grip', t: Tone): Shape[] {
  if (kind === 'grip')
    return [
      ...cel(
        'M-8 0C-12 5 -12 15 -8 19C-2 22 7 21 10 17C13 11 12 3 7 -1Z',
        t,
        [path('M4 -4L14 -4V24H2C8 16 8 8 4 -4Z', { fill: t.shade, opacity: 0.7 })],
        2,
      ),
      stroke('M-10 7H0M-10 12H0M-8 16.5H1', t.ink, 1.5, 0.75),
    ];
  const lines =
    kind === 'open'
      ? ['M-4 7L-9 19', 'M-1 8L-2 23', 'M2.6 8L5 22', 'M5 6L11 17', 'M-5 3L-12 8']
      : kind === 'hip'
        ? ['M-3 6L-5 15', 'M1 6L1 16', 'M4 6L6 14']
        : ['M-4 7L-6 19', 'M-0.5 8L-0.5 21', 'M3 8L4.4 19', 'M5 5L10 13'];
  const all = lines.join('');
  return [
    stroke(all, t.ink, 7),
    circle(0, 4, 8, { fill: t.ink }),
    stroke(all, t.base, 4),
    circle(0, 4, 6.4, { fill: t.base }),
    path('M-5.6 1.4C-2 4 3 4 6 1C6.6 -2 3 -4 0 -4C-3 -4 -6 -2 -5.6 1.4Z', {
      fill: t.shade,
      opacity: 0.7,
    }),
  ];
}
export const handAt = (
  l: LimbPose,
  kind: Parameters<typeof palm>[0],
  t: Tone,
  mirror = false,
): Shape => group(palm(kind, t), { x: l.pts[2][0], y: l.pts[2][1], rotate: l.turn, mirror });
