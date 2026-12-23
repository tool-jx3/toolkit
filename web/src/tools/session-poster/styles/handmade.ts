/** 手作：孔版、點描、龐克撕字、廟口 */
import type { Shape } from '@/core/vector';
import {
  circle,
  createRandom,
  linear,
  mix,
  num,
  path,
  polygon,
  rect,
  text,
} from '@/core/vector/kit';
import {
  type Board,
  banner,
  block,
  burst,
  circleClip,
  cloud,
  dot,
  fitted,
  flow,
  full,
  halftone,
  hero,
  peaks,
  polar,
  ridge,
  rows,
  SANS,
  SERIF,
  sparkle,
  splitTitle,
  torn,
  wear,
} from '../kit';
import type { PosterStyle } from './types';

function riso(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, pink, teal, gold] = b.c;
  const over = 0.82;
  const [cx, cy, R] = [w * 0.56, h * 0.36, w * 0.34];
  const t = (dx: number, dy: number, fill: string, o: number): Shape => ({
    type: 'group',
    opacity: o,
    items: block(words.title, 64 + dx, h * 0.655 + dy, w - 128, h * 0.17, {
      weight: 900,
      fill,
      family: SANS,
    }).shapes,
  });
  return [
    full(b, bg),
    circle(cx, cy, R, { fill: pink, opacity: 0.92 }),
    path(
      halftone(0, 0, w, h * 0.42, 20, (_, v) => 0.85 - v),
      { fill: teal, opacity: 0.6 },
    ),
    path(ridge(r, w, h * 0.5, 90, 5, h * 0.64), { fill: teal, opacity: over }),
    path(
      halftone(0, h * 0.42, w, h * 0.22, 16, (u, v) => (v > 0.5 ? 0.35 + u * 0.4 : 0)),
      { fill: pink, opacity: 0.85 },
    ),
    path(ridge(r, w, h * 0.57, 60, 6, h * 0.64), { fill: gold, opacity: over }),
    ...(b.image
      ? [
          ...hero(
            b,
            {
              x: cx - R + 16,
              y: cy - R + 12,
              w: R * 2,
              h: R * 2,
              clip: circleClip(cx + 16, cy + 12, R),
            },
            { x: 0, y: 0, size: 1, fill: ink },
          ),
        ]
      : [
          {
            type: 'group' as const,
            opacity: 0.85,
            items: hero(
              b,
              { x: 0, y: 0, w, h },
              { x: cx + 14, y: cy + h * 0.045, size: w * 0.58, fill: gold },
            ),
          },
          {
            type: 'group' as const,
            opacity: 0.9,
            items: hero(
              b,
              { x: 0, y: 0, w, h },
              { x: cx, y: cy + h * 0.036, size: w * 0.58, fill: ink, line: pink },
            ),
          },
        ]),
    path(
      sparkle(w * 0.15, h * 0.13, 62, 0.2) +
        sparkle(w * 0.24, h * 0.21, 30, 0.2) +
        sparkle(w * 0.9, h * 0.1, 40, 0.2),
      { fill: gold },
    ),
    rect(0, h * 0.64, w, h * 0.36, { fill: bg }),
    t(9, 7, pink, 0.9),
    t(0, 0, ink, 0.9),
    fitted(words.english.toUpperCase(), 64, h * 0.848, 46, w * 0.36, {
      fill: teal,
      weight: 900,
      family: SANS,
    }),
    fitted(words.tagline, 64, h * 0.885, 28, w * 0.42, { fill: ink, weight: 700, family: SANS }),
    fitted(words.credit, 64, h * 0.92, 24, w * 0.42, { fill: ink, weight: 500, family: SANS }),
    ...rows(words.info, w - 64, h * 0.842, 26, 40, w * 0.46, {
      anchor: 'end',
      fill: ink,
      weight: 700,
      family: SANS,
    }),
    ...[pink, teal, gold, ink].map((c, i) =>
      circle(76 + i * 34, h - 48, 12, { fill: c, opacity: 0.9 }),
    ),
    ...wear(b, bg, 2.2),
  ];
}

