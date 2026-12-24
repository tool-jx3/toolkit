/** 上衣 */

import { bowShape, WHITE } from '@/core/flat/draw';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle, mix, rect } from '@/core/vector/kit';
import { type Body, cel, curved, shadeSide, trunk, tube, waved, widthAt } from './body';
import {
  bar,
  buttons,
  type Colors,
  dark,
  fill,
  type Garment,
  group,
  hangingSleeve,
  light,
  opening,
  pair,
  rows,
  type SleeveSpec,
  shirtBody,
  shirtCollar,
  sleeve,
  standCollar,
} from './kit';

export const TOPS = [
  'tee',
  'tank',
  'shirt',
  'rolled',
  'blouse',
  'turtleneck',
  'sweater',
  'hoodie',
  'sailor',
  'jersey',
  'crop',
  'offshoulder',
  'halter',
  'kimono',
  'qipao',
  'tang',
  'corset',
  'tunic',
  'gakuran',
  'vest',
  'maid',
  'lolita',
  'priest',
  'armor',
  'chain',
  'bodysuit',
  'wraps',
  'bare',
] as const;
export type TopId = (typeof TOPS)[number];
/** 沒有紮進去時下襬蓋住褲頭多少；null＝這件一定蓋在外面 */
const LONG = 78;

