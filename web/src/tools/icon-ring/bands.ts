/** 外框的環：22 種，每種都畫成一圈（外緣半徑 r、寬 w），顏色由配色決定。純資料。 */
import type { Shape } from '@/core/vector';
import {
  circle,
  createRandom,
  mix,
  num,
  type Pt,
  path,
  polygon,
  smooth,
  text,
} from '@/core/vector/kit';
import { type Colors, deep, pale } from '@/core/vector/motifs';
import {
  annulus,
  arc,
  at,
  degrees,
  disc,
  hole,
  howMany,
  loop,
  repeat,
  sector,
  TAU,
  wavy,
} from './polar';

/** r：外緣；w：寬 */
type Draw = (r: number, w: number, c: Colors) => Shape[];
const ring = (r: number, width: number, color: string, opacity?: number): Shape =>
  circle(0, 0, r, { stroke: color, width, ...(opacity === undefined ? {} : { opacity }) });
/** 兩條沿著圓周繞的波 */
const wave = (c: number, amp: number, n: number, phase = 0) =>
  wavy((a) => c + Math.sin(((a * n + phase) * Math.PI) / 180) * amp, Math.max(180, n * 12));
const strokes = (list: readonly (readonly Pt[])[]): string =>
  list.map((p) => polygon(p, false)).join('');

/** 咒文的筆畫（自己編的 12 個，畫在 ±1 的格子裡） */
const RUNES: readonly (readonly (readonly Pt[])[])[] = [
  [
    [
      [-0.6, 1],
      [-0.6, -1],
      [0.6, -0.3],
      [-0.6, 0.2],
    ],
  ],
  [
    [
      [0, 1],
      [0, -1],
    ],
    [
      [-0.7, -0.4],
      [0, -1],
      [0.7, -0.4],
    ],
  ],
  [
    [
      [-0.6, -1],
      [0.6, 1],
    ],
    [
      [0.6, -1],
      [-0.6, 1],
    ],
  ],
  [
    [
      [-0.6, 1],
      [-0.6, -1],
      [0.6, 1],
      [0.6, -1],
    ],
  ],
  [
    [
      [0, -1],
      [0.7, 0],
      [0, 1],
      [-0.7, 0],
      [0, -1],
    ],
  ],
  [
    [
      [-0.6, -1],
      [0.4, 0],
      [-0.6, 1],
    ],
    [
      [0.6, -1],
      [0.6, 1],
    ],
  ],
  [
    [
      [0, 1],
      [0, 0],
      [-0.7, -1],
    ],
    [
      [0, 0],
      [0.7, -1],
    ],
  ],
  [
    [
      [-0.5, 1],
      [-0.5, -1],
    ],
    [
      [-0.5, -0.8],
      [0.6, -0.2],
    ],
    [
      [-0.5, 0],
      [0.6, 0.6],
    ],
  ],
  [
    [
      [-0.7, 1],
      [0, -1],
      [0.7, 1],
    ],
    [
      [-0.35, 0.2],
      [0.35, 0.2],
    ],
  ],
  [
    [
      [0.6, -1],
      [-0.5, -0.2],
      [0.5, 0.2],
      [-0.6, 1],
    ],
  ],
  [
    [
      [-0.7, -1],
      [0.7, -1],
      [0, 0.2],
      [0, 1],
    ],
  ],
  [
    [
      [-0.7, 0.9],
      [0, 0.1],
      [0.7, 0.9],
    ],
    [
      [-0.7, 0],
      [0, -0.9],
      [0.7, 0],
    ],
  ],
];
const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

