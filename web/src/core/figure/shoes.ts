/** 襪子與鞋子 */
import { bowShape, light, WHITE } from '@/core/flat/draw';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle } from '@/core/vector/kit';
import { type Body, cel, type Limb, legWidth } from './body';
import { bar, type Colors, dark, fill, group } from './kit';

export const SOCKS = [
  'none',
  'ankle',
  'crew',
  'knee',
  'over',
  'tights',
  'fishnet',
  'striped',
  'garter',
  'loose',
  'wraps',
  'tabi',
] as const;
export type SockId = (typeof SOCKS)[number];
export const SHOES = [
  'bare',
  'sneakers',
  'hightop',
  'loafers',
  'mary',
  'heels',
  'oxford',
  'ankleboots',
  'boots',
  'tallboots',
  'combat',
  'fur',
  'sabatons',
  'sandals',
  'geta',
  'cloth',
  'slippers',
  'pointy',
  'wings',
] as const;
export type ShoeId = (typeof SHOES)[number];
type Leg = { limb: Limb; toe: number };

export function socks(id: SockId, b: Body, legs: readonly Leg[], c: Colors): Shape[] {
  const own = legWidth(b);
  const a = c.socks;
  const on = (
    from: number,
    color = a,
    more = 5,
    inside: (l: Limb, w: (v: number) => number) => Shape[] = () => [],
  ): Shape[] =>
    legs.flatMap(({ limb: l }) => {
      const w = (v: number) => own(v) + more;
      return cel(l.path(from, 2.06, w), color, [
        fill(l.shade(from, 2.06, w), dark(color, 0.15)),
        ...inside(l, w),
      ]);
    });
  const band = (t: number, h: number, color: string, more = 11) =>
    legs.map(({ limb: l }) =>
      fill(
        l.path(t, t + h, (v) => own(v) + more),
        color,
        3,
      ),
    );
  switch (id) {
    case 'none':
      return [];
    case 'ankle':
      return [...on(1.86), ...band(1.85, 0.04, light(a, 0.4))];
    case 'crew':
      return [...on(1.56), ...band(1.56, 0.06, dark(a, 0.1))];
    case 'knee':
      return [...on(1.14), ...band(1.14, 0.05, dark(a, 0.1))];
    case 'over':
      return [...on(0.5), ...band(0.5, 0.06, dark(a, 0.12))];
    case 'tights':
      return on(-0.1, a, 2);
    case 'fishnet':
      return on(-0.1, c.skin, 1, (l) => {
        let d = '';
        for (let t = -0.1; t < 2.05; t += 0.07) {
          const [p, q] = [l.at(t), l.at(t + 0.16)];
          const w = own(t) / 2 + 6;
          const z = own(t + 0.16) / 2 + 6;
          d += `M${num(p.x - w)} ${num(p.y)}L${num(q.x + z)} ${num(q.y)}M${num(p.x + w)} ${num(p.y)}L${num(q.x - z)} ${num(q.y)}`;
        }
        return [bar(d, a, 3.4)];
      });
    case 'striped':
      return on(0.5, a, 5, (l, w) =>
        Array.from({ length: 11 }, (_, i) =>
          fill(
            l.path(0.56 + i * 0.14, 0.63 + i * 0.14, (v) => w(v) + 14),
            c.accent,
          ),
        ),
      );
    case 'garter':
      return [
        ...legs.flatMap(({ limb: l }) => {
          const p = l.at(-0.05);
          const q = l.at(0.46);
          const s = p.x > 0 ? 1 : -1;
          return [
            bar(
              `M${num(p.x + s * 24)} ${num(p.y)}L${num(q.x + s * 26)} ${num(q.y)}`,
              dark(a, 0.3),
              9,
            ),
          ];
        }),
        ...on(0.46),
        ...legs.map(({ limb: l }) =>
          fill(
            l.path(0.42, 0.55, (v) => own(v) + 12),
            light(a, 0.35),
            5,
          ),
        ),
        ...legs.map(({ limb: l }) => {
          const p = l.at(0.48);
          return group(bowShape(c.accent, dark(c.accent)), { x: p.x, y: p.y, scale: 0.26 });
        }),
      ];
    case 'loose':
      return legs.flatMap(({ limb: l }) => {
        const w = (v: number) => own(v) + 26 + Math.sin(v * 42) * 8 + (v - 1.4) * 40;
        return cel(l.path(1.3, 2.04, w), a, [
          fill(l.shade(1.3, 2.04, w), dark(a, 0.13)),
          ...[1.44, 1.59, 1.74, 1.89].map((t) => {
            const p = l.at(t);
            const k = w(t) / 2;
            return bar(
              `M${num(p.x - k)} ${num(p.y)}Q${num(p.x)} ${num(p.y + 30)} ${num(p.x + k)} ${num(p.y - 6)}`,
              dark(a, 0.16),
              6,
            );
          }),
        ]);
      });
    case 'wraps':
      return on(1.1, a, 8, (l, w) =>
        Array.from({ length: 7 }, (_, i) => {
          const p = l.at(1.18 + i * 0.13);
          const k = w(1.18 + i * 0.13) / 2 + 8;
          return bar(
            `M${num(p.x - k)} ${num(p.y + (i % 2 ? 20 : -20))}L${num(p.x + k)} ${num(p.y + (i % 2 ? -20 : 20))}`,
            dark(a, 0.2),
            5,
          );
        }),
      );
    case 'tabi':
      return on(1.8, WHITE);
  }
}