export function top(id: TopId, b: Body, c: Colors, tucked: boolean): Garment {
  const a = c.cloth;
  const t = c.cloth2;
  const y1 = tucked ? b.waist + 40 : b.waist + LONG;
  const deep = dark(a, 0.17);
  const arm =
    (s: Omit<SleeveSpec, 'color'> & { color?: string }) =>
    (l: Parameters<NonNullable<Garment['sleeve']>>[0]) =>
      sleeve(b, l, { color: a, ...s });
  const chest = b.bust;
  const neckline = (kind: 'u' | 'v' | 'square', low: number, trim = t, wide = 10): Shape[] => {
    const w = b.wNeck + wide;
    const y = b.neck - 10;
    const q = b.neck + 26 + low;
    return [
      ...opening(b, kind, low, c, wide),
      bar(
        kind === 'v'
          ? `M${num(-w)} ${num(y)}L0 ${num(q)}L${num(w)} ${num(y)}`
          : kind === 'u'
            ? `M${num(-w)} ${num(y)}C${num(-w)} ${num(q + 6)} ${num(w)} ${num(q + 6)} ${num(w)} ${num(y)}`
            : `M${num(-w)} ${num(y)}L${num(-w * 0.9)} ${num(q)}H${num(w * 0.9)}L${num(w)} ${num(y)}`,
        trim,
        11,
      ),
    ];
  };
  switch (id) {
    case 'bare':
      /* 打赤膊：只有成年男性的體型，別的體型在 `fits` 換成背心 */
      return { body: [] };
    case 'tee':
      return {
        body: [...shirtBody(b, y1, 12, a), ...neckline('u', 6)],
        sleeve: arm({ to: 0.62, more: [22, 30, 34], cuff: [0.07, t] }),
      };
    case 'tank':
      return {
        body: [
          ...cel(tube(b, b.shoulder + 60, y1, 7, curved(), 26), a, [
            shadeSide(b, b.shoulder, y1, 7, deep),
          ]),
          ...pair([
            bar(
              `M${num(b.wChest * 0.7)} ${num(b.shoulder + 84)}L${num(b.wNeck + 30)} ${num(b.shoulder - 24)}`,
              a,
              34,
            ),
          ]),
          bar(
            `M${num(-b.wChest * 0.62)} ${num(b.shoulder + 70)}Q0 ${num(b.shoulder + 118)} ${num(b.wChest * 0.62)} ${num(b.shoulder + 70)}`,
            t,
            9,
          ),
        ],
      };
    case 'shirt':
    case 'rolled':
      return {
        body: [
          ...shirtBody(b, y1, 13, a, [bar(`M0 ${num(b.neck)}V${num(y1 + 60)}`, deep, 5)]),
          ...opening(b, 'v', 4, c, 2),
          ...buttons(13, rows(b.shoulder + 60, y1 - 26, 6), t, 6.5),
        ],
        collar: shirtCollar(b, light(a, 0.3)),
        sleeve: arm(
          id === 'shirt'
            ? { to: 1.98, more: [20, 22, 18], cuff: [0.15, light(a, 0.25)] }
            : { to: 1.12, more: [20, 26, 26], cuff: [0.14, light(a, 0.25)] },
        ),
      };
    case 'blouse':
      return {
        body: [
          ...shirtBody(b, y1, 14, a, [
            fill(`M-26 ${num(b.neck)}H26L34 ${num(y1)}H-34Z`, light(a, 0.35)),
            ...rows(b.shoulder + 40, y1 - 30, 5).map((y) =>
              bar(
                `M-26 ${num(y)}Q-13 ${num(y + 14)} 0 ${num(y)}Q13 ${num(y + 14)} 26 ${num(y)}`,
                deep,
                4,
              ),
            ),
          ]),
          ...opening(b, 'u', -14, c, 0),
        ],
        collar: [
          ...standCollar(b, light(a, 0.35), 40),
          group(bowShape(t, dark(t)), { x: 0, y: b.shoulder + 26, scale: 0.6 }),
        ],
        sleeve: arm({ to: 1.96, more: [26, 40, 34], puff: 12, cuff: [0.12, light(a, 0.35)] }),
      };
    case 'turtleneck':
      return {
        body: [
          ...shirtBody(
            b,
            y1,
            8,
            a,
            rows(y1 - 2, y1 + 14, 1).map((y) =>
              bar(`M-300 ${num(y)}Q0 ${num(y + 30)} 300 ${num(y)}`, deep, 26),
            ),
          ),
        ],
        collar: [
          ...standCollar(b, a, 66),
          bar(
            `M${num(-b.wNeck - 6)} ${num(b.neck - 22)}Q0 ${num(b.neck + 6)} ${num(b.wNeck + 6)} ${num(b.neck - 22)}`,
            deep,
            6,
          ),
        ],
        sleeve: arm({ to: 2, more: [12, 14, 12], cuff: [0.12, dark(a, 0.1)] }),
      };
    case 'sweater': {
      const cable = (x: number) =>
        rows(b.shoulder + 40, y1 - 40, 7).map((y) =>
          bar(
            `M${num(x - 10)} ${num(y)}Q${num(x + 14)} ${num(y + 16)} ${num(x - 10)} ${num(y + 34)}M${num(x + 10)} ${num(y)}Q${num(x - 14)} ${num(y + 16)} ${num(x + 10)} ${num(y + 34)}`,
            deep,
            5,
          ),
        );
      return {
        body: [
          ...shirtBody(
            b,
            y1 + 14,
            22,
            a,
            [...cable(-b.wChest * 0.45), ...cable(b.wChest * 0.45), ...cable(0)],
            { folds: false },
          ),
          bar(
            `M${num(-widthAt(b, y1) - 16)} ${num(y1 + 6)}Q0 ${num(y1 + 40)} ${num(widthAt(b, y1) + 16)} ${num(y1 + 6)}`,
            dark(a, 0.12),
            30,
          ),
          ...neckline('u', -2, dark(a, 0.12)),
        ],
        sleeve: arm({ to: 2.06, more: [32, 42, 32], cuff: [0.16, dark(a, 0.12)] }),
      };
    }
    case 'hoodie':
      return {
        back: [
          fill(
            `M${num(-b.wNeck - 60)} ${num(b.shoulder + 6)}C${num(-b.wNeck - 90)} ${num(b.neck - 90)} ${num(b.wNeck + 90)} ${num(b.neck - 90)} ${num(b.wNeck + 60)} ${num(b.shoulder + 6)}Z`,
            dark(a, 0.3),
            8,
          ),
        ],
        body: [
          ...shirtBody(b, y1 + 12, 26, a, [
            fill(
              `M${num(-b.wWaist * 0.86)} ${num(y1 - 6)}L${num(-b.wWaist * 0.6)} ${num(y1 - 120)}H${num(b.wWaist * 0.6)}L${num(b.wWaist * 0.86)} ${num(y1 - 6)}Z`,
              dark(a, 0.1),
            ),
            bar(
              `M${num(-b.wWaist * 0.86)} ${num(y1 - 6)}L${num(-b.wWaist * 0.6)} ${num(y1 - 120)}H${num(b.wWaist * 0.6)}L${num(b.wWaist * 0.86)} ${num(y1 - 6)}`,
              deep,
              5,
            ),
          ]),
          bar(
            `M${num(-widthAt(b, y1) - 20)} ${num(y1 + 8)}Q0 ${num(y1 + 42)} ${num(widthAt(b, y1) + 20)} ${num(y1 + 8)}`,
            dark(a, 0.12),
            26,
          ),
          ...opening(b, 'u', 4, c, 6),
        ],
        collar: [
          ...pair([
            fill(
              `M${num(b.wNeck + 2)} ${num(b.neck - 50)}C${num(b.wNeck + 70)} ${num(b.neck - 40)} ${num(b.wNeck + 86)} ${num(b.shoulder + 6)} ${num(b.wNeck + 40)} ${num(b.shoulder + 34)}C${num(b.wNeck)} ${num(b.shoulder + 64)} 20 ${num(b.shoulder + 66)} 0 ${num(b.shoulder + 44)}C${num(b.wNeck * 0.7)} ${num(b.shoulder + 20)} ${num(b.wNeck)} ${num(b.neck)} ${num(b.wNeck + 2)} ${num(b.neck - 50)}Z`,
              light(a, 0.08),
              6,
            ),
            bar(
              `M${num(b.wNeck + 2)} ${num(b.neck - 44)}C${num(b.wNeck)} ${num(b.neck)} ${num(b.wNeck * 0.7)} ${num(b.shoulder + 18)} 2 ${num(b.shoulder + 42)}`,
              t,
              7,
            ),
            bar(`M26 ${num(b.shoulder + 54)}L${num(30)} ${num(b.shoulder + 150)}`, t, 6),
          ]),
        ],
        sleeve: arm({ to: 2.02, more: [34, 40, 30], cuff: [0.14, dark(a, 0.12)] }),
      };
    case 'sailor': {
      const w = b.wShoulder * 0.86;
      const y = b.shoulder + 118;
      return {
        body: [...shirtBody(b, y1, 13, a), ...opening(b, 'v', 74, c, 8)],
        collar: [
          ...pair([
            fill(
              `M${num(b.wNeck + 4)} ${num(b.neck - 34)}C${num(b.wNeck + 40)} ${num(b.neck)} ${num(w - 20)} ${num(b.shoulder - 10)} ${num(w)} ${num(b.shoulder + 24)}L${num(w - 34)} ${num(b.shoulder + 60)}L0 ${num(y)}C${num(b.wNeck * 0.6)} ${num(b.shoulder + 60)} ${num(b.wNeck)} ${num(b.neck + 20)} ${num(b.wNeck + 4)} ${num(b.neck - 34)}Z`,
              t,
              6,
            ),
            bar(
              `M${num(w - 16)} ${num(b.shoulder + 26)}L${num(w - 42)} ${num(b.shoulder + 48)}L6 ${num(y - 18)}`,
              light(t, 0.75),
              6,
            ),
          ]),
          group(bowShape(c.accent, dark(c.accent)), { x: 0, y: y + 4, scale: 0.72 }),
          fill(
            `M-10 ${num(y + 12)}L-34 ${num(y + 104)}L-4 ${num(y + 86)}L0 ${num(y + 20)}L4 ${num(y + 86)}L34 ${num(y + 104)}L10 ${num(y + 12)}Z`,
            dark(c.accent, 0.1),
            5,
          ),
        ],
        sleeve: arm({ to: 0.86, more: [22, 30, 30], puff: 10, cuff: [0.13, t] }),
      };
    }
    case 'jersey':
      return {
        body: [
          ...shirtBody(b, y1, 20, a, [
            bar(`M0 ${num(b.neck)}V${num(y1 + 60)}`, WHITE, 8),
            bar(`M0 ${num(b.neck)}V${num(y1 + 60)}`, dark(a, 0.4), 3),
          ]),
          bar(
            `M${num(-widthAt(b, y1) - 15)} ${num(y1 - 2)}Q0 ${num(y1 + 32)} ${num(widthAt(b, y1) + 15)} ${num(y1 - 2)}`,
            t,
            20,
          ),
        ],
        collar: standCollar(b, t, 50, 5),
        sleeve: (l) => [
          ...sleeve(b, l, { color: a, to: 2, more: [26, 32, 22], cuff: [0.12, t] }),
          fill(
            l.path(0.05, 1.86, () => 9),
            WHITE,
          ),
        ],
      };
    case 'crop':
      return {
        body: [
          ...shirtBody(b, b.bust + 120, 12, a, [], { folds: false }),
          bar(
            `M${num(-widthAt(b, b.bust + 120) - 10)} ${num(b.bust + 118)}Q0 ${num(b.bust + 150)} ${num(widthAt(b, b.bust + 120) + 10)} ${num(b.bust + 118)}`,
            t,
            12,
          ),
          ...neckline('u', 16, t, 22),
        ],
        sleeve: arm({ to: 0.5, more: [20, 26, 30], cuff: [0.06, t] }),
      };
    case 'offshoulder':
      return {
        body: [
          ...cel(tube(b, b.shoulder + 62, y1, 8, curved(), 14), a, [
            shadeSide(b, b.shoulder, y1, 8, deep),
            ...pair([
              bar(
                `M${num(b.wChest * 0.4)} ${num(chest + 60)}Q${num(b.wChest * 0.7)} ${num(chest + 74)} ${num(b.wChest)} ${num(chest + 40)}`,
                deep,
                6,
              ),
            ]),
          ]),
        ],
        collar: [
          fill(
            `M${num(-b.wShoulder - 26)} ${num(b.shoulder + 50)}Q0 ${num(b.shoulder + 100)} ${num(b.wShoulder + 26)} ${num(b.shoulder + 50)}L${num(b.wShoulder + 34)} ${num(b.shoulder + 126)}${waved(7, 16, 40)(b.wShoulder + 34, b.shoulder + 126)}Z`,
            light(a, 0.3),
            6,
          ),
          bar(
            `M${num(-b.wShoulder - 24)} ${num(b.shoulder + 54)}Q0 ${num(b.shoulder + 104)} ${num(b.wShoulder + 24)} ${num(b.shoulder + 54)}`,
            t,
            8,
          ),
        ],
        sleeve: (l) => {
          const w = (v: number) => b.arm[0] + 34 + Math.sin(((v - 0.3) / 0.7) * Math.PI) * 26;
          return cel(l.path(0.3, 1, w), a, [fill(l.shade(0.3, 1, w), deep)]);
        },
      };
    case 'halter':
      return {
        body: [
          ...cel(tube(b, b.shoulder + 96, y1, 5, curved(), -10), a, [
            shadeSide(b, b.shoulder, y1, 5, deep),
            ...pair([
              bar(
                `M4 ${num(chest + 40)}Q${num(b.wChest * 0.5)} ${num(chest + 70)} ${num(b.wChest)} ${num(chest + 30)}`,
                deep,
                6,
              ),
            ]),
          ]),
          ...pair([
            fill(
              `M0 ${num(b.shoulder + 90)}L${num(b.wNeck - 4)} ${num(b.neck - 8)}H${num(b.wNeck + 12)}L${num(b.wChest * 0.86)} ${num(b.shoulder + 118)}Z`,
              a,
              5,
            ),
          ]),
          bar(
            `M${num(-b.wNeck - 6)} ${num(b.neck - 6)}Q0 ${num(b.neck + 22)} ${num(b.wNeck + 6)} ${num(b.neck - 6)}`,
            t,
            14,
          ),
        ],
      };
    case 'kimono': {
      const low = b.waist - 6;
      return {
        body: [
          ...shirtBody(b, y1 + 30, 16, a, [], { folds: false }),
          ...opening(b, 'v', 60, c, 6),
          fill(
            `M${num(-b.wNeck - 14)} ${num(b.neck - 26)}L${num(-b.wNeck + 14)} ${num(b.neck - 30)}L${num(b.wWaist * 0.7)} ${num(low)}H${num(b.wWaist * 0.24)}Z`,
            dark(t, 0.08),
            4,
          ),
          fill(
            `M${num(b.wNeck + 14)} ${num(b.neck - 26)}L${num(b.wNeck - 14)} ${num(b.neck - 30)}L${num(-b.wWaist * 0.62)} ${num(low)}H${num(-b.wWaist * 0.1)}Z`,
            t,
            4,
          ),
          bar(
            `M${num(b.wNeck - 14)} ${num(b.neck - 28)}L${num(-b.wWaist * 0.62)} ${num(low)}`,
            light(t, 0.7),
            8,
          ),
        ],
        sleeve: (l) => [
          ...hangingSleeve(b, l, a, t, b.arm[0] * 3.4),
          ...sleeve(b, l, { color: a, to: 1.76, more: [26, 34, 40] }),
        ],
      };
    }
    case 'qipao':
      return {
        body: [
          ...shirtBody(b, y1, 5, a, [
            ...pair([
              bar(
                `M${num(b.wWaist)} ${num(b.waist - 40)}Q${num(b.wWaist * 0.5)} ${num(b.waist)} 0 ${num(b.waist + 6)}`,
                deep,
                5,
              ),
            ]),
          ]),
          bar(
            `M4 ${num(b.neck + 34)}C${num(20)} ${num(b.shoulder + 70)} ${num(b.wChest * 0.7)} ${num(b.shoulder + 60)} ${num(b.wChest * 0.98)} ${num(chest + 10)}`,
            t,
            8,
          ),
          ...[
            [16, b.shoulder + 40],
            [b.wChest * 0.62, b.shoulder + 72],
          ].map(([x, y]) =>
            group(
              [
                bar('M-24 -3Q0 -12 24 -3M-24 5Q0 12 24 5', t, 6),
                circle(0, 0, 7, { fill: c.accent }),
              ],
              { x, y, rotate: 24 },
            ),
          ),
        ],
        collar: [
          ...standCollar(b, a, 52),
          bar(
            `M${num(-b.wNeck - 8)} ${num(b.neck - 38)}Q0 ${num(b.neck - 10)} ${num(b.wNeck + 8)} ${num(b.neck - 38)}`,
            t,
            7,
          ),
        ],
        sleeve: arm({ to: 0.34, more: [14, 22, 26], cuff: [0.06, t] }),
      };
    case 'tang':
      return {
        body: [
          ...shirtBody(b, y1 + 24, 20, a, [bar(`M0 ${num(b.neck)}V${num(y1 + 80)}`, deep, 5)]),
          ...rows(b.shoulder + 40, y1 - 20, 5).map((y) =>
            group(
              [bar('M-34 -4Q0 -12 34 -4M-34 6Q0 12 34 6', t, 6), circle(0, 0, 8, { fill: t })],
              { x: 0, y },
            ),
          ),
        ],
        collar: standCollar(b, t, 48, 4),
        sleeve: arm({ to: 1.94, more: [24, 34, 40], cuff: [0.13, t] }),
      };
    case 'corset':
      return {
        body: [
          ...cel(
            tube(
              b,
              b.shoulder + 100,
              b.waist + 70,
              5,
              (w, y) => `L0 ${num(y + 46)}L${num(-w)} ${num(y)}`,
              -14,
            ),
            a,
            [
              shadeSide(b, b.shoulder, b.waist + 120, 5, deep),
              ...pair([
                bar(
                  `M${num(b.wChest * 0.62)} ${num(b.shoulder + 90)}Q${num(b.wWaist * 0.62)} ${num(b.waist)} ${num(b.wWaist * 0.8)} ${num(b.waist + 120)}`,
                  dark(a, 0.26),
                  5,
                ),
              ]),
            ],
          ),
          ...rows(chest + 30, b.waist + 40, 6).map((y) =>
            bar(`M-26 ${num(y - 12)}L26 ${num(y + 12)}M26 ${num(y - 12)}L-26 ${num(y + 12)}`, t, 5),
          ),
          fill(
            `M${num(-b.wChest - 5)} ${num(b.shoulder + 96)}Q0 ${num(b.shoulder + 74)} ${num(b.wChest + 5)} ${num(b.shoulder + 96)}V${num(b.shoulder + 118)}${waved(8, 12, -10)(b.wChest + 5, b.shoulder + 118)}Z`,
            light(t, 0.4),
            4,
          ),
        ],
      };
    case 'tunic':
      return {
        body: [
          ...shirtBody(b, b.hip + 40, (y) => 16 + Math.max(0, y - b.waist) * 0.12, a),
          ...neckline('v', 46, t),
          bar(
            `M-22 ${num(b.neck + 40)}L22 ${num(b.neck + 60)}M22 ${num(b.neck + 40)}L-22 ${num(b.neck + 60)}`,
            c.accent,
            5,
          ),
          bar(
            `M${num(-widthAt(b, b.hip) - 34)} ${num(b.hip + 32)}Q0 ${num(b.hip + 66)} ${num(widthAt(b, b.hip) + 34)} ${num(b.hip + 32)}`,
            t,
            14,
          ),
        ],
        sleeve: arm({ to: 1.9, more: [22, 34, 42], cuff: [0.1, t] }),
      };
    case 'gakuran':
      return {
        body: [
          ...shirtBody(b, y1 + 20, 18, a, [bar(`M0 ${num(b.neck)}V${num(y1 + 90)}`, deep, 5)]),
          ...buttons(0, rows(b.shoulder + 44, y1 - 10, 5), c.metal, 10),
          ...pair([bar(`M${num(b.wChest * 0.3)} ${num(chest)}H${num(b.wChest * 0.74)}`, deep, 6)]),
        ],
        collar: [...standCollar(b, a, 54, 3), circle(26, b.neck - 6, 6, { fill: c.metal })],
        sleeve: arm({ to: 1.98, more: [22, 26, 24], cuff: [0.03, dark(a, 0.3)] }),
      };
    case 'vest':
      return {
        body: [
          ...shirtBody(b, y1 - 20, 11, t),
          ...opening(b, 'v', 2, { ...c }, 2),
          ...pair([
            ...cel(
              `M${num(b.wNeck + 36)} ${num(b.neck + 18)}L${num(b.wShoulder * 0.72)} ${num(b.shoulder)}C${num(b.wChest * 0.86)} ${num(b.shoulder + 90)} ${num(b.wChest + 10)} ${num(chest - 40)} ${num(b.wChest + 14)} ${num(chest)}Q${num(b.wWaist + 10)} ${num(b.waist - 30)} ${num(widthAt(b, b.waist + 50) + 14)} ${num(b.waist + 50)}L30 ${num(b.waist + 96)}L0 ${num(b.waist + 40)}V${num(chest + 40)}Z`,
              a,
              [fill(`M${num(b.wWaist * 0.5)} 0H400V1200H${num(b.wWaist * 0.44)}Z`, deep)],
            ),
          ]),
          ...buttons(12, rows(chest + 60, b.waist + 26, 4), c.metal, 7.5),
        ],
        collar: [
          ...shirtCollar(b, light(t, 0.35)),
          fill(
            `M-15 ${num(b.neck + 34)}H15L11 ${num(b.neck + 62)}H-11ZM-11 ${num(b.neck + 62)}H11L22 ${num(chest + 26)}L0 ${num(chest + 52)}L-22 ${num(chest + 26)}Z`,
            c.accent,
            4,
          ),
        ],
        sleeve: arm({ color: t, to: 1.98, more: [18, 22, 16], cuff: [0.14, light(t, 0.3)] }),
      };
    case 'maid':
    case 'lolita': {
      const maid = id === 'maid';
      const front = maid ? WHITE : t;
      return {
        body: [
          ...shirtBody(b, b.waist + 40, 8, a),
          fill(
            `M${num(-b.wChest * 0.62)} ${num(b.shoulder + 84)}H${num(b.wChest * 0.62)}L${num(b.wWaist * 0.7)} ${num(b.waist + 40)}H${num(-b.wWaist * 0.7)}Z`,
            front,
            5,
          ),
          ...(maid
            ? pair([
                fill(
                  `M${num(b.wNeck + 34)} ${num(b.shoulder - 18)}L${num(b.wChest * 0.6)} ${num(b.shoulder + 90)}L${num(b.wWaist * 0.72)} ${num(b.waist)}L${num(b.wWaist * 0.98)} ${num(b.waist - 40)}Q${num(b.wChest * 1.18)} ${num(chest - 30)} ${num(b.wShoulder * 0.98)} ${num(b.shoulder + 10)}Q${num(b.wShoulder * 0.7)} ${num(b.shoulder - 40)} ${num(b.wNeck + 34)} ${num(b.shoulder - 18)}Z`,
                  WHITE,
                  6,
                ),
                bar(
                  `M${num(b.wChest * 0.74)} ${num(b.shoulder + 70)}L${num(b.wShoulder * 0.9)} ${num(b.shoulder + 10)}M${num(b.wChest * 0.76)} ${num(chest - 6)}L${num(b.wChest * 1.06)} ${num(chest - 40)}`,
                  dark(WHITE, 0.14),
                  5,
                ),
              ])
            : rows(b.shoulder + 118, b.waist - 6, 4).map((y) =>
                group(bowShape(c.accent, dark(c.accent)), { x: 0, y, scale: 0.26 }),
              )),
        ],
        collar: maid
          ? [
              ...standCollar(b, WHITE, 40),
              group(bowShape(c.accent, dark(c.accent)), { x: 0, y: b.shoulder + 34, scale: 0.62 }),
            ]
          : [
              fill(
                `M${num(-b.wNeck - 40)} ${num(b.neck - 6)}Q0 ${num(b.neck + 60)} ${num(b.wNeck + 40)} ${num(b.neck - 6)}L${num(b.wNeck + 62)} ${num(b.shoulder + 26)}${waved(7, 14, 40)(b.wNeck + 62, b.shoulder + 26)}Z`,
                WHITE,
                6,
              ),
              group(bowShape(c.accent, dark(c.accent)), { x: 0, y: b.shoulder + 40, scale: 0.7 }),
            ],
        sleeve: arm(
          maid
            ? { to: 0.7, more: [26, 40, 24], puff: 34, cuff: [0.1, WHITE] }
            : { to: 1.92, more: [28, 24, 40], puff: 20, cuff: [0.12, WHITE] },
        ),
      };
    }
    case 'priest':
      return {
        body: [
          ...shirtBody(b, y1 + 20, 14, a, [bar(`M0 ${num(b.neck)}V${num(y1 + 90)}`, deep, 5)]),
          ...buttons(0, rows(b.shoulder + 50, y1, 8), dark(a, 0.4), 6),
        ],
        collar: [
          ...standCollar(b, a, 50),
          fill(
            `M-22 ${num(b.neck - 26)}Q0 ${num(b.neck - 18)} 22 ${num(b.neck - 26)}L22 ${num(b.neck + 20)}Q0 ${num(b.neck + 28)} -22 ${num(b.neck + 20)}Z`,
            WHITE,
            3,
          ),
        ],
        sleeve: arm({ to: 2, more: [18, 24, 24], cuff: [0.12, dark(a, 0.14)] }),
      };
    case 'armor': {
      const m = c.metal;
      const md = dark(m, 0.24);
      return {
        body: [
          ...shirtBody(b, y1, 10, a),
          ...cel(
            trunk(
              b,
              b.waist - 10,
              16,
              (w, y) => `L0 ${num(y + 56)}L${num(-w)} ${num(y)}`,
              b.wNeck + 18,
            ),
            m,
            [
              fill(`M14 0H500V1200H14Z`, md),
              fill(
                `M${num(-b.wChest)} ${num(chest - 70)}Q${num(-b.wChest * 0.4)} ${num(chest - 110)} ${num(-b.wChest * 0.2)} ${num(chest)}Q${num(-b.wChest * 0.7)} ${num(chest + 20)} ${num(-b.wChest)} ${num(chest - 70)}Z`,
                light(m, 0.5),
              ),
              bar(`M0 ${num(b.neck)}V${num(b.waist + 60)}`, light(m, 0.5), 6),
            ],
          ),
          ...rows(b.waist + 6, b.waist + 66, 2).map((y, i) =>
            fill(tube(b, y, y + 44, 14 + i * 5), i ? dark(m, 0.1) : m, 3),
          ),
          bar(
            `M${num(-b.wNeck - 18)} ${num(b.neck + 2)}Q0 ${num(b.neck + 52)} ${num(b.wNeck + 18)} ${num(b.neck + 2)}`,
            t,
            16,
          ),
        ],
        collar: standCollar(b, dark(a, 0.1), 44),
        sleeve: (l) => {
          const w = (v: number) => b.arm[0] + 62 - Math.abs(v - 0.12) * 60;
          const f = (v: number) => b.arm[1] + 30 - (v - 1) * 14;
          const e = l.at(1);
          return [
            ...sleeve(b, l, { color: a, to: 2, more: [10, 12, 12] }),
            ...cel(l.path(1.08, 1.96, f), m, [fill(l.shade(1.08, 1.96, f), md)]),
            circle(e.x, e.y, b.arm[1] * 0.62, { fill: m }),
            circle(e.x + 6, e.y + 4, b.arm[1] * 0.3, { fill: md }),
            ...cel(l.path(0, 0.5, w), m, [
              fill(l.shade(0, 0.5, w), md),
              fill(
                l.path(0.24, 0.3, (v) => w(v) + 20),
                t,
              ),
            ]),
          ];
        },
      };
    }
    case 'chain': {
      const ring = (color: string) => {
        let d = '';
        for (let y = b.shoulder; y < y1 + 60; y += 26)
          for (let x = -300 + ((y / 26) % 2) * 13; x < 300; x += 26)
            d += `M${num(x)} ${num(y)}q8 12 16 0`;
        return bar(d, color, 4);
      };
      return {
        body: [
          ...shirtBody(
            b,
            b.hip + 10,
            12,
            mix(c.metal, '#5a6070', 0.3),
            [ring(dark(c.metal, 0.5))],
            { folds: false },
          ),
          ...cel(
            `M${num(-b.wChest * 0.72)} ${num(b.shoulder - 30)}H${num(b.wChest * 0.72)}L${num(b.wWaist * 0.86)} ${num(b.hip + 60)}Q0 ${num(b.hip + 90)} ${num(-b.wWaist * 0.86)} ${num(b.hip + 60)}Z`,
            a,
            [fill(`M${num(b.wChest * 0.24)} 0H400V1400H${num(b.wChest * 0.2)}Z`, deep)],
          ),
          fill(
            `M0 ${num(chest - 60)}L34 ${num(chest - 40)}V${num(chest + 20)}L0 ${num(chest + 54)}L-34 ${num(chest + 20)}V${num(chest - 40)}Z`,
            t,
            5,
          ),
        ],
        collar: standCollar(b, mix(c.metal, '#5a6070', 0.3), 40),
        sleeve: (l) => [
          ...sleeve(b, l, {
            color: mix(c.metal, '#5a6070', 0.3),
            to: 1.3,
            more: [18, 22, 20],
            cuff: [0.05, dark(c.metal, 0.4)],
          }),
          ...cel(
            l.path(1.3, 1.95, (v) => b.arm[1] + 20 - (v - 1) * 10),
            t,
            [
              fill(
                l.shade(1.3, 1.95, (v) => b.arm[1] + 20 - (v - 1) * 10),
                dark(t),
              ),
            ],
          ),
        ],
      };
    }
    case 'bodysuit':
      return {
        body: [
          ...shirtBody(
            b,
            b.crotch,
            4,
            a,
            [
              ...pair([
                bar(
                  `M${num(b.wNeck + 10)} ${num(b.neck + 20)}C${num(b.wChest * 0.9)} ${num(b.shoulder + 60)} ${num(b.wChest * 0.3)} ${num(b.bust + 120)} ${num(b.wWaist * 0.6)} ${num(b.waist + 40)}L${num(b.wHip * 0.5)} ${num(b.crotch)}`,
                  t,
                  11,
                ),
              ]),
            ],
            { folds: false },
          ),
          circle(0, chest - 40, 20, { fill: light(c.accent, 0.5) }),
          circle(0, chest - 40, 12, { fill: c.accent }),
        ],
        collar: standCollar(b, t, 54),
        sleeve: (l) => [
          ...sleeve(b, l, { color: a, to: 2, more: [6, 8, 8], cuff: [0.1, t] }),
          fill(
            l.path(0.1, 1.8, () => 9),
            t,
          ),
        ],
      };
    case 'wraps': {
      const band = (ys: number[], color: string) =>
        ys.map((y, i) =>
          bar(`M-300 ${num(y + (i % 2 ? 22 : -14))}L300 ${num(y + (i % 2 ? -14 : 22))}`, color, 5),
        );
      return {
        body: cel(tube(b, b.shoulder + 80, b.waist - 30, 5, curved(8), 0), a, [
          shadeSide(b, b.shoulder, b.waist, 5, deep),
          ...band(rows(b.shoulder + 90, b.waist - 20, 7), deep),
        ]),
        sleeve: (l) => {
          const w = (v: number) => b.arm[1] + 10 - (v - 1) * 10;
          return cel(l.path(1.1, 1.98, w), a, [
            fill(l.shade(1.1, 1.98, w), deep),
            ...rows(1.2, 1.9, 5).map((t0) =>
              fill(
                l.path(t0, t0 + 0.03, () => 90),
                deep,
              ),
            ),
          ]);
        },
      };
    }
  }
}
void rect;
