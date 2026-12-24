/** 小人的身體：姿勢、手腳、手掌。腳底 y＝209、腰 y＝-64、肩膀 y＝-128；武器拿在畫面左邊的手 */
import type { Shape } from '../index';
import { type Pt, path } from '../kit';
import {
  cel,
  group,
  jointed,
  limbShape,
  SKIN,
  SKIN_INK,
  SKIN_SHADE,
  strip,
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
  /** 腿在哪一邊（外側的弧度比較大） */
  side?: 1 | -1;
}
export interface Pose {
  /** 拿武器的手（畫面左邊）、另一隻手 */
  hold: LimbPose;
  free: LimbPose & { hand: 'rest' };
  /** 另一隻手放在胸前（領子不可以蓋住手） */
  chest?: boolean;
  /** 先畫的（後面）、後畫的腳 */
  legs: readonly [LimbPose & { side: 1 | -1 }, LimbPose & { side: 1 | -1 }];
  /** 頭往右歪幾度 */
  tilt: number;
  /** 裙子、緞帶往右飄多少 */
  sway: number;
  /** 上身往右斜幾度（肩膀跟著斜），骨盆斜相反的一半 */
  lean: number;
  /** 骨盆往右移多少：重心在站直的那隻腳 */
  hip: number;
}
export const POSES = {
  /** 武器舉起來、兩腳站穩 */
  cheer: {
    hold: {
      pts: [
        [-30, -121],
        [-66, -86],
        [-98, -134],
      ],
      turn: 152,
    },
    free: {
      pts: [
        [30, -121],
        [56, -76],
        [80, -28],
      ],
      turn: -18,
      hand: 'rest',
    },
    legs: [
      {
        pts: [
          [20, -20],
          [22, 70],
          [30, 162],
        ],
        turn: -4,
        side: 1,
      },
      {
        pts: [
          [-20, -20],
          [-22, 70],
          [-30, 162],
        ],
        turn: 4,
        side: -1,
      },
    ],
    tilt: 5,
    sway: 9,
    lean: 2.5,
    hip: -2,
  },
  /** 一腳站直、一腳往外放鬆，一手叉腰 */
  stand: {
    hold: {
      pts: [
        [-30, -121],
        [-66, -86],
        [-98, -134],
      ],
      turn: 152,
    },
    free: {
      pts: [
        [30, -121],
        [74, -84],
        [39, -58],
      ],
      turn: 62,
      hand: 'rest',
    },
    legs: [
      {
        pts: [
          [20, -20],
          [32, 66],
          [38, 162],
        ],
        turn: -8,
        side: 1,
      },
      {
        pts: [
          [-19, -20],
          [-19, 70],
          [-23, 162],
        ],
        turn: 3,
        side: -1,
      },
    ],
    tilt: -3,
    sway: 13,
    lean: 3.5,
    hip: -5,
  },
  /** 飄起來、兩腳交叉 */
  float: {
    hold: {
      pts: [
        [-30, -121],
        [-66, -86],
        [-98, -134],
      ],
      turn: 152,
    },
    free: {
      pts: [
        [30, -121],
        [56, -68],
        [17, -76],
      ],
      turn: 98,
      hand: 'rest',
    },
    chest: true,
    legs: [
      {
        pts: [
          [14, -20],
          [34, 58],
          [22, 124],
        ],
        turn: 16,
        side: 1,
      },
      {
        pts: [
          [-10, -20],
          [-9, 68],
          [-21, 154],
        ],
        turn: 14,
        side: -1,
      },
    ],
    tilt: 6,
    sway: 11,
    lean: -2.5,
    hip: 3,
  },
} as const satisfies Record<string, Pose>;
export type PoseId = keyof typeof POSES;

/** 腳底的位置；`heroine` 再把整個人放大到腳底 y＝300 */
export const SOLE = 209;
/** 手掌比 `palm` 畫的大幾倍 */
export const HAND = 1.28;
/*
 * 手腳的粗細（離中線多遠）：手臂往手腕收；腿的外側有大腿和小腿肚的弧度，內側比較直，
 * 膝蓋收一點。t＝0.5 是手肘、膝蓋。
 */
