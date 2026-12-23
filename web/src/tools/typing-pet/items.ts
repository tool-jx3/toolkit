/** 桌上的小擺設：中心 (0, 0)、大約 100 × 100，底部在 y＝50（會再縮放） */
import {
  blossom,
  cel,
  dark,
  ell,
  fill,
  group,
  light,
  line,
  type Pen,
  pair,
  starPath,
  tube,
  WHITE,
} from '@/core/chibi/brush';
import { prop } from '@/core/chibi/props';
import type { Shape } from '@/core/vector';
import type { ItemId } from './parts';

export const ITEM_COLOR: Record<ItemId, string> = {
  mug: '#ff9fb4',
  boba: '#e7c49a',
  can: '#e2475a',
  potion: '#9b7bff',
  plant: '#6fbf73',
  cactus: '#63b37b',
  flower: '#ff9ec4',
  lamp: '#5b8def',
  candle: '#fff4dc',
  books: '#4f7cc9',
  clock: '#ff8a5c',
  mic: '#5b6178',
  radio: '#d9905a',
  mouse: '#ffffff',
  dice: '#9b7bff',
  figure: '#8b93a8',
  skull: '#fbf7ec',
  duck: '#ffd94a',
  cake: '#ffb3c6',
  riceball: '#ffffff',
  chips: '#ffb52e',
  pizza: '#ffcb52',
  tissue: '#9fd8ef',
  notes: '#fff0a0',
  pen: '#ff7f8f',
  trophy: '#ffd04a',
  screen: '#2f3446',
  sleepcat: '#f3a65a',
};
const steam = (k: Pen, y: number): Shape =>
  line(k, `M-14 ${y}c-9 -10 7 -16 -1 -28M12 ${y}c-9 -10 7 -16 -1 -28`, 0.8);
