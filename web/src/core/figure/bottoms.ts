/** 褲子與裙子 */
import { light, WHITE } from '@/core/flat/draw';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle, rect } from '@/core/vector/kit';
import {
  type Body,
  cel,
  curved,
  type Hem,
  type Limb,
  legWidth,
  shadeSide,
  side,
  thick,
  tube,
  waved,
  widthAt,
} from './body';
import { bar, type Colors, dark, fill, group, pair, rows } from './kit';

export const BOTTOMS = [
  'jeans',
  'slacks',
  'slim',
  'wide',
  'cargo',
  'jogger',
  'cropped',
  'shorts',
  'hotpants',
  'pumpkin',
  'pleated',
  'mini',
  'midi',
  'long',
  'layered',
  'tight',
  'bell',
  'highlow',
  'hakama',
  'greaves',
  'wrap',
  'overalls',
  'bike',
] as const;
export type BottomId = (typeof BOTTOMS)[number];
export interface BottomArt {
  /** 腿上的（穿靴子時，窄的褲管在靴子裡面） */
  legs: Shape[];
  /** 腰到胯，與裙子 */
  hip: Shape[];
  /** 褲管塞得進靴子 */
  slim: boolean;
  /** 裙子後面看得到的那一片 */
  back?: Shape[];
}
type Legs = readonly { limb: Limb }[];

/** 裙襬：y 每往下一點就寬多少；最下面多寬照體型 */
const flare =
  (b: Body, from: number, more: number, pow = 1) =>
  (y: number): number => {
    const t = Math.max(0, y - from) / 1000;
    /* 過了胯部以後身體的寬度就不變了，所以直接加上去 */
    return 8 + more * t ** pow * (b.wHip / 170);
  };

