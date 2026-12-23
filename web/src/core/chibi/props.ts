/** 旁邊的小東西（中心 (0, 0)、大約 100 × 100，會再縮放） */
import type { Shape } from '@/core/vector';
import { d20 } from './body';
import {
  blossom,
  cel,
  dark,
  ell,
  fill,
  group,
  heartPath,
  light,
  line,
  type Pen,
  starPath,
  WHITE,
} from './brush';
import type { PropId } from './parts';

/** 每一種預設的顏色 */
export const PROP_COLOR: Record<PropId, string> = {
  sweat: '#a9dcff',
  drops: '#a9dcff',
  anger: '#f0475b',
  heart: '#ff5f86',
  broken: '#ff5f86',
  question: '#58a6ff',
  bang: '#f0475b',
  both: '#ff9a3c',
  dots: '#ffffff',
  zzz: '#8fb4ff',
  note: '#ff8fb3',
  sparkle: '#ffd84d',
  star: '#ffd84d',
  bulb: '#ffe066',
  puff: '#ffffff',
  flower: '#ff9ec4',
  fire: '#ff7a3c',
  bolt: '#ffd84d',
  swirl: '#8f7bd6',
  skull: '#ffffff',
  d20: '#9b7bff',
  d6: '#ffffff',
  coin: '#ffd84d',
  ghost: '#ffffff',
  hit: '#ffd84d',
  tea: '#ffffff',
};
const burst = (n: number, r: number, inner: number): string => starPath(r, n, inner);
/** 粗的字：先描外框再填色 */
const glyph = (k: Pen, d: string, color: string, w = 20): Shape[] => [
  { type: 'path', d, stroke: k.c.line, width: w + k.o * 2, cap: 'round', join: 'round' },
  { type: 'path', d, stroke: color, width: w, cap: 'round', join: 'round' },
];
export function prop(k0: Pen, kind: PropId, color: string): Shape[] {
  const k = { ...k0, o: Math.min(k0.o, 14) * 0.72 };
  const deep = dark(color, 0.25);
  switch (kind) {
    case 'sweat':
      return cel(k, 'M0 -50C26 -14 38 6 34 24C28 52 -28 52 -34 24C-38 6 -26 -14 0 -50Z', color, [
        fill(ell(-14, 20, 7, 13), WHITE),
      ]);
    case 'drops':
      return [
        group(cel(k, 'M0 -34C16 -8 24 4 20 18C14 36 -14 36 -20 18C-24 4 -16 -8 0 -34Z', color), {
          x: -30,
          y: 16,
          rotate: -34,
        }),
        group(cel(k, 'M0 -38C18 -10 28 4 24 20C16 40 -16 40 -24 20C-28 4 -18 -10 0 -38Z', color), {
          x: 6,
          y: -14,
          rotate: -4,
        }),
        group(cel(k, 'M0 -30C14 -8 20 4 18 16C12 32 -12 32 -18 16C-20 4 -14 -8 0 -30Z', color), {
          x: 40,
          y: 18,
          rotate: 30,
        }),
      ];
    case 'anger':
      return glyph(
        k,
        'M-46 -16C-20 -16 -16 -20 -16 -46M16 -46C16 -20 20 -16 46 -16M46 16C20 16 16 20 16 46M-16 46C-16 20 -20 16 -46 16',
        color,
        11,
      );
    case 'heart':
      return cel(k, heartPath(46, 0, 2), color, [fill(ell(-22, -18, 11, 8), light(color, 0.7))]);
    case 'broken':
      return cel(k, heartPath(46, 0, 2), color, [line(k, 'M4 -34L-10 -12L10 4L-6 22L2 48', 1.1)]);
    case 'question':
      return [
        ...glyph(k, 'M-22 -24C-20 -48 24 -48 24 -20C24 0 0 0 0 20', color, 15),
        ...cel(k, ell(0, 46, 10), color),
      ];
    case 'bang':
      return [...cel(k, 'M-15 -48H15L8 18H-8Z', color), ...cel(k, ell(0, 42, 11), color)];
    case 'both':
      return [
        group([...cel(k, 'M-13 -44H13L7 16H-7Z', color), ...cel(k, ell(0, 38, 10), color)], {
          x: -26,
          rotate: -8,
        }),
        group(
          [
            ...glyph(k, 'M-18 -22C-16 -42 20 -42 20 -18C20 0 0 0 0 16', color, 13),
            ...cel(k, ell(0, 40, 9), color),
          ],
          { x: 24, rotate: 8 },
        ),
      ];
    case 'dots':
      return [-34, 0, 34].flatMap((x) => cel(k, ell(x, 0, 11), color));
    case 'zzz':
      return [
        ...glyph(k, 'M-44 20H-16L-44 48H-16', color, 8),
        ...glyph(k, 'M-10 -14H22L-10 20H22', color, 9),
        ...glyph(k, 'M18 -52H50L18 -20H50', color, 9),
      ];
    case 'note':
      return [
        ...glyph(k, 'M-16 30V-36L32 -46V20', color, 9),
        ...cel(k, ell(-28, 32, 17, 13), color),
        ...cel(k, ell(20, 22, 17, 13), color),
      ];
    case 'sparkle':
      return [
        ...cel(
          k,
          'M-8 -50C-2 -14 6 -6 40 0C6 6 -2 14 -8 50C-14 14 -22 6 -50 0C-22 -6 -14 -14 -8 -50Z',
          color,
        ),
        ...cel(
          k,
          'M36 -50C38 -36 42 -32 56 -30C42 -28 38 -24 36 -10C34 -24 30 -28 16 -30C30 -32 34 -36 36 -50Z',
          color,
        ),
      ];
    case 'star':
      return cel(k, starPath(50, 5, 0.52, 0, 4), color, [
        fill(ell(-10, -14, 9, 7), light(color, 0.7)),
      ]);
    case 'bulb':
      return [
        ...cel(k, 'M-14 24C-14 8 -36 -2 -36 -24C-36 -66 36 -66 36 -24C36 -2 14 8 14 24Z', color, [
          fill(ell(-14, -28, 8, 12), WHITE),
        ]),
        ...cel(k, 'M-14 24H14V42Q0 52 -14 42Z', '#cfd5df'),
      ];
    case 'puff':
      return cel(
        k,
        'M-44 18C-62 -4 -36 -28 -18 -20C-10 -48 34 -44 34 -14C58 -14 58 24 32 26C22 44 -8 44 -14 28C-24 36 -38 32 -44 18Z',
        color,
      );
    case 'flower':
      return [group(blossom(k, color, '#ffd84d'), { scale: 0.92 })];
    case 'fire':
      return cel(
        k,
        'M0 50C-40 50 -48 14 -34 -10C-28 2 -22 6 -16 6C-24 -22 -6 -40 10 -54C8 -32 40 -16 40 16C40 38 24 50 0 50Z',
        color,
        [fill('M2 52C-22 52 -22 28 -4 8C0 22 22 24 20 40C18 50 10 52 2 52Z', '#ffe066')],
      );
    case 'bolt':
      return cel(k, 'M12 -54L-34 8H-6L-16 54L36 -12H6Z', color);
    case 'swirl':
      return glyph(
        k,
        'M4 0C10 -10 -8 -14 -14 0C-18 18 14 26 26 4C34 -22 -4 -42 -30 -20C-52 4 -34 42 0 44',
        color,
        8,
      );
    case 'skull':
      return [
        ...cel(k, 'M-26 22C-60 10 -52 -48 0 -48C52 -48 60 10 26 22V44H-26Z', color),
        fill(ell(-19, -8, 12, 13), k.c.line),
        fill(ell(19, -8, 12, 13), k.c.line),
        fill('M-6 16L0 4L6 16Z', k.c.line),
        line(k, 'M-9 30V42M9 30V42', 0.7),
      ];
    case 'd20':
      return [group(d20(k, color), { scale: 0.76 })];
    case 'd6':
      return [
        ...cel(
          k,
          'M-34 -42H34Q44 -42 44 -32V34Q44 44 34 44H-34Q-44 44 -44 34V-32Q-44 -42 -34 -42Z',
          color,
        ),
        ...[
          [-20, -20],
          [20, -20],
          [0, 1],
          [-20, 22],
          [20, 22],
        ].map(([x, y]) => fill(ell(x!, y!, 8), k.c.line)),
      ];
    case 'coin':
      return cel(k, ell(0, 0, 44), color, [
        line(k, ell(0, 0, 30), 0.55, deep),
        line(k, 'M0 -16V16', 1, deep),
      ]);
    case 'ghost':
      return [
        ...cel(
          k,
          'M-34 40C-40 -10 -36 -48 0 -48C36 -48 40 -10 36 40C24 28 16 28 12 42C2 30 -6 30 -12 42C-18 30 -26 30 -34 40Z',
          color,
        ),
        fill(ell(-12, -12, 6, 9), k.c.line),
        fill(ell(12, -12, 6, 9), k.c.line),
        fill(ell(0, 8, 6, 8), k.c.line),
      ];
    case 'hit':
      return cel(k, burst(9, 54, 0.56), color, [fill(burst(9, 30, 0.56), WHITE)]);
    case 'tea':
      return [
        ...cel(k, 'M30 0C56 -4 56 32 26 28L24 18C40 20 40 8 30 10Z', color),
        ...cel(k, 'M-36 -10H34C36 22 24 42 0 42C-26 42 -38 22 -36 -10Z', color, [
          fill('M-60 -14H60V2H-60Z', '#8fbf6a'),
        ]),
        line(k, 'M-14 -24C-22 -34 -6 -40 -14 -52M10 -24C2 -34 18 -40 10 -52', 0.8),
      ];
  }
}
