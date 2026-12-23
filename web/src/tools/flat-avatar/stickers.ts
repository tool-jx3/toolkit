/** 貼圖：放在人物旁邊的小東西，中心 (0, 0)、約 100 × 100 */
import type { Shape } from '@/core/vector';
import { type EmblemId, emblemShapes } from '@/core/vector/emblems';
import { circle, fitSize, mix, polygon, rect, star, text } from '@/core/vector/kit';
import { bar, fill, group, pair } from './draw';
import type { StickerId } from './parts';

export interface StickerArt {
  kind: StickerId;
  color: string;
  /** 第二個顏色由主色推出來 */
  emblem: EmblemId;
  text: string;
}
const WHITE = '#fffdfb';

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