/** 光腳或穿襪子的腳：腳踝在 (0, 0)、腳尖往下（正面看） */
const foot = (b: Body, color: string, tabi = false): Shape[] => {
  const w = b.leg[3] / 2;
  const h = b.sole - b.ankle;
  return [
    fill(
      `M${num(-w)} -20C${num(-w - 4)} ${num(h * 0.4)} ${num(-w - 22)} ${num(h * 0.7)} ${num(-w - 14)} ${num(h - 8)}Q0 ${num(h + 12)} ${num(w + 16)} ${num(h - 8)}C${num(w + 22)} ${num(h * 0.7)} ${num(w + 4)} ${num(h * 0.4)} ${num(w)} -20Z`,
      color,
      4,
    ),
    tabi
      ? bar(`M${num(-w * 0.3)} ${num(h * 0.62)}V${num(h)}`, dark(color, 0.2), 5)
      : bar(
          [-0.5, -0.05, 0.36, 0.72]
            .map((k) => `M${num(w * k * 1.3)} ${num(h - 20)}V${num(h - 2)}`)
            .join(''),
          dark(color, 0.18),
          3.4,
        ),
  ];
};
/**
 * 鞋子：每一隻腳一組。腳踝在 (0, 0)、往下是腳尖，h 是腳踝到地板。
 * shaft 是靴筒從哪裡開始（t，1＝膝蓋、2＝腳踝）
 */
