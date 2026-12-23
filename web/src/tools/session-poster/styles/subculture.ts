/** 次文化：賽博龐克、蒸氣波、合成波、粗獷主義 */
import type { Shape } from '@/core/vector';
import {
  alpha,
  circle,
  line,
  linear,
  mix,
  num,
  path,
  polygon,
  radial,
  rect,
  text,
} from '@/core/vector/kit';
import {
  type Board,
  block,
  boxClip,
  circleClip,
  dot,
  everything,
  fitted,
  floor,
  flow,
  full,
  hero,
  peaks,
  rows,
  SANS,
  SERIF,
  starry,
  tracked,
} from '../kit';
import type { PosterStyle } from './types';

/** 往消失點退的發光格線 */
function grid(w: number, y0: number, h: number): string {
  let d = '';
  for (let i = 0; i <= 14; i++) {
    const y = y0 + (h - y0) * (i / 14) ** 2.1;
    d += `M0 ${num(y)}H${w}`;
  }
  for (let i = -16; i <= 16; i++) d += `M${w / 2 + i * 26} ${y0}L${w / 2 + i * 260} ${h}`;
  return d;
}

function cyber(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, cyan, hot, acid] = b.c;
  const towers: Shape[] = [];
  for (const [k, base] of [
    [0.18, 0.3],
    [0.3, 0.42],
  ] as const) {
    let lit = '';
    let x = -20;
    while (x < w) {
      const tw = r.range(70, 150);
      const mid = Math.abs((x + tw / 2) / w - 0.5) * 2;
      const top = h * (base + 0.16 - mid * r.range(0.16, 0.34));
      towers.push(
        rect(x, top, tw, h, {
          fill: linear(0, top, 0, h * 0.72, [0, mix(bg, cyan, k)], [1, mix(bg, hot, k * 0.8)]),
        }),
      );
      if (r.next() < 0.5)
        towers.push(
          line(x + tw / 2, top, x + tw / 2, top - r.range(30, 110), {
            stroke: mix(bg, cyan, k + 0.1),
            width: 5,
          }),
        );
      for (let y = top + 18; y < h * 0.7; y += 22)
        for (let q = x + 12; q < x + tw - 14; q += 19)
          if (r.next() < 0.3) lit += `M${num(q)} ${num(y)}h9v7h-9z`;
      x += tw + r.range(-10, 16);
    }
    towers.push(path(lit, { fill: k < 0.2 ? cyan : acid, opacity: 0.65 }));
  }
  const signs: Shape[] = [
    [0.08, 0.3, cyan],
    [0.84, 0.23, hot],
    [0.9, 0.46, acid],
  ].flatMap(([x, y, c], i): Shape[] => {
    const [sx, sy, sw, sh] = [w * (x as number), h * (y as number), 58 + i * 8, 190 + i * 26];
    const color = c as string;
    return [
      rect(sx - 10, sy - 10, sw + 20, sh + 20, { fill: color, opacity: 0.16, radius: 14 }),
      rect(sx, sy, sw, sh, { fill: mix(bg, '#000000', 0.3), stroke: color, width: 5, radius: 6 }),
      ...Array.from(
        { length: 4 },
        (_, k): Shape =>
          rect(sx + 14, sy + 18 + (k * (sh - 30)) / 4, sw - 28, r.range(10, 26), { fill: color }),
      ),
    ];
  });
  const cut = (x: number, y: number, cw: number, ch: number, k = 26) =>
    polygon([
      [x + k, y],
      [x + cw, y],
      [x + cw, y + ch - k],
      [x + cw - k, y + ch],
      [x, y + ch],
      [x, y + k],
    ]);
  const at = { anchor: 'middle' as const, weight: 900, family: SANS, lines: 2, tall: 1.18 };
  const box = [w / 2, h * 0.615, w * 0.86, h * 0.17] as const;
  const t = block(words.title, ...box, { ...at, fill: ink });
  /* 故障：標題切成幾條，錯開 */
  const slices: Shape[] = [];
  let y = box[1] - 10;
  while (y < box[1] + box[3] + 10) {
    const sh = r.range(18, 64);
    const dx = r.next() < 0.36 ? r.signed() * 22 : 0;
    slices.push({ type: 'group', x: dx, clip: boxClip(-40, y, w + 80, sh + 0.6), items: t.shapes });
    y += sh;
  }
  let rain = '';
  for (let i = 0; i < 150; i++) {
    const [x, q, l] = [r.range(0, w * 1.1), r.range(-40, h * 0.72), r.range(24, 90)];
    rain += `M${num(x)} ${num(q)}l${num(-l * 0.16)} ${num(l)}`;
  }
  return [
    full(
      b,
      linear(0, 0, 0, h, [0, bg], [0.5, mix(bg, hot, 0.36)], [0.62, mix(bg, hot, 0.2)], [1, bg]),
    ),
    ...(b.image
      ? [
          ...hero(b, { x: 0, y: 0, w, h: h * 0.7 }, { x: 0, y: 0, size: 1, fill: ink }),
          full(
            b,
            linear(
              0,
              0,
              0,
              h,
              [0, alpha(bg, 0.5)],
              [0.2, alpha(bg, 0)],
              [0.45, alpha(bg, 0)],
              [0.66, bg],
            ),
          ),
        ]
      : [
          circle(w / 2, h * 0.36, w * 0.42, {
            fill: radial(
              w / 2,
              h * 0.36,
              w * 0.42,
              [0, alpha(hot, 0.85)],
              [0.6, alpha(hot, 0.28)],
              [1, alpha(hot, 0)],
            ),
          }),
          ...towers,
          ...signs,
          ...[14, 8, 4].map(
            (g, i): Shape => ({
              type: 'group',
              opacity: [0.12, 0.25, 0.9][i]!,
              items: hero(
                b,
                { x: 0, y: 0, w, h },
                {
                  x: w / 2,
                  y: h * 0.39,
                  size: w * 0.56,
                  fill: mix(bg, '#000000', 0.35),
                  line: cyan,
                  outline: cyan,
                  outlineWidth: g * 0.55,
                },
              ),
            }),
          ),
        ]),
    path(rain, { stroke: cyan, width: 2, opacity: 0.35 }),
    full(b, linear(0, h * 0.5, 0, h * 0.72, [0, alpha(bg, 0)], [1, bg])),
    {
      type: 'group',
      x: -9,
      y: 4,
      opacity: 0.95,
      items: block(words.title, ...box, { ...at, fill: cyan }).shapes,
    },
    {
      type: 'group',
      x: 9,
      y: -3,
      opacity: 0.95,
      items: block(words.title, ...box, { ...at, fill: hot }).shapes,
    },
    ...slices,
    path(cut(54, h * 0.812, w - 108, h * 0.135), {
      fill: alpha(cyan, 0.09),
      stroke: cyan,
      width: 3,
    }),
    rect(54, h * 0.812 + 40, 10, 74, { fill: acid }),
    ...tracked(words.english.toUpperCase(), 84, h * 0.812 + 38, 30, 7, {
      fill: acid,
      weight: 700,
      family: '"Orbitron"',
      fit: w * 0.8,
    }),
    fitted(words.tagline, 84, h * 0.812 + 84, 28, w * 0.8, {
      fill: ink,
      weight: 500,
      family: SANS,
    }),
    ...flow(words.info, 84, h * 0.812 + 148, 25, w * 0.84, {
      sep: '　//　',
      fill: cyan,
      weight: 500,
      family: SANS,
    }),
    rect(54, 50, 76, 12, { fill: acid }),
    ...tracked(`SYS.${String(b.seed).padStart(4, '0')} // ONLINE`, 54, 90, 20, 3, {
      fill: cyan,
      weight: 400,
      family: '"Share Tech Mono"',
    }),
    fitted(words.credit, w - 54, 72, 24, w * 0.4, {
      anchor: 'end',
      fill: ink,
      weight: 500,
      family: SANS,
    }),
    path(`M54 ${h - 44}H${w - 220}l20 -14H${w - 54}`, { stroke: hot, width: 4 }),
  ];
}

