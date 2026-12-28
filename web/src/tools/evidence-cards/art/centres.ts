/**
 * 中央的淡徽記：只有一個顏色，墊在內文下面。畫在以 (0, 0) 為中心、直徑 200 的圓裡，同一種換花樣編號就換花瓣數與層次。
 */
import type { Shape } from '@/core/vector';
import { num, type Pt, path, polygon, type Random, smooth, star } from '@/core/vector/kit';
import { type IconId, iconShapes } from './icons';
import { around, diamond, disc, group, hole, leaf, petal, polar, rad, spark } from './pen';

export interface CentreCtx {
  color: string;
  /** 圖案上面的細節線；不給就不畫（淡淡墊在後面的時候） */
  line?: string;
  rand: Random;
  icon: IconId;
  /** 0 簡單～1 細緻 */
  fine: number;
}
type Draw = (c: CentreCtx) => Shape[];
const st = (c: CentreCtx, d: string, width = 1.4): Shape =>
  path(d, { stroke: c.color, width, cap: 'round', join: 'round' });
const fl = (c: CentreCtx, d: string): Shape => path(d, { fill: c.color });
const circles = (...r: number[]): string => r.map((x) => disc(0, 0, x)).join('');
const ticks = (r1: number, r2: number, n: number, skip = 0): string =>
  Array.from({ length: n }, (_, i) => {
    if (skip && i % skip === 0) return '';
    const [a, b] = [polar(0, 0, r1, (360 * i) / n), polar(0, 0, r2, (360 * i) / n)];
    return `M${num(a[0])} ${num(a[1])}L${num(b[0])} ${num(b[1])}`;
  }).join('');
const many = (c: CentreCtx, from: number, to: number): number =>
  Math.round(from + (to - from) * c.fine);
/** 一條繞圈的曲線（r 隨角度變） */
const wave = (r: (a: number) => number, n = 240): string =>
  smooth(
    Array.from({ length: n }, (_, i): Pt => polar(0, 0, r((360 * i) / n), (360 * i) / n)),
    true,
  );
/** 圓周上的小字：直線與彎線湊成的自創符號 */
const runes = (c: CentreCtx, r: number, n: number, size: number): Shape[] =>
  Array.from({ length: n }, (_, i) => {
    const s = size;
    const bits = [
      `M0 ${-s}V${s}`,
      `M${-s * 0.5} ${-s * 0.4}L${s * 0.5} ${s * 0.1}`,
      `M${-s * 0.5} ${s * 0.6}L0 ${s * 0.1}L${s * 0.5} ${s * 0.6}`,
      `M0 ${-s}L${s * 0.55} ${-s * 0.5}L0 0`,
      `M${-s * 0.5} ${-s}L0 ${-s * 0.4}`,
      disc(0, -s * 0.3, s * 0.32),
      `M${-s * 0.45} ${s}H${s * 0.45}`,
    ];
    const a = c.rand.int(0, 6);
    return group(
      [st(c, bits[0]! + bits[a]! + bits[(a + c.rand.int(1, 5)) % 7]!, 1.3)],
      ...polar(0, 0, r, (360 * i) / n - 90),
      1,
      (360 * i) / n,
    );
  });