function stipple(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, red] = b.c;
  /* 越靠下、越靠邊越密 */
  const grain = (
    n: number,
    x: number,
    y: number,
    ww: number,
    hh: number,
    dense: (u: number, v: number) => number,
  ): string => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const [u, v] = [r.next(), r.next()];
      if (r.next() < dense(u, v)) {
        const s = r.range(1.5, 3.6);
        d += `M${num(x + u * ww)} ${num(y + v * hh)}h${num(s)}v${num(s)}h${num(-s)}z`;
      }
    }
    return d;
  };
  const cx = w / 2;
  const [cy, R] = [h * 0.36, w * 0.36];
  let halo = '';
  for (let i = 0; i < 9000; i++) {
    const a = r.range(0, 360);
    const k = r.next() ** 1.8;
    const [x, y] = polar(cx, cy, R * (1 + k * 0.75), a);
    if (y < h * 0.66) halo += `M${num(x)} ${num(y)}h2.6v2.6h-2.6z`;
  }
  const hills = (y: number, amp: number): Shape[] => {
    const d = peaks(r, w, y, amp, 9, h * 0.68);
    return [
      path(d, { fill: bg, stroke: ink, width: 3 }),
      {
        type: 'group',
        clip: d,
        items: [
          path(
            grain(
              15000,
              0,
              y - amp,
              w,
              h * 0.68 - y + amp,
              (u, v) => v * 1.1 * (0.4 + 0.55 * Math.abs(Math.sin(u * 14))),
            ),
            { fill: ink },
          ),
        ],
      },
    ];
  };
  return [
    full(b, bg),
    path(halo, { fill: ink }),
    circle(cx, cy, R, { fill: b.image ? bg : red }),
    ...(b.image
      ? []
      : [
          {
            type: 'group' as const,
            clip: circleClip(cx, cy, R),
            items: [
              path(
                grain(5200, cx - R, cy - R, R * 2, R * 2, (_, v) => v ** 2.2),
                { fill: ink },
              ),
            ],
          },
        ]),
    ...(b.image ? [] : [...hills(h * 0.56, h * 0.1), ...hills(h * 0.63, h * 0.07)]),
    ...(b.image
      ? [
          ...hero(
            b,
            { x: cx - R, y: cy - R, w: R * 2, h: R * 2, clip: circleClip(cx, cy, R) },
            { x: 0, y: 0, size: 1, fill: ink },
          ),
          circle(cx, cy, R, { stroke: red, width: 10 }),
        ]
      : hero(
          b,
          { x: 0, y: 0, w, h },
          {
            x: cx,
            y: h * 0.4,
            size: w * 0.56,
            fill: ink,
            line: bg,
            outline: bg,
            outlineWidth: 3.4,
          },
        )),
    rect(0, h * 0.68, w, h * 0.32, { fill: bg }),
    path(`M60 ${h * 0.695}H${w - 60}`, { stroke: ink, width: 6 }),
    path(`M60 ${h * 0.703}H${w - 60}`, { stroke: ink, width: 2 }),
    ...block(words.title, cx, h * 0.715, w - 130, h * 0.11, {
      anchor: 'middle',
      fill: ink,
      weight: 900,
      family: SERIF,
      lines: 1,
      max: 164,
    }).shapes,
    fitted(words.english, cx, h * 0.842, 44, w - 200, {
      anchor: 'middle',
      fill: red,
      family: '"IM Fell English"',
    }),
    fitted(words.tagline, cx, h * 0.878, 29, w - 200, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SERIF,
    }),
    ...flow(words.info, cx, h * 0.926, 26, w - 160, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SERIF,
    }),
    fitted(words.credit, cx, h * 0.969, 20, w - 300, {
      anchor: 'middle',
      fill: ink,
      weight: 500,
      family: SERIF,
    }),
  ];
}