function vapor(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, pink, aqua, deep] = b.c;
  const cx = w / 2;
  const sun = h * 0.4;
  const R = w * 0.33;
  const win = (
    x: number,
    y: number,
    ww: number,
    wh: number,
    label: string,
    body: Shape[],
  ): Shape[] => [
    rect(x + 12, y + 12, ww, wh, { fill: deep, opacity: 0.35 }),
    rect(x, y, ww, wh, { fill: '#e9e4f2', stroke: deep, width: 4 }),
    rect(x + 6, y + 6, ww - 12, 40, { fill: linear(x, 0, x + ww, 0, [0, deep], [1, pink]) }),
    fitted(label, x + 20, y + 27, 22, ww - 150, { fill: '#ffffff', weight: 700, family: SANS }),
    ...[0, 1, 2].map((i) =>
      rect(x + ww - 42 - i * 36, y + 12, 28, 28, { fill: '#e9e4f2', stroke: deep, width: 2 }),
    ),
    path(`M${x + ww - 36} ${y + 18}l16 16m0 -16l-16 16`, { stroke: deep, width: 3 }),
    ...body,
  ];
  const column = (x: number, top: number, s: number): Shape[] => [
    rect(x - s * 0.5, top, s, h * 0.74 - top, {
      fill: linear(
        x - s / 2,
        0,
        x + s / 2,
        0,
        [0, mix(ink, pink, 0.4)],
        [0.3, '#ffffff'],
        [1, mix(deep, pink, 0.4)],
      ),
    }),
    path([-0.3, -0.1, 0.1, 0.3].map((k) => `M${x + s * k} ${top}V${h * 0.74}`).join(''), {
      stroke: mix(deep, pink, 0.4),
      width: 4,
      opacity: 0.5,
    }),
    path(
      `M${x - s * 0.76} ${top}h${s * 1.52}v${-s * 0.2}h${-s * 1.52}ZM${x - s * 0.62} ${top - s * 0.2}h${s * 1.24}v${-s * 0.14}h${-s * 1.24}Z`,
      { fill: '#ffffff', stroke: mix(deep, pink, 0.5), width: 3 },
    ),
  ];
  const t = block(words.title, cx, h * 0.045, w * 0.9, h * 0.12, {
    anchor: 'middle',
    weight: 900,
    family: SERIF,
    lines: 1,
    max: 160,
    fill: ink,
  });
  const same = (dx: number, fill: string): Shape => ({
    type: 'group',
    x: dx,
    y: dx * 0.6,
    items: t.shapes.map((s): Shape => (s.type === 'text' ? { ...s, fill } : s)),
  });
  const [ix, iy, iw] = [w * 0.27, h * 0.25, w * 0.46];
  return [
    full(
      b,
      linear(
        0,
        0,
        0,
        h * 0.72,
        [0, mix(bg, deep, 0.45)],
        [0.45, pink],
        [1, mix(bg, '#ffffff', 0.45)],
      ),
    ),
    path(starry(r, 0, 0, w, h * 0.3, 70), { fill: '#ffffff', opacity: 0.8 }),
    {
      type: 'group',
      clip: circleClip(cx, sun, R),
      items: [
        circle(cx, sun, R, {
          fill: linear(0, sun - R, 0, sun + R, [0, '#fff0a8'], [0.5, '#ff9f8a'], [1, pink]),
        }),
      ],
    },
    ...[0, 1, 2, 3, 4].map((i) =>
      rect(cx - R, sun + R * (0.12 + i * 0.18), R * 2, 5 + i * 5, {
        fill: mix(pink, '#ffffff', 0.35 + i * 0.05),
      }),
    ),
    rect(0, h * 0.7, w, h * 0.3, { fill: mix(aqua, '#ffffff', 0.55) }),
    path(floor(w, h * 0.7, h * 0.3), { fill: mix(deep, pink, 0.3) }),
    rect(0, h * 0.7, w, h * 0.3, {
      fill: linear(0, h * 0.7, 0, h * 0.84, [0, mix(bg, '#ffffff', 0.45)], [1, alpha(bg, 0)]),
    }),
    ...column(w * 0.1, h * 0.34, 96),
    ...column(w * 0.9, h * 0.28, 110),
    ...(b.image
      ? win(
          ix - 40,
          iy,
          iw + 80,
          h * 0.44,
          words.english,
          hero(
            b,
            { x: ix - 34, y: iy + 52, w: iw + 68, h: h * 0.44 - 58 },
            { x: 0, y: 0, size: 1, fill: ink },
          ),
        )
      : [
          ...hero(b, { x: 0, y: 0, w, h }, { x: cx + 14, y: h * 0.49, size: w * 0.52, fill: aqua }),
          ...hero(
            b,
            { x: 0, y: 0, w, h },
            {
              x: cx,
              y: h * 0.48,
              size: w * 0.52,
              fill: '#ffffff',
              line: deep,
              outline: deep,
              outlineWidth: 2,
            },
          ),
        ]),
    ...win(
      w * 0.07,
      h * 0.76,
      w * 0.62,
      h * 0.19,
      words.english.toUpperCase(),
      rows(everything(words), w * 0.07 + 26, h * 0.76 + 80, 28, 50, w * 0.62 - 52, {
        fill: deep,
        weight: 700,
        family: SANS,
      }),
    ),
    ...(words.tagline
      ? win(w * 0.58, h * 0.68, w * 0.36, 128, 'NOTE.TXT', [
          ...block(words.tagline, w * 0.58 + 20, h * 0.68 + 50, w * 0.36 - 40, 74, {
            fill: deep,
            weight: 700,
            family: SANS,
            max: 30,
            lines: 2,
            leading: 1.25,
          }).shapes,
        ])
      : []),
    same(10, deep),
    same(5, aqua),
    ...t.shapes,
    ...tracked(words.english.toUpperCase(), cx, h * 0.178, 30, 18, {
      anchor: 'middle',
      fill: deep,
      weight: 700,
      family: SERIF,
      fit: w * 0.86,
    }),
  ];
}

