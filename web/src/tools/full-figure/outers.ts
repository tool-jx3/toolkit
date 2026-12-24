/** 外套與披風：穿在上衣外面 */
import { bowShape, light, WHITE } from '@/core/flat/draw';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle, rect } from '@/core/vector/kit';
import {
  type Body,
  cel,
  curved,
  type Ease,
  half,
  shadeSide,
  side,
  trunk,
  tube,
  waved,
  widthAt,
} from './body';
import {
  bar,
  type Colors,
  dark,
  fill,
  type Garment,
  group,
  hangingSleeve,
  lapel,
  pair,
  rows,
  type SleeveSpec,
  sleeve,
} from './kit';

export const OUTERS = [
  'none',
  'blazer',
  'suit',
  'cardigan',
  'bomber',
  'leather',
  'coat',
  'trench',
  'labcoat',
  'tailcoat',
  'haori',
  'uniform',
  'hooded',
  'cape',
  'capelet',
  'robe',
  'poncho',
  'fur',
  'draped',
  'apron',
  'vestfur',
  'raincoat',
] as const;
export type OuterId = (typeof OUTERS)[number];

export function outer(id: OuterId, b: Body, c: Colors): Garment | null {
  const a = c.outer;
  const t = c.outer2;
  const deep = dark(a, 0.17);
  const lining = dark(a, 0.42);
  /** 打開的前襟，左右各一片 */
  const open = (
    y1: number,
    ease: Ease,
    gap: readonly [number, number],
    inside: readonly Shape[] = [],
    round = 0,
  ): Shape[] =>
    pair(
      cel(half(b, y1, ease, gap, round), a, [
        shadeSide(b, b.shoulder, y1 + 60, ease, deep, 0.68),
        bar(
          `M${num(gap[0] + 9)} ${num(b.shoulder + 30)}V${num(b.bust)}L${num(gap[1] + 9)} ${num(y1 + 40)}`,
          deep,
          5,
        ),
        ...inside,
      ]),
    );
  /** 右邊那片在上面、扣起來 */
  const shut = (y1: number, ease: Ease, inside: readonly Shape[] = [], hem = curved()): Shape[] =>
    cel(trunk(b, y1, ease, hem), a, [
      shadeSide(b, b.shoulder, y1 + 60, ease, deep, 0.56),
      ...inside,
    ]);
  const arm =
    (s: Omit<SleeveSpec, 'color'> & { color?: string }) =>
    (l: Parameters<NonNullable<Garment['sleeve']>>[0]) =>
      sleeve(b, l, { color: a, ...s });
  /** 外套後面看得到的裡面 */
  const inside = (y1: number, ease: Ease, color = lining): Shape[] => {
    const pts = side(b, b.waist, y1, ease);
    const [x, y] = pts[pts.length - 1]!;
    return [
      fill(
        `M${num(-b.wWaist)} ${num(b.waist)}L${num(-x + 8)} ${num(y - 10)}Q0 ${num(y - 34)} ${num(x - 8)} ${num(y - 10)}L${num(b.wWaist)} ${num(b.waist)}Z`,
        color,
        3,
      ),
    ];
  };
  const pocket = (y: number, flap = true): Shape[] => [
    rect(b.wWaist * 0.62, y, b.wHip * 0.46, flap ? 26 : 8, {
      fill: flap ? dark(a, 0.1) : deep,
      radius: 5,
    }),
    ...(flap
      ? [bar(`M${num(b.wWaist * 0.62)} ${num(y + 27)}h${num(b.wHip * 0.46)}`, deep, 4)]
      : []),
  ];
  const flare =
    (more: number, from = b.waist): Ease =>
    (y) =>
      20 + Math.max(0, y - from) * more;
  /** 披在肩上往下的一整片 */
  const cloak = (y1: number, wide: number, color: string, hem = waved(8, 22, 24)): string => {
    const x = b.wShoulder + wide;
    return `M${num(-b.wNeck - 20)} ${num(b.neck - 10)}C${num(-b.wShoulder)} ${num(b.shoulder - 40)} ${num(-b.wShoulder - 34)} ${num(b.shoulder + 40)} ${num(-b.wShoulder - 44)} ${num(b.shoulder + 130)}Q${num(-x + 16)} ${num((b.shoulder + y1) / 2 + 80)} ${num(-x)} ${num(y1)}${hem(-x, y1)}Q${num(x - 16)} ${num((b.shoulder + y1) / 2 + 80)} ${num(b.wShoulder + 44)} ${num(b.shoulder + 130)}C${num(b.wShoulder + 34)} ${num(b.shoulder + 40)} ${num(b.wShoulder)} ${num(b.shoulder - 40)} ${num(b.wNeck + 20)} ${num(b.neck - 10)}Z${color && ''}`;
  };
  const cloakBack = (y1: number, wide: number, color: string): Shape[] => {
    const d = cloak(y1, wide, color);
    const x = b.wShoulder + wide;
    return cel(d, color, [
      ...[-0.8, -0.5, -0.2, 0.15, 0.45, 0.78].map((k) =>
        fill(
          `M${num(b.wShoulder * k)} ${num(b.shoulder + 100)}Q${num(x * k)} ${num((b.shoulder + y1) / 2)} ${num(x * k)} ${num(y1 + 60)}H${num(x * k + 44)}Q${num(x * k + 20)} ${num((b.shoulder + y1) / 2)} ${num(b.wShoulder * k)} ${num(b.shoulder + 100)}Z`,
          dark(color, 0.17),
        ),
      ),
    ]);
  };
  /** 肩上的一圈（披肩、斗篷的上緣） */
  const mantle = (
    y1: number,
    more: number,
    color: string,
    hem = curved(26),
    notch = 0,
  ): Shape[] => {
    const x = b.wShoulder + more;
    const d = `M${num(-b.wNeck - 16)} ${num(b.neck - 14)}C${num(-b.wShoulder * 0.8)} ${num(b.shoulder - 50)} ${num(-b.wShoulder - 20)} ${num(b.shoulder - 10)} ${num(-x)} ${num(y1)}${hem(-x, y1)}C${num(b.wShoulder + 20)} ${num(b.shoulder - 10)} ${num(b.wShoulder * 0.8)} ${num(b.shoulder - 50)} ${num(b.wNeck + 16)} ${num(b.neck - 14)}Q0 ${num(b.neck + 50)} ${num(-b.wNeck - 16)} ${num(b.neck - 14)}Z`;
    return cel(d, color, [
      fill(
        `M${num(b.wNeck + 30)} ${num(b.neck)}Q${num(b.wShoulder * 0.72)} ${num(b.shoulder + 60)} ${num(b.wShoulder * 0.76)} ${num(y1 + 80)}H${num(x + 80)}V${num(b.neck)}Z`,
        dark(color, 0.17),
      ),
      ...(notch
        ? [
            fill(
              `M0 ${num(b.neck + 20)}L${num(-notch)} ${num(y1 + 90)}H${num(notch)}Z`,
              dark(color, 0.3),
            ),
          ]
        : []),
    ]);
  };
  const fluff = (y: number, w: number, r: number, color: string, n = 9, dip = 46): Shape[] => {
    const at = Array.from({ length: n }, (_, i) => {
      const k = (i / (n - 1)) * 2 - 1;
      return [k * w, y + dip * (1 - k * k)] as const;
    });
    return [
      ...at.map(([x, yy]) => circle(x, yy, r, { fill: color })),
      ...at.map(([x, yy], i) =>
        i % 2
          ? circle(x + r * 0.3, yy + r * 0.34, r * 0.3, { fill: dark(color, 0.1) })
          : circle(x - r * 0.3, yy + r * 0.1, r * 0.24, { fill: dark(color, 0.08) }),
      ),
    ];
  };
  switch (id) {
    case 'none':
      return null;
    case 'blazer':
    case 'suit': {
      const suit = id === 'suit';
      const y1 = b.hip + 24;
      return {
        back: inside(y1, 18),
        body: open(
          y1,
          22,
          [40, suit ? 16 : 34],
          [
            ...pocket(b.waist + 96),
            ...(suit
              ? [
                  bar(
                    `M${num(b.wChest * 0.4)} ${num(b.bust - 34)}h${num(b.wChest * 0.4)}`,
                    light(t, 0.4),
                    11,
                  ),
                ]
              : []),
          ],
          60,
        ).concat([
          circle(suit ? 16 : 20, b.waist - 10, 10, { fill: suit ? dark(a, 0.4) : c.metal }),
          circle(suit ? 14 : 20, b.waist + 54, 10, { fill: suit ? dark(a, 0.4) : c.metal }),
        ]),
        collar: [
          ...lapel(b, suit ? dark(a, 0.1) : a, b.waist - 30, suit ? 1 : 0.92),
          ...(suit
            ? []
            : [
                group(
                  [
                    fill('M-26 -28H26V10Q22 34 0 44Q-22 34 -26 10Z', t, 4),
                    bar('M-12 -8H12M0 -20V24', light(t, 0.7), 6),
                  ],
                  { x: b.wChest * 0.7, y: b.bust - 6 },
                ),
              ]),
        ],
        sleeve: arm({ to: 1.96, more: [28, 30, 28], cuff: [0.02, suit ? dark(a, 0.3) : t] }),
      };
    }
    case 'cardigan': {
      const y1 = b.hip + 40;
      return {
        back: inside(y1, 26),
        body: [
          ...open(
            y1,
            30,
            [54, 40],
            [
              bar(`M${num(b.wWaist * 0.4)} ${num(y1 - 8)}H400`, dark(a, 0.12), 38),
              rect(b.wWaist * 0.56, b.waist + 90, b.wHip * 0.5, 90, {
                fill: dark(a, 0.1),
                radius: 8,
              }),
            ],
          ),
          ...pair([
            bar(
              `M${num(b.wNeck + 14)} ${num(b.neck - 10)}Q${num(56)} ${num(b.shoulder + 60)} 54 ${num(b.bust + 10)}L42 ${num(y1 + 20)}`,
              dark(a, 0.12),
              26,
            ),
          ]),
          ...rows(b.bust + 60, y1 - 30, 4).map((y) => circle(46, y, 9, { fill: t })),
        ],
        sleeve: arm({ to: 2.08, more: [36, 44, 34], cuff: [0.14, dark(a, 0.12)] }),
      };
    }
    case 'bomber': {
      const y1 = b.waist + 76;
      return {
        back: inside(y1, 30),
        body: [
          ...open(
            y1,
            (y) => 32 + Math.max(0, y - b.waist) * 0.1,
            [44, 36],
            [
              bar(
                `M${num(b.wWaist * 0.5)} ${num(b.waist - 20)}L${num(b.wWaist * 0.86)} ${num(b.waist + 40)}`,
                deep,
                7,
              ),
            ],
          ),
          ...pair([
            fill(
              `M34 ${num(y1 - 4)}Q${num(b.wWaist)} ${num(y1 + 6)} ${num(widthAt(b, y1) + 30)} ${num(y1 - 16)}L${num(widthAt(b, y1) + 20)} ${num(y1 + 34)}Q${num(b.wWaist)} ${num(y1 + 54)} 34 ${num(y1 + 44)}Z`,
              t,
              4,
            ),
          ]),
        ],
        collar: pair([
          fill(
            `M${num(b.wNeck + 8)} ${num(b.neck - 38)}Q${num(b.wNeck + 34)} ${num(b.neck - 6)} ${num(b.wNeck + 26)} ${num(b.neck + 16)}Q60 ${num(b.shoulder + 40)} 44 ${num(b.shoulder + 80)}Q34 ${num(b.shoulder + 20)} ${num(b.wNeck + 8)} ${num(b.neck - 38)}Z`,
            t,
            6,
          ),
        ]),
        sleeve: (l) => [
          ...sleeve(b, l, { color: light(t, 0.25), to: 2, more: [40, 50, 34], cuff: [0.12, t] }),
        ],
      };
    }
    case 'leather': {
      const y1 = b.waist + 60;
      return {
        back: inside(y1, 18),
        body: open(
          y1,
          20,
          [58, 50],
          [
            bar(
              `M${num(b.wChest * 0.9)} ${num(b.bust - 60)}L${num(b.wChest * 0.4)} ${num(b.bust + 40)}M${num(b.wWaist * 0.62)} ${num(b.waist - 40)}L${num(b.wWaist * 0.9)} ${num(b.waist + 10)}`,
              c.metal,
              6,
            ),
            bar(`M40 ${num(y1 + 4)}H400`, dark(a, 0.3), 26),
          ],
        ),
        collar: [
          ...lapel(b, light(a, 0.1), b.bust + 90, 1.08),
          ...pair([
            circle(b.wChest * 0.5, b.shoulder + 78, 7, { fill: c.metal }),
            circle(b.wShoulder * 0.86, b.shoulder + 6, 8, { fill: c.metal }),
            circle(b.wShoulder * 0.72, b.shoulder - 6, 8, { fill: c.metal }),
          ]),
        ],
        sleeve: arm({ to: 1.98, more: [24, 28, 22], cuff: [0.03, c.metal] }),
      };
    }
    case 'coat':
    case 'trench':
    case 'labcoat': {
      const y1 = b.crotch + (b.knee - b.crotch) * (id === 'trench' ? 0.9 : 0.74);
      const e = flare(id === 'trench' ? 0.12 : 0.07);
      const trench = id === 'trench';
      return {
        back: inside(y1, e, dark(a, id === 'labcoat' ? 0.24 : 0.42)),
        body: [
          ...open(y1, e, trench ? [34, 60] : [46, 56], [
            ...pocket(b.hip - 40, id !== 'labcoat'),
            ...(id === 'labcoat'
              ? [
                  rect(b.wChest * 0.36, b.bust + 10, b.wChest * 0.44, 90, {
                    fill: dark(a, 0.07),
                    radius: 6,
                  }),
                  bar(
                    `M${num(b.wChest * 0.5)} ${num(b.bust - 6)}V${num(b.bust + 40)}`,
                    c.accent,
                    9,
                  ),
                ]
              : []),
          ]),
          ...(trench
            ? [
                fill(tube(b, b.waist - 26, b.waist + 24, 26, curved(6), 6), dark(a, 0.16), 3),
                rect(-26, b.waist - 26, 60, 62, { stroke: c.metal, width: 11, radius: 9 }),
                ...pair(
                  rows(b.bust - 10, b.waist - 70, 2).map((y) =>
                    circle(62, y, 11, { fill: dark(a, 0.42) }),
                  ),
                ),
              ]
            : []),
        ],
        collar: trench
          ? [
              ...lapel(b, light(a, 0.08), b.waist - 60, 1.15),
              ...pair([
                fill(
                  `M${num(b.wShoulder * 0.62)} ${num(b.shoulder - 12)}L${num(b.wShoulder + 14)} ${num(b.shoulder + 10)}L${num(b.wShoulder + 8)} ${num(b.shoulder + 36)}L${num(b.wShoulder * 0.58)} ${num(b.shoulder + 12)}Z`,
                  dark(a, 0.1),
                  5,
                ),
                circle(b.wShoulder * 0.7, b.shoulder + 2, 7, { fill: c.metal }),
              ]),
            ]
          : lapel(b, id === 'labcoat' ? light(a, 0.3) : dark(a, 0.1), b.waist - 40, 1),
        sleeve: arm({
          to: 1.98,
          more: [30, 36, 38],
          ...(trench ? { cuff: [0.09, dark(a, 0.12)] as const } : {}),
        }),
      };
    }
    case 'tailcoat': {
      const tail = b.knee + 40;
      return {
        back: pair(
          cel(
            `M10 ${num(b.waist)}L${num(b.wHip + 14)} ${num(b.hip)}Q${num(b.wHip + 40)} ${num(b.crotch + 200)} ${num(b.wHip * 0.8)} ${num(tail)}Q${num(b.wHip * 0.4)} ${num(tail + 30)} ${num(b.wHip * 0.36)} ${num(tail - 90)}L10 ${num(b.crotch)}Z`,
            dark(a, 0.14),
            [
              fill(
                `M${num(b.wHip * 0.8)} ${num(b.waist)}H500V${num(tail + 60)}H${num(b.wHip * 0.72)}Z`,
                dark(a, 0.32),
              ),
            ],
          ),
        ),
        body: [
          ...pair(
            cel(`${half(b, b.waist + 24, 18, [50, 60])}`, a, [
              shadeSide(b, b.shoulder, b.waist + 60, 18, deep, 0.68),
            ]),
          ),
          ...pair(
            rows(b.bust + 40, b.waist - 10, 3).map((y, i) =>
              circle(84 - i * 4, y, 11, { fill: c.metal }),
            ),
          ),
        ],
        collar: lapel(b, t, b.waist - 20, 1),
        sleeve: arm({ to: 1.95, more: [26, 28, 26], cuff: [0.12, t] }),
      };
    }
    case 'haori': {
      const y1 = b.crotch + 130;
      return {
        back: inside(y1, flare(0.1)),
        body: open(
          y1,
          flare(0.1),
          [56, 74],
          [
            bar(`M66 ${num(b.shoulder)}V${num(b.bust)}L84 ${num(y1 + 60)}`, t, 34),
            ...[
              [0.7, 0.62],
              [0.95, 0.86],
              [0.62, 0.98],
            ].map(([k, m]) =>
              group(
                [
                  circle(0, 0, 34, { stroke: t, width: 6 }),
                  circle(0, 0, 18, { stroke: t, width: 6 }),
                ],
                { x: b.wHip * k!, y: b.shoulder + (y1 - b.shoulder) * m! },
              ),
            ),
          ],
        ).concat([
          bar(`M-56 ${num(b.bust + 60)}Q0 ${num(b.bust + 96)} 56 ${num(b.bust + 60)}`, c.accent, 9),
          circle(0, b.bust + 80, 13, { fill: c.accent }),
          bar(
            `M-6 ${num(b.bust + 90)}L-16 ${num(b.bust + 160)}M6 ${num(b.bust + 90)}L14 ${num(b.bust + 156)}`,
            c.accent,
            10,
          ),
        ]),
        sleeve: (l) => [
          ...hangingSleeve(b, l, a, t, b.arm[0] * 3.8),
          ...sleeve(b, l, { color: a, to: 1.66, more: [38, 46, 52] }),
        ],
      };
    }
    case 'uniform': {
      const y1 = b.hip + 70;
      const e = flare(0.09);
      return {
        back: inside(y1, e),
        body: [
          ...shut(y1, e, [
            bar(
              `M${num(-b.wChest * 0.3)} ${num(b.neck)}V${num(b.waist)}L${num(-b.wWaist * 0.2)} ${num(y1 + 60)}`,
              deep,
              6,
            ),
            ...pair(pocket(b.waist + 90)),
          ]),
          ...pair(
            rows(b.shoulder + 90, b.waist - 60, 3).map((y, i) =>
              circle(b.wChest * (0.44 - i * 0.05), y, 12, { fill: c.metal }),
            ),
          ),
          ...rows(b.shoulder + 90, b.waist - 60, 3).map((y, i) =>
            bar(
              `M${num(-b.wChest * (0.44 - i * 0.05))} ${num(y)}Q0 ${num(y + 26)} ${num(b.wChest * (0.44 - i * 0.05))} ${num(y)}`,
              t,
              7,
            ),
          ),
          fill(tube(b, b.waist - 26, b.waist + 26, 24, curved(6), 6), t, 3),
          rect(-30, b.waist - 26, 60, 60, { fill: c.metal, radius: 9 }),
        ],
        collar: [
          fill(
            `M${num(-b.wNeck - 10)} ${num(b.neck - 38)}Q0 ${num(b.neck - 8)} ${num(b.wNeck + 10)} ${num(b.neck - 38)}L${num(b.wNeck + 16)} ${num(b.neck + 12)}Q0 ${num(b.neck + 58)} ${num(-b.wNeck - 16)} ${num(b.neck + 12)}Z`,
            t,
            5,
          ),
          ...pair([
            fill(
              `M${num(b.wShoulder * 0.5)} ${num(b.shoulder - 22)}L${num(b.wShoulder + 30)} ${num(b.shoulder + 8)}L${num(b.wShoulder + 22)} ${num(b.shoulder + 44)}L${num(b.wShoulder * 0.48)} ${num(b.shoulder + 6)}Z`,
              c.metal,
              6,
            ),
            bar(
              [0, 1, 2, 3, 4]
                .map(
                  (i) => `M${num(b.wShoulder * 0.8 + i * 16)} ${num(b.shoulder + 26 + i * 5)}v36`,
                )
                .join(''),
              dark(c.metal, 0.14),
              7,
            ),
          ]),
          bar(
            `M${num(b.wShoulder * 0.8)} ${num(b.shoulder + 14)}Q${num(b.wShoulder * 0.6)} ${num(b.bust + 40)} 20 ${num(b.shoulder + 60)}M${num(b.wShoulder * 0.8)} ${num(b.shoulder + 14)}Q${num(b.wShoulder * 0.7)} ${num(b.bust + 100)} 20 ${num(b.shoulder + 80)}`,
            c.metal,
            7,
          ),
        ],
        sleeve: arm({ to: 1.97, more: [26, 28, 28], cuff: [0.16, t] }),
      };
    }
    case 'hooded':
    case 'cape': {
      const y1 = id === 'cape' ? b.ankle - 40 : b.knee + 220;
      return {
        back: cloakBack(y1, id === 'cape' ? 190 : 120, id === 'cape' ? a : dark(a, 0.1)),
        body: [],
        collar: [
          ...(id === 'hooded'
            ? [
                ...mantle(b.shoulder + 120, 40, a, waved(6, 16, 30)),
                fill(
                  `M${num(-b.wNeck - 70)} ${num(b.shoulder + 6)}Q0 ${num(b.shoulder + 130)} ${num(b.wNeck + 70)} ${num(b.shoulder + 6)}Q${num(b.wNeck + 30)} ${num(b.neck - 40)} ${num(b.wNeck)} ${num(b.neck - 20)}Q0 ${num(b.neck + 60)} ${num(-b.wNeck)} ${num(b.neck - 20)}Q${num(-b.wNeck - 30)} ${num(b.neck - 40)} ${num(-b.wNeck - 70)} ${num(b.shoulder + 6)}Z`,
                  light(a, 0.12),
                  6,
                ),
              ]
            : [
                ...pair([
                  fill(
                    `M${num(b.wNeck + 14)} ${num(b.neck - 14)}C${num(b.wShoulder * 0.8)} ${num(b.shoulder - 50)} ${num(b.wShoulder + 20)} ${num(b.shoulder - 10)} ${num(b.wShoulder + 44)} ${num(b.shoulder + 90)}Q${num(b.wShoulder * 0.7)} ${num(b.shoulder + 20)} ${num(b.wNeck + 24)} ${num(b.shoulder + 20)}Z`,
                    a,
                    6,
                  ),
                ]),
                fill(
                  `M${num(-b.wNeck - 50)} ${num(b.neck + 4)}Q0 ${num(b.neck + 70)} ${num(b.wNeck + 50)} ${num(b.neck + 4)}L${num(b.wNeck + 54)} ${num(b.neck + 36)}Q0 ${num(b.neck + 106)} ${num(-b.wNeck - 54)} ${num(b.neck + 36)}Z`,
                  t,
                  5,
                ),
              ]),
          fill(
            `M0 ${num(b.shoulder + 14)}L26 ${num(b.shoulder + 44)}L0 ${num(b.shoulder + 78)}L-26 ${num(b.shoulder + 44)}Z`,
            c.metal,
            6,
          ),
          circle(0, b.shoulder + 45, 11, { fill: c.accent }),
        ],
      };
    }
    case 'capelet':
      return {
        body: [],
        collar: [
          ...mantle(b.bust + 50, 62, a, waved(8, 18, 40)),
          fill(
            `M${num(-b.wNeck - 26)} ${num(b.neck - 20)}Q0 ${num(b.neck + 46)} ${num(b.wNeck + 26)} ${num(b.neck - 20)}L${num(b.wNeck + 54)} ${num(b.shoulder + 14)}${waved(6, 12, 40)(b.wNeck + 54, b.shoulder + 14)}Z`,
            t,
            5,
          ),
          group(bowShape(c.accent, dark(c.accent)), { x: 0, y: b.shoulder + 40, scale: 0.7 }),
        ],
      };
    case 'robe': {
      const y1 = b.ankle - 30;
      const e = (y: number) => 22 + Math.max(0, y - b.bust) * 0.13;
      return {
        back: inside(y1, e, dark(t, 0.3)),
        body: open(
          y1,
          e,
          [44, 86],
          [
            bar(`M54 ${num(b.shoulder)}V${num(b.bust)}L96 ${num(y1 + 60)}`, t, 34),
            ...[0.6, 0.9].map((k) =>
              fill(
                `M${num(b.wWaist * k)} ${num(b.waist)}L${num(b.wHip * k * 1.8)} ${num(y1 + 40)}h40Z`,
                deep,
              ),
            ),
            bar(`M0 ${num(y1 - 20)}H700`, t, 22),
          ],
        ),
        collar: [
          ...mantle(b.shoulder + 90, 26, t, curved(40), 0),
          ...fluff(b.neck + 6, b.wNeck + 26, 0.1, t),
        ].slice(0, 2),
        sleeve: (l) => {
          const w = (v: number) => b.arm[0] + 34 + Math.max(0, v - 0.7) ** 1.4 * 100;
          return cel(l.path(-0.12, 1.86, w), a, [
            fill(l.shade(-0.12, 1.86, w), deep),
            fill(
              l.path(1.76, 1.9, (v) => w(v) + 12),
              t,
            ),
          ]);
        },
      };
    }
    case 'poncho': {
      const y1 = b.waist + 60;
      const x = b.wShoulder + 110;
      const d = `M${num(-b.wNeck - 20)} ${num(b.neck - 10)}C${num(-b.wShoulder)} ${num(b.shoulder - 40)} ${num(-b.wShoulder - 60)} ${num(b.shoulder + 60)} ${num(-x)} ${num(y1 - 100)}L0 ${num(y1 + 150)}L${num(x)} ${num(y1 - 100)}C${num(b.wShoulder + 60)} ${num(b.shoulder + 60)} ${num(b.wShoulder)} ${num(b.shoulder - 40)} ${num(b.wNeck + 20)} ${num(b.neck - 10)}Q0 ${num(b.neck + 60)} ${num(-b.wNeck - 20)} ${num(b.neck - 10)}Z`;
      const v = (off: number, color: string, w: number): Shape =>
        bar(
          `M${num(-x - 20)} ${num(y1 - 110 - off)}L0 ${num(y1 + 146 - off)}L${num(x + 20)} ${num(y1 - 110 - off)}`,
          color,
          w,
        );
      return {
        body: [],
        collar: [
          ...cel(d, a, [
            fill(`M20 ${num(b.neck)}L60 ${num(y1 + 200)}H600V${num(b.neck)}Z`, deep),
            v(34, t, 24),
            v(80, light(t, 0.5), 10),
            v(120, c.accent, 18),
            v(300, t, 14),
          ]),
          fill(
            `M${num(-b.wNeck - 30)} ${num(b.neck - 30)}Q0 ${num(b.neck + 30)} ${num(b.wNeck + 30)} ${num(b.neck - 30)}L${num(b.wNeck + 40)} ${num(b.neck + 22)}Q0 ${num(b.neck + 90)} ${num(-b.wNeck - 40)} ${num(b.neck + 22)}Z`,
            t,
            6,
          ),
        ],
      };
    }
    case 'fur': {
      const y1 = b.crotch + 200;
      const e = flare(0.09);
      const f = light(t, 0.55);
      return {
        back: inside(y1, e),
        body: [
          ...open(y1, e, [40, 50], pocket(b.hip - 50)),
          ...pair([
            bar(`M40 ${num(b.shoulder + 60)}V${num(b.bust)}L54 ${num(y1 + 14)}`, f, 44),
            bar(
              `M54 ${num(y1 + 16)}Q${num(b.wHip * 0.8)} ${num(y1 + 30)} ${num(widthAt(b, y1) + 20 + (y1 - b.waist) * 0.09)} ${num(y1 - 6)}`,
              f,
              44,
            ),
          ]),
        ],
        collar: fluff(b.neck + 8, b.wNeck + 84, 46, f, 9, 60),
        sleeve: (l) => [
          ...sleeve(b, l, { color: a, to: 1.9, more: [34, 38, 36] }),
          fill(
            l.path(1.8, 1.98, () => b.arm[2] + 60),
            f,
            12,
          ),
        ],
      };
    }
    case 'draped': {
      /* 外套只披在肩上，袖子空的 */
      const y1 = b.crotch + 120;
      return {
        back: cloakBack(y1, 40, a).concat(
          fill(
            `M${num(-b.wChest)} ${num(b.shoulder)}L${num(-b.wShoulder - 10)} ${num(y1 - 20)}H${num(b.wShoulder + 10)}L${num(b.wChest)} ${num(b.shoulder)}Z`,
            lining,
          ),
        ),
        body: [],
        collar: pair([
          ...cel(
            `M${num(b.wNeck + 12)} ${num(b.neck - 14)}C${num(b.wShoulder * 0.7)} ${num(b.shoulder - 46)} ${num(b.wShoulder + 40)} ${num(b.shoulder - 14)} ${num(b.wShoulder + 58)} ${num(b.shoulder + 70)}Q${num(b.wShoulder + 80)} ${num(b.waist)} ${num(b.wShoulder + 52)} ${num(y1)}Q${num(b.wShoulder)} ${num(y1 + 20)} ${num(b.wShoulder - 44)} ${num(y1 - 6)}Q${num(b.wShoulder - 20)} ${num(b.waist)} ${num(b.wShoulder - 40)} ${num(b.shoulder + 130)}Q${num(b.wShoulder * 0.6)} ${num(b.shoulder + 60)} ${num(b.wNeck + 12)} ${num(b.neck - 14)}Z`,
            a,
            [
              fill(
                `M${num(b.wShoulder + 14)} ${num(b.shoulder)}H700V${num(y1 + 60)}H${num(b.wShoulder + 10)}Z`,
                deep,
              ),
            ],
          ),
          fill(
            `M${num(b.wNeck + 8)} ${num(b.neck - 30)}Q${num(b.wNeck + 40)} ${num(b.neck - 10)} ${num(b.wShoulder * 0.7)} ${num(b.shoulder + 60)}L${num(b.wShoulder * 0.6)} ${num(b.shoulder + 170)}Q${num(b.wNeck + 30)} ${num(b.shoulder + 60)} ${num(b.wNeck + 8)} ${num(b.neck - 30)}Z`,
            t,
            5,
          ),
        ]),
      };
    }
    case 'apron': {
      const y1 = b.crotch + (b.knee - b.crotch) * 0.6;
      return {
        body: [
          ...cel(
            `M${num(-b.wChest * 0.66)} ${num(b.shoulder + 90)}H${num(b.wChest * 0.66)}L${num(b.wWaist * 0.9)} ${num(b.waist - 10)}L${num(b.wHip * 1.02)} ${num(b.hip)}L${num(b.wHip * 1.12)} ${num(y1)}${waved(7, 14, 20)(b.wHip * 1.12, y1)}L${num(-b.wHip * 1.02)} ${num(b.hip)}L${num(-b.wWaist * 0.9)} ${num(b.waist - 10)}Z`,
            a,
            [
              fill(`M${num(b.wWaist * 0.5)} 0L${num(b.wHip * 0.7)} ${num(y1 + 90)}H600V0Z`, deep),
              rect(-b.wHip * 0.42, b.hip - 20, b.wHip * 0.84, 120, {
                fill: dark(a, 0.1),
                radius: 14,
              }),
            ],
          ),
          ...pair([
            bar(
              `M${num(b.wChest * 0.6)} ${num(b.shoulder + 100)}L${num(b.wNeck + 20)} ${num(b.neck + 10)}`,
              t,
              20,
            ),
          ]),
          fill(tube(b, b.waist - 22, b.waist + 16, 14, curved(5), 6), t, 3),
          group([circle(0, 0, 20, { fill: c.accent }), circle(0, 0, 9, { fill: WHITE })], {
            x: b.wChest * 0.4,
            y: b.shoulder + 130,
          }),
        ],
      };
    }
    case 'vestfur': {
      const f = light(t, 0.4);
      return {
        body: [
          ...open(
            b.waist + 60,
            22,
            [52, 60],
            [
              bar(
                `M${num(b.wChest * 0.3)} ${num(b.waist - 30)}h${num(b.wChest * 0.6)}M${num(b.wChest * 0.3)} ${num(b.waist - 60)}h${num(b.wChest * 0.6)}`,
                dark(a, 0.3),
                7,
              ),
            ],
          ),
        ],
        collar: [
          ...pair(
            rows(b.shoulder + 40, b.waist + 60, 7).map((y) => circle(56, y, 26, { fill: f })),
          ),
          ...pair(
            rows(b.wShoulder * 0.5, b.wShoulder + 12, 4).map((x, i) =>
              circle(x, b.shoulder - 10 + i * 13, 32, { fill: f }),
            ),
          ),
          ...fluff(b.neck + 14, b.wNeck + 40, 32, f, 7, 34),
        ],
      };
    }
    case 'raincoat': {
      const y1 = b.crotch + 180;
      const e = flare(0.16, b.bust);
      return {
        back: inside(y1, e),
        body: [
          ...shut(
            y1,
            e,
            [
              bar(`M0 ${num(b.neck)}V${num(y1 + 80)}`, deep, 6),
              bar(
                `M${num(-700)} ${num(y1 - 16)}Q0 ${num(y1 + 20)} 700 ${num(y1 - 16)}`,
                light(a, 0.4),
                10,
              ),
            ],
            waved(5, 10, 18),
          ),
          ...rows(b.shoulder + 70, b.hip, 5).map((y) => circle(0, y, 13, { fill: t })),
        ],
        collar: [
          fill(
            `M${num(-b.wNeck - 66)} ${num(b.shoulder)}Q0 ${num(b.shoulder + 110)} ${num(b.wNeck + 66)} ${num(b.shoulder)}Q${num(b.wNeck + 30)} ${num(b.neck - 44)} ${num(b.wNeck)} ${num(b.neck - 24)}Q0 ${num(b.neck + 50)} ${num(-b.wNeck)} ${num(b.neck - 24)}Q${num(-b.wNeck - 30)} ${num(b.neck - 44)} ${num(-b.wNeck - 66)} ${num(b.shoulder)}Z`,
            light(a, 0.14),
            6,
          ),
        ],
        sleeve: arm({ to: 1.94, more: [44, 54, 56], cuff: [0.03, light(a, 0.4)] }),
      };
    }
  }
}
