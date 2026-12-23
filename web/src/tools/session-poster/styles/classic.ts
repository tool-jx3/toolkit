/** 歷史上的樣式：維多利亞、裝飾藝術、新藝術、青花、明暗法 */
import type { Shape } from '@/core/vector';
import {
  alpha,
  arcText,
  circle,
  line,
  linear,
  mix,
  num,
  type Pt,
  path,
  polygon,
  radial,
  rect,
  smooth,
} from '@/core/vector/kit';
import {
  archClip,
  type Board,
  banner,
  block,
  burst,
  circleClip,
  curl,
  dot,
  everything,
  fitted,
  flow,
  full,
  hero,
  leaf,
  polar,
  SERIF,
  sparkle,
  tracked,
  vine,
  wear,
} from '../kit';
import type { PosterStyle } from './types';

/** 四個角都放同一組圖案（畫在左上角） */
const corners = (w: number, h: number, items: Shape[]): Shape[] =>
  [
    [0, 0, 1, 1],
    [w, 0, -1, 1],
    [0, h, 1, -1],
    [w, h, -1, -1],
  ].map(
    ([x, y, sx, sy]): Shape => ({
      type: 'group',
      x: x!,
      y: y!,
      mirror: sx === -1,
      rotate: 0,
      stretch: sy!,
      items,
    }),
  );

function victorian(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, red, green, gold] = b.c;
  const scroll =
    smooth(curl(150, 150, 74, 1.6, 180)) +
    smooth(curl(250, 104, 44, 1.4, 160)) +
    smooth(curl(104, 250, 44, 1.4, -70, -1));
  const corner: Shape[] = [
    path('M34 34H330Q250 70 236 110Q190 100 150 150Q100 190 110 236Q70 250 34 330Z', {
      fill: green,
    }),
    path(scroll, { stroke: gold, width: 9, cap: 'round' }),
    path(leaf(120, 120, 120, 12) + leaf(120, 120, 120, 78) + leaf(120, 120, 84, 45), { fill: red }),
    path(dot(66, 66, 15) + dot(300, 52, 8) + dot(52, 300, 8), { fill: gold }),
  ];
  const [cx, cy, R] = [w / 2, h * 0.4, w * 0.25];
  const label = (y: number, hh: number, half: number): string =>
    `M${cx - half} ${y - hh / 2}q-10 ${hh * 0.24} -44 ${hh * 0.3}v${hh * 0.4}q34 ${hh * 0.06} 44 ${hh * 0.3}h${half * 2}q10 ${-hh * 0.24} 44 ${-hh * 0.3}v${-hh * 0.4}q-34 ${-hh * 0.06} -44 ${-hh * 0.3}Z`;
  const pearls = Array.from({ length: 48 }, (_, i) =>
    dot(...polar(cx, cy, R + 34, i * 7.5), 6),
  ).join('');
  return [
    full(b, bg),
    rect(20, 20, w - 40, h - 40, { stroke: ink, width: 6 }),
    rect(38, 38, w - 76, h - 76, { stroke: red, width: 14 }),
    rect(54, 54, w - 108, h - 108, { stroke: ink, width: 3 }),
    path(burst(cx, cy, w * 0.43, 60), { fill: gold, opacity: 0.45 }),
    ...corners(w, h, corner),
    ...arcText(words.english.toUpperCase(), cx, cy, R + 88, 44, {
      at: -90,
      span: 150,
      gap: 1.25,
      fill: ink,
      weight: 700,
      family: '"Playfair Display"',
    }),
    circle(cx, cy, R + 52, { fill: bg, stroke: ink, width: 5 }),
    circle(cx, cy, R + 14, { fill: green, stroke: gold, width: 10 }),
    path(pearls, { fill: red }),
    ...hero(
      b,
      { x: cx - R, y: cy - R, w: R * 2, h: R * 2, clip: circleClip(cx, cy, R) },
      { x: cx, y: cy, size: R * 1.45, fill: bg, line: green, outline: gold, outlineWidth: 2 },
    ),
    path(label(h * 0.675, h * 0.13, w * 0.37), { fill: red, stroke: ink, width: 6 }),
    path(label(h * 0.675, h * 0.112, w * 0.358), { stroke: gold, width: 4 }),
    ...block(words.title, cx, h * 0.62, w * 0.72, h * 0.11, {
      anchor: 'middle',
      weight: 900,
      fill: bg,
      family: SERIF,
      lines: 1,
    }).shapes,
    ...(words.tagline
      ? banner(cx, h * 0.783, w * 0.56, 58, { fill: gold, back: mix(gold, ink, 0.35), stroke: ink })
      : []),
    fitted(words.tagline, cx, h * 0.783, 32, w * 0.52, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SERIF,
    }),
    ...flow(words.info, cx, h * 0.86, 28, w * 0.6, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SERIF,
    }),
    fitted(words.credit, cx, h * 0.92, 25, w * 0.5, {
      anchor: 'middle',
      fill: red,
      weight: 700,
      family: SERIF,
    }),
    path(
      sparkle(cx - 90, h * 0.948, 12, 0.3) +
        sparkle(cx, h * 0.948, 17, 0.3) +
        sparkle(cx + 90, h * 0.948, 12, 0.3),
      { fill: green },
    ),
    ...wear(b, ink, 0.5),
  ];
}