function synth(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, hot, cyan, sunny] = b.c;
  const cx = w / 2;
  const [sy, R, hz] = [h * 0.4, w * 0.34, h * 0.6];
  const chrome = (y0: number, y1: number) =>
    linear(
      0,
      y0,
      0,
      y1,
      [0, '#ffffff'],
      [0.3, mix(cyan, '#ffffff', 0.45)],
      [0.5, mix(bg, cyan, 0.4)],
      [0.52, mix(hot, bg, 0.2)],
      [0.75, mix(hot, '#ffffff', 0.55)],
      [1, '#ffffff'],
    );
  const probe = block(words.title, 0, h * 0.63, w * 0.9, h * 0.15, {
    anchor: 'middle',
    weight: 900,
    family: SANS,
    lines: 1,
    max: 168,
    tall: 1.25,
  });
  const half = (probe.bottom - probe.top) / 2;
  const put = (p: {
    fill: string | ReturnType<typeof linear>;
    stroke?: string;
    width?: number;
  }): Shape => ({
    type: 'group',
    x: cx,
    y: (probe.top + probe.bottom) / 2,
    skew: 0,
    items: block(words.title, 0, -half, w * 0.9, half * 2, {
      anchor: 'middle',
      weight: 900,
      family: SANS,
      lines: 1,
      max: 168,
      tall: 1.25,
      join: 'round',
      ...p,
    }).shapes,
  });
  let skyline = '';
  for (let x = 0; x < w; ) {
    const k = r.range(24, 60);
    skyline += boxClip(x, hz - r.range(14, 74) * (1.3 - Math.abs(x / w - 0.5)), k, 90);
    x += k;
  }
  return [
    full(b, linear(0, 0, 0, hz, [0, bg], [0.55, mix(bg, hot, 0.35)], [1, mix(hot, sunny, 0.3)])),
    path(starry(r, 0, 0, w, h * 0.4, 170), { fill: '#ffffff' }),
    circle(cx, sy, R * 1.5, {
      fill: radial(cx, sy, R * 1.5, [0.5, alpha(hot, 0.65)], [1, alpha(hot, 0)]),
    }),
    ...(b.image
      ? [
          ...hero(
            b,
            {
              x: cx - R * 1.12,
              y: sy - R * 1.12,
              w: R * 2.24,
              h: R * 2.24,
              clip: circleClip(cx, sy, R * 1.12),
            },
            { x: 0, y: 0, size: 1, fill: ink },
          ),
          circle(cx, sy, R * 1.12, { stroke: sunny, width: 8 }),
        ]
      : [
          circle(cx, sy, R, {
            fill: linear(0, sy - R, 0, sy + R, [0, sunny], [0.55, mix(sunny, hot, 0.6)], [1, hot]),
          }),
          ...Array.from({ length: 6 }, (_, i) =>
            rect(cx - R, sy + R * (0.08 + i * 0.155), R * 2, 6 + i * 4, {
              fill: mix(bg, hot, 0.45 + i * 0.05),
            }),
          ),
        ]),
    path(peaks(r, w, hz + 6, h * 0.13, 12, hz + 60), {
      fill: mix(bg, hot, 0.12),
      stroke: cyan,
      width: 3,
      opacity: 0.95,
    }),
    path(skyline, { fill: mix(bg, '#000000', 0.4) }),
    ...(b.image
      ? []
      : hero(
          b,
          { x: 0, y: 0, w, h },
          {
            x: cx,
            y: h * 0.41,
            size: w * 0.5,
            fill: mix(bg, '#000000', 0.3),
            line: hot,
            outline: sunny,
            outlineWidth: 1.6,
          },
        )),
    rect(0, hz, w, h - hz, { fill: linear(0, hz, 0, h, [0, mix(bg, hot, 0.4)], [0.4, bg]) }),
    path(grid(w, hz, h), { stroke: hot, width: 9, opacity: 0.22 }),
    path(grid(w, hz, h), { stroke: mix(hot, '#ffffff', 0.35), width: 2.4 }),
    line(0, hz, w, hz, { stroke: mix(cyan, '#ffffff', 0.4), width: 5 }),
    put({ fill: hot, stroke: hot, width: 34 }),
    put({ fill: bg, stroke: bg, width: 22 }),
    put({ fill: chrome(-half * 0.72, half * 0.72) }),
    fitted(words.english, cx, probe.bottom + 26, 78, w * 0.8, {
      anchor: 'middle',
      fill: bg,
      stroke: bg,
      width: 16,
      family: '"Permanent Marker"',
      rotate: -4,
    }),
    fitted(words.english, cx, probe.bottom + 26, 78, w * 0.8, {
      anchor: 'middle',
      fill: cyan,
      family: '"Permanent Marker"',
      rotate: -4,
    }),
    rect(0, h * 0.865, w, h * 0.135, {
      fill: linear(0, h * 0.86, 0, h, [0, alpha(bg, 0.3)], [0.4, alpha(bg, 0.94)], [1, bg]),
    }),
    fitted(words.tagline, cx, h * 0.878, 31, w * 0.82, {
      anchor: 'middle',
      fill: sunny,
      weight: 700,
      family: SANS,
      stroke: bg,
      width: 0,
    }),
    ...flow(words.info, cx, h * 0.93, 26, w * 0.86, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SANS,
    }),
    fitted(words.credit, cx, h * 0.974, 20, w * 0.6, {
      anchor: 'middle',
      fill: cyan,
      weight: 500,
      family: SANS,
    }),
  ];
}