export function shoes(
  id: ShoeId,
  b: Body,
  legs: readonly Leg[],
  c: Colors,
  sock: SockId,
  /** 褲管蓋在外面：靴筒只畫到腳踝上面一點 */
  low = false,
): Shape[] {
  const a = c.shoes;
  const deep = dark(a, 0.2);
  const trim = c.accent;
  const h = b.sole - b.ankle;
  const w = b.leg[3] / 2;
  const own = legWidth(b);
  /** 鞋面：寬多少、鞋尖多圓；y0 是鞋口高度 */
  const upper = (more: number, y0: number, point = 0, wide = 0): string =>
    `M${num(-w - more)} ${num(y0)}C${num(-w - more - 2)} ${num(h * 0.45)} ${num(-w - more - 20 - wide)} ${num(h * 0.62)} ${num(-w - more - 14 - wide)} ${num(h - 14)}Q0 ${num(h + 14 + point)} ${num(w + more + 14 + wide)} ${num(h - 14)}C${num(w + more + 20 + wide)} ${num(h * 0.62)} ${num(w + more + 2)} ${num(h * 0.45)} ${num(w + more)} ${num(y0)}Q0 ${num(y0 + 16)} ${num(-w - more)} ${num(y0)}Z`;
  const sole = (more: number, color: string, thickness = 18): Shape =>
    bar(
      `M${num(-w - more - 12)} ${num(h - 6)}Q0 ${num(h + 16)} ${num(w + more + 12)} ${num(h - 6)}`,
      color,
      thickness,
    );
  const lit = (d: string, color: string, inside: Shape[] = []): Shape[] =>
    cel(d, color, [
      fill(`M${num(w * 0.3)} -400H300V400H${num(w * 0.3)}Z`, dark(color, 0.17)),
      ...inside,
    ]);
  const put = (items: readonly Shape[], l: Leg): Shape => {
    const { x, y } = l.limb.at(2);
    return group(items, { x, y, rotate: -l.toe * 0.5, scale: 1.16 });
  };
  const each = (items: readonly Shape[], tall?: (l: Limb) => Shape[]): Shape[] =>
    legs.flatMap((l) => [
      ...(low && tall ? short(l.limb) : tall ? tall(l.limb) : []),
      put(items, l),
    ]);
  const shaft =
    (
      from: number,
      more: readonly [number, number],
      color = a,
      inside: (l: Limb, ww: (v: number) => number) => Shape[] = () => [],
    ) =>
    (l: Limb): Shape[] => {
      const ww = (v: number) => own(v) + more[0] + ((more[1] - more[0]) * (v - from)) / (2 - from);
      return cel(l.path(from, 2.08, ww), color, [
        fill(l.shade(from, 2.08, ww), dark(color, 0.17)),
        ...inside(l, ww),
      ]);
    };
  const short = shaft(1.82, [18, 16], id === 'sabatons' ? c.metal : a);
  const skin =
    sock === 'none' || sock === 'fishnet' || sock === 'wraps'
      ? c.skin
      : sock === 'tabi'
        ? WHITE
        : c.socks;
  const bareFoot = foot(b, skin, sock === 'tabi');
  const laces = (y0: number, y1: number, n: number, color = WHITE): Shape[] =>
    Array.from({ length: n }, (_, i) => {
      const y = y0 + ((y1 - y0) * i) / Math.max(1, n - 1);
      return bar(`M${num(-w * 0.44)} ${num(y)}L${num(w * 0.44)} ${num(y + 7)}`, color, 7);
    });
  switch (id) {
    case 'bare':
      return each(bareFoot);
    case 'sneakers':
      return each([
        ...lit(upper(10, 8), a, [
          fill(
            `M${num(-w * 0.56)} 0H${num(w * 0.56)}L${num(w * 0.66)} ${num(h * 0.62)}Q0 ${num(h * 0.78)} ${num(-w * 0.66)} ${num(h * 0.62)}Z`,
            light(a, 0.35),
          ),
          bar(
            `M${num(-w - 26)} ${num(h * 0.72)}L${num(-w * 0.6)} ${num(h * 0.4)}M${num(w + 26)} ${num(h * 0.72)}L${num(w * 0.6)} ${num(h * 0.4)}`,
            trim,
            10,
          ),
        ]),
        ...laces(h * 0.2, h * 0.5, 3),
        sole(12, WHITE, 22),
      ]);
    case 'hightop':
      return each(
        [
          ...lit(upper(11, -10), a, [
            fill(
              `M${num(-w * 0.5)} -30H${num(w * 0.5)}L${num(w * 0.6)} ${num(h * 0.6)}Q0 ${num(h * 0.74)} ${num(-w * 0.6)} ${num(h * 0.6)}Z`,
              light(a, 0.3),
            ),
          ]),
          ...laces(-30, h * 0.5, 5),
          fill(
            `M${num(-w - 20)} ${num(h - 30)}Q0 ${num(h * 0.56)} ${num(w + 20)} ${num(h - 30)}Q0 ${num(h + 26)} ${num(-w - 20)} ${num(h - 30)}Z`,
            WHITE,
            3,
          ),
          sole(12, WHITE, 20),
        ],
        shaft(1.84, [22, 20]),
      );
    case 'loafers':
      return each([
        ...bareFoot.slice(0, 1),
        ...lit(upper(6, h * 0.3, 4), a, [
          bar(
            `M${num(-w - 10)} ${num(h * 0.62)}Q0 ${num(h * 0.5)} ${num(w + 10)} ${num(h * 0.62)}`,
            deep,
            14,
          ),
          bar(`M-14 ${num(h * 0.56)}H14`, c.metal, 9),
        ]),
        sole(7, dark(a, 0.45), 11),
      ]);
    case 'oxford':
      return each([
        ...bareFoot.slice(0, 1),
        ...lit(upper(6, h * 0.12, 8), a, [
          bar(
            `M${num(-w - 14)} ${num(h * 0.72)}Q0 ${num(h * 0.58)} ${num(w + 14)} ${num(h * 0.72)}`,
            deep,
            5,
          ),
        ]),
        ...laces(h * 0.24, h * 0.5, 3, dark(a, 0.5)),
        sole(7, dark(a, 0.5), 11),
      ]);
    case 'mary':
      return each([
        ...bareFoot.slice(0, 1),
        ...lit(upper(5, h * 0.52), a),
        bar(
          `M${num(-w - 8)} ${num(h * 0.3)}Q0 ${num(h * 0.42)} ${num(w + 8)} ${num(h * 0.3)}`,
          a,
          13,
        ),
        circle(w * 0.7, h * 0.36, 7, { fill: c.metal }),
        sole(5, dark(a, 0.45), 11),
      ]);
    case 'heels':
      return each([
        ...bareFoot.slice(0, 1),
        ...lit(upper(2, h * 0.5, 16, -8), a),
        bar(`M${num(-w - 2)} 6Q0 24 ${num(w + 2)} 6`, a, 10),
        sole(-6, dark(a, 0.45), 9),
      ]);
    case 'ankleboots':
      return each(
        [
          ...lit(upper(8, -20, 6), a),
          bar(`M${num(-w * 0.2)} -60V${num(h * 0.4)}`, deep, 5),
          sole(8, dark(a, 0.45), 14),
        ],
        shaft(1.82, [24, 18], a, (l, ww) => [
          fill(
            l.path(1.8, 1.86, (v) => ww(v) + 16),
            trim,
          ),
        ]),
      );
    case 'boots':
      return each(
        [
          ...lit(upper(9, -20, 6), a),
          bar(`M${num(-w - 14)} 8Q0 26 ${num(w + 14)} 8`, deep, 13),
          circle(w * 0.5, 16, 9, { fill: c.metal }),
          sole(9, dark(a, 0.45), 15),
        ],
        (l) => [
          ...shaft(1.26, [26, 18])(l),
          fill(
            l.path(1.24, 1.36, (v) => own(v) + 36),
            light(a, 0.18),
            5,
          ),
        ],
      );
    case 'tallboots':
      return each([...lit(upper(7, -20, 10), a), ...lit(upper(7, h * 0.3, 10), a)], (l) => [
        ...shaft(0.66, [16, 12])(l),
        fill(
          l.path(0.64, 0.7, (v) => own(v) + 22),
          trim,
          4,
        ),
        fill(
          l.path(0.72, 1.98, () => 5),
          deep,
        ),
      ]);
    case 'combat':
      return each(
        [
          ...lit(upper(12, -20), a),
          ...laces(-14, h * 0.46, 4, dark(a, 0.5)),
          sole(14, dark(a, 0.5), 26),
        ],
        shaft(1.5, [24, 24], a, (l, ww) => [
          fill(
            l.path(1.48, 1.55, (v) => ww(v) + 14),
            dark(a, 0.14),
          ),
          ...[1.6, 1.68, 1.76, 1.84, 1.92].map((t) =>
            fill(
              l.path(t, t + 0.016, () => w * 0.95),
              dark(a, 0.5),
            ),
          ),
        ]),
      );
    case 'fur':
      return each([...lit(upper(16, -20), a), sole(16, dark(a, 0.4), 18)], (l) => [
        ...shaft(1.42, [34, 28])(l),
        ...Array.from({ length: 5 }, (_, i) => {
          const p = l.at(1.42);
          const k = own(1.42) / 2 + 22;
          return circle(p.x - k + (i * k) / 2, p.y + 4 - Math.abs(i - 2) * 3, 30, {
            fill: light(c.accent, 0.72),
          });
        }),
      ]);
    case 'sabatons': {
      const m = c.metal;
      return each(
        [
          ...lit(
            `M${num(-w - 14)} -16L${num(-w - 30)} ${num(h * 0.7)}L${num(-w * 0.5)} ${num(h + 6)}L0 ${num(h + 24)}L${num(w * 0.5)} ${num(h + 6)}L${num(w + 30)} ${num(h * 0.7)}L${num(w + 14)} -16Q0 8 ${num(-w - 14)} -16Z`,
            m,
            [
              bar(
                [0.22, 0.46, 0.7]
                  .map((k) => `M-80 ${num(h * k)}L0 ${num(h * k + 22)}L80 ${num(h * k)}`)
                  .join(''),
                dark(m, 0.32),
                5,
              ),
            ],
          ),
        ],
        (l) =>
          cel(
            l.path(1.2, 2.04, (v) => own(v) + 26),
            m,
            [
              fill(
                l.shade(1.2, 2.04, (v) => own(v) + 26),
                dark(m, 0.24),
              ),
              fill(
                l.path(1.2, 1.26, () => 300),
                trim,
              ),
            ],
          ),
      );
    }
    case 'sandals':
      return each([
        sole(8, dark(a, 0.3), 20),
        ...bareFoot,
        bar(
          `M${num(-w - 14)} ${num(h * 0.74)}Q0 ${num(h * 0.5)} ${num(w + 14)} ${num(h * 0.74)}M${num(-w - 6)} ${num(h * 0.36)}Q0 ${num(h * 0.5)} ${num(w + 6)} ${num(h * 0.36)}M${num(-w - 2)} 0Q0 14 ${num(w + 2)} 0`,
          a,
          13,
        ),
      ]);
    case 'geta':
      return each([
        fill(
          `M${num(-w * 0.9)} ${num(h - 4)}H${num(-w * 0.4)}V${num(h + 44)}H${num(-w * 0.9)}ZM${num(w * 0.4)} ${num(h - 4)}H${num(w * 0.9)}V${num(h + 44)}H${num(w * 0.4)}Z`,
          dark(a, 0.3),
          3,
        ),
        bar(`M${num(-w - 14)} ${num(h + 2)}H${num(w + 14)}`, a, 22),
        ...foot(b, skin, true).map((s) => group([s], { y: -10 })),
        bar(
          `M${num(-w - 10)} ${num(h * 0.36)}Q${num(-w * 0.5)} ${num(h * 0.56)} ${num(-w * 0.24)} ${num(h * 0.72)}Q${num(w * 0.3)} ${num(h * 0.5)} ${num(w + 10)} ${num(h * 0.36)}`,
          trim,
          13,
        ),
      ]);
    case 'cloth':
      return each([
        ...bareFoot.slice(0, 1),
        ...lit(upper(4, h * 0.36), a),
        group([
          circle(0, h * 0.7, 12, { fill: trim }),
          circle(0, h * 0.7, 5, { fill: light(trim, 0.6) }),
        ]),
        sole(4, WHITE, 10),
      ]);
    case 'slippers':
      return each([
        sole(14, dark(a, 0.2), 20),
        ...bareFoot.slice(0, 1),
        ...lit(upper(14, h * 0.5), a),
        ...[-1, 1].map((s) =>
          fill(
            `M${num(s * 16)} ${num(h * 0.56)}C${num(s * 10)} ${num(h * 0.1)} ${num(s * 44)} ${num(h * 0.06)} ${num(s * 36)} ${num(h * 0.58)}Z`,
            light(a, 0.3),
            5,
          ),
        ),
        circle(-14, h * 0.76, 5, { fill: dark(a, 0.7) }),
        circle(14, h * 0.76, 5, { fill: dark(a, 0.7) }),
      ]);
    case 'pointy':
      return legs.flatMap((l) => {
        const s = l.limb.at(2).x >= 0 ? 1 : -1;
        return [
          put(
            [
              group(
                [
                  ...lit(
                    `M${num(-w - 8)} -10C${num(-w - 14)} ${num(h * 0.5)} ${num(-w - 22)} ${num(h * 0.8)} ${num(-w - 10)} ${num(h - 2)}Q${num(w)} ${num(h + 16)} ${num(w + 60)} ${num(h - 24)}Q${num(w + 104)} ${num(h - 70)} ${num(w + 72)} ${num(h - 104)}Q${num(w + 74)} ${num(h - 66)} ${num(w + 40)} ${num(h - 58)}Q${num(w + 14)} ${num(h * 0.5)} ${num(w + 8)} -10Q0 8 ${num(-w - 8)} -10Z`,
                    a,
                  ),
                  circle(w + 70, h - 108, 15, { fill: c.metal }),
                  fill(
                    `M${num(-w - 20)} -24L${num(-w * 0.5)} 26L0 -6L${num(w * 0.5)} 26L${num(w + 20)} -24Q0 -4 ${num(-w - 20)} -24Z`,
                    trim,
                    5,
                  ),
                ],
                { mirror: s < 0 },
              ),
            ],
            l,
          ),
        ];
      });
    case 'wings':
      return legs.flatMap((l) => {
        const s = l.limb.at(2).x >= 0 ? 1 : -1;
        return [
          group(
            [
              fill(
                'M0 0C20 -60 70 -110 150 -120C130 -96 140 -84 120 -72C126 -52 100 -44 92 -36C84 -14 50 0 0 14Z',
                WHITE,
                5,
              ),
              bar('M20 -8C50 -40 80 -60 112 -74M26 2C50 -18 70 -28 90 -36', dark(WHITE, 0.16), 5),
            ],
            { x: l.limb.at(2).x + s * w, y: l.limb.at(2).y + 10, mirror: s < 0 },
          ),
          ...shaft(1.8, [18, 14])(l.limb),
          put([...lit(upper(7, 0), a), sole(7, c.metal, 13)], l),
        ];
      });
  }
}
