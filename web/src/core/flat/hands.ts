/** 手與手上拿的東西 */
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle, mix, polygon, rect, star, text } from '@/core/vector/kit';
import { bar, dark, fill, group, light, WHITE } from './draw';
import type { Colors, HandId } from './parts';

/* ---------- 手（中心在 (0, 0)，約 200 × 260；畫的是手腕朝下的） ---------- */

/** 肉球 */
const PAD = '#f7a8b4';
/** c：杯子、手機這些拿著的東西用的顏色 */
export function hand(id: HandId, color: string, sleeve: string, c: Colors): Shape[] {
  const line = dark(color, color === sleeve ? 0.4 : 0.2);
  const arm = [
    bar('M6 96L22 300', color, 70),
    bar('M14 200L24 420', sleeve, 104),
    bar('M-40 160L66 146', light(sleeve, 0.25), 22),
  ];
  const finger = (d: string, w = 42): Shape => bar(d, color, w);
  switch (id) {
    case 'none':
      return [];
    case 'point':
      return [
        ...arm,
        finger('M-22 10L-36 -124', 44),
        fill('M-58 0C-60 -34 60 -46 72 -2C78 46 58 96 8 100C-38 100 -62 50 -58 0Z', color, 8),
        finger('M-40 52C-18 34 6 30 30 36', 36),
        bar('M10 -28C14 -6 14 10 8 24M42 -24C46 0 44 16 38 32M-28 72C-6 56 14 54 32 56', line, 7),
      ];
    case 'peace':
      return [
        ...arm,
        finger('M-24 0L-62 -128', 42),
        finger('M18 -4L42 -134', 42),
        fill('M-56 -6C-50 -32 58 -36 70 0C76 46 56 96 6 100C-38 100 -62 50 -56 -6Z', color, 8),
        finger('M-34 50C-10 30 10 28 36 36', 36),
        bar('M44 -14C50 4 48 18 42 30M-20 70C0 56 16 54 34 58', line, 7),
      ];
    case 'fist':
      return [
        ...arm,
        fill(
          'M-64 -24C-60 -66 -20 -70 4 -62C38 -72 74 -54 76 -10C80 46 58 92 8 98C-44 96 -68 40 -64 -24Z',
          color,
          10,
        ),
        bar(
          'M-30 -48C-26 -24 -28 -8 -34 6M4 -54C8 -30 6 -10 0 8M38 -52C44 -28 42 -8 34 10',
          line,
          7,
        ),
        finger('M-54 40C-26 22 2 20 30 30', 34),
        bar('M-44 62C-22 46 4 42 30 50', line, 7),
      ];
    case 'wave':
      return [
        ...arm,
        finger('M-38 0L-74 -92', 38),
        finger('M-12 -10L-26 -132', 38),
        finger('M18 -10L26 -130', 38),
        finger('M46 0L74 -96', 36),
        finger('M-40 60L-104 14', 38),
        fill('M-60 -6C-40 -34 52 -36 68 -4C76 46 54 98 6 100C-42 98 -66 46 -60 -6Z', color, 8),
        bar('M-36 62C-12 40 4 14 8 -4M10 74C34 66 50 50 56 32', line, 6),
      ];
    case 'cover':
      return [
        ...arm,
        finger('M-100 -44L30 -20', 44),
        finger('M-116 -6L30 14', 44),
        finger('M-106 32L30 46', 42),
        finger('M-78 66L30 72', 38),
        fill('M-20 -46C40 -56 82 -24 78 30C76 76 50 102 10 102C-30 90 -40 -20 -20 -46Z', color, 8),
        finger('M34 -20L16 -76', 40),
        bar('M-96 -24L-22 -10M-104 14L-24 26M-88 50L-22 56', line, 6),
      ];
    case 'chin':
      return [
        ...arm,
        finger('M-20 10C-60 -20 -76 -50 -78 -84', 40),
        fill('M-58 -10C-50 -50 50 -52 70 -8C78 42 56 96 8 100C-40 98 -64 44 -58 -10Z', color, 8),
        finger('M10 -20C24 -48 34 -62 52 -74', 40),
        bar('M-26 26C-8 14 14 14 30 22M-22 52C-4 42 14 42 28 48', line, 7),
      ];
    case 'thumb':
      return [
        ...arm,
        finger('M-34 -10C-40 -50 -34 -86 -22 -122', 46),
        fill('M-60 -20C-40 -44 60 -44 74 -14C82 40 62 94 10 100C-44 98 -66 44 -60 -20Z', color, 10),
        bar('M14 -14H68M10 18H72M8 50H66M-30 -8C-10 0 2 -6 10 -16', line, 7),
      ];
    case 'ok':
      return [
        ...arm,
        finger('M12 0L18 -132', 38),
        finger('M40 6L62 -112', 36),
        finger('M58 24L96 -66', 34),
        fill('M-20 4C0 -30 60 -26 72 8C78 52 56 98 10 100C-34 98 -48 56 -20 4Z', color, 8),
        bar('M-4 6C-20 -48 -60 -72 -88 -46C-108 -22 -84 14 -36 32', color, 34),
        bar('M4 8C8 28 0 44 -20 50', line, 6),
      ];
    case 'gun':
      return [
        ...arm,
        finger('M-20 -10L-150 -34', 42),
        finger('M-16 16L-138 4', 40),
        finger('M4 -20L-4 -104', 42),
        fill('M-40 -30C-10 -50 60 -46 74 -8C80 46 58 96 8 100C-38 98 -58 40 -40 -30Z', color, 8),
        bar(
          'M-40 38C-14 30 14 34 26 44M-34 66C-10 58 12 60 24 68M-30 4C-60 0 -90 -6 -120 -12',
          line,
          7,
        ),
      ];
    case 'rock':
      return [
        ...arm,
        finger('M-34 0L-62 -128', 40),
        finger('M52 2L82 -108', 36),
        finger('M-44 44L-104 0', 38),
        fill('M-58 -8C-46 -40 58 -40 72 -2C78 46 56 98 8 100C-40 98 -62 46 -58 -8Z', color, 8),
        bar('M-14 -30C-10 -8 -10 6 -14 20M16 -32C20 -8 20 6 16 20', line, 7),
      ];
    case 'claw':
      return [
        ...arm,
        ...[
          [-52, -8, -100, -76, -78, -124],
          [-20, -20, -44, -100, -14, -146],
          [16, -20, 20, -104, 50, -140],
          [48, -4, 74, -76, 100, -106],
          [-44, 50, -112, 24, -132, -20],
        ].flatMap(([x, y, a, b, u, v]): Shape[] => [
          fill(`M${a! - 15} ${b!}L${u} ${v}L${a! + 15} ${b!}Z`, c.accent, 8),
          finger(`M${x} ${y}L${a} ${b}`, 36),
        ]),
        fill('M-60 -10C-40 -40 54 -40 70 -4C78 46 56 98 6 100C-42 98 -66 46 -60 -10Z', color, 8),
        bar('M-30 60C-8 38 6 14 8 -6M12 74C34 66 50 50 56 32', line, 6),
      ];
    case 'paw':
      return [
        ...arm,
        circle(6, 10, 98, { fill: color }),
        ...[
          [-66, -58],
          [-22, -92],
          [34, -92],
          [78, -58],
        ].map(([x, y]) => circle(x!, y!, 36, { fill: color })),
        ...[
          [-62, -56],
          [-20, -88],
          [32, -88],
          [74, -56],
        ].map(([x, y]) => circle(x!, y!, 17, { fill: PAD })),
        fill(
          'M6 -22C36 -22 62 10 58 36C54 60 30 54 6 54C-18 54 -42 60 -46 36C-50 10 -24 -22 6 -22Z',
          PAD,
          5,
        ),
      ];
    case 'cup':
      return [
        ...arm,
        bar('M54 -76C110 -84 116 0 52 -8', WHITE, 17),
        fill('M-66 -128H58L46 52H-54Z', WHITE, 8),
        fill('M-64 -98H56L51 -30H-60Z', c.accent, 4),
        bar(
          'M-26 -152C-40 -174 -14 -186 -26 -208M16 -152C2 -174 28 -186 16 -208',
          mix(c.back, '#ffffff', 0.7),
          9,
        ),
        fill('M-30 6C0 -20 66 -14 78 18C80 58 58 98 10 100C-34 98 -48 50 -30 6Z', color, 8),
        finger('M34 -2L-46 -10', 34),
        finger('M34 28L-50 22', 34),
        finger('M30 56L-44 52', 32),
        bar('M26 14L-44 8M24 43L-42 38', line, 6),
      ];
    case 'phone':
      return [
        ...arm,
        finger('M46 30L62 -36', 38),
        group(
          [
            rect(-62, -118, 124, 212, { fill: c.gear2, radius: 22 }),
            circle(-34, -90, 13, { fill: light(c.gear2, 0.35) }),
            circle(-6, -90, 9, { fill: light(c.gear2, 0.35) }),
            fill(polygon(star(0, 0, 24, 5, 0.5)), c.accent, 6),
          ],
          { x: -10, y: -16, rotate: -8 },
        ),
        finger('M40 40L-64 14', 32),
        finger('M40 66L-60 46', 32),
        fill('M10 36C40 6 80 20 80 48C78 82 52 102 14 102C-14 100 -10 60 10 36Z', color, 8),
        bar('M24 52L-52 32', line, 6),
      ];
    case 'card':
      return [
        ...arm,
        finger('M-14 0L-34 -112', 38),
        group(
          [
            rect(-54, -80, 108, 152, { fill: WHITE, radius: 13 }),
            rect(-42, -68, 84, 128, { stroke: c.accent, width: 6, radius: 8 }),
            fill(
              'M0 -44C8 -20 34 -4 34 14C34 32 12 34 4 24L12 42H-12L-4 24C-12 34 -34 32 -34 14C-34 -4 -8 -20 0 -44Z',
              c.accent,
              3,
            ),
          ],
          { x: -34, y: -168, rotate: -16 },
        ),
        finger('M16 -6L4 -106', 38),
        fill('M-52 -6C-44 -34 58 -36 70 0C76 46 56 96 6 100C-38 100 -58 50 -52 -6Z', color, 8),
        finger('M-36 52C-12 32 10 30 38 38', 36),
        bar('M46 -12C50 4 50 18 44 30M-22 72C0 58 16 56 36 60', line, 7),
      ];
    case 'dice': {
      const r = 66;
      const at = (deg: number, k = r): string => {
        const a = (deg * Math.PI) / 180;
        return `${num(Math.cos(a) * k)} ${num(Math.sin(a) * k)}`;
      };
      return [
        ...arm,
        finger('M-30 10L-76 -86', 38),
        group(
          [
            fill(`M${[-90, -30, 30, 90, 150, 210].map((d) => at(d)).join('L')}Z`, c.accent, 10),
            fill(
              `M${[-90, 30, 150].map((d) => at(d, r * 0.62)).join('L')}Z`,
              light(c.accent, 0.35),
              5,
            ),
            bar(
              [-90, 30, 150]
                .flatMap((d) => [-60, 0, 60].map((x) => `M${at(d, r * 0.62)}L${at(d + x)}`))
                .join(''),
              light(c.accent, 0.6),
              4,
            ),
            text('20', 0, 6, 34, { fill: dark(c.accent, 0.6), weight: 900, anchor: 'middle' }),
          ],
          { x: 0, y: -116, rotate: 8 },
        ),
        finger('M44 10L70 -92', 36),
        fill('M-58 0C-44 -40 56 -42 72 -4C78 46 56 98 6 100C-40 98 -62 50 -58 0Z', color, 8),
        finger('M-10 -14L-20 -46', 34),
        finger('M20 -16L26 -48', 34),
        bar('M-28 34C-6 22 16 22 38 32', line, 7),
      ];
    }
  }
}