const ARM = widths([12.4, 12.2, 11, 10, 10, 9, 7.4]);
const LEG_OUT = widths([23, 23.6, 21.6, 18, 18.6, 20.6, 17.6, 13.2, 12.2]);
const LEG_IN = widths([20.5, 20.4, 18, 15.6, 15.4, 16.6, 15, 12.4, 11.8]);
/** 手腳的一段（from～to），比皮膚粗 more */
export function part(
  l: LimbPose,
  kind: 'arm' | 'leg',
  from = 0,
  to = 1,
  more: number | ((t: number) => number) = 0,
): { d: string; dark: string; at: (t: number) => { p: Pt; w: number; turn: number } } {
  const all = jointed(l.pts);
  const last = all.length - 1;
  const cut = all.slice(Math.round(from * last), Math.round(to * last) + 1);
  const outer = (l.side ?? 1) > 0;
  const [right, left] = kind === 'arm' ? [ARM, ARM] : outer ? [LEG_OUT, LEG_IN] : [LEG_IN, LEG_OUT];
  const add = typeof more === 'number' ? () => more : more;
  const pts = cut.filter((_, i) => i % 3 === 0 || i === cut.length - 1);
  const u = (t: number): number => add((t - from) / (to - from));
  return {
    d: limbShape(
      pts,
      (t) => right(t) + u(t),
      (t) => -left(t) - u(t),
    ),
    dark: strip(
      pts,
      (t) => -left(t) * 0.42,
      (t) => -left(t) * 1.2 - u(t),
    ),
    at: (t) => {
      const k = all[Math.round(t * last)]!;
      const [r, f] = [right(t), left(t)];
      const c = (r - f) / 2;
      return {
        p: [k.p[0] + k.n[0] * c, k.p[1] + k.n[1] * c],
        w: (r + f) / 2,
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
  return cel(p.d, t, [path(p.dark, { fill: t.shade, opacity: 0.6 })], 2);
};

/** 露出皮膚的膝蓋：兩條淡淡的弧線 */
export const knee = (l: LimbPose): Shape => {
  const { p, w, turn } = part(l, 'leg').at(0.5);
  return group(
    [
      path(`M${-w * 0.5} -5Q0 -11 ${w * 0.5} -5Q${w * 0.55} 5 0 6Q${-w * 0.55} 5 ${-w * 0.5} -5Z`, {
        fill: SKIN_SHADE,
        opacity: 0.32,
      }),
      stroke(`M${-w * 0.42} 4Q0 10 ${w * 0.36} 4`, SKIN_INK, 1.4, 0.55),
    ],
    { x: p[0], y: p[1], rotate: turn },
  );
};

/** 手掌：手腕在 (0, 0)、手指往下。每根手指是一條圓頭的線，先描邊再上色 */
export function palm(kind: 'open' | 'rest' | 'grip', t: Tone): Shape[] {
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
  /* 張開：四根短胖的手指、大拇指往旁邊；放鬆：手指併在一起、大拇指靠在前面 */
  const open = kind === 'open';
  const d = open
    ? 'M-6.4 -3C-9.4 2 -10.6 7 -10.2 12C-12.4 16.6 -13 20.6 -10.8 21.6C-8.6 22.5 -7.2 19.6 -5.7 16C-6.6 21.6 -6 25.6 -3.7 25.9C-1.4 26.1 -0.9 21.6 -0.7 17C-0.4 22 0.4 26.6 2.7 26.2C4.9 25.8 4.6 21 4.1 16.2C5.4 20.2 7 23.2 9 22.1C11 20.9 9.7 16.6 8.8 12C11.8 11.6 15 10 16 7.4C16.8 5.2 14.6 3.8 12.2 4.8C9.8 5.6 8 2 6.4 -3Z'
    : 'M-6.2 -3C-8.6 3 -10.8 8 -10.6 13C-10.4 17.4 -7.4 19.6 -5.2 17.6C-4.8 22.4 -3.4 27.4 -0.2 27.6C4 27.6 8 22 9.4 16C10.6 10.4 9.4 3 6.4 -3Z';
  const folds = open
    ? 'M-5.7 16L-5.1 13.4M-0.7 17L-0.6 14M4.1 16.2L3.8 13.6'
    : 'M-5.2 17.6C-5.2 14.4 -4.2 12 -2.6 10.2M0.6 26C1.4 23 1.6 20.4 1.6 18M5 22.4C5.8 20 6 18 5.8 16';
  return [
    ...cel(
      d,
      t,
      [
        path('M-14 -6H14V1.5C6 5 -6 5 -14 1.5Z', { fill: t.shade, opacity: 0.55 }),
        ...(open ? [] : [path('M6 -4C8 6 7 16 1 30H14V-4Z', { fill: t.shade, opacity: 0.5 })]),
      ],
      1.7,
    ),
    stroke(folds, t.ink, 1.2, 0.7),
  ];
}
export const handAt = (
  l: LimbPose,
  kind: Parameters<typeof palm>[0],
  t: Tone,
  mirror = false,
): Shape =>
  group(palm(kind, t), { x: l.pts[2][0], y: l.pts[2][1], rotate: l.turn, scale: HAND, mirror });