export function item(k0: Pen, id: ItemId, color: string): Shape[] {
  const k = { ...k0, o: Math.min(k0.o, 14) * 0.72 };
  const deep = dark(color, 0.2);
  const pale = light(color, 0.5);
  switch (id) {
    case 'mug':
      return [
        ...cel(k, 'M28 -10C62 -14 62 34 28 34L28 20C42 20 42 2 28 4Z', color),
        ...cel(k, 'M-36 -22H32V32Q32 50 14 50H-18Q-36 50 -36 32Z', color, [
          fill('M-50 -26H50V-10H-50Z', '#7a4a34'),
          fill(starPath(12, 5, 0.52, -2, 18), WHITE),
        ]),
        steam(k, -30),
      ];
    case 'boba':
      return [
        ...tube(k, 'M6 -28L20 -74', '#ff7f9a', 9),
        ...cel(k, 'M-32 -30H32L24 50H-24Z', color, [
          ...[
            [-14, 40],
            [2, 42],
            [16, 38],
            [-6, 28],
            [10, 26],
            [-18, 26],
          ].map(([x, y]) => fill(ell(x!, y!, 6), '#4a2c2a')),
          fill('M-40 -34H40V-20H-40Z', '#fff8ec'),
        ]),
        ...cel(k, 'M-38 -30C-34 -50 34 -50 38 -30Z', '#dff3ff'),
      ];
    case 'can':
      return [
        ...cel(k, 'M-26 -44H26L32 -34V40L26 50H-26L-32 40V-34Z', color, [
          fill('M-40 -8C-10 -24 10 16 40 -2V16C10 32 -10 -6 -40 10Z', WHITE),
        ]),
        ...cel(k, ell(0, -44, 26, 7), '#dfe3ea'),
      ];
    case 'potion':
      return [
        ...cel(k, 'M-14 -34V-12C-46 2 -46 50 -20 50H20C46 50 46 2 14 -12V-34Z', '#eaf6ff', [
          fill('M-60 10Q-20 0 0 10Q24 20 60 8V60H-60Z', color),
          fill(ell(-12, 30, 5), pale),
          fill(ell(12, 24, 7), pale),
        ]),
        ...cel(k, 'M-16 -50H16V-32H-16Z', '#b07a4a'),
      ];
    case 'plant':
      return [
        ...cel(k, 'M0 6C-50 0 -58 -40 -46 -56C-20 -54 0 -30 0 6Z', color),
        ...cel(k, 'M0 6C50 0 58 -40 46 -56C20 -54 0 -30 0 6Z', color),
        ...cel(k, 'M0 8C-22 -20 -18 -62 0 -78C18 -62 22 -20 0 8Z', pale),
        ...cel(k, 'M-34 2H34L26 50H-26Z', '#d98a5b', [fill('M-50 0H50V14H-50Z', '#c27244')]),
      ];
    case 'cactus':
      return [
        ...tube(k, 'M-14 -4H-36V-30M14 -14H36V-40', color, 15),
        ...cel(k, 'M-20 14V-46C-20 -76 20 -76 20 -46V14Z', color, [
          line(k, 'M-6 -60V10M8 -60V10', 0.5, deep),
        ]),
        group(blossom(k, '#ff9ec4', '#ffd84d'), { y: -66, scale: 0.32 }),
        ...cel(k, 'M-32 10H32L26 50H-26Z', '#fff3e0', [
          line(k, 'M-40 28L-24 20L-8 32L8 20L24 32L40 22', 0.8, '#5fb0b8'),
        ]),
      ];
    case 'flower':
      return [
        ...tube(k, 'M0 0V-20', '#5fae47', 7),
        group(blossom(k, color, '#ffd84d'), { y: -40, scale: 0.8 }),
        ...cel(
          k,
          'M-18 -4H18C14 12 34 22 30 40Q24 50 0 50Q-24 50 -30 40C-34 22 -14 12 -18 -4Z',
          '#bfe0f5',
        ),
      ];
    case 'lamp':
      return [
        { type: 'path', d: 'M-8 -60L-96 52H44Z', fill: '#fff3a8', opacity: 0.55 },
        ...tube(k, 'M44 44L58 -20L10 -64', deep, 8),
        ...cel(k, 'M12 42H74Q80 50 74 52H12Q6 50 12 42Z', color),
        ...cel(k, 'M20 -78L-4 -90L-52 -46C-30 -20 0 -20 16 -34Z', color),
      ];
    case 'candle':
      return [
        ...cel(k, ell(0, 46, 44, 9), '#e0b04a'),
        ...cel(k, 'M-19 -20H19V44H-19Z', color, [
          fill(
            'M-24 -26H24V-10C16 -14 14 6 8 6C2 6 4 -8 -4 -8C-10 -8 -8 16 -14 14C-18 12 -14 -8 -24 -10Z',
            WHITE,
          ),
        ]),
        line(k, 'M0 -20V-32', 0.8),
        ...cel(k, 'M0 -30C-20 -40 -8 -62 2 -78C18 -56 18 -38 0 -30Z', '#ff9a3c', [
          fill(ell(0, -38, 6, 11), '#ffe680'),
        ]),
      ];
    case 'books':
      return [
        ...cel(k, 'M-54 28H46V50H-54Z', color, [fill('M34 32H60V46H34Z', '#fff7e4')]),
        ...cel(k, 'M-44 6H56V28H-44Z', '#e2606a', [fill('M44 10H70V24H44Z', '#fff7e4')]),
        ...cel(k, 'M-50 -16H40V6H-50Z', '#58b08c', [fill('M28 -12H54V2H28Z', '#fff7e4')]),
        group(cel(k, 'M-44 -20H44V0H-44Z', '#ffd36b', [fill('M32 -16H58V-4H32Z', '#fff7e4')]), {
          x: 2,
          y: -18,
          rotate: -7,
        }),
      ];
    case 'clock':
      return [
        ...pair(cel(k, ell(26, -38, 17, 13), color)),
        line(k, 'M-26 38L-36 50M26 38L36 50', 1.3),
        ...cel(k, ell(0, 4, 44), color),
        ...cel(k, ell(0, 4, 31), WHITE),
        line(k, 'M0 -14V4L14 12', 0.9),
      ];
    case 'mic':
      return [
        ...cel(k, ell(0, 46, 32, 7), '#3b3f50'),
        ...tube(k, 'M0 42V8', '#8c93a6', 7),
        ...tube(k, 'M-32 -34V-22C-32 14 32 14 32 -22V-34', '#8c93a6', 5),
        ...cel(k, 'M-22 -56C-22 -86 22 -86 22 -56V-22C22 6 -22 6 -22 -22Z', color, [
          line(k, 'M-30 -62H30M-30 -48H30M-30 -34H30', 0.5, pale),
        ]),
      ];
    case 'radio':
      return [
        ...tube(k, 'M30 -30L56 -80', '#c9d0da', 4),
        ...cel(k, 'M-52 -30H52V50H-52Z', color, [
          fill(ell(-22, 12, 22), dark(color, 0.4)),
          fill(ell(-22, 12, 11), pale),
          fill('M10 -14H42V8H10Z', '#fff3d0'),
          line(k, 'M28 -14V8', 0.5, '#e2475a'),
        ]),
        ...cel({ ...k, o: k.o * 0.7 }, ell(26, 28, 9), '#fff3d0'),
      ];
    case 'mouse':
      return [
        line(k, 'M0 -12C-4 -36 30 -34 22 -60', 0.9),
        ...cel(k, 'M-34 24C-34 -26 34 -26 34 24C34 58 -34 58 -34 24Z', color, [
          line(k, 'M0 -20V14M-40 14H40', 0.6),
          fill(ell(0, 0, 5, 10), k.c.accent),
        ]),
      ];
    case 'dice':
      return [
        group(prop(k0, 'd6', WHITE), { x: 34, y: 28, scale: 0.46, rotate: 12 }),
        group(prop(k0, 'd20', color), { x: -14, y: 8, scale: 0.84, rotate: -6 }),
      ];
    case 'figure':
      return [
        ...cel(k, ell(0, 44, 34, 9), '#33343f'),
        ...cel(k, 'M30 40L38 -66L46 40Z', '#e6ebf2'),
        ...cel(k, 'M-24 42C-30 0 -22 -18 0 -18C22 -18 30 0 24 42Z', color, [
          fill('M-6 -20H40V50H4Z', deep),
        ]),
        ...cel(k, 'M-20 -22C-26 -66 26 -66 20 -22C10 -12 -10 -12 -20 -22Z', pale, [
          fill('M-14 -36H14V-28H-14Z', k.c.line),
        ]),
        ...cel(k, 'M-4 -54C-14 -74 10 -88 26 -76C14 -72 12 -62 8 -54Z', '#e2475a'),
      ];
    case 'skull':
      return [
        ...cel(k, 'M-28 30C-62 16 -54 -48 0 -48C54 -48 62 16 28 30V50H-28Z', color),
        fill(ell(-20, -4, 13, 14), k.c.line),
        fill(ell(20, -4, 13, 14), k.c.line),
        fill('M-6 20L0 8L6 20Z', k.c.line),
        line(k, 'M-9 36V48M9 36V48', 0.7),
      ];
    case 'duck':
      return [
        ...cel(k, 'M-44 8C-60 50 -20 50 6 50C44 50 56 28 50 2C34 14 14 12 6 0Z', color, [
          line(k, 'M8 26q14 10 26 -4', 0.8, deep),
        ]),
        ...cel(k, ell(-14, -18, 32, 30), color),
        ...cel(k, 'M-40 -14C-64 -20 -66 0 -42 2C-34 0 -34 -10 -40 -14Z', '#ff8a3c'),
        fill(ell(-20, -24, 5, 7), k.c.line),
      ];
    case 'cake':
      return [
        ...cel(k, ell(0, 46, 54, 8), '#e9edf5'),
        ...cel(k, 'M-44 -4L40 -22V44H-44Z', '#ffe7b8', [
          fill('M-60 20L60 4V18L-60 34Z', color),
          fill('M-60 -20H60V-4L-60 6Z', '#fffaf4'),
        ]),
        ...cel(k, 'M-14 -22C-32 -46 18 -56 14 -26C8 -12 -6 -12 -14 -22Z', '#f0475b'),
      ];
    case 'riceball':
      return [
        ...cel(k, 'M-14 -40Q0 -56 14 -40L48 28Q54 50 32 50H-32Q-54 50 -48 28Z', color, [
          fill('M-20 14H20V60H-20Z', '#2e3a3a'),
        ]),
        fill(ell(-14, -4, 4, 5), k.c.line),
        fill(ell(14, -4, 4, 5), k.c.line),
      ];
    case 'chips':
      return [
        ...cel(k, 'M-38 -52L-26 -46L-12 -54L0 -46L12 -54L26 -46L38 -52L34 50H-34Z', color, [
          fill(ell(0, 6, 25, 22), '#fff3d0'),
          fill(starPath(15, 5, 0.52, 0, 8), '#e2475a'),
        ]),
        ...cel(k, ell(46, 42, 17, 9), '#ffd982'),
      ];
    case 'pizza':
      return [
        ...cel(k, ell(0, 40, 56, 12), '#e9edf5'),
        ...cel(k, 'M-44 -18Q0 -44 44 -18L4 42Z', color, [
          fill('M-60 -40H60V-20Q0 -44 -60 -12Z', '#c98242'),
          fill(ell(-14, -6, 9), '#e2475a'),
          fill(ell(16, -8, 9), '#e2475a'),
          fill(ell(2, 14, 8), '#e2475a'),
        ]),
      ];
    case 'tissue':
      return [
        ...cel(
          k,
          'M-22 -4C-40 -40 -14 -34 -10 -56C4 -40 24 -60 26 -34C32 -26 18 -12 22 -4Z',
          WHITE,
        ),
        ...cel(k, 'M-52 -4H52V50H-52Z', color, [
          fill(ell(-24, 24, 9), WHITE),
          fill(ell(4, 34, 9), WHITE),
          fill(ell(30, 18, 9), WHITE),
        ]),
        ...cel(k, ell(0, -4, 30, 6), deep),
      ];
    case 'notes':
      return [
        group(cel(k, 'M-34 -34H34V34H-34Z', '#a9dcff'), { x: 12, y: 8, rotate: 12 }),
        group(
          cel(k, 'M-36 -36H36V20L20 36H-36Z', color, [
            line(k, 'M-24 -18H22M-24 -2H22M-24 14H8', 0.6, dark(color, 0.35)),
          ]),
          { x: -8, y: 4, rotate: -5 },
        ),
      ];
    case 'pen':
      return [
        ...tube(k, 'M-14 10L-28 -52', '#ffd36b', 9),
        ...tube(k, 'M2 10V-62', '#6fb7f2', 9),
        ...tube(k, 'M14 10L32 -46', '#7fcf9a', 9),
        ...cel(k, 'M-32 -8H32L28 50H-28Z', color, [fill('M-40 12H40V24H-40Z', WHITE)]),
      ];
    case 'trophy':
      return [
        line(k, 'M-30 -44C-64 -44 -56 0 -22 -2M30 -44C64 -44 56 0 22 -2', 1.5, deep),
        ...cel(k, 'M-34 -54H34C34 -10 20 10 0 12C-20 10 -34 -10 -34 -54Z', color, [
          fill(starPath(15, 5, 0.52, 0, -26), WHITE),
        ]),
        ...cel(k, 'M-8 10H8L12 32H-12Z', color),
        ...cel(k, 'M-28 30H28V50H-28Z', '#7a4a34'),
      ];
    case 'screen':
      return [
        ...cel(k, 'M-10 26H10L14 44H-14Z', '#8c93a6'),
        ...cel(k, 'M-32 42H32V50H-32Z', '#8c93a6'),
        ...cel(k, 'M-64 -54H64V30H-64Z', color, [
          line(k, 'M-46 -34H-8M-34 -18H20M-34 -2H6M-46 14H-16', 0.8, '#7fe0a8'),
          line(k, 'M8 -34H40', 0.8, '#ff9fb4'),
        ]),
      ];
    case 'sleepcat':
      return [
        ...cel(k, 'M-52 26C-54 -20 50 -30 56 18C62 56 -50 58 -52 26Z', color, [
          line(k, 'M10 -16L6 4M26 -12L22 6', 1, deep),
        ]),
        ...cel(k, 'M-60 18L-54 -8L-38 6H-24L-10 -10L-4 20C-6 50 -58 48 -60 18Z', color),
        line(k, 'M-46 24q6 5 12 0M-24 24q6 5 12 0', 0.7),
      ];
  }
}
