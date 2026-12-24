/**
 * 魔法少女的頭：臉、眼睛、髮飾；頭髮在 hair.ts。
 * 臉用頭自己的座標畫（臉的中心 (0, 0)、臉寬約 184、下巴 y＝108），再縮成 0.54 倍放到 (0, -216)。
 */
import { type CharmId, charm } from '../charms';
import type { Shape } from '../index';
import { circle, linear, mix, path } from '../kit';
import {
  bangs,
  HAIRS,
  type HairId,
  hairTone,
  nape,
  onHead,
  rearHair as rearShapes,
  tails,
} from './hair';
import {
  both,
  GOLD,
  group,
  ribbon,
  SKIN,
  SKIN_INK,
  SKIN_SHADE,
  streamer,
  stroke,
  type Tone,
  tone,
  WHITE,
} from './kit';

export { HAIRS, type HairId };
export const MOODS = ['smile', 'cheer', 'wink', 'brave', 'cool', 'calm'] as const;
export type Mood = (typeof MOODS)[number];

export interface HeadLook {
  hair: HairId;
  hairColor: string;
  main: string;
  sub: string;
  charm: CharmId;
}
export interface HeadShapes {
  /** 垂在背後的（雙馬尾、長髮…） */
  tails: Shape[];
  /** 後腦杓：臉的旁邊不透光 */
  nape: Shape[];
  face: Shape[];
  bangs: Shape[];
  /** 綁頭髮的蝴蝶結、象徵的髮飾 */
  ties: Shape[];
  pin: Shape[];
}

/* ---------- 臉 ---------- */

/** 圓圓的臉頰、小小的下巴 */
const FACE =
  'M-94 -34C-98 14 -97 43 -80 67C-63 89 -27 105 0 109C27 105 63 89 80 67C97 43 98 14 94 -34C92 -118 -92 -118 -94 -34Z';