function punk(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, hot, paper, acid] = b.c;
  const lines = splitTitle(words.title, words.title.length > 5 ? 2 : 1);
  const most = Math.max(...lines.map((l) => [...l].length));
  const size = Math.min((w * 0.92) / most, h * 0.15);
  const looks: [string, string, string][] = [
    [ink, paper, SANS],
    [paper, ink, SERIF],
    [hot, paper, SANS],
    [acid, ink, SERIF],
    [paper, hot, SANS],
    [ink, acid, SERIF],
  ];
  const letters = lines.flatMap((l, row) =>
    [...l].flatMap((c, i, all): Shape[] => {
      if (!c.trim()) return [];
      const [back, fore, family] = r.pick(looks);
      const s = size * r.range(0.86, 1.06);
      return [
        {
          type: 'group',
          x: w / 2 + (i - (all.length - 1) / 2) * size * 0.98,
          y: h * 0.63 + row * size * 1.08 + r.signed() * 12,
          rotate: r.signed() * 9,
          items: [
            path(torn(r, -s / 2 + 7, -s / 2 + 9, s, s, 5), { fill: '#000000', opacity: 0.35 }),
            path(torn(r, -s / 2, -s / 2, s, s * r.range(0.96, 1.1), 5), { fill: back }),
            text(c, 0, 0, s * 0.8, { anchor: 'middle', fill: fore, weight: 900, family }),
          ],
        },
      ];
    }),
  );
  const strip = (
    t: string,
    x: number,
    y: number,
    s: number,
    max: number,
    back: string,
    fore: string,
  ): Shape => {
    if (!t) return { type: 'group', items: [] };
    const k = Math.min(1, max / Math.max(1, [...t].length * s));
    const len = [...t].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e80 ? 1 : 0.58), 0) * s * k + 44;
    return {
      type: 'group',
      x,
      y,
      rotate: r.signed() * 2.4,
      items: [
        path(torn(r, 0, -s * 0.85, len, s * 1.7, 3), { fill: back }),
        text(t, 22, 0, s * k, { fill: fore, weight: 700, family: SANS }),
      ],
    };
  };
  let slash = '';
  for (let i = 0; i < 40; i++) {
    const [x, y] = [r.range(-60, w), r.range(0, h)];
    slash += polygon([
      [x, y],
      [x + r.range(80, 420), y - r.range(10, 80)],
      [x + r.range(80, 420), y - r.range(0, 60)],
      [x + 10, y + r.range(4, 14)],
    ]);
  }
  let splat = '';
  for (let i = 0; i < 90; i++) {
    const [px, py] = polar(w * 0.8, h * 0.16, r.next() ** 0.6 * 260, r.range(0, 360));
    splat += dot(px, py, r.next() ** 4 * 34 + 2);
  }
  const [x, y, ww, hh] = [w * 0.15, h * 0.12, w * 0.68, h * 0.43];
  const tape = (tx: number, ty: number, a: number): Shape => ({
    type: 'group',
    x: tx,
    y: ty,
    rotate: a,
    items: [rect(-84, -22, 168, 44, { fill: acid, opacity: 0.86 })],
  });
  const mark = hero(
    b,
    { x: 0, y: 0, w: ww, h: hh },
    { x: ww / 2, y: hh / 2, size: Math.min(ww, hh) * 0.92, fill: ink, line: paper },
  );
  return [
    full(b, bg),
    path(slash, { fill: ink, opacity: 0.8 }),
    path(
      halftone(0, 0, w, h, 15, (u, v) => 0.7 - Math.hypot(u - 1, v - 0.2)),
      { fill: ink, opacity: 0.55 },
    ),
    path(splat, { fill: hot }),
    {
      type: 'group',
      x: x - 10,
      y: y - 16,
      rotate: -4,
      items: [path(torn(r, -24, -24, ww + 48, hh + 48, 12), { fill: hot })],
    },
    {
      type: 'group',
      x,
      y,
      rotate: 2.4,
      items: [
        path(torn(r, 0, 0, ww, hh, 9), { fill: paper }),
        ...(b.image
          ? []
          : [
              path(
                halftone(20, 20, ww - 40, hh - 40, 17, (u, v) => 0.3 + 0.5 * Math.abs(u - v)),
                { fill: ink, opacity: 0.22 },
              ),
            ]),
        ...mark,
      ],
    },
    tape(w * 0.18, h * 0.13, -38),
    tape(w * 0.82, h * 0.14, 32),
    path(
      Array.from(
        { length: 3 },
        (_, i) =>
          `M${w * 0.06} ${h * 0.55 + i * 9}Q${w * 0.4} ${h * (0.51 + i * 0.01)} ${w * 0.95} ${h * 0.54 + i * 12}`,
      ).join(''),
      { stroke: hot, width: 13, cap: 'round' },
    ),
    ...letters,
    {
      type: 'group',
      x: w * 0.06,
      y: h * 0.062,
      rotate: -3,
      items: [
        fitted(words.english.toUpperCase(), 0, 0, 92, w * 0.76, {
          fill: paper,
          stroke: ink,
          width: 14,
          family: '"Permanent Marker"',
        }),
        fitted(words.english.toUpperCase(), 0, 0, 92, w * 0.76, {
          fill: hot,
          family: '"Permanent Marker"',
        }),
      ],
    },
    strip(words.tagline, w * 0.08, h * 0.858, 34, w * 0.8, acid, ink),
    ...words.info.map((t, i, all) =>
      strip(
        t,
        w * (i % 2 ? 0.51 : 0.05),
        h * (0.905 + Math.floor(i / 2) * (all.length > 4 ? 0.033 : 0.043)),
        all.length > 4 ? 23 : 27,
        w * 0.4,
        i % 3 ? ink : paper,
        i % 3 ? paper : ink,
      ),
    ),
    strip(words.credit, w * 0.66, h * 0.565, 24, w * 0.3, hot, paper),
  ];
}