function deco(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, gold, deep, light] = b.c;
  const cx = w / 2;
  let fans = '';
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = cx + s * (w / 2 - 60 - i * 26);
      fans += `M${x} ${60 + i * 8}V${h * 0.2 + i * 46}M${x} ${h - 60 - i * 8}V${h * 0.835 - i * 12}`;
    }
  const cy = h * 0.375;
  let rays = '';
  for (let i = 0; i <= 28; i++) {
    const a = 180 + (180 * i) / 28;
    const [x0, y0] = polar(cx, cy, w * 0.3, a);
    const [x1, y1] = polar(cx, cy, w * (i % 2 ? 0.37 : 0.43), a);
    rays += `M${num(x0)} ${num(y0)}L${num(x1)} ${num(y1)}`;
  }
  const step = (y: number, d: 1 | -1) =>
    `M${cx - 240} ${y}h150v${d * 18}h50v${d * 18}h80v${-d * 18}h50v${-d * 18}h150`;
  return [
    full(b, radial(cx, cy, h * 0.75, [0, mix(bg, gold, 0.2)], [0.5, bg], [1, deep])),
    rect(28, 28, w - 56, h - 56, { stroke: gold, width: 8 }),
    rect(46, 46, w - 92, h - 92, { stroke: gold, width: 2.5 }),
    path(fans, { stroke: gold, width: 5 }),
    path(rays, { stroke: gold, width: 7 }),
    circle(cx, cy, w * 0.29, { fill: deep, stroke: gold, width: 9 }),
    circle(cx, cy, w * 0.268, { stroke: gold, width: 2.5 }),
    ...hero(
      b,
      {
        x: cx - w * 0.262,
        y: cy - w * 0.262,
        w: w * 0.524,
        h: w * 0.524,
        clip: circleClip(cx, cy, w * 0.262),
      },
      { x: cx, y: cy, size: w * 0.36, fill: gold, line: deep, outline: light, outlineWidth: 1.4 },
    ),
    /* 左右的梯形塔 */
    ...[-1, 1].map(
      (s): Shape => ({
        type: 'group',
        x: cx + s * w * 0.36,
        y: h * 0.62,
        items: [
          path('M-34 0V-120H-22V-170H-10V-210H10V-170H22V-120H34V0Z', {
            fill: deep,
            stroke: gold,
            width: 4,
          }),
          path('M-12 0V-110M0 0V-150M12 0V-110', { stroke: gold, width: 4 }),
        ],
      }),
    ),
    path(step(h * 0.635, 1), { stroke: gold, width: 5 }),
    ...tracked(words.english.toUpperCase(), cx, h * 0.612, 32, 14, {
      anchor: 'middle',
      fill: light,
      weight: 600,
      family: '"Cinzel"',
      fit: w * 0.55,
    }),
    ...block(words.title, cx, h * 0.665, w * 0.76, h * 0.12, {
      anchor: 'middle',
      weight: 900,
      fill: light,
      family: SERIF,
      lines: 1,
      max: 150,
      tall: 1.12,
    }).shapes,
    fitted(words.tagline, cx, h * 0.81, 30, w * 0.6, {
      anchor: 'middle',
      fill: gold,
      weight: 500,
      family: SERIF,
    }),
    path(
      `M${cx - 200} ${h * 0.838}H${cx - 24}M${cx + 24} ${h * 0.838}H${cx + 200}${polygon([
        [cx, h * 0.838 - 12],
        [cx + 12, h * 0.838],
        [cx, h * 0.838 + 12],
        [cx - 12, h * 0.838],
      ])}`,
      { stroke: gold, width: 3 },
    ),
    ...flow(words.info, cx, h * 0.882, 27, w * 0.58, {
      anchor: 'middle',
      fill: ink,
      weight: 500,
      family: SERIF,
    }),
    fitted(words.credit, cx, h * 0.936, 22, w * 0.46, {
      anchor: 'middle',
      fill: gold,
      weight: 500,
      family: SERIF,
    }),
  ];
}