function eye(s: 1 | -1, mood: Mood, iris: string): Shape[] {
  const at = { x: s * 48, y: 27 };
  const ink = mix(iris, '#3a1a34', 0.7);
  const closed = mood === 'wink' && s === 1;
  const lid = mood === 'cool' ? 9 : mood === 'calm' ? 4 : 0;
  /* 形狀畫的是右邊的，左邊相反；高光兩眼同一邊，所以分開放 */
  if (closed)
    return [
      group(
        [
          path('M-26 2C-14 18 14 20 29 0C33 -3 38 -4 41 -3C30 24 -10 32 -27 8Z', {
            fill: ink,
            stroke: ink,
            width: 2,
            join: 'round',
          }),
          stroke('M27 8L38 12M20 14L28 21', ink, 3),
        ],
        at,
      ),
    ];
  const white =
    'M-26 4C-25 -17 -9 -27 5 -27C20 -27 29 -13 29 4C28 20 17 28 2 28C-13 28 -24 19 -26 4Z';
  const ball =
    'M-19 1C-19 -19 -10 -30 2 -30C14 -30 23 -19 23 1C23 19 14 28 2 28C-10 28 -19 19 -19 1Z';
  const dx = s * 2;
  return [
    group(
      [
        path(white, { fill: WHITE }),
        group(
          [
            path(ball, {
              fill: linear(
                0,
                -30,
                0,
                30,
                [0, mix(iris, '#1c0f36', 0.68)],
                [0.42, mix(iris, '#2a1440', 0.2)],
                [1, mix(iris, '#ffffff', 0.48)],
              ),
              stroke: mix(iris, '#1c0f36', 0.6),
              width: 2.4,
            }),
            path('M-6 0C-6 -11 10 -11 10 0C10 11 -6 11 -6 0Z', { fill: mix(iris, '#170a2c', 0.8) }),
            path('M-15 12C-6 21 10 21 19 12C17 24 10 28 2 28C-6 28 -13 24 -15 12Z', {
              fill: mix(iris, '#ffffff', 0.72),
              opacity: 0.85,
            }),
            /* 上眼皮的影子 */
            path(`M-30 -34H36V${-14 + lid}C22 ${-24 + lid} -10 ${-24 + lid} -30 ${-6 + lid}Z`, {
              fill: mix(iris, '#2a1440', 0.6),
              opacity: 0.5,
            }),
          ],
          { clip: white },
        ),
        path(
          `M-29 ${5 + lid}C-27 ${-18 + lid} -10 ${-30 + lid} 7 ${-30 + lid}C21 ${-30 + lid} 30 ${-20 + lid} 33 ${-8 + lid}L40 ${-9 + lid}C38 -2 34 3 29 7C27 ${-8 + lid} 18 ${-21.5 + lid} 5 ${-22 + lid}C-10 ${-22 + lid} -21 ${-10 + lid} -29 ${5 + lid}Z`,
          { fill: ink, stroke: ink, width: 1, join: 'round' },
        ),
        stroke('M-8 29.5C4 32 17 28 24 17', ink, 1.8, 0.5),
        stroke(
          `M-14 ${-39 + lid * 0.5}C-2 ${-47 + lid * 0.5} 16 ${-46 + lid * 0.5} 27 ${-35 + lid * 0.5}`,
          SKIN_INK,
          1.8,
          0.55,
        ),
      ],
      { ...at, mirror: s < 0 },
    ),
    group(
      [
        path('M-14 -10C-14 -20 0 -22 1 -12C2 -3 -13 0 -14 -10Z', { fill: '#ffffff' }),
        circle(9, 12, 3.6, { fill: '#ffffff' }),
        circle(-6, 18, 2, { fill: '#ffffff', opacity: 0.9 }),
      ],
      { x: at.x + dx, y: at.y + lid * 0.8 },
    ),
  ];
}
const BROW: Record<Mood, string> = {
  smile: 'M22 -44C34 -56 56 -57 70 -47C56 -51 36 -50 22 -44Z',
  cheer: 'M22 -52C36 -66 58 -66 72 -53C57 -59 37 -59 22 -52Z',
  wink: 'M22 -48C36 -60 57 -60 71 -49C56 -54 37 -54 22 -48Z',
  brave: 'M17 -31C34 -47 56 -57 75 -56C57 -51 36 -42 19 -26Z',
  cool: 'M20 -37C34 -47 56 -51 73 -47C56 -46 36 -41 21 -32Z',
  calm: 'M22 -42C34 -51 55 -52 71 -43C56 -47 36 -47 23 -37Z',
};
function mouth(mood: Mood): Shape[] {
  const red = '#c4525f';
  const open = (d: string, tongue: string): Shape[] => [
    path(d, { fill: '#8c3046' }),
    group([path(tongue, { fill: '#f08f94' })], { clip: d }),
    path(d, { stroke: '#7a2a3e', width: 2.6, join: 'round' }),
  ];
  switch (mood) {
    case 'cheer':
      return open(
        'M-17 71C-8 75 8 75 17 71C18 88 8 96 0 96C-8 96 -18 88 -17 71Z',
        'M-14 92C-8 82 8 82 14 92V104H-14Z',
      );
    case 'wink':
      return open(
        'M-14 73C-6 77 8 76 16 70C17 84 9 92 1 92C-7 92 -14 85 -14 73Z',
        'M-10 90C-4 81 8 81 13 88V100H-10Z',
      );
    case 'brave':
      return open(
        'M-11 77C-3 74 8 73 15 74C15 82 8 86 2 86C-4 86 -10 83 -11 77Z',
        'M-8 88C-2 81 8 81 12 86V96H-8Z',
      );
    case 'cool':
      return [stroke('M-9 80C-3 81 5 80 12 76', red, 3.4)];
    case 'calm':
      return [stroke('M-9 77C-4 83 5 83 10 77', red, 3.4)];
    default:
      return [stroke('M-14 75C-8 85 8 85 14 75', red, 3.6), stroke('M-5 89H5', SKIN_SHADE, 3)];
  }
}
function face(iris: string, brow: string, mood: Mood, shadow: Tone): Shape[] {
  return [
    path(FACE, { fill: SKIN }),
    group(
      [
        /* 瀏海落在臉上的影子、下巴的影子 */
        path('M-100 -130H100V-16C70 -34 40 -24 14 -34C-20 -20 -60 -36 -100 -12Z', {
          fill: mix(SKIN_SHADE, shadow.base, 0.12),
          opacity: 0.75,
        }),
        path('M-100 -20C-88 20 -84 50 -62 72L-100 90ZM100 -20C88 20 84 50 62 72L100 90Z', {
          fill: SKIN_SHADE,
          opacity: 0.45,
        }),
        circle(-64, 62, 20, { fill: '#ff9a9a', opacity: 0.36 }),
        circle(64, 62, 20, { fill: '#ff9a9a', opacity: 0.36 }),
      ],
      { clip: FACE },
    ),
    stroke('M-70 60L-73 66M-62 60L-65 66M65 60L62 66M73 60L70 66', '#f07f86', 2, 0.7),
    path(FACE, { stroke: mix(SKIN_INK, SKIN_SHADE, 0.25), width: 2.5, join: 'round' }),
    stroke('M-1 60L1 63', SKIN_INK, 2.6, 0.7),
    ...mouth(mood),
    ...eye(-1, mood, iris),
    ...eye(1, mood, iris),
    ...both([path(BROW[mood], { fill: brow, stroke: brow, width: 2, join: 'round' })]),
  ];
}