function temple(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, gold, green, pink] = b.c;
  const cx = w / 2;
  const lantern = (x: number, y: number, s: number, c: string): Shape[] => [
    path(`M${x} ${y - s * 2.4}V${y - s}`, { stroke: gold, width: 5 }),
    path(
      `M${x - s * 0.34} ${y - s}h${s * 0.68}C${x + s * 1.3} ${y - s * 0.5} ${x + s * 1.3} ${y + s * 0.5} ${x + s * 0.34} ${y + s}h${-s * 0.68}C${x - s * 1.3} ${y + s * 0.5} ${x - s * 1.3} ${y - s * 0.5} ${x - s * 0.34} ${y - s}Z`,
      {
        fill: linear(
          x - s,
          y,
          x + s,
          y,
          [0, mix(c, ink, 0.3)],
          [0.4, mix(c, '#ffffff', 0.25)],
          [1, mix(c, ink, 0.35)],
        ),
        stroke: gold,
        width: 5,
      },
    ),
    path(
      [-0.45, 0, 0.45]
        .map(
          (k) => `M${x + s * k * 0.5} ${y - s}Q${x + s * k * 2} ${y} ${x + s * k * 0.5} ${y + s}`,
        )
        .join(''),
      { stroke: gold, width: 3 },
    ),
    rect(x - s * 0.4, y - s * 1.12, s * 0.8, s * 0.2, { fill: gold }),
    rect(x - s * 0.4, y + s * 0.92, s * 0.8, s * 0.2, { fill: gold }),
    path([-0.2, 0, 0.2].map((k) => `M${x + s * k} ${y + s * 1.1}v${s * 0.75}`).join(''), {
      stroke: pink,
      width: 7,
    }),
  ];
  const r = createRandom(`temple-${b.seed}`);
  const flower = (x: number, y: number, s: number, c: string): Shape[] => [
    path(
      Array.from({ length: 6 }, (_, i) =>
        dot(...polar(x, y, s * 0.55, i * 60 + r.range(0, 8)), s * 0.36),
      ).join(''),
      { fill: c, stroke: ink, width: 3 },
    ),
    circle(x, y, s * 0.3, { fill: gold, stroke: ink, width: 3 }),
  ];
  const puff = (x: number, y: number, s: number, c: string): Shape[] => [
    path(cloud(x, y, s), { fill: c, stroke: gold, width: 6 }),
    path(cloud(x, y - 6, s * 0.7), { stroke: mix(c, '#ffffff', 0.5), width: 5 }),
  ];
  const [cy, R] = [h * 0.4, w * 0.27];
  const scallop = (k: number, n: number, s: number, c: string): Shape =>
    path(
      Array.from({ length: n }, (_, i) => dot(...polar(cx, cy, R * k, (i * 360) / n), s)).join(''),
      { fill: c, stroke: ink, width: 3 },
    );
  const roof = `M-20 -20H${w + 20}V${h * 0.045}Q${w * 0.86} ${h * 0.1} ${cx} ${h * 0.108}Q${w * 0.14} ${h * 0.1} -20 ${h * 0.045}Z`;
  const tiles = Array.from({ length: 25 }, (_, i) => {
    const u = i / 24;
    const y = h * (0.108 - 0.063 * Math.abs(u * 2 - 1) ** 2);
    return dot(u * w, y, 21);
  }).join('');
  const t = block(words.title, cx, h * 0.655, w * 0.84, h * 0.13, {
    anchor: 'middle',
    weight: 900,
    family: SANS,
    lines: 1,
    max: 160,
    tall: 1.2,
  });
  const at = (p: { fill: string; stroke?: string; width?: number }, d = 0): Shape => ({
    type: 'group',
    x: d,
    y: d,
    items: block(words.title, cx, h * 0.655, w * 0.84, h * 0.13, {
      anchor: 'middle',
      weight: 900,
      family: SANS,
      lines: 1,
      max: 160,
      tall: 1.2,
      join: 'round',
      ...p,
    }).shapes,
  });
  return [
    full(b, bg),
    path(burst(cx, cy, h, 32, 0, 0.5), { fill: mix(bg, gold, 0.42) }),
    path(roof, { fill: green, stroke: gold, width: 8 }),
    path(tiles, { fill: gold, stroke: ink, width: 4 }),
    fitted(words.english.toUpperCase(), cx, h * 0.038, 44, w * 0.7, {
      anchor: 'middle',
      fill: gold,
      weight: 900,
      family: SANS,
    }),
    scallop(1.33, 30, 36, pink),
    scallop(1.2, 26, 34, gold),
    scallop(1.07, 22, 34, green),
    ...lantern(w * 0.115, h * 0.24, 74, pink),
    ...lantern(w * 0.885, h * 0.24, 74, pink),
    circle(cx, cy, R, { fill: mix(gold, '#ffffff', 0.72), stroke: ink, width: 6 }),
    circle(cx, cy, R - 14, { stroke: bg, width: 6 }),
    ...hero(
      b,
      {
        x: cx - R + 18,
        y: cy - R + 18,
        w: R * 2 - 36,
        h: R * 2 - 36,
        clip: circleClip(cx, cy, R - 18),
      },
      { x: cx, y: cy, size: R * 1.36, fill: bg, line: gold, outline: ink, outlineWidth: 4 },
    ),
    ...puff(w * 0.14, h * 0.635, 300, green),
    ...puff(w * 0.86, h * 0.635, 300, green),
    ...puff(w * 0.5, h * 0.655, 380, mix(green, '#ffffff', 0.25)),
    ...[
      [0.07, 0.56, 62],
      [0.93, 0.56, 62],
      [0.2, 0.52, 40],
      [0.8, 0.52, 40],
    ].flatMap(([x, y, s], i) =>
      flower(w * x!, h * y!, s!, i % 2 ? pink : mix(pink, '#ffffff', 0.45)),
    ),
    at({ fill: ink, stroke: ink, width: 38 }, 8),
    at({ fill: ink, stroke: ink, width: 34 }),
    at({ fill: gold, stroke: gold, width: 16 }),
    ...t.shapes.map(
      (s): Shape =>
        s.type === 'group'
          ? { ...s, items: s.items.map((i): Shape => ({ ...i, fill: bg }) as Shape) }
          : ({ ...s, fill: bg } as Shape),
    ),
    ...(words.tagline
      ? banner(cx, h * 0.826, w * 0.7, 66, { fill: pink, back: mix(pink, ink, 0.4), stroke: gold })
      : []),
    fitted(words.tagline, cx, h * 0.826, 36, w * 0.66, {
      anchor: 'middle',
      fill: '#ffffff',
      weight: 900,
      family: SANS,
    }),
    rect(0, h * 0.872, w, h * 0.13, { fill: ink }),
    path(Array.from({ length: 28 }, (_, i) => dot((i + 0.5) * (w / 28), h * 0.872, 13)).join(''), {
      fill: gold,
    }),
    ...flow(words.info, cx, h * 0.925, 29, w * 0.9, {
      sep: '　◆　',
      anchor: 'middle',
      fill: gold,
      weight: 700,
      family: SANS,
    }),
    fitted(words.credit, cx, h * 0.973, 22, w * 0.7, {
      anchor: 'middle',
      fill: '#ffffff',
      weight: 700,
      family: SANS,
    }),
  ];
}