function nouveau(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, rust, green, gold] = b.c;
  const [x, y, aw, ah] = [w * 0.17, h * 0.17, w * 0.66, h * 0.56];
  const whip = (s: 1 | -1): Shape[] => {
    const e = s < 0 ? 0 : w;
    const pts: Pt[] = Array.from({ length: 11 }, (_, i) => [
      e - s * (92 + Math.sin(i * 0.95) * 34),
      h * (0.97 - i * 0.079),
    ]);
    const [stem, leaves] = vine(pts, 86, 2, 0.42);
    const tip = pts.at(-1)!;
    const bloom = (px: number, py: number, k: number, a: number): Shape[] => [
      path([-56, -28, 0, 28, 56].map((d) => leaf(px, py, k, a + d, 0.36)).join(''), {
        fill: rust,
        stroke: ink,
        width: 3.5,
      }),
      path([-14, 14].map((d) => leaf(px, py, k * 0.6, a + d, 0.3)).join(''), {
        fill: gold,
        stroke: ink,
        width: 2.5,
      }),
    ];
    return [
      path(stem, { stroke: ink, width: 13, cap: 'round' }),
      path(stem, { stroke: green, width: 7, cap: 'round' }),
      path(leaves, { fill: green, stroke: ink, width: 3.5 }),
      ...bloom(tip[0], tip[1], 124, s < 0 ? -62 : -118),
      ...bloom(e - s * 78, h * 0.5, 84, s < 0 ? -20 : -160),
    ];
  };
  const t = block(words.title, w / 2, h * 0.755, w * 0.66, h * 0.09, {
    anchor: 'middle',
    weight: 900,
    fill: ink,
    family: SERIF,
    lines: 1,
    max: 130,
  });
  return [
    full(b, bg),
    rect(26, 26, w - 52, h - 52, { stroke: ink, width: 5, radius: 60 }),
    rect(40, 40, w - 80, h - 80, { stroke: gold, width: 10, radius: 50 }),
    circle(w / 2, y + aw / 2, aw * 0.62, { fill: gold, stroke: ink, width: 6 }),
    circle(w / 2, y + aw / 2, aw * 0.55, { stroke: ink, width: 3 }),
    path(
      Array.from({ length: 40 }, (_, i) =>
        dot(...polar(w / 2, y + aw / 2, aw * 0.585, i * 9), 6),
      ).join(''),
      { fill: rust },
    ),
    path(archClip(x, y, aw, ah), { fill: mix(bg, gold, 0.35), stroke: ink, width: 10 }),
    {
      type: 'group',
      clip: archClip(x, y, aw, ah),
      items: [
        path(burst(w / 2, y + ah * 0.52, h, 36), { fill: gold, opacity: 0.32 }),
        circle(w / 2, y + ah * 0.46, aw * 0.36, { fill: rust, opacity: 0.85 }),
        ...hero(
          b,
          { x, y, w: aw, h: ah, clip: archClip(x, y, aw, ah) },
          { x: w / 2, y: y + ah * 0.52, size: aw * 0.72, fill: ink, line: bg },
        ),
      ],
    },
    path(archClip(x + 12, y + 12, aw - 24, ah - 12), { stroke: bg, width: 5 }),
    ...whip(-1),
    ...whip(1),
    rect(w * 0.13, h * 0.735, w * 0.74, h * 0.215, { fill: bg, stroke: ink, width: 6, radius: 26 }),
    rect(w * 0.13 + 12, h * 0.735 + 12, w * 0.74 - 24, h * 0.215 - 24, {
      stroke: rust,
      width: 3,
      radius: 18,
    }),
    ...t.shapes.map((s): Shape => (s.type === 'text' ? { ...s, size: Math.min(s.size, 116) } : s)),
    ...tracked(words.english, w / 2, h * 0.856, 32, 5, {
      anchor: 'middle',
      fill: rust,
      weight: 600,
      family: '"Cormorant Garamond"',
      fit: w * 0.6,
    }),
    fitted(words.tagline, w / 2, h * 0.066, 30, w * 0.6, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SERIF,
    }),
    ...flow(everything(words), w / 2, h * 0.9, 25, w * 0.64, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SERIF,
    }),
    ...wear(b, ink, 0.3),
  ];
}