function brutal(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, hot, blue, acid] = b.c;
  const glyphs = [...words.title.replace(/[\s，。、！？「」（）()]/g, '')];
  const head = glyphs.slice(0, 2);
  const big = Math.min(w * 0.6, h * 0.4);
  let speck = '';
  for (let i = 0; i < 60; i++) speck += dot((i * 211) % w, (i * 389) % h, 2 + (i % 4));
  return [
    full(b, bg),
    rect(0, 0, w, h * 0.055, { fill: ink }),
    fitted(
      `${words.english.toUpperCase()} — ${words.english.toUpperCase()}`,
      26,
      h * 0.0285,
      40,
      w - 52,
      { fill: acid, weight: 400, family: '"Bebas Neue"' },
    ),
    ...head.map(
      (c, i): Shape => ({
        type: 'group',
        x: w * (i ? 0.7 : 0.27),
        y: h * (i ? 0.475 : 0.255),
        stretch: 1.12,
        items: [text(c, 0, 0, big, { anchor: 'middle', fill: ink, weight: 900, family: SANS })],
      }),
    ),
    rect(w * 0.5, h * 0.09, w * 0.44, h * 0.2, { fill: hot }),
    rect(w * 0.06, h * 0.42, w * 0.36, h * 0.24, { fill: blue }),
    ...hero(
      b,
      { x: w * 0.38, y: h * 0.19, w: w * 0.54, h: h * 0.3 },
      {
        x: w * 0.56,
        y: h * 0.33,
        size: w * 0.6,
        fill: acid,
        line: ink,
        outline: ink,
        outlineWidth: 4,
      },
    ),
    ...(b.image ? [rect(w * 0.38, h * 0.19, w * 0.54, h * 0.3, { stroke: ink, width: 14 })] : []),
    text('→', w * 0.24, h * 0.54, w * 0.3, {
      anchor: 'middle',
      fill: bg,
      weight: 900,
      family: SANS,
    }),
    rect(0, h * 0.69, w, 18, { fill: ink }),
    ...block(words.title, 40, h * 0.71, w - 80, h * 0.115, {
      fill: ink,
      weight: 900,
      family: SANS,
      lines: 1,
      tall: 1.3,
    }).shapes,
    rect(0, h * 0.835, w, h * 0.055, { fill: hot }),
    fitted(words.tagline, 40, h * 0.8625, 42, w - 80, { fill: bg, weight: 900, family: SANS }),
    ...words.info.map((t, i, all) =>
      fitted(
        t,
        40 + (i % 2) * (w / 2 - 10),
        h * 0.918 + Math.floor(i / 2) * (all.length > 4 ? 34 : 44),
        all.length > 4 ? 26 : 30,
        w / 2 - 60,
        { fill: ink, weight: 700, family: SANS },
      ),
    ),
    line(w / 2 + 6, h * 0.9, w / 2 + 6, h * 0.975, { stroke: ink, width: 6 }),
    ...(words.credit
      ? [
          {
            type: 'group' as const,
            x: w * 0.83,
            y: h * 0.635,
            rotate: 14,
            items: [
              circle(0, 0, 92, { fill: acid, stroke: ink, width: 8 }),
              ...block(words.credit.replace(/[：:]\s*/, '\n'), 0, -56, 140, 112, {
                anchor: 'middle',
                fill: ink,
                weight: 900,
                family: SANS,
                max: 42,
                lines: 3,
              }).shapes,
            ],
          },
        ]
      : []),
    path(speck, { fill: ink, opacity: 0.4 }),
  ];
}