const RAW = {
  none: ['沒有', () => []],
  line: ['單線', (r, w, c) => [ring(r - w / 2, Math.max(4, w * 0.22), c.main)]],
  double: [
    '雙線',
    (r, w, c) => [
      ring(r - w * 0.2, Math.max(5, w * 0.28), c.main),
      ring(r - w * 0.82, Math.max(2.5, w * 0.08), c.accent),
    ],
  ],
  triple: [
    '細線夾珠',
    (r, w, c) => {
      const m = r - w / 2;
      const n = howMany(m, w * 0.8, 2);
      return [
        ring(r - w * 0.08, Math.max(3, w * 0.1), c.main),
        ring(r - w * 0.92, Math.max(3, w * 0.1), c.main),
        path(
          Array.from({ length: n }, (_, i) =>
            disc(w * (i % 2 ? 0.09 : 0.17), ...at((360 * i) / n, m)),
          ).join(''),
          { fill: c.accent },
        ),
      ];
    },
  ],
  solid: [
    '寬環',
    (r, w, c) => [
      path(annulus(r, r - w), { fill: c.main }),
      ring(r - w * 0.14, Math.max(2, w * 0.05), pale(c.main, 0.5)),
      ring(r - w * 0.86, Math.max(2, w * 0.05), pale(c.main, 0.5)),
      ring(r - w, Math.max(2, w * 0.07), c.accent),
    ],
  ],
  pearls: [
    '珍珠',
    (r, w, c) => {
      const m = r - w / 2;
      const n = howMany(m, w * 0.74, 4);
      const [low, body] = [mix(c.sub, '#6d6072', 0.42), c.sub];
      const ball = (k: number, dx: number, dy: number) =>
        Array.from({ length: n }, (_, i) => {
          const [x, y] = at((360 * i) / n, m);
          const s = w * (i % 4 ? 0.36 : 0.5);
          return disc(s * k, x + s * dx, y + s * dy);
        }).join('');
      return [
        ring(m, Math.max(2, w * 0.07), c.main),
        path(ball(1, 0, 0), { fill: low }),
        path(ball(0.86, -0.08, -0.1), { fill: body }),
        path(ball(0.26, -0.32, -0.36), { fill: '#ffffff' }),
      ];
    },
  ],
  lace: [
    '蕾絲',
    (r, w, c) => {
      const base = r - w * 0.5;
      const n = howMany(base, w * 0.95, 2);
      const rim = loop((a) => base - Math.abs(Math.sin((a * n * Math.PI) / 360)) * w * 0.5, n * 14);
      let cut = disc(r) + polygon([...rim].reverse());
      for (let i = 0; i < n; i++) {
        const a = (360 * (i + 0.5)) / n;
        cut += hole(w * 0.13, ...at(a, base - w * 0.18));
        for (const q of [-1, 1]) cut += hole(w * 0.055, ...at(a + (q * 105) / n, base + w * 0.06));
        cut += hole(w * 0.07, ...at(a, base + w * 0.26));
        cut += hole(w * 0.07, ...at(a + 180 / n, base + w * 0.26));
      }
      return [
        path(cut, { fill: c.sub }),
        path(polygon(rim), { stroke: c.main, width: Math.max(2, w * 0.045), join: 'round' }),
        ring(r - w * 0.07, Math.max(3, w * 0.1), c.main),
      ];
    },
  ],
  rope: [
    '繩索',
    (r, w, c) => {
      const m = r - w / 2;
      const n = howMany(m, w * 0.5, 2);
      const step = 360 / n;
      const h = w * 0.42;
      const strand = Array.from({ length: n }, (_, i) => {
        const a = i * step;
        return smooth(
          [
            at(a - step * 0.95, m + h),
            at(a + step * 0.05, m + h * 0.72),
            at(a + step * 0.95, m - h),
            at(a - step * 0.05, m - h * 0.72),
          ],
          true,
        );
      });
      const line = { stroke: deep(c.main, 0.5), width: Math.max(1.5, w * 0.05) };
      return [
        path(annulus(m + h * 0.8, m - h * 0.8), { fill: deep(c.main, 0.4) }),
        path(strand.filter((_, i) => i % 2).join(''), { fill: c.main, ...line }),
        path(strand.filter((_, i) => i % 2 === 0).join(''), { fill: pale(c.main, 0.28), ...line }),
      ];
    },
  ],
  chain: [
    '鎖鏈',
    (r, w, c) => {
      const m = r - w / 2;
      const n = howMany(m, w * 1.2, 2);
      const len = ((TAU * m) / n) * 0.72;
      const link = (i: number, flat: boolean): Shape => {
        const [x, y] = at((360 * i) / n, m);
        const h = flat ? w * 0.3 : w * 0.05;
        const one = (width: number, stroke: string): Shape => ({
          type: 'rect',
          x: -len,
          y: -h,
          w: len * 2,
          h: h * 2,
          radius: h,
          stroke,
          width,
        });
        return {
          type: 'group',
          x,
          y,
          rotate: (360 * i) / n,
          items: [
            one(w * 0.26, deep(c.main, 0.55)),
            one(w * 0.17, c.main),
            one(w * 0.05, pale(c.main, 0.6)),
          ],
        };
      };
      return [
        ...Array.from({ length: n / 2 }, (_, i) => link(i * 2, true)),
        ...Array.from({ length: n / 2 }, (_, i) => link(i * 2 + 1, false)),
      ];
    },
  ],
  clock: [
    '鐘面',
    (r, w, c) => [
      path(annulus(r, r - w), { fill: c.sub }),
      ring(r - w * 0.04, w * 0.08, c.main),
      ring(r - w * 0.97, w * 0.06, c.main),
      ring(r - w * 0.26, Math.max(1.5, w * 0.025), c.main),
      path(
        repeat(60, [
          [-degrees(w * 0.025, r), r - w * 0.1],
          [degrees(w * 0.025, r), r - w * 0.1],
          [degrees(w * 0.025, r), r - w * 0.24],
          [-degrees(w * 0.025, r), r - w * 0.24],
        ]) +
          repeat(12, [
            [-degrees(w * 0.07, r), r - w * 0.08],
            [degrees(w * 0.07, r), r - w * 0.08],
            [0, r - w * 0.28],
          ]),
        { fill: c.accent },
      ),
      ...ROMAN.map((t, i) => {
        const [x, y] = at(i * 30, r - w * 0.6);
        return text(t, x, y, w * 0.5, {
          anchor: 'middle',
          rotate: i * 30,
          fill: deep(c.main, 0.3),
          weight: 700,
          family: 'Georgia, "Noto Serif TC", serif',
        });
      }),
    ],
  ],
  vine: [
    '藤蔓',
    (r, w, c) => {
      const m = r - w / 2;
      const n = howMany(m, w * 2.3);
      const amp = w * 0.2;
      const mid = (a: number) => m + Math.sin((a * n * Math.PI) / 180) * amp;
      const count = n * 4;
      const leafs = Array.from({ length: count }, (_, i) => {
        const a = (360 * (i + 0.5)) / count;
        const side = i % 2 ? 1 : -1;
        const s = degrees(w * 0.5, m);
        const from = mid(a);
        const tip = from + side * w * 0.4;
        return smooth(
          [
            at(a, from),
            at(a + s * 0.15, from + side * w * 0.26),
            at(a + s, tip),
            at(a + s * 0.75, from + side * w * 0.1),
          ],
          true,
        );
      }).join('');
      const buds = Array.from({ length: count }, (_, i) => {
        const a = (360 * i) / count;
        return disc(w * 0.07, ...at(a, mid(a) + (i % 2 ? 1 : -1) * w * 0.22));
      }).join('');
      return [
        path(leafs, { fill: c.leaf, stroke: deep(c.leaf, 0.3), width: Math.max(1, w * 0.02) }),
        path(wave(m, amp, n), { stroke: deep(c.leaf, 0.35), width: Math.max(3, w * 0.09) }),
        path(buds, { fill: c.accent }),
      ];
    },
  ],
  thorn: [
    '荊棘',
    (r, w, c) => {
      const m = r - w / 2;
      const n = howMany(m, w * 3.2);
      const amp = w * 0.2;
      const dark = deep(c.main, 0.35);
      const strand = (phase: number) => {
        const mid = (a: number) => m + Math.sin(((a * n + phase) * Math.PI) / 180) * amp;
        const k = n * 5;
        return Array.from({ length: k }, (_, i) => {
          const a = (360 * (i + 0.3)) / k;
          const side = i % 2 ? 1 : -1;
          const s = degrees(w * 0.13, m);
          return polygon([
            at(a - s, mid(a - s)),
            at(a + s * 2.1, mid(a) + side * w * 0.34),
            at(a + s, mid(a + s)),
          ]);
        }).join('');
      };
      return [0, 180].flatMap((phase): Shape[] => {
        const color = phase ? c.main : dark;
        return [
          path(strand(phase), { fill: color }),
          path(wave(m, amp, n, phase), { stroke: color, width: w * 0.13 }),
          path(wave(m + w * 0.025, amp, n, phase), {
            stroke: pale(color, 0.4),
            width: Math.max(1, w * 0.025),
          }),
        ];
      });
    },
  ],
  ribbon: [
    '斜紋緞帶',
    (r, w, c) => {
      const n = howMany(r, w * 0.9);
      const s = 360 / n;
      return [
        path(annulus(r, r - w), { fill: c.sub }),
        path(
          repeat(n, [
            [-s * 0.45, r],
            [s * 0.05, r],
            [s * 0.55, r - w],
            [s * 0.05, r - w],
          ]),
          { fill: c.main },
        ),
        ring(r - w * 0.05, w * 0.1, c.accent),
        ring(r - w * 0.95, w * 0.1, c.accent),
      ];
    },
  ],
  magic: [
    '魔法陣',
    (r, w, c) => {
      const m = r - w * 0.5;
      const n = howMany(m, w * 0.62, 6);
      const k = w * 0.19;
      const glyphs = Array.from({ length: n }, (_, i): Shape | null => {
        if (i % (n / 6) === 0) return null;
        const [x, y] = at((360 * i) / n, m);
        return {
          type: 'group',
          x,
          y,
          rotate: (360 * i) / n,
          items: [
            path(
              strokes(RUNES[(i * 7) % RUNES.length]!.map((p) => p.map(([a, b]) => [a * k, b * k]))),
              { stroke: c.main, width: Math.max(2, w * 0.05), cap: 'round', join: 'round' },
            ),
          ],
        };
      }).filter((s) => s !== null);
      const seals = Array.from({ length: 6 }, (_, i): Shape[] => {
        const [x, y] = at(i * 60, m);
        return [
          circle(x, y, w * 0.34, { stroke: c.main, width: Math.max(2, w * 0.05) }),
          path(
            polygon(
              [0, 90, 180, 270].map((q) => {
                const [a, b] = at(q, w * 0.23);
                return [x + a, y + b] as const;
              }),
            ),
            { fill: c.accent },
          ),
        ];
      }).flat();
      return [
        ring(r - w * 0.03, Math.max(3, w * 0.07), c.main),
        ring(r - w * 0.14, Math.max(1.5, w * 0.03), c.main),
        ring(r - w * 0.88, Math.max(1.5, w * 0.03), c.main),
        ring(r - w * 0.98, Math.max(2, w * 0.05), c.main),
        ...glyphs,
        ...seals,
      ];
    },
  ],
  tech: [
    '科技',
    (r, w, c) => {
      const outer = r - w * 0.12;
      const inner = r - w * 0.78;
      const segments: readonly (readonly [number, number])[] = [
        [8, 74],
        [80, 98],
        [104, 168],
        [188, 226],
        [232, 262],
        [268, 352],
      ];
      return [
        path(segments.map(([a, b]) => arc(outer, a, b)).join(''), {
          stroke: c.main,
          width: w * 0.2,
        }),
        path(
          repeat(120, [
            [-0.35, inner + w * 0.2],
            [0.35, inner + w * 0.2],
            [0.35, inner],
            [-0.35, inner],
          ]),
          { fill: c.sub, opacity: 0.9 },
        ),
        path(
          [30, 120, 210, 300]
            .map((a) => sector(inner + w * 0.42, inner + w * 0.28, a, a + 34))
            .join(''),
          { fill: c.accent },
        ),
        path(
          repeat(4, [
            [-degrees(w * 0.2, r), r],
            [degrees(w * 0.2, r), r],
            [0, r - w * 0.38],
          ]),
          { fill: c.accent },
        ),
        ring(inner - w * 0.12, Math.max(1.5, w * 0.035), c.main),
      ];
    },
  ],
  neon: [
    '霓虹',
    (r, w, c) => {
      const glow = (radius: number, width: number, color: string): Shape[] => [
        ...[3.4, 2.5, 1.7].map((k) => ring(radius, width * k, color, 0.16)),
        ring(radius, width, color),
        ring(radius, width * 0.4, pale(color, 0.85)),
      ];
      return [...glow(r - w * 0.38, w * 0.2, c.main), ...glow(r - w * 0.86, w * 0.08, c.accent)];
    },
  ],
  gear: [
    '齒輪',
    (r, w, c) => {
      const n = 36;
      const s = 360 / n;
      const root = r - w * 0.24;
      const teeth = Array.from({ length: n }, (_, i): Pt[] => {
        const a = i * s;
        return [
          at(a - s * 0.3, root),
          at(a - s * 0.2, r),
          at(a + s * 0.2, r),
          at(a + s * 0.3, root),
        ];
      }).flat();
      const bolts = Array.from({ length: 12 }, (_, i) => at(i * 30 + 15, r - w * 0.58));
      return [
        path(polygon(teeth) + hole(r - w), { fill: c.main }),
        ring(r - w * 0.36, Math.max(2, w * 0.04), deep(c.main, 0.45)),
        ring(r - w * 0.82, Math.max(2, w * 0.04), deep(c.main, 0.45)),
        ring(r - w * 0.96, w * 0.08, c.accent),
        path(bolts.map((p) => disc(w * 0.13, ...p)).join(''), { fill: deep(c.main, 0.5) }),
        path(bolts.map(([x, y]) => disc(w * 0.09, x - w * 0.02, y - w * 0.02)).join(''), {
          fill: c.accent,
        }),
      ];
    },
  ],
  gothic: [
    '哥德花窗',
    (r, w, c) => {
      const top = r - w * 0.16;
      const n = howMany(top, w * 0.92, 4);
      const s = 360 / n;
      const arches = Array.from({ length: n }, (_, i) => {
        const a = i * s;
        const p = (da: number, k: number) => {
          const [x, y] = at(a + da * s, r - w * k);
          return `${num(x)} ${num(y)}`;
        };
        return `M${p(-0.5, 0.2)}Q${p(-0.42, 0.72)} ${p(0, 1)}Q${p(0.42, 0.72)} ${p(0.5, 0.2)}`;
      }).join('');
      const eyes = (k: number) =>
        Array.from({ length: n }, (_, i) => disc(w * k, ...at(i * s, r - w * 0.46))).join('');
      return [
        path(arches, { stroke: c.main, width: Math.max(3, w * 0.08), join: 'round' }),
        path(eyes(0.2), { stroke: c.main, width: Math.max(2, w * 0.05) }),
        path(eyes(0.09), { fill: c.accent }),
        path(
          Array.from({ length: n }, (_, i) => disc(w * 0.07, ...at(i * s, r - w * 0.99))).join(''),
          { fill: c.accent },
        ),
        ring(r - w * 0.08, w * 0.16, c.main),
        ring(r - w * 0.08, Math.max(1.5, w * 0.03), pale(c.main, 0.45)),
      ];
    },
  ],
  ink: [
    '墨筆',
    (r, w, c) => {
      const rand = createRandom('ink-ring');
      const noise = Array.from({ length: 4 }, () => [rand.range(0, 360), rand.range(0, 360)]);
      const rough = (a: number, side: 0 | 1, f: number) =>
        Math.sin(((a * f + noise[side]![0]!) * Math.PI) / 180) * 0.5 +
        Math.sin(((a * f * 2.7 + noise[side + 1]![1]!) * Math.PI) / 180) * 0.3;
      const span = 338;
      const steps = 150;
      const body = (k: number, lift: number): string => {
        const side = (s: 1 | -1) =>
          Array.from({ length: steps + 1 }, (_, i) => {
            const u = i / steps;
            const a = 200 + u * span;
            const thick = w * k * (0.5 - 0.36 * u) * Math.min(1, u * 14 + 0.25) * (1 - u ** 14);
            return at(a, r - w * (0.5 + lift) + s * thick + rough(a, s > 0 ? 0 : 1, 9) * w * 0.035);
          });
        return smooth([...side(1), ...side(-1).reverse()], true);
      };
      const streaks = Array.from({ length: 9 }, () => {
        const from = rand.range(330, 470);
        const k = rand.range(-0.2, 0.2);
        return arc(r - w * (0.5 + k), from, from + rand.range(20, 80));
      }).join('');
      const drops = Array.from({ length: 16 }, () =>
        disc(rand.range(1.5, w * 0.07), ...at(rand.range(170, 230), r - w * rand.range(0.02, 1.1))),
      ).join('');
      return [
        path(body(1, 0), { fill: c.main }),
        path(streaks, { stroke: pale(c.main, 0.45), width: Math.max(1, w * 0.02), cap: 'round' }),
        path(drops, { fill: c.main }),
      ];
    },
  ],
  sea: [
    '海浪',
    (r, w, c) => {
      const n = howMany(r, w * 1.15, 2);
      /* 浪頭往前傾、往圓心捲：角度跟著高低多走一點 */
      const crest = (depth: number, high: number, phase: number): Pt[] =>
        Array.from({ length: n * 16 }, (_, i) => {
          const u = (i / 16) * Math.PI * 2;
          return at(
            ((i / 16) * 360) / n + phase + (Math.cos(u) * 82) / n,
            r - w * (depth + high * (0.5 + 0.5 * Math.sin(u))),
          );
        });
      const layer = (pts: Pt[], fill: string, line: string, width: number): Shape[] => [
        path(disc(r) + polygon([...pts].reverse()), { fill }),
        path(polygon(pts), { stroke: line, width, join: 'round' }),
      ];
      const foam = Array.from({ length: n * 3 }, (_, i) =>
        disc(
          w * (0.03 + (i % 3) * 0.014),
          ...at((360 * (i + 0.4)) / (n * 3), r - w * (0.93 + ((i * 7) % 5) * 0.025)),
        ),
      ).join('');
      return [
        ...layer(crest(0.52, 0.34, 0), pale(c.main, 0.4), c.sub, w * 0.05),
        ...layer(crest(0.28, 0.32, 130 / n), c.main, c.sub, w * 0.05),
        ...layer(crest(0.06, 0.28, 250 / n), deep(c.main, 0.3), c.accent, w * 0.035),
        path(foam, { fill: c.sub }),
      ];
    },
  ],
  flame: [
    '火焰',
    (r, w, c) => {
      const inner = r - w;
      const layer = (key: string, n: number, high: number, lean: number): string => {
        const rand = createRandom(key);
        const s = 360 / n;
        const pts = Array.from({ length: n }, (_, i): Pt[] => {
          const a = i * s;
          const h = w * high * rand.range(0.68, 1);
          return [
            at(a, inner + w * 0.2),
            at(a + s * 0.34, inner + h * 0.62),
            at(a + s * (0.62 + lean), inner + h),
            at(a + s * 0.66, inner + h * 0.52),
          ];
        });
        /* 尖的火舌：兩側用曲線、頂端是尖角 */
        const p = ([x, y]: Pt) => `${num(x)} ${num(y)}`;
        return `${pts
          .map(([a, b, tip, d], i) => {
            const next = pts[(i + 1) % n]![0]!;
            return `${i ? '' : `M${p(a!)}`}Q${p(b!)} ${p(tip!)}Q${p(d!)} ${p(next)}`;
          })
          .join('')}Z`;
      };
      const band = (d: string) => d + hole(inner);
      return [
        path(band(layer('fire-a', 30, 1, 0.3)), { fill: c.main }),
        path(band(layer('fire-b', 38, 0.7, 0.24)), { fill: c.accent }),
        path(band(layer('fire-c', 46, 0.42, 0.2)), { fill: c.sub }),
      ];
    },
  ],
  rays: [
    '星芒',
    (r, w, c) => {
      const n = 48;
      const root = r - w * 0.7;
      const spike = (every: number, off: number, high: number, wide: number) =>
        repeat(
          n / every,
          [
            [-wide, root],
            [0, root + w * high],
            [wide, root],
          ],
          off,
        );
      return [
        path(spike(2, 7.5, 0.34, 1.7), { fill: pale(c.accent, 0.3) }),
        path(spike(4, 0, 0.7, 2.6), { fill: c.accent }),
        path(spike(4, 15, 0.52, 2.2), { fill: c.main }),
        ring(root - w * 0.03, w * 0.12, c.main),
        ring(root - w * 0.24, Math.max(2, w * 0.05), c.accent),
      ];
    },
  ],
} as const satisfies Record<string, readonly [name: string, draw: Draw]>;

export type BandId = keyof typeof RAW;
export const BAND_IDS = Object.keys(RAW) as BandId[];
export const bandName = (id: BandId): string => RAW[id][0];
export const bandShapes = (id: BandId, r: number, w: number, c: Colors): Shape[] =>
  (RAW[id][1] as Draw)(r, w, c);