function porcelain(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, blue, pale] = b.c;
  /* 每種圖案都是深、淺兩層：像釉料沿著筆畫暈開 */
  const wash = (d: string, k = 1): Shape[] => [
    path(d, { fill: pale, opacity: 0.75 * k }),
    path(d, { stroke: blue, width: 4 }),
  ];
  const peony = (x: number, y: number, s: number): Shape[] => {
    const out: Shape[] = [];
    for (const [k, n, turn] of [
      [1, 8, 0],
      [0.72, 7, 20],
      [0.44, 5, 8],
    ] as const) {
      let d = '';
      for (let i = 0; i < n; i++) {
        const a = turn + (360 * i) / n;
        const [l, m, q] = [
          polar(x, y, s * k, a - 24),
          polar(x, y, s * k * 1.14, a),
          polar(x, y, s * k, a + 24),
        ];
        d += `M${num(x)} ${num(y)}Q${num(l[0])} ${num(l[1])} ${num(m[0])} ${num(m[1])}Q${num(q[0])} ${num(q[1])} ${num(x)} ${num(y)}Z`;
      }
      out.push(
        path(d, { fill: mix(bg, blue, k === 1 ? 0.3 : k > 0.6 ? 0.55 : 0.85) }),
        path(d, { stroke: ink, width: 3 }),
      );
    }
    out.push(circle(x, y, s * 0.14, { fill: bg, stroke: ink, width: 3 }));
    return out;
  };
  const spray = (x: number, y: number, s: number, a: number): Shape[] => {
    const pts: Pt[] = Array.from({ length: 7 }, (_, i) =>
      polar(x, y, i * s * 0.22, a + Math.sin(i * 0.7) * 22),
    );
    const [stem, leaves] = vine(pts, s * 0.34, 1, 0.4);
    return [
      path(stem, { stroke: blue, width: 5, cap: 'round' }),
      path(leaves, { fill: blue }),
      path(leaves, { stroke: ink, width: 2 }),
    ];
  };
  const [cx, cy, R] = [w / 2, h * 0.43, w * 0.35];
  let key = '';
  for (let i = 0; i < 40; i++) {
    const a = i * 9;
    const p = (rr: number, d: number) =>
      polar(cx, cy, rr, a + d)
        .map(num)
        .join(' ');
    key += `M${p(R + 14, 0)}L${p(R + 44, 0)}L${p(R + 44, 6)}L${p(R + 24, 6)}L${p(R + 24, 3)}L${p(R + 34, 3)}`;
  }
  let lattice = '';
  for (let yy = 0; yy < h; yy += 54)
    for (let xx = (yy / 54) % 2 ? 27 : 0; xx <= w; xx += 54)
      if (Math.hypot(xx - cx, yy - cy) > R + 80 && yy < h * 0.74) lattice += dot(xx, yy, 2.6);
  const waves: Shape[] = [];
  for (let row = 0; row < 4; row++)
    for (let i = -1; i < 11; i++)
      for (const k of [1, 0.68, 0.36])
        waves.push(
          circle(i * 118 + (row % 2) * 59, h * 0.79 + row * 34 + 46, 64 * k, {
            fill: k === 0.36 ? blue : bg,
            stroke: blue,
            width: 4,
          }),
        );
  return [
    full(b, bg),
    path(lattice, { fill: pale }),
    ...spray(w * 0.08, h * 0.26, 260, -60),
    ...spray(w * 0.93, h * 0.6, 260, 120),
    ...spray(w * 0.93, h * 0.28, 210, -118),
    ...spray(w * 0.09, h * 0.62, 230, 60),
    ...wash(circleClip(cx, cy, R + 60), 0.5),
    path(key, { stroke: blue, width: 5 }),
    circle(cx, cy, R, { fill: bg, stroke: ink, width: 7 }),
    {
      type: 'group',
      clip: circleClip(cx, cy, R - 6),
      items: [
        full(b, linear(0, cy - R, 0, cy + R, [0, mix(bg, pale, 0.9)], [0.7, bg])),
        ...[0, 1, 2].map((i) =>
          path(
            `M${cx - R} ${cy + R * (0.34 + i * 0.2)}q${R * 0.25} -34 ${R * 0.5} 0t${R * 0.5} 0t${R * 0.5} 0t${R * 0.5} 0V${cy + R}H${cx - R}Z`,
            { fill: mix(pale, blue, i * 0.4), stroke: blue, width: 3 },
          ),
        ),
      ],
    },
    ...hero(
      b,
      { x: cx - R + 4, y: cy - R + 4, w: R * 2 - 8, h: R * 2 - 8, clip: circleClip(cx, cy, R - 4) },
      {
        x: cx,
        y: cy - R * 0.06,
        size: R * 1.2,
        fill: blue,
        line: bg,
        outline: ink,
        outlineWidth: 2,
      },
    ),
    ...peony(w * 0.17, h * 0.17, 104),
    ...peony(w * 0.84, h * 0.7, 112),
    ...peony(w * 0.86, h * 0.17, 66),
    ...peony(w * 0.15, h * 0.68, 72),
    ...waves,
    rect(0, h * 0.905, w, h * 0.1, { fill: ink }),
    path(
      `M${w * 0.1} ${h * 0.735}H${w * 0.9}q-14 30 0 60v${h * 0.085}H${w * 0.1}v${-h * 0.085}q14 -30 0 -60Z`,
      { fill: bg, stroke: ink, width: 6 },
    ),
    ...block(words.title, cx, h * 0.738, w * 0.74, h * 0.08, {
      anchor: 'middle',
      weight: 900,
      fill: ink,
      family: SERIF,
      lines: 1,
      max: 120,
    }).shapes,
    fitted(words.tagline, cx, h * 0.836, 28, w * 0.6, {
      anchor: 'middle',
      fill: blue,
      weight: 700,
      family: SERIF,
    }),
    ...tracked(words.english, cx, h * 0.07, 36, 10, {
      anchor: 'middle',
      fill: blue,
      weight: 600,
      family: '"Cormorant Garamond"',
      fit: w * 0.5,
    }),
    ...flow(everything(words), cx, h * 0.952, 26, w * 0.86, {
      anchor: 'middle',
      fill: bg,
      weight: 500,
      family: SERIF,
    }),
    ...wear(b, blue, 0.15),
  ];
}

