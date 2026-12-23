/** 眼鏡、眼罩、口罩、面具 */
import type { Shape } from '@/core/vector';
import { circle, mix, polygon, rect, star } from '@/core/vector/kit';
import { bar, dark, fill, group, light, pair, WHITE } from './draw';
import type { Colors, Look } from './parts';

/* ---------- 眼鏡、眼罩、口罩 ---------- */

const CAT_EYE = 'M22 4C70 -6 140 -30 194 -48C196 30 170 104 106 108C50 110 22 66 22 4Z';
/** x：跟著臉轉；under 是畫在瀏海下面的 */
export function facewear(look: Look, c: Colors, t: number): Shape[] {
  const line = c.line;
  const at = (items: Shape[], y = 0): Shape[] => [group(items, { x: t * 46, y })];
  switch (look.wear) {
    case 'round':
      return at([
        ...pair([
          circle(98, 54, 74, { stroke: c.gear2, width: 11 }),
          bar('M172 46L206 34', c.gear2, 11),
        ]),
        bar('M-26 46C-10 34 10 34 26 46', c.gear2, 11),
      ]);
    case 'square':
      return at([
        ...pair([
          rect(26, 0, 146, 106, { stroke: c.gear2, width: 13, radius: 26 }),
          bar('M172 34L206 24', c.gear2, 12),
        ]),
        bar('M-24 36H24', c.gear2, 12),
      ]);
    case 'shades':
      return at(
        [
          ...pair([
            fill(
              'M20 -20C70 -34 140 -34 186 -18C188 40 160 88 110 90C58 90 26 44 20 -20Z',
              c.gear2,
              8,
            ),
            fill('M52 -8L88 -12L62 40C54 26 50 10 52 -8Z', light(c.gear2, 0.3)),
            bar('M184 -14L208 -18', c.gear2, 14),
          ]),
          bar('M-24 -12H24', c.gear2, 14),
        ],
        14,
      );
    case 'monocle':
      return at([
        circle(98, 54, 76, { stroke: c.gear2, width: 13 }),
        bar('M160 90C190 150 200 210 186 280', c.gear2, 6),
      ]);
    case 'patch':
      return at(
        [
          bar('M-210 -96C-60 -84 60 -30 214 70', line, 13),
          fill('M34 -34C80 -44 140 -30 168 2C172 60 140 100 96 98C54 94 30 36 34 -34Z', line, 10),
        ],
        14,
      );
    case 'medpatch':
      return at([
        bar('M-206 -70L40 0M160 -10L214 -60M160 70L212 90', light(c.cloth2, 0.6), 9),
        rect(32, -14, 136, 124, { fill: WHITE, radius: 34 }),
        bar('M100 20V76M72 48H128', mix(c.mouth, '#ffffff', 0.2), 13),
      ]);
    case 'mask':
      return at([
        bar('M-206 60L-156 112M206 60L156 112', light(c.cloth2, 0.6), 8),
        fill(
          'M-164 110C-90 92 -40 84 0 84C40 84 90 92 164 110C158 168 116 216 0 220C-116 216 -158 168 -164 110Z',
          WHITE,
          8,
        ),
        bar(
          'M-124 140C-60 126 60 126 124 140M-108 172C-50 162 50 162 108 172',
          mix(c.cloth2, '#ffffff', 0.62),
          7,
        ),
      ]);
    case 'blackmask': {
      const d =
        'M-192 104C-116 102 -52 92 0 48C52 92 116 102 192 104C184 162 130 218 0 224C-130 218 -184 162 -192 104Z';
      return at([
        fill(d, c.gear2, 8),
        fill('M0 48C52 92 116 102 192 104C184 162 130 218 0 224Z', light(c.gear2, 0.09)),
        bar('M-50 146H-96V176H-70M50 146H96V176H70', c.accent, 11),
      ]);
    }
    case 'blindfold':
      return at(
        [
          fill('M-212 -20C-80 -48 80 -48 212 -20L210 82C80 104 -80 104 -210 82Z', c.gear2, 6),
          bar('M-200 14C-80 -10 80 -10 200 14M-200 50C-80 70 80 70 200 50', dark(c.gear2, 0.3), 7),
        ],
        14,
      );
    case 'fox':
      return [
        group(
          [
            fill(
              'M-86 -66L-104 -150L-40 -104C-14 -112 14 -112 40 -104L104 -150L86 -66C92 0 44 74 0 86C-44 74 -92 0 -86 -66Z',
              '#f6ebe4',
              10,
            ),
            ...pair([
              fill('M58 -106L92 -130L84 -84Z', c.accent, 4),
              bar('M22 -22C36 -38 54 -40 66 -34', c.line, 9),
              bar('M34 34L62 24M30 50L54 46', c.accent, 6),
            ]),
            fill('M-11 44H11L0 60Z', c.line, 5),
            fill('M0 -84C-10 -66 -8 -54 0 -40C8 -54 10 -66 0 -84Z', c.accent, 3),
          ],
          { x: 150, y: -196, rotate: 24, scale: 1.05 },
        ),
      ];
    case 'halfrim':
      return at([
        ...pair([
          bar('M30 18C34 90 60 104 98 104C140 104 168 90 172 18', c.gear2, 10),
          bar('M172 24L208 14', c.gear2, 11),
        ]),
        bar('M-30 24C-10 14 10 14 30 24', c.gear2, 11),
      ]);
    case 'cateye':
      return at([
        ...pair([group([fill(CAT_EYE, c.accent)], { opacity: 0.32 }), bar(CAT_EYE, c.gear2, 14)]),
        bar('M-22 20H22', c.gear2, 13),
      ]);
    case 'heart':
      return at([
        ...pair([
          fill(
            'M100 124C-6 58 18 -34 66 -26C84 -24 96 -10 100 6C104 -10 116 -24 134 -26C182 -34 206 58 100 124Z',
            c.accent,
            12,
          ),
          fill('M48 -4C30 6 32 36 48 54C48 32 54 14 68 2Z', light(c.accent, 0.55), 4),
          bar('M176 -4L210 -14', c.accent, 13),
        ]),
        bar('M-28 14H28', c.accent, 14),
      ]);
    case 'starglass':
      return at([
        ...pair([
          fill(polygon(star(100, 44, 94, 5, 0.58)), c.accent, 16),
          fill(polygon(star(100, 46, 62, 5, 0.58)), dark(c.accent, 0.5), 8),
          fill('M74 30L100 16L84 58Z', light(c.accent, 0.4), 3),
          bar('M182 14L210 6', c.accent, 12),
        ]),
        bar('M-26 18H26', c.accent, 14),
      ]);
    case 'visor':
      return at(
        [
          fill('M-214 -30C-80 -54 80 -54 214 -30L196 66C80 96 -80 96 -196 66Z', c.gear, 12),
          fill('M-184 -12C-70 -32 70 -32 184 -12L170 48C70 72 -70 72 -170 48Z', c.accent, 6),
          fill('M-150 -6L-96 -14L-120 44L-152 38Z', light(c.accent, 0.6), 3),
          bar('M-60 40H20M40 40H60', light(c.accent, 0.75), 7),
        ],
        14,
      );
    case 'bandeye':
      return at([
        fill(
          'M-214 -120L-206 -70C-80 -56 60 0 190 116L214 64C110 -40 -60 -112 -214 -120Z',
          WHITE,
          6,
        ),
        fill('M22 -30C90 -56 170 -30 200 16L190 84C140 110 60 108 26 76Z', WHITE, 6),
        bar(
          'M34 2C90 -12 150 0 192 34M32 42C84 30 140 42 180 76M-150 -102L-130 -70M-60 -84L-44 -50',
          mix(c.back, '#ffffff', 0.45),
          7,
        ),
      ]);
    case 'opera': {
      const d =
        'M-206 -40C-130 -70 -60 -50 0 -26C60 -50 130 -70 206 -40C214 40 180 112 110 114C60 114 30 90 0 62C-30 90 -60 114 -110 114C-180 112 -214 40 -206 -40Z';
      const hole = 'M38 40C62 88 150 82 164 34C140 0 60 6 38 40Z';
      return at([
        /* 眼睛的地方是洞：和外框反方向繞 */
        {
          type: 'path',
          d: `${d}${hole}M-38 40C-60 6 -140 0 -164 34C-150 82 -62 88 -38 40Z`,
          fill: c.gear2,
        },
        ...pair([
          bar(hole, c.accent, 8),
          bar('M190 -30C196 30 172 90 116 98', c.accent, 7),
          fill('M176 -46C220 -100 262 -120 300 -124C290 -84 256 -40 204 -14Z', c.accent, 5),
        ]),
        circle(0, -12, 12, { fill: c.accent }),
      ]);
    }
    case 'oni':
      return at([
        fill(
          'M-194 96C-120 84 -60 74 0 58C60 74 120 84 194 96C190 172 120 232 0 236C-120 232 -190 172 -194 96Z',
          c.accent,
          8,
        ),
        fill(
          'M-130 128C-50 112 50 112 130 128C120 186 60 206 0 206C-60 206 -120 186 -130 128Z',
          dark(c.accent, 0.6),
          6,
        ),
        bar('M-118 134C-50 122 50 122 118 134', WHITE, 13),
        ...pair([
          fill('M66 200L84 134L102 188Z', WHITE, 5),
          fill('M28 126L40 164L52 128Z', WHITE, 4),
          bar('M150 112C168 124 172 144 160 164', dark(c.accent), 8),
        ]),
        fill('M-20 84C-8 72 8 72 20 84L0 98Z', dark(c.accent), 5),
      ]);
    case 'gas':
      return at([
        bar('M-210 20L-150 90M210 20L150 90', c.gear2, 20),
        fill(
          'M-168 96C-110 60 -50 52 0 52C50 52 110 60 168 96C172 170 110 226 0 230C-110 226 -172 170 -168 96Z',
          c.gear,
          10,
        ),
        ...pair([
          circle(134, 176, 56, { fill: c.gear2 }),
          circle(134, 176, 34, { fill: light(c.gear2, 0.24) }),
          bar('M118 164H150M114 178H154M118 192H150', c.gear2, 6),
        ]),
        circle(0, 150, 36, { fill: c.accent }),
        circle(0, 150, 18, { fill: dark(c.accent) }),
      ]);
    case 'plague':
      return at([
        fill(
          'M-206 -52C-80 -84 80 -84 206 -52C214 30 184 112 110 132C60 144 -60 144 -110 132C-184 112 -214 30 -206 -52Z',
          c.gear2,
          8,
        ),
        /* 長長的鳥嘴，從兩眼中間往斜下 */
        fill(
          'M-34 44C-12 26 26 26 46 48C64 130 10 230 -128 292C-104 246 -72 190 -62 130C-56 96 -48 66 -34 44Z',
          light(c.gear2, 0.22),
          7,
        ),
        bar('M-46 118L46 134M-66 178L14 200M-98 238L-46 254', dark(c.gear2, 0.5), 7),
        ...pair([
          circle(108, 40, 58, { fill: c.accent }),
          circle(108, 40, 41, { fill: dark(c.gear2, 0.55) }),
          fill('M82 30C88 12 104 4 120 8C106 16 96 30 94 48Z', WHITE),
        ]),
      ]);
    default:
      return [];
  }
}
