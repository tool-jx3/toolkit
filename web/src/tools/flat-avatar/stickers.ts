/** 貼圖：放在人物旁邊的小東西，中心 (0, 0)、約 100 × 100 */

import { bar, fill, group, pair, WHITE } from '@/core/flat/draw';
import type { StickerId } from '@/core/flat/parts';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { type EmblemId, emblemShapes } from '@/core/vector/emblems';
import { circle, fitSize, mix, polygon, rect, star, text } from '@/core/vector/kit';

export interface StickerArt {
  kind: StickerId;
  color: string;
  /** 第二個顏色由主色推出來 */
  emblem: EmblemId;
  text: string;
}

export function stickerShapes(s: StickerArt): Shape[] {
  const c = s.color;
  const light = mix(c, '#ffffff', 0.5);
  const dark = mix(c, '#1c1a2e', 0.35);
  switch (s.kind) {
    case 'star':
      return [fill(polygon(star(0, 4, 48, 5, 0.5)), c, 10)];
    case 'heart':
      return [
        fill(
          'M0 44C-70 -2 -52 -50 -22 -46C-10 -44 -3 -34 0 -25C3 -34 10 -44 22 -46C52 -50 70 -2 0 44Z',
          c,
          4,
        ),
        fill('M-30 -28C-40 -22 -40 -8 -32 0C-32 -12 -28 -22 -20 -28Z', light),
      ];
    case 'butterfly':
      return [
        group(
          [
            ...pair([
              fill(
                'M4 -4C14 -48 54 -56 56 -26C58 -4 30 8 6 4C34 6 46 26 34 40C20 50 6 30 4 6Z',
                c,
                5,
              ),
              circle(36, -26, 7, { fill: light }),
              circle(26, 26, 5, { fill: light }),
            ]),
            bar('M0 -18V26M0 -18C-4 -32 -10 -40 -16 -44M0 -18C4 -32 10 -40 16 -44', dark, 6),
          ],
          { rotate: 12 },
        ),
      ];
    case 'fire':
      return [
        fill(
          'M4 -58C2 -34 -10 -26 -14 -10C-22 -16 -24 -26 -22 -36C-42 -16 -46 14 -34 34C-22 54 22 56 36 32C48 8 36 -8 32 -28C28 -20 24 -16 18 -14C22 -30 18 -46 4 -58Z',
          c,
          4,
        ),
        fill(
          'M2 -14C2 4 -20 10 -18 30C-14 48 16 48 20 28C22 16 16 12 14 2C10 8 8 8 6 8C8 0 6 -8 2 -14Z',
          mix(c, '#ffe27a', 0.75),
          3,
        ),
      ];
    case 'sparkle':
      return [
        fill('M0 -54C6 -14 14 -6 48 0C14 6 6 14 0 54C-6 14 -14 6 -48 0C-14 -6 -6 -14 0 -54Z', c, 4),
      ];
    case 'flower':
      return [
        ...[0, 72, 144, 216, 288].map((r) =>
          group([fill('M0 -4C-26 -16 -24 -50 0 -54C24 -50 26 -16 0 -4Z', c, 3)], { rotate: r }),
        ),
        circle(0, 0, 12, { fill: mix(c, '#ffe27a', 0.8) }),
      ];
    case 'bow':
      return [
        fill(
          'M0 0C-14 -34 -48 -40 -54 -26C-58 -8 -58 14 -52 24C-44 34 -14 24 0 0ZM0 0C14 -34 48 -40 54 -26C58 -8 58 14 52 24C44 34 14 24 0 0Z',
          c,
          4,
        ),
        bar('M-16 -4L-38 -8M16 -4L38 -8M-14 6L-34 12M14 6L34 12', dark, 4),
        rect(-10, -13, 20, 26, { fill: dark, radius: 7 }),
      ];
    case 'drop':
      return [
        fill(
          'M0 -52C26 -14 34 4 34 18C34 38 18 50 0 50C-18 50 -34 38 -34 18C-34 4 -26 -14 0 -52Z',
          c,
          3,
        ),
        fill('M-18 12C-20 28 -10 36 2 38C-6 30 -10 22 -8 10Z', light, 3),
      ];
    case 'bolt':
      return [fill('M14 -54L-32 8H-4L-14 54L34 -12H6Z', c, 7)];
    case 'note':
      return [
        fill(
          'M-14 34C-14 46 -26 52 -36 50C-46 48 -48 38 -42 30C-36 24 -26 22 -20 24V-38L34 -50V20C34 32 22 38 12 36C2 34 0 24 6 16C12 10 22 8 28 10V-26L-14 -16Z',
          c,
          3,
        ),
      ];
    case 'moon':
      return [
        fill(
          'M18 -48C-20 -52 -50 -28 -50 4C-50 36 -20 56 12 50C-10 40 -22 22 -20 0C-18 -22 -4 -40 18 -48Z',
          c,
          5,
        ),
        fill(polygon(star(26, 4, 16, 5, 0.48)), c, 4),
      ];
    case 'skull':
      return [
        fill(
          'M-44 -8C-44 -40 -22 -52 0 -52C22 -52 44 -40 44 -8C44 8 36 18 26 22V44H-26V22C-36 18 -44 8 -44 -8Z',
          c,
          5,
        ),
        ...pair([circle(18, -8, 12, { fill: dark })]),
        fill('M0 8L7 18H-7Z', dark, 3),
        bar('M-10 32V44M10 32V44', dark, 5),
      ];
    case 'stitch':
      return [group([bar('M0 -50V50M-20 -30H20M-24 0H24M-20 30H20', c, 9)], { rotate: 12 })];
    case 'bang':
      return [fill('M-12 -52H14L8 16H-6Z', c, 9), circle(1, 42, 11, { fill: c })];
    case 'question':
      return [
        bar('M-26 -22C-26 -58 28 -58 28 -24C28 -4 0 -4 0 18', c, 17),
        circle(0, 43, 11, { fill: c }),
      ];
    case 'anger':
      return [
        bar(
          'M-12 -46C-12 -22 -22 -12 -46 -12M12 -46C12 -22 22 -12 46 -12M-12 46C-12 22 -22 12 -46 12M12 46C12 22 22 12 46 12',
          c,
          12,
        ),
      ];
    case 'dash':
      return [bar('M-50 -22H50M-22 22H36', c, 14)];
    case 'bubble':
      return [
        fill(
          'M-50 -8C-50 -36 -26 -46 0 -46C26 -46 50 -36 50 -8C50 18 26 28 4 28L-22 50L-18 25C-38 20 -50 10 -50 -8Z',
          c,
          4,
        ),
        ...[-22, 0, 22].map((x) => circle(x, -9, 6.5, { fill: WHITE })),
      ];
    case 'cloud':
      return [
        fill(
          'M-40 30C-64 28 -62 -6 -38 -8C-38 -38 4 -46 14 -20C36 -30 56 -10 46 8C62 18 54 34 38 32Z',
          c,
          6,
        ),
        bar('M-22 -6C-20 -18 -8 -24 2 -20', light, 6),
      ];
    case 'snow':
      return [0, 60, 120].map((r) =>
        group([bar('M0 -48V48M-13 -40L0 -27L13 -40M-13 40L0 27L13 40', c, 9)], { rotate: r }),
      );
    case 'leaf':
      return [
        fill('M-34 40C-60 -8 -20 -52 48 -48C52 16 16 56 -34 40Z', c, 4),
        bar('M-46 52L26 -26M-14 18V-14M-14 18H20', dark, 5),
      ];
    case 'rose':
      return [
        bar('M0 0C4 24 0 40 -6 54', '#5f8f4a', 7),
        fill('M0 34C12 14 34 14 44 22C36 38 18 44 0 34Z', '#7fb55f', 3),
        circle(0, -16, 35, { fill: c }),
        bar(
          'M-4 -18C4 -26 14 -16 6 -8C-6 0 -20 -12 -12 -26C-2 -42 26 -32 24 -10C20 10 -10 14 -24 -2',
          dark,
          6,
        ),
      ];
    case 'feather':
      return [
        group(
          [
            fill('M0 40C-28 14 -26 -30 4 -56C30 -26 28 16 0 40Z', c, 4),
            bar('M0 56L3 -36M1 10L-14 -4M2 -8L18 -22', light, 5),
          ],
          { rotate: 28 },
        ),
      ];
    case 'planet':
      return [
        circle(0, 0, 33, { fill: c }),
        bar('M-22 -12C-8 -6 10 -8 24 -18M-28 8C-10 14 14 12 30 2', light, 6),
        group([bar('M-36 -6C-66 6 -50 18 0 16C50 14 66 2 36 -10', dark, 8)], { rotate: -16 }),
      ];
    case 'paw':
      return [
        fill(
          'M0 -4C22 -4 40 18 34 34C28 48 12 40 0 40C-12 40 -28 48 -34 34C-40 18 -22 -4 0 -4Z',
          c,
          4,
        ),
        ...pair([circle(15, -34, 13, { fill: c }), circle(40, -10, 12, { fill: c })]),
      ];
    case 'cat':
      return [
        fill(
          'M-44 6C-46 -20 -44 -40 -38 -50L-16 -34C-6 -38 6 -38 16 -34L38 -50C44 -40 46 -20 44 6C42 32 22 44 0 44C-22 44 -42 32 -44 6Z',
          c,
          5,
        ),
        ...pair([circle(18, 2, 6, { fill: dark }), bar('M34 14L54 10M34 22L54 26', dark, 4)]),
        bar('M-10 18C-6 26 0 24 0 18C0 24 6 26 10 18', dark, 5),
      ];
    case 'fish':
      return [
        fill(
          'M-52 -24C-40 -10 -40 10 -52 24C-34 24 -24 16 -18 8C6 34 38 26 54 0C38 -26 6 -34 -18 -8C-24 -16 -34 -24 -52 -24Z',
          c,
          5,
        ),
        circle(30, -5, 6, { fill: dark }),
        bar('M8 -14C14 -4 14 6 8 16', dark, 5),
      ];
    case 'ghost':
      return [
        fill(
          'M-36 46C-40 -10 -34 -52 0 -52C34 -52 40 -10 36 46C28 38 20 38 12 48C6 38 -6 38 -12 48C-20 38 -28 38 -36 46Z',
          c,
          5,
        ),
        ...pair([group([circle(0, 0, 6, { fill: dark })], { x: 13, y: -16, stretch: 1.5 })]),
        group([circle(0, 0, 7, { fill: dark })], { y: 8, stretch: 1.3 }),
      ];
    case 'eye':
      return [
        fill('M-54 0C-28 -38 28 -38 54 0C28 38 -28 38 -54 0Z', WHITE, 6),
        circle(0, 0, 24, { fill: c }),
        fill('M0 -18C8 -6 8 6 0 18C-8 6 -8 -6 0 -18Z', dark),
        bar('M-54 0C-28 -38 28 -38 54 0C28 38 -28 38 -54 0Z', dark, 7),
        bar('M-30 -34L-38 -48M0 -40V-56M30 -34L38 -48', dark, 7),
      ];
    case 'crown':
      return [
        fill('M-42 34L-50 -26L-22 -2L0 -44L22 -2L50 -26L42 34Z', c, 9),
        bar('M-36 26H36', dark, 6),
        circle(0, 6, 7, { fill: light }),
      ];
    case 'candy':
      return [
        group(
          [
            ...pair([fill('M26 0L54 -22V22Z', c, 7)]),
            circle(0, 0, 30, { fill: c }),
            bar('M-14 -22C-2 -8 -2 8 -14 22M10 -26C22 -8 22 8 10 26', light, 8),
          ],
          { rotate: -24 },
        ),
      ];
    case 'potion':
      return [
        fill(
          'M-12 -46H12V-16C36 -4 42 16 36 32C30 48 -30 48 -36 32C-42 16 -36 -4 -12 -16Z',
          WHITE,
          8,
        ),
        fill(
          'M-32 10C-16 2 16 18 32 8C36 22 34 32 28 38C12 44 -12 44 -28 38C-34 32 -36 22 -32 10Z',
          c,
          3,
        ),
        rect(-16, -56, 32, 14, { fill: '#a9764a', radius: 5 }),
        circle(-6, 26, 5, { fill: light }),
        circle(12, 20, 4, { fill: light }),
      ];
    case 'sword':
      return [
        group(
          [
            fill('M-8 14V-44L0 -58L8 -44V14Z', WHITE, 5),
            bar('M0 10V-42', mix(c, '#ffffff', 0.7), 4),
            bar('M-22 18H22', c, 11),
            bar('M0 22V46', dark, 10),
            circle(0, 52, 8, { fill: c }),
          ],
          { rotate: 40 },
        ),
      ];
    case 'key':
      return [
        group(
          [circle(0, -28, 19, { stroke: c, width: 12 }), bar('M0 -8V50M2 30H20M2 48H16', c, 11)],
          {
            rotate: 36,
          },
        ),
      ];
    case 'candle':
      return [
        rect(-17, -12, 34, 62, { fill: WHITE, radius: 7 }),
        fill('M-17 -6C-8 -14 8 -14 17 -6V10C10 18 8 4 0 6C-6 8 -8 24 -17 14Z', light, 3),
        bar('M0 -14V-22', dark, 5),
        fill('M0 -58C14 -42 14 -24 0 -22C-14 -24 -14 -42 0 -58Z', c, 4),
      ];
    case 'magnifier':
      return [
        bar('M18 18L44 46', dark, 16),
        circle(-8, -8, 34, { fill: WHITE }),
        circle(-8, -8, 34, { stroke: c, width: 12 }),
        bar('M-26 -12C-24 -22 -18 -26 -10 -28', light, 6),
      ];
    case 'd20': {
      const at = (deg: number, r = 50): string => {
        const a = (deg * Math.PI) / 180;
        return `${num(Math.cos(a) * r)} ${num(Math.sin(a) * r)}`;
      };
      return [
        fill(`M${[-90, -30, 30, 90, 150, 210].map((d) => at(d)).join('L')}Z`, c, 7),
        bar(
          `M${[-90, 30, 150].map((d) => at(d, 31)).join('L')}Z${[-90, 30, 150]
            .flatMap((d) => [-60, 0, 60].map((x) => `M${at(d, 31)}L${at(d + x)}`))
            .join('')}`,
          light,
          3.5,
        ),
        text('20', 0, 5, 24, { fill: WHITE, weight: 900, anchor: 'middle' }),
      ];
    }
    case 'zzz':
      return [
        bar('M-48 12H-14L-48 50H-14', c, 11),
        bar('M-6 -20H20L-6 10H20', c, 9),
        bar('M26 -48H46L26 -26H46', c, 7),
      ];
    case 'emblem':
      return emblemShapes(s.emblem, { fill: c, line: light });
    case 'text': {
      const t = s.text.trim() || '？';
      return [text(t, 0, 0, fitSize(t, 78, 150, 20), { fill: c, weight: 900, anchor: 'middle' })];
    }
    case 'image':
      /* 還沒放圖時的樣子（只在選單的縮圖裡） */
      return [
        rect(-48, -38, 96, 76, { fill: c, radius: 12 }),
        fill('M-36 26L-10 -8L8 14L18 2L36 26Z', WHITE, 4),
        circle(18, -16, 9, { fill: WHITE }),
      ];
  }
}