function chiaroscuro(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, gold, warm] = b.c;
  let dust = '';
  for (let i = 0; i < 80; i++)
    dust += dot(r.range(w * 0.1, w * 0.9), r.range(h * 0.05, h * 0.6), r.range(0.8, 2.8));
  const t = block(words.title, w / 2, h * 0.67, w * 0.84, h * 0.13, {
    anchor: 'middle',
    weight: 700,
    fill: gold,
    family: SERIF,
    lines: 1,
    max: 160,
  });
  const scene: Shape[] = b.image
    ? [
        ...hero(b, { x: 0, y: 0, w, h: h * 0.78 }, { x: 0, y: 0, size: 1, fill: bg }),
        full(
          b,
          radial(
            w * 0.5,
            h * 0.3,
            h * 0.55,
            [0, alpha(warm, 0)],
            [0.45, alpha(bg, 0.3)],
            [1, alpha(bg, 0.98)],
          ),
        ),
      ]
    : [
        full(
          b,
          radial(
            w * 0.36,
            h * 0.26,
            h * 0.5,
            [0, mix(warm, gold, 0.5)],
            [0.25, warm],
            [0.6, mix(warm, bg, 0.7)],
            [1, alpha(bg, 0)],
          ),
        ),
        path(
          polygon([
            [w * 0.02, -30],
            [w * 0.34, -30],
            [w * 0.98, h * 0.66],
            [w * 0.26, h * 0.66],
          ]),
          {
            fill: linear(
              w * 0.15,
              0,
              w * 0.6,
              h * 0.62,
              [0, alpha(gold, 0.42)],
              [1, alpha(gold, 0)],
            ),
          },
        ),
        {
          type: 'group',
          opacity: 0.65,
          items: hero(
            b,
            { x: 0, y: 0, w, h },
            { x: w * 0.535, y: h * 0.375, size: w * 0.62, fill: '#000000' },
          ),
        },
        ...hero(
          b,
          { x: 0, y: 0, w, h },
          {
            x: w * 0.51,
            y: h * 0.36,
            size: w * 0.62,
            fill: mix(bg, warm, 0.18),
            line: warm,
            outline: mix(gold, warm, 0.25),
            outlineWidth: 1.6,
          },
        ),
        {
          type: 'rect',
          x: 0,
          y: h * 0.42,
          w,
          h: h * 0.3,
          fill: linear(0, h * 0.42, 0, h * 0.66, [0, alpha(bg, 0)], [1, bg]),
        },
      ];
  return [
    full(b, bg),
    ...scene,
    path(dust, { fill: gold, opacity: 0.55 }),
    full(b, linear(0, h * 0.5, 0, h * 0.72, [0, alpha(bg, 0)], [1, bg])),
    ...tracked(words.english.toUpperCase(), w / 2, h * 0.63, 30, 18, {
      anchor: 'middle',
      fill: ink,
      weight: 600,
      family: '"Cinzel"',
      fit: w * 0.76,
    }),
    ...t.shapes,
    line(w * 0.3, h * 0.818, w * 0.7, h * 0.818, { stroke: gold, width: 2 }),
    fitted(words.tagline, w / 2, h * 0.848, 32, w * 0.7, {
      anchor: 'middle',
      fill: ink,
      weight: 400,
      family: SERIF,
    }),
    ...flow(words.info, w / 2, h * 0.905, 26, w * 0.8, {
      anchor: 'middle',
      fill: mix(ink, bg, 0.25),
      weight: 400,
      family: SERIF,
    }),
    fitted(words.credit, w / 2, h * 0.957, 21, w * 0.6, {
      anchor: 'middle',
      fill: mix(gold, bg, 0.2),
      weight: 400,
      family: SERIF,
    }),
  ];
}