/* ---------- 髮飾 ---------- */

function ties(h: HairId, sub: Tone, jewel: Tone): Shape[] {
  const at = (x: number, y: number, scale: number, rotate: number, long: boolean): Shape =>
    group(
      [
        ...(long
          ? [
              ...streamer(
                [
                  [0, 4],
                  [-14, 34],
                  [-8, 62],
                  [-24, 92],
                ],
                7,
                13,
                sub,
                true,
              ),
              ...streamer(
                [
                  [2, 4],
                  [16, 30],
                  [14, 56],
                  [34, 80],
                ],
                7,
                13,
                sub,
              ),
            ]
          : []),
        ...ribbon(sub, jewel),
      ],
      { x, y, scale, rotate },
    );
  switch (h) {
    case 'twin':
      return [at(-63, -262, 0.52, -26, true), at(64, -262, 0.52, 26, true)];
    case 'curl':
      return [at(-62, -258, 0.46, -28, false), at(62, -258, 0.46, 28, false)];
    case 'pony':
      return [at(30, -290, 0.62, 16, true)];
    case 'bob':
      return [at(52, -266, 0.4, 34, false)];
    default:
      return [at(48, -272, 0.46, 30, true)];
  }
}

const toneOf = (l: HeadLook) => hairTone(l.hairColor, l.main);
/** 從後面看的頭髮；aside＝長髮撥到前面，露出背 */
export const rearHair = (l: HeadLook, aside = false): Shape[] =>
  rearShapes(l.hair, toneOf(l), aside);
export function headShapes(l: HeadLook, mood: Mood = 'smile'): HeadShapes {
  const hair = toneOf(l);
  const jewel = tone(GOLD);
  return {
    tails: tails(l.hair, hair),
    nape: nape(l.hair, hair),
    face: [onHead(face(l.main, mix(hair.ink, hair.base, 0.3), mood, hair))],
    bangs: [onHead(bangs(l.hair, hair))],
    ties: ties(l.hair, tone(l.sub), jewel),
    pin: [
      charm(l.charm, -44, -270, 27, { fill: GOLD, stroke: jewel.ink, width: 8 }, -16),
      charm(l.charm, -44, -270, 17, { fill: l.main, stroke: WHITE, width: 9 }, -16),
    ],
  };
}