export function bottom(id: BottomId, b: Body, legs: Legs, c: Colors): BottomArt {
  const a = c.bottom;
  const t = c.bottom2;
  const deep = dark(a, 0.17);
  const top = b.waist + 34;
  /* 胯部：蓋住兩條腿的根 */
  const crotch = (ease: number, color = a, y1 = b.crotch + 26): Shape[] =>
    cel(
      tube(
        b,
        top,
        y1,
        ease,
        (w, y) =>
          `Q${num(w * 0.4)} ${num(y + 30)} 0 ${num(y - 4)}Q${num(-w * 0.4)} ${num(y + 30)} ${num(-w)} ${num(y)}`,
      ),
      color,
      [
        shadeSide(b, top, y1 + 40, ease, dark(color, 0.17), 0.6),
        bar(`M0 ${num(top)}V${num(b.crotch + 20)}`, dark(color, 0.22), 5),
      ],
    );
  const leg = (
    to: number,
    more: readonly [number, number, number],
    color = a,
    inside: (l: Limb, w: (v: number) => number) => Shape[] = () => [],
    from = -0.02,
  ): Shape[] => {
    const own = legWidth(b);
    const add = thick([0, more[0]], [1, more[1]], [2, more[2]]);
    const w = (v: number) => own(v) + add(v);
    return legs.flatMap(({ limb: l }) =>
      cel(l.path(from, to, w), color, [
        fill(l.shade(from, to, w), dark(color, 0.17)),
        ...inside(l, w),
      ]),
    );
  };
  const waist = (color: string, high = 30): Shape =>
    fill(tube(b, top - 4, top + high, 9, curved(6), 6), color, 3);
  const knees = (l: Limb, w: (v: number) => number): Shape[] => {
    const p = l.at(1);
    return [
      group(
        [
          bar(
            `M${num(-w(1) / 2)} -16Q${num(-w(1) * 0.1)} 6 ${num(w(1) * 0.14)} -4M${num(-w(1) / 2)} 26Q${num(-w(1) * 0.2)} 34 ${num(w(1) * 0.02)} 24`,
            deep,
            6,
          ),
        ],
        { x: p.x, y: p.y, rotate: p.turn },
      ),
    ];
  };
  /** 一條裙子：褶子從腰往下 */
  const skirt = (
    len: number,
    more: number,
    o: {
      n?: number;
      hem?: Hem;
      pow?: number;
      color?: string;
      from?: number;
      pleats?: boolean;
      trim?: string;
    } = {},
  ): Shape[] => {
    const color = o.color ?? a;
    const y1 = top + len;
    const from = o.from ?? top;
    const e = flare(b, top, more, o.pow);
    const d = tube(b, from, y1, e, o.hem ?? waved(o.n ?? 7, 16, 14));
    const w0 = widthAt(b, from) + e(from);
    const w1 = widthAt(b, y1) + e(y1);
    const n = o.n ?? 7;
    const lines: Shape[] = [];
    for (let i = 1; i < n; i++) {
      const k = 1 - (2 * i) / n;
      const mid = (y1 + from) / 2;
      const xm = (widthAt(b, mid) + e(mid)) * k;
      lines.push(
        o.pleats
          ? fill(
              `M${num(w0 * k)} ${num(from)}Q${num(xm)} ${num(mid)} ${num(w1 * k)} ${num(y1 + 60)}L${num(w1 * k - w1 * 0.11)} ${num(y1 + 60)}Q${num(xm - 8)} ${num(mid)} ${num(w0 * k - 4)} ${num(from)}Z`,
              dark(color, 0.17),
            )
          : fill(
              `M${num(xm)} ${num(from + (y1 - from) * 0.3)}Q${num((xm + w1 * k) / 2)} ${num(from + (y1 - from) * 0.7)} ${num(w1 * k)} ${num(y1 + 50)}L${num(w1 * k - w1 * 0.1)} ${num(y1 + 50)}Q${num((xm + w1 * k) / 2 - 8)} ${num(from + (y1 - from) * 0.7)} ${num(xm)} ${num(from + (y1 - from) * 0.3)}Z`,
              dark(color, 0.17),
            ),
      );
    }
    return cel(d, color, [
      ...lines,
      fill(
        `M${num(w0 * 0.72)} ${num(from - 10)}L${num(w1 * 0.7)} ${num(y1 + 60)}H${num(w1 + 80)}V${num(from - 10)}Z`,
        dark(color, 0.13),
      ),
      ...(o.trim
        ? [
            bar(
              `M${num(-w1 - 10)} ${num(y1 - 34)}Q0 ${num(y1 + 4)} ${num(w1 + 10)} ${num(y1 - 34)}`,
              o.trim,
              13,
            ),
          ]
        : []),
    ]);
  };
  const inner = (len: number, more: number, color = dark(a, 0.42)): Shape[] => {
    const e = flare(b, top, more);
    const y1 = top + len - 30;
    const w = widthAt(b, y1) + e(y1) - 14;
    return [
      fill(
        `M${num(-w * 0.8)} ${num(y1 - 60)}L${num(-w * 0.9)} ${num(y1)}Q0 ${num(y1 - 44)} ${num(w * 0.9)} ${num(y1)}L${num(w * 0.8)} ${num(y1 - 60)}Z`,
        color,
        3,
      ),
    ];
  };
  const L = b.sole - top;
  switch (id) {
    case 'bike':
      return {
        legs: leg(0.62, [5, 6, 6], a, (l, w) => [
          fill(
            l.path(0.56, 0.66, (v) => w(v) + 12),
            t,
          ),
        ]),
        hip: [...crotch(4), waist(t, 30)],
        slim: true,
      };
    case 'jeans':
    case 'slacks': {
      const jean = id === 'jeans';
      return {
        legs: leg(1.99, [14, 22, 46], a, (l, w) => [
          ...knees(l, w),
          ...(jean
            ? [
                fill(
                  l.path(1.9, 2.02, (v) => w(v) + 20),
                  light(a, 0.3),
                ),
              ]
            : [
                fill(
                  l.path(0.1, 1.98, () => 6),
                  deep,
                ),
              ]),
        ]),
        hip: [
          ...crotch(8),
          ...pair([
            bar(
              `M${num(b.wHip * 0.96)} ${num(b.hip - 40)}Q${num(b.wHip * 0.6)} ${num(b.hip - 50)} ${num(b.wWaist * 0.62)} ${num(top + 24)}`,
              jean ? light(a, 0.4) : deep,
              5,
            ),
          ]),
          waist(jean ? dark(a, 0.1) : a, 28),
          circle(0, top + 14, 8, { fill: c.metal }),
        ],
        slim: false,
      };
    }
    case 'slim':
      return {
        legs: leg(2, [6, 6, 8], a, knees),
        hip: [...crotch(4), waist(dark(a, 0.1), 26)],
        slim: true,
      };
    case 'wide':
      return {
        legs: leg(2.02, [22, 66, 118], a, (l) => [
          fill(
            l.path(0.06, 2.04, (v) => 8 + v * 14),
            deep,
          ),
        ]),
        hip: [
          ...crotch(14),
          waist(t, 40),
          ...pair([
            bar(
              `M${num(b.wWaist * 0.4)} ${num(top + 44)}L${num(b.wHip * 0.46)} ${num(b.hip)}`,
              deep,
              6,
            ),
          ]),
        ],
        slim: false,
      };
    case 'cargo':
      return {
        legs: [
          ...leg(1.94, [22, 40, 40], a, (l, w) => [
            ...knees(l, w),
            fill(
              l.path(1.84, 1.96, (v) => w(v) + 10),
              dark(a, 0.1),
            ),
          ]),
          ...legs.flatMap(({ limb: l }, i) => {
            const p = l.at(0.72);
            const s = p.x >= 0 ? 1 : -1;
            const w = b.leg[0] * 0.5;
            void i;
            return [
              group(
                [
                  rect(-w / 2, -58, w, 124, { fill: t, radius: 10 }),
                  rect(-w / 2 - 5, -66, w + 10, 38, { fill: dark(t, 0.14), radius: 8 }),
                  circle(0, -44, 6, { fill: c.metal }),
                ],
                { x: p.x + s * b.leg[0] * 0.3, y: p.y, rotate: p.turn },
              ),
            ];
          }),
        ],
        hip: [...crotch(14), waist(dark(a, 0.1), 28)],
        slim: true,
      };
    case 'jogger':
      return {
        legs: leg(1.93, [18, 32, 34], a, (l, w) => [
          ...knees(l, w),
          fill(
            l.path(-0.05, 1.95, () => 11),
            t,
          ),
          fill(
            l.path(1.82, 1.96, (v) => w(v) + 10),
            dark(a, 0.14),
          ),
        ]),
        hip: [
          ...crotch(12),
          waist(dark(a, 0.1), 34),
          bar(
            `M-10 ${num(top + 30)}V${num(top + 110)}M12 ${num(top + 30)}V${num(top + 96)}`,
            WHITE,
            7,
          ),
        ],
        slim: true,
      };
    case 'cropped':
      return {
        legs: leg(1.62, [14, 26, 40], a, (l, w) => [
          ...knees(l, w),
          fill(
            l.path(1.52, 1.66, (v) => w(v) + 12),
            light(a, 0.25),
          ),
        ]),
        hip: [...crotch(8), waist(dark(a, 0.1), 28), circle(0, top + 14, 8, { fill: c.metal })],
        slim: false,
      };
    case 'shorts':
      return {
        legs: leg(0.72, [22, 44, 60], a, (l, w) => [
          fill(
            l.path(0.64, 0.76, (v) => w(v) + 12),
            t,
          ),
        ]),
        hip: [...crotch(12), waist(t, 28)],
        slim: true,
      };
    case 'hotpants':
      return {
        legs: leg(
          0.16,
          [16, 22, 22],
          a,
          (l, w) => [
            fill(
              l.path(0.09, 0.2, (v) => w(v) + 12),
              light(a, 0.35),
            ),
          ],
          -0.12,
        ),
        hip: [
          ...crotch(6, a, b.crotch + 12),
          ...pair([
            bar(
              `M${num(b.wHip * 0.94)} ${num(b.hip - 60)}Q${num(b.wHip * 0.6)} ${num(b.hip - 60)} ${num(b.wWaist * 0.6)} ${num(top + 24)}`,
              light(a, 0.4),
              5,
            ),
          ]),
          waist(dark(a, 0.1), 28),
          circle(0, top + 14, 8, { fill: c.metal }),
        ],
        slim: true,
      };
    case 'pumpkin':
      return {
        legs: legs.flatMap(({ limb: l }) => {
          const w = (v: number) =>
            b.leg[0] +
            20 +
            Math.sin(((Math.min(0.5, Math.max(-0.1, v)) + 0.1) / 0.6) * Math.PI) * 60;
          return [
            ...cel(l.path(-0.1, 0.5, w), a, [
              fill(l.shade(-0.1, 0.5, w), deep),
              ...[-0.3, -0.1, 0.1, 0.3].map((k) => {
                const [p, q] = [l.at(-0.1), l.at(0.5)];
                return bar(
                  `M${num(p.x + k * 90)} ${num(p.y)}Q${num((p.x + q.x) / 2 + k * 250)} ${num((p.y + q.y) / 2)} ${num(q.x + k * 100)} ${num(q.y)}`,
                  t,
                  12,
                );
              }),
            ]),
            fill(
              l.path(0.46, 0.55, () => b.leg[0] * 0.86),
              t,
              4,
            ),
          ];
        }),
        hip: [...crotch(14), waist(t, 30)],
        slim: true,
      };
    case 'pleated':
      return {
        back: inner(L * 0.28, 280),
        legs: [],
        hip: [...skirt(L * 0.28, 280, { n: 9, pleats: true, trim: t }), waist(dark(a, 0.14), 26)],
        slim: true,
      };
    case 'mini':
      return {
        back: inner(L * 0.24, 420),
        legs: [],
        hip: [...skirt(L * 0.24, 420, { n: 6, trim: t }), waist(t, 24)],
        slim: true,
      };
    case 'midi':
      return {
        back: inner(L * 0.5, 230),
        legs: [],
        hip: [...skirt(L * 0.5, 230, { n: 7, trim: t }), waist(t, 28)],
        slim: true,
      };
    case 'long':
      return {
        legs: [],
        hip: [...skirt(L * 0.9, 130, { n: 8 }), waist(t, 30)],
        slim: true,
      };
    case 'layered': {
      const n = 4;
      const len = L * 0.44;
      return {
        legs: [],
        hip: [
          ...Array.from({ length: n }, (_, i) => n - i).flatMap((i) =>
            skirt((len * i) / n, 400, {
              n: 9 + i,
              color: i % 2 ? a : t,
              from: top,
              hem: waved(9 + i, 26, 18),
            }),
          ),
          waist(dark(a, 0.1), 26),
        ],
        slim: true,
      };
    }
    case 'tight': {
      const y1 = top + L * 0.3;
      return {
        legs: [],
        hip: [
          ...cel(
            tube(b, top, y1, (y) => 6 - Math.max(0, y - b.hip) * 0.05, curved(8)),
            a,
            [
              shadeSide(b, top, y1 + 40, 6, deep, 0.56),
              fill(
                `M${num(b.wHip * 0.36)} ${num(y1 - 90)}L${num(b.wHip * 0.3)} ${num(y1 + 40)}H${num(b.wHip * 0.46)}Z`,
                dark(a, 0.45),
              ),
            ],
          ),
          waist(dark(a, 0.12), 26),
        ],
        slim: true,
      };
    }
    case 'bell': {
      /* 蓬起來的禮服裙 */
      const len = L * 0.86;
      const e = (y: number) =>
        8 + (b.wHip / 170) * 330 * Math.sin(Math.min(1, (y - top) / len) * Math.PI * 0.5) ** 0.8;
      const y1 = top + len;
      const w1 = widthAt(b, y1) + e(y1);
      return {
        legs: [],
        hip: [
          ...cel(tube(b, top, y1, e, waved(11, 24, 40)), t, [
            shadeSide(b, top, y1 + 80, e, dark(t, 0.15), 0.6),
            ...[-0.6, -0.2, 0.2, 0.6].map((k) =>
              fill(
                `M${num(w1 * k * 0.6)} ${num(y1 - len * 0.4)}Q${num(w1 * k * 0.9)} ${num(y1 - 60)} ${num(w1 * k)} ${num(y1 + 90)}H${num(w1 * k - 40)}Q${num(w1 * k * 0.84)} ${num(y1 - 60)} ${num(w1 * k * 0.6)} ${num(y1 - len * 0.4)}Z`,
                dark(t, 0.13),
              ),
            ),
          ]),
          /* 前面打開的外層 */
          ...pair(
            cel(
              `M0 ${num(top)}H${num(widthAt(b, top) + 10)}${side(b, top, y1 - 20, (y) => e(y) + 5)
                .map(([x, y]) => `L${num(x)} ${num(y)}`)
                .join(
                  '',
                )}Q${num(w1 * 0.8)} ${num(y1 + 40)} ${num(w1 * 0.56)} ${num(y1 + 6)}C${num(w1 * 0.5)} ${num(y1 - len * 0.4)} ${num(w1 * 0.16)} ${num(top + len * 0.2)} 0 ${num(top)}Z`,
              a,
              [
                fill(
                  `M${num(w1 * 0.36)} ${num(top + 60)}Q${num(w1 * 0.7)} ${num(y1 - len * 0.4)} ${num(w1 * 0.74)} ${num(y1 + 80)}H${num(w1 + 60)}V${num(top)}Z`,
                  deep,
                ),
                bar(
                  `M${num(w1 * 0.56)} ${num(y1 + 10)}C${num(w1 * 0.5)} ${num(y1 - len * 0.4)} ${num(w1 * 0.16)} ${num(top + len * 0.2)} 0 ${num(top)}`,
                  light(t, 0.4),
                  22,
                ),
              ],
            ),
          ),
          waist(dark(a, 0.12), 26),
        ],
        slim: true,
      };
    }
    case 'highlow': {
      const e = flare(b, top, 300);
      const y1 = top + L * 0.74;
      const w = widthAt(b, y1) + e(y1);
      return {
        back: [
          fill(
            `M${num(-b.wHip)} ${num(b.hip)}L${num(-w * 0.9)} ${num(y1)}${waved(8, -20, 20)(-w * 0.9, y1)}L${num(b.wHip)} ${num(b.hip)}Z`,
            dark(a, 0.32),
            3,
          ),
        ],
        legs: [],
        hip: [
          ...cel(
            `${tube(b, top, b.crotch + 20, e, (ww, y) => `L${num(ww + 46)} ${num(y + 130)}Q${num(ww * 0.7)} ${num(y + 190)} 0 ${num(y + 20)}Q${num(-ww * 0.7)} ${num(y + 190)} ${num(-ww - 46)} ${num(y + 130)}L${num(-ww)} ${num(y)}`)}`,
            a,
            [
              ...[-0.55, 0.05, 0.6].map((k) =>
                fill(
                  `M${num(b.wHip * k)} ${num(top + 40)}L${num(b.wHip * k * 1.7)} ${num(b.crotch + 220)}H${num(b.wHip * k * 1.7 - 36)}Z`,
                  deep,
                ),
              ),
            ],
          ),
          waist(t, 30),
        ],
        slim: true,
      };
    }
    case 'hakama': {
      const y1 = top + L * 0.88;
      const e = flare(b, top - 30, 170);
      const w = widthAt(b, y1) + e(y1);
      return {
        legs: [],
        hip: [
          ...cel(
            tube(
              b,
              top - 40,
              y1,
              e,
              (ww, y) =>
                `L20 ${num(y + 22)}L0 ${num(y - 110)}L-20 ${num(y + 22)}L${num(-ww)} ${num(y)}`,
            ),
            a,
            [
              ...[-0.72, -0.44, -0.16, 0.16, 0.44, 0.72].map((k) =>
                fill(
                  `M${num(b.wWaist * k)} ${num(top - 40)}L${num(w * k)} ${num(y1 + 40)}H${num(w * k + 30)}Z`,
                  deep,
                ),
              ),
              fill(`M0 ${num(b.crotch + 60)}L-26 ${num(y1 + 50)}H26Z`, dark(a, 0.35)),
            ],
          ),
          fill(tube(b, top - 52, top - 6, 12, curved(4), 6), dark(a, 0.1), 3),
          ...pair([fill(`M4 ${num(top - 34)}L70 ${num(top - 58)}L78 ${num(top - 4)}Z`, t, 5)]),
          fill(
            `M-12 ${num(top - 24)}L-34 ${num(top + 120)}L-8 ${num(top + 112)}L0 ${num(top - 20)}L10 ${num(top + 150)}L36 ${num(top + 142)}L12 ${num(top - 24)}Z`,
            t,
            4,
          ),
        ],
        slim: true,
      };
    }
    case 'greaves': {
      const m = c.metal;
      const md = dark(m, 0.24);
      return {
        legs: [
          ...leg(2, [8, 8, 10], a),
          ...legs.flatMap(({ limb: l }) => {
            const own = legWidth(b);
            const w = (v: number) => own(v) + 22;
            const k = l.at(1);
            return [
              ...cel(l.path(0.16, 0.84, w), m, [
                fill(l.shade(0.16, 0.84, w), md),
                fill(
                  l.path(0.18, 0.24, (v) => w(v) + 20),
                  t,
                ),
              ]),
              ...cel(l.path(1.1, 1.94, w), m, [
                fill(l.shade(1.1, 1.94, w), md),
                fill(
                  l.path(1.12, 1.92, () => 8),
                  light(m, 0.5),
                ),
              ]),
              group(
                [
                  fill(
                    `M0 ${num(-b.leg[1] * 0.74)}L${num(b.leg[1] * 0.62)} -8L0 ${num(b.leg[1] * 0.74)}L${num(-b.leg[1] * 0.62)} -8Z`,
                    m,
                    10,
                  ),
                  fill(
                    `M0 ${num(-b.leg[1] * 0.74)}L${num(b.leg[1] * 0.62)} -8L0 ${num(b.leg[1] * 0.74)}Z`,
                    md,
                  ),
                ],
                { x: k.x, y: k.y, rotate: k.turn },
              ),
            ];
          }),
        ],
        hip: [
          ...crotch(8),
          ...pair(
            cel(
              `M${num(b.wWaist * 0.3)} ${num(top + 20)}L${num(b.wWaist + 16)} ${num(top + 14)}Q${num(b.wHip + 34)} ${num(b.hip - 10)} ${num(b.wHip + 40)} ${num(b.crotch + 60)}Q${num(b.wHip * 0.7)} ${num(b.crotch + 90)} ${num(b.wHip * 0.36)} ${num(b.crotch + 34)}Z`,
              m,
              [
                fill(`M${num(b.wHip * 0.8)} 0H500V1600H${num(b.wHip * 0.8)}Z`, md),
                ...rows(b.hip - 50, b.crotch + 10, 2).map((y) =>
                  bar(`M0 ${num(y)}H${num(b.wHip + 60)}`, md, 6),
                ),
              ],
            ),
          ),
        ],
        slim: true,
      };
    }
    case 'wrap': {
      /* 纏腰布：前後各一片 */
      const y1 = b.knee + 40;
      return {
        back: [
          fill(
            `M${num(-b.wHip * 0.9)} ${num(b.hip)}L${num(-b.wHip * 0.8)} ${num(y1)}H${num(b.wHip * 0.8)}L${num(b.wHip * 0.9)} ${num(b.hip)}Z`,
            dark(a, 0.35),
            3,
          ),
        ],
        legs: [],
        hip: [
          ...cel(
            tube(
              b,
              top,
              b.crotch + 6,
              5,
              (w, y) =>
                `Q${num(w * 0.5)} ${num(y)} ${num(w * 0.3)} ${num(y + 24)}H${num(-w * 0.3)}Q${num(-w * 0.5)} ${num(y)} ${num(-w)} ${num(y)}`,
            ),
            dark(a, 0.2),
            [],
          ),
          ...cel(
            `M${num(-b.wHip * 0.62)} ${num(top + 20)}H${num(b.wHip * 0.62)}L${num(b.wHip * 0.54)} ${num(y1)}L0 ${num(y1 + 70)}L${num(-b.wHip * 0.54)} ${num(y1)}Z`,
            a,
            [
              fill(`M${num(b.wHip * 0.2)} 0H400V3000H${num(b.wHip * 0.14)}Z`, deep),
              bar(
                `M${num(-b.wHip * 0.54)} ${num(y1 - 30)}L0 ${num(y1 + 38)}L${num(b.wHip * 0.54)} ${num(y1 - 30)}`,
                t,
                14,
              ),
              fill(
                `M0 ${num(b.hip + 60)}L34 ${num(b.hip + 110)}L0 ${num(b.hip + 160)}L-34 ${num(b.hip + 110)}Z`,
                t,
                4,
              ),
            ],
          ),
          waist(t, 34),
          circle(0, top + 16, 22, { fill: c.metal }),
        ],
        slim: true,
      };
    }
    case 'overalls':
      return {
        legs: leg(1.96, [22, 40, 56], a, (l, w) => [
          ...knees(l, w),
          fill(
            l.path(1.86, 2, (v) => w(v) + 14),
            light(a, 0.3),
          ),
        ]),
        hip: [
          ...crotch(16),
          ...cel(
            `M${num(-b.wChest * 0.66)} ${num(b.bust - 40)}H${num(b.wChest * 0.66)}L${num(widthAt(b, b.waist) + 16)} ${num(b.waist + 10)}V${num(top + 40)}H${num(-widthAt(b, b.waist) - 16)}V${num(b.waist + 10)}Z`,
            a,
            [fill(`M${num(b.wWaist * 0.5)} 0H400V1400H${num(b.wWaist * 0.5)}Z`, deep)],
          ),
          ...pair([
            bar(
              `M${num(b.wChest * 0.56)} ${num(b.bust - 30)}L${num(b.wNeck + 44)} ${num(b.shoulder - 26)}`,
              a,
              32,
            ),
            circle(b.wChest * 0.54, b.bust - 20, 12, { fill: c.metal }),
          ]),
          rect(-b.wChest * 0.36, b.bust + 30, b.wChest * 0.72, 100, {
            fill: dark(a, 0.1),
            radius: 14,
          }),
          bar(
            `M${num(-b.wChest * 0.3)} ${num(b.bust + 48)}H${num(b.wChest * 0.3)}`,
            light(a, 0.4),
            5,
          ),
        ],
        slim: false,
      };
  }
}