export const SUBCULTURE: readonly PosterStyle[] = [
  {
    id: 'cyber',
    name: '賽博龐克',
    group: 'subculture',
    note: '霓虹樓群、雨、故障的標題。適合駭客、企業、義體',
    palettes: [
      ['#080618', '#f4f2ff', '#22e6f2', '#f0248a', '#f4f03a'],
      ['#04120f', '#eafff4', '#3af0a0', '#f07a24', '#e8f44a'],
      ['#10060c', '#fff0ee', '#ff4a4a', '#7a3af0', '#ffd24a'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 500],
      ['Orbitron', 700],
      ['Share Tech Mono', 400],
    ],
    treat: 'duo',
    ink: [0, 2],
    polish: 'neon',
    draw: cyber,
  },
  {
    id: 'vapor',
    name: '蒸氣波',
    group: 'subculture',
    note: '粉紫夕陽、石柱、舊視窗。適合夢境、網路怪談、九〇年代',
    palettes: [
      ['#f6b8dc', '#ffffff', '#ff7ac0', '#5ce6e0', '#4a2a90'],
      ['#b8c8f6', '#ffffff', '#7a90f0', '#ffb8d8', '#2a2a78'],
      ['#f6d8b8', '#ffffff', '#ff9a7a', '#a0e8c0', '#7a2a5a'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 700],
      ['Noto Sans TC', 700],
    ],
    treat: 'duo',
    ink: [4, 0],
    draw: vapor,
  },
  {
    id: 'synth',
    name: '合成波',
    group: 'subculture',
    note: '霓虹格線、切條的太陽、鉻字。適合八〇年代、飛車、電玩',
    palettes: [
      ['#12062c', '#fbeaff', '#ff2f92', '#38e4ff', '#ffd84a'],
      ['#04142a', '#e8f6ff', '#2a8aff', '#5cffc8', '#fff08a'],
      ['#1c0610', '#fff0e8', '#ff4a2a', '#ffb03a', '#ffe88a'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
      ['Noto Sans TC', 500],
      ['Permanent Marker', 400],
    ],
    treat: 'duo',
    ink: [0, 4],
    polish: 'neon',
    draw: synth,
  },
  {
    id: 'brutal',
    name: '粗獷主義',
    group: 'subculture',
    note: '塞滿畫面的大字與硬色塊。適合實驗短團、反抗、街頭',
    palettes: [
      ['#e8e6e0', '#0b0b0c', '#ff3b14', '#2433ff', '#d6ff2a'],
      ['#ffe14a', '#0b0b0c', '#e01a5a', '#0b7a5a', '#ffffff'],
      ['#111111', '#f2f0ea', '#ff2a4a', '#5a5a5a', '#ffb000'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
      ['Bebas Neue', 400],
    ],
    treat: 'halftone',
    ink: [1, 0],
    draw: brutal,
  },
];