const RAW = {
  none: ['沒有', () => []],
  rosette: [
    '玫瑰窗',
    (c) => {
      const n = c.rand.pick([6, 8, 10, 12]);
      return [
        st(c, circles(98, 93, 58, 30)),
        ...around([st(c, petal(92, (92 * 5) / n, 'round')), fl(c, disc(0, -76, 3.4))], n),
        ...around([fl(c, petal(56, (56 * 4) / n, 'point'))], n, 0, 0, 180 / n),
        ...around([st(c, petal(30, 90 / n, 'heart'))], n),
        fl(c, disc(0, 0, 6)),
      ];
    },
  ],
  mandala: [
    '曼陀羅',
    (c) => {
      const n = c.rand.pick([8, 10, 12, 16]);
      const tips = ['round', 'point', 'heart'] as const;
      const out: Shape[] = [];
      const rows = many(c, 3, 5);
      for (let k = rows; k > 0; k--) {
        const R = 20 + (78 * k) / rows;
        const tip = c.rand.pick(tips);
        out.push(
          ...around(
            [
              st(c, petal(R, (R * 5.4) / n, tip)),
              ...(k % 2 ? [fl(c, petal(R * 0.86, (R * 2) / n, 'point'))] : []),
            ],
            n,
            0,
            0,
            k % 2 ? 0 : 180 / n,
          ),
        );
      }
      return [
        ...out,
        st(c, circles(99, 16)),
        fl(c, disc(0, 0, 8)),
        fl(
          c,
          Array.from({ length: n * 2 }, (_, i) => {
            const p = polar(0, 0, 99, (180 * i) / n);
            return disc(p[0], p[1], 1.8);
          }).join(''),
        ),
      ];
    },
  ],
  star: [
    '星形多邊形',
    (c) => {
      const n = c.rand.pick([5, 6, 7, 8, 9, 12]);
      const jump = n === 5 ? 2 : n === 6 ? 2 : c.rand.int(2, Math.floor((n - 1) / 2));
      const web = (r: number, w: number) =>
        st(
          c,
          Array.from({ length: n }, (_, i) => {
            const a = polar(0, 0, r, (360 * i) / n - 90);
            const b = polar(0, 0, r, (360 * (i + jump)) / n - 90);
            return `M${num(a[0])} ${num(a[1])}L${num(b[0])} ${num(b[1])}`;
          }).join(''),
          w,
        );
      return [
        st(c, circles(98, 90)),
        web(90, 2),
        web(90 * 0.42, 1.4),
        st(c, ticks(92, 96, n * 8), 0.9),
        fl(
          c,
          Array.from({ length: n }, (_, i) => {
            const p = polar(0, 0, 90, (360 * i) / n - 90);
            return disc(p[0], p[1], 4);
          }).join(''),
        ),
        fl(c, spark(0, 0, 20)),
      ];
    },
  ],
  snowflake: [
    '雪花',
    (c) => {
      const n = many(c, 2, 4);
      const arms = Array.from({ length: n }, (_, i) => {
        const y = -28 - i * (58 / n) - c.rand.range(0, 8);
        const s = c.rand.range(12, 26) * (1 - i * 0.12);
        return `M0 ${num(y)}l${num(-s * 0.8)} ${num(-s * 0.6)}M0 ${num(y)}l${num(s * 0.8)} ${num(-s * 0.6)}`;
      }).join('');
      return [
        ...around(
          [
            st(c, `M0 0V-96${arms}`, 3),
            fl(c, diamond(0, -96, 3, 5)),
            st(c, 'M-14 -24L0 -42L14 -24', 2),
          ],
          6,
        ),
      ];
    },
  ],
  knot: [
    '繩結',
    (c) => {
      const n = c.rand.pick([3, 4, 5, 6, 8]);
      const band = (k: number) => wave((a) => 62 + 30 * Math.sin(rad(a * n + k)));
      return [
        st(c, [0, 180].map(band).join(''), 6),
        st(c, circles(97, 24), 2),
        ...[90, 270].map((k) => st(c, band(k), 1.6)),
        fl(c, disc(0, 0, 8)),
      ];
    },
  ],
  guilloche: [
    '機刻花紋',
    (c) => {
      const n = c.rand.int(5, 14);
      const k = c.rand.int(2, 4);
      return [
        st(
          c,
          Array.from({ length: many(c, 6, 12) }, (_, i) =>
            wave((a) => 66 + 30 * Math.sin(rad(a * n + i * 30)) * Math.cos(rad(a * k))),
          ).join(''),
          0.7,
        ),
        st(c, circles(98, 95, 20)),
      ];
    },
  ],
  sigil: [
    '儀式圓陣',
    (c) => {
      const n = c.rand.pick([3, 4, 5, 6, 7]);
      const ring = star(0, 0, 74, n, 1).filter((_, i) => i % 2 === 0);
      const jump = n > 4 ? 2 : 1;
      return [
        st(c, circles(98, 95, 78), 1.6),
        ...runes(c, 86.5, 24, 5),
        st(
          c,
          ring
            .map((p, i) => {
              const q = ring[(i + jump) % n]!;
              return `M${num(p[0])} ${num(p[1])}L${num(q[0])} ${num(q[1])}`;
            })
            .join(''),
          1.8,
        ),
        ...ring.map((p) => st(c, disc(p[0], p[1], 9), 1.6)),
        ...ring.map((p) => fl(c, spark(p[0], p[1], 7))),
        st(c, circles(34, 30)),
        group(iconShapes(c.icon, c.color, c.line), 0, 0, 0.42),
      ];
    },
  ],
  compass: [
    '羅盤',
    (c) => [
      st(c, circles(98, 94, 74, 70)),
      st(c, ticks(74, 80, 72) + ticks(74, 86, 24), 1),
      ...around([fl(c, 'M0 -92L8 -10H0Z'), st(c, 'M0 -92L-8 -10H0', 1.4)], 4),
      ...around([fl(c, 'M0 -62L6 -14H0Z'), st(c, 'M0 -62L-6 -14H0', 1.2)], 4, 0, 0, 45),
      fl(c, disc(0, 0, 10) + hole(0, 0, 5)),
    ],
  ],
  clock: [
    '鐘面',
    (c) => {
      const h = c.rand.int(0, 11);
      const m = c.rand.int(0, 11);
      return [
        st(c, circles(98, 92, 62)),
        st(c, ticks(86, 92, 60, 5), 1.2),
        ...around([fl(c, 'M-2.4 -90H2.4V-68H-2.4Z')], 12),
        group([fl(c, 'M-3 8L-4 -30L0 -46L4 -30L3 8Z')], 0, 0, 1, h * 30 + m * 2.5),
        group([fl(c, 'M-2 12L-3 -50L0 -74L3 -50L2 12Z')], 0, 0, 1, m * 30),
        fl(c, disc(0, 0, 6)),
      ];
    },
  ],
  gears: [
    '齒輪',
    (c) => {
      const gear = (r: number, n: number) =>
        polygon(
          Array.from(
            { length: n * 4 },
            (_, i): Pt => polar(0, 0, i % 4 < 2 ? r : r * 0.84, (360 * (i + 0.5)) / (n * 4)),
          ),
        );
      return [
        fl(c, gear(98, 20) + hole(0, 0, 70)),
        st(c, circles(64)),
        ...around([fl(c, 'M-4 -72H4L6 -20H-6Z')], c.rand.pick([4, 5, 6])),
        fl(c, gear(34, 10) + hole(0, 0, 14)),
        st(c, circles(6)),
      ];
    },
  ],
  wreath: [
    '花環',
    (c) => {
      const n = many(c, 18, 30);
      return [
        st(c, circles(80), 1.6),
        ...Array.from({ length: n }, (_, i) =>
          group(
            [fl(c, leaf(22, 9))],
            ...polar(0, 0, 80, (360 * i) / n),
            1,
            (360 * i) / n + 90 + (i % 2 ? 42 : -42),
          ),
        ),
        group(iconShapes(c.icon, c.color, c.line), 0, 0, 0.86),
      ];
    },
  ],
  sun: [
    '日輪',
    (c) => {
      const n = c.rand.pick([12, 16, 20, 24]);
      return [
        st(c, circles(46, 41)),
        ...around([fl(c, `M-${num(130 / n)} -50L0 -98L${num(130 / n)} -50Z`)], n),
        ...around(
          [st(c, `M0 -50Q${num(90 / n)} -62 0 -74Q${num(-90 / n)} -84 0 -90`, 1.6)],
          n,
          0,
          0,
          180 / n,
        ),
        group(iconShapes(c.icon, c.color, c.line), 0, 0, 0.6),
      ];
    },
  ],
  eye: [
    '全視之眼',
    (c) => [
      ...around([st(c, 'M0 -64V-96', 2)], many(c, 18, 36)),
      fl(c, `M-84 0Q0 -76 84 0Q0 76 -84 0Z${'M-70 0Q0 62 70 0Q0 -62 -70 0Z'}`),
      st(c, circles(26, 20)),
      fl(c, disc(0, 0, 14)),
      st(c, ticks(20, 26, 24), 1),
    ],
  ],
  orbit: [
    '星軌',
    (c) => {
      const r = [28, 46, 64, 82, 98];
      return [
        st(c, circles(...r), 1.2),
        fl(c, disc(0, 0, 11)),
        st(c, ticks(12, 18, 12), 1.4),
        ...r.slice(1).map((R) => {
          const a = c.rand.range(0, 360);
          const p = polar(0, 0, R, a);
          const s = c.rand.range(3, 7);
          return fl(c, disc(p[0], p[1], s));
        }),
        ...r.slice(2).map((R) => {
          const p = polar(0, 0, R, c.rand.range(0, 360));
          return fl(c, spark(p[0], p[1], 7));
        }),
      ];
    },
  ],
  finger: [
    '指紋',
    (c) => {
      const t = c.rand.range(0, 360);
      const step = 8.4 - c.fine * 2.6;
      const out: string[] = [];
      for (let r = step; r < 78; r += step) {
        const pts = Array.from({ length: 60 }, (_, i): Pt => {
          const a = i * 6;
          const k = 1 + 0.07 * Math.sin(rad(a * 2 + t)) + 0.04 * Math.sin(rad(a * 3 + r * 6));
          const p = polar(0, 0, r * k, a);
          return [p[0] * 0.92, p[1] * 1.2 + (78 - r) * 0.16];
        });
        const cut = c.rand.int(0, 59);
        out.push(smooth([...pts.slice(cut), ...pts.slice(0, cut)].slice(0, 60 - c.rand.int(2, 9))));
      }
      return [st(c, out.join(''), 3)];
    },
  ],
  icon: ['大圖案', (c) => [group(iconShapes(c.icon, c.color, c.line), 0, 0, 1.9)]],
  iconRing: [
    '圓圈裡的圖案',
    (c) => [
      st(c, circles(97), 3),
      st(c, circles(90), 1.2),
      group(iconShapes(c.icon, c.color, c.line), 0, 0, 1.25),
    ],
  ],
} satisfies Record<string, readonly [string, Draw]>;

export type CentreId = keyof typeof RAW;
export const CENTRE_IDS = Object.keys(RAW) as CentreId[];
export const centreName = (id: CentreId): string => RAW[id][0];
export const centreShapes = (id: CentreId, c: CentreCtx): Shape[] => (RAW[id][1] as Draw)(c);
/** 用到「主題圖案」的 */
export const ICON_CENTRES: readonly CentreId[] = ['sigil', 'wreath', 'sun', 'icon', 'iconRing'];