export const HANDMADE: readonly PosterStyle[] = [
  {
    id: 'riso',
    name: '孔版印刷',
    group: 'handmade',
    note: '疊色、套印偏移的特別色。適合同人誌、獨立短團、文青',
    palettes: [
      ['#f7f1e3', '#23305a', '#ff6a6a', '#1fa3a0', '#ffc62e'],
      ['#f4f2e8', '#2a2a2a', '#ff7ab8', '#3a7af0', '#c8f03a'],
      ['#f8efe0', '#4a2a5a', '#ff8a3a', '#5aa86a', '#f8b8c8'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
      ['Noto Sans TC', 500],
    ],
    treat: 'halftone',
    ink: [1, 0],
    polish: 'print',
    draw: riso,
  },
  {
    id: 'stipple',
    name: '點描版畫',
    group: 'handmade',
    note: '墨點堆出來的山與月，只多一個紅。適合恐怖、民俗、博物誌',
    palettes: [
      ['#f1eadb', '#16130f', '#c0301e', '#16130f', '#16130f'],
      ['#e6ebe8', '#0f1c22', '#2a7a80', '#0f1c22', '#0f1c22'],
      ['#141210', '#efe6d4', '#d0432e', '#efe6d4', '#efe6d4'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 700],
      ['Noto Serif TC', 500],
      ['IM Fell English', 400],
    ],
    treat: 'stipple',
    ink: [1, 0],
    polish: 'print',
    draw: stipple,
  },
  {
    id: 'punk',
    name: '龐克撕字',
    group: 'handmade',
    note: '剪貼的字、膠帶、潑漆。適合樂團、反抗軍、綁架信',
    palettes: [
      ['#c9c4b8', '#121212', '#e8143a', '#f6f2e6', '#ffe800'],
      ['#2a2a2c', '#0c0c0c', '#ff2f9a', '#f2efe6', '#5af07a'],
      ['#e85a1a', '#15120f', '#2433c8', '#f8f1e0', '#ffd21f'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
      ['Noto Serif TC', 900],
      ['Permanent Marker', 400],
    ],
    treat: 'halftone',
    ink: [1, 3],
    polish: 'print',
    draw: punk,
  },
  {
    id: 'temple',
    name: '廟口吉祥',
    group: 'handmade',
    note: '大紅大金、燈籠與祥雲。適合民俗、神明、夜市、過年',
    palettes: [
      ['#d81f26', '#3a0a10', '#ffd33a', '#0f8f7a', '#ff6fa0'],
      ['#e8567a', '#3a0f3a', '#ffe06a', '#2a6ad0', '#ff9a3a'],
      ['#0f7f78', '#08262e', '#ffd84a', '#d03a2a', '#ff7ab0'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
    ],
    treat: 'duo',
    ink: [1, 2],
    draw: temple,
  },
];