export const CLASSIC: readonly PosterStyle[] = [
  {
    id: 'victorian',
    name: '維多利亞',
    group: 'classic',
    note: '捲葉框、圓窗、緞帶。適合倫敦、偵探、馬戲團',
    palettes: [
      ['#f3e4c1', '#2a1710', '#a3281f', '#1f4a3a', '#d79a3c'],
      ['#ece4d2', '#1c1c2a', '#3a3f7a', '#5a2338', '#c9a14c'],
      ['#e8e0c8', '#20180f', '#7a3d14', '#2f3a2a', '#b98a3a'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 700],
      ['Playfair Display', 700],
    ],
    treat: 'engrave',
    ink: [3, 0],
    polish: 'print',
    draw: victorian,
  },
  {
    id: 'deco',
    name: '裝飾藝術',
    group: 'classic',
    note: '黑底金線、扇形光芒。適合一九二〇年代、賭場、上流社會',
    palettes: [
      ['#12161f', '#f1e8d2', '#c69a45', '#090b11', '#f4dd9c'],
      ['#0f2a2a', '#eef2e4', '#c9a55a', '#071616', '#f6e3ae'],
      ['#2a0f1c', '#f6e6e2', '#d3a06a', '#150710', '#fbdcb4'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 500],
      ['Cinzel', 600],
    ],
    treat: 'duo',
    ink: [3, 4],
    draw: deco,
  },
  {
    id: 'nouveau',
    name: '新藝術',
    group: 'classic',
    note: '拱窗、纏繞的花莖。適合戀愛、精靈、文藝的故事',
    palettes: [
      ['#f4e7c8', '#33261a', '#c0583a', '#7a8a4a', '#deb45c'],
      ['#efe9da', '#26303a', '#a8566e', '#5a8a80', '#d6bd7a'],
      ['#ece0d4', '#2c1f30', '#7e5a9a', '#6f7f56', '#d9a86a'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 700],
      ['Cormorant Garamond', 600],
    ],
    treat: 'duo',
    ink: [1, 0],
    polish: 'print',
    draw: nouveau,
  },
  {
    id: 'porcelain',
    name: '青花',
    group: 'classic',
    note: '白底藍釉、牡丹與海水紋。適合武俠、宮廷、古物',
    palettes: [
      ['#f8f7f1', '#12275c', '#2850a8', '#b4c8ea', '#12275c'],
      ['#f6f4ec', '#4a1410', '#b03a2c', '#eec4b4', '#4a1410'],
      ['#f1f5ee', '#123a34', '#2a7a68', '#b2d8ca', '#123a34'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 700],
      ['Noto Serif TC', 500],
      ['Cormorant Garamond', 600],
    ],
    treat: 'duo',
    ink: [1, 0],
    draw: porcelain,
  },
  {
    id: 'chiaroscuro',
    name: '明暗法',
    group: 'classic',
    note: '黑暗裡的一道光。適合嚴肅的正劇、宗教、悲劇',
    palettes: [
      ['#0d0907', '#eadfcb', '#e2b26a', '#7a4524', '#0d0907'],
      ['#070b10', '#dfe6ea', '#a9c4d6', '#2c4a60', '#070b10'],
      ['#0e0708', '#eedcd6', '#e08a6a', '#7a2320', '#0e0708'],
    ],
    fonts: [
      ['Noto Serif TC', 700],
      ['Noto Serif TC', 400],
      ['Cinzel', 600],
    ],
    treat: 'plain',
    ink: [0, 1],
    polish: 'film',
    draw: chiaroscuro,
  },
];
