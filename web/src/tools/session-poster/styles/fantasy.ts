/** 奇幻：塔羅、哥德、羅曼奇幻、蒸汽龐克、極光 */
import type { Shape } from '@/core/vector';
import {
  alpha,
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
} from '@/core/vector/kit';
import {
  archClip,
  type Board,
  block,
  boxClip,
  burst,
  circleClip,
  crescent,
  dot,
  everything,
  fitted,
  flow,
  full,
  gear,
  hero,
  leaf,
  peaks,
  polar,
  rose,
  SERIF,
  sparkle,
  starry,
  tracked,
  vine,
  wear,
} from '../kit';
import type { PosterStyle } from './types';

function tarot(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, gold, haze, light] = b.c;
  const [x, y, aw, ah] = [w * 0.13, h * 0.11, w * 0.74, h * 0.6];
  const cx = w / 2;
  const eye = (ex: number, ey: number, s: number): Shape[] => [
    path(
      `M${ex - s} ${ey}Q${ex} ${ey - s * 0.9} ${ex + s} ${ey}Q${ex} ${ey + s * 0.9} ${ex - s} ${ey}Z`,
      { fill: bg, stroke: gold, width: 5 },
    ),
    circle(ex, ey, s * 0.32, { fill: gold }),
    circle(ex, ey, s * 0.13, { fill: bg }),
    path(
      Array.from({ length: 9 }, (_, i) => {
        const [p, q] = [
          polar(ex, ey, s * 0.72, -150 + i * 15),
          polar(ex, ey, s * (i % 2 ? 1 : 1.16), -150 + i * 15),
        ];
        return `M${num(p[0])} ${num(p[1])}L${num(q[0])} ${num(q[1])}`;
      }).join(''),
      { stroke: gold, width: 4, cap: 'round' },
    ),
  ];
  const phases: Shape[] = [-2, -1, 0, 1, 2].map(
    (i): Shape =>
      i === 0
        ? circle(cx, h * 0.745, 24, { fill: gold })
        : {
            type: 'group',
            x: cx + i * 86,
            y: h * 0.745,
            mirror: i < 0,
            items: [
              path(crescent(0, 0, Math.abs(i) === 1 ? 21 : 16, Math.abs(i) === 1 ? 0.2 : 0.62), {
                fill: gold,
              }),
            ],
          },
  );
  const side = (s: 1 | -1): Shape[] => {
    const pts: Pt[] = Array.from({ length: 8 }, (_, i) => [
      cx + s * (w * 0.415 + Math.sin(i * 0.9) * 8),
      h * (0.68 - i * 0.05),
    ]);
    const [stem, leaves] = vine(pts, 40, 1, 0.34);
    return [path(stem, { stroke: gold, width: 3 }), path(leaves, { fill: gold })];
  };
  return [
    full(b, radial(cx, h * 0.4, h * 0.7, [0, haze], [1, bg])),
    path(starry(r, 40, 40, w - 80, h * 0.68, 120), { fill: light, opacity: 0.8 }),
    rect(30, 30, w - 60, h - 60, { stroke: gold, width: 6, radius: 34 }),
    rect(46, 46, w - 92, h - 92, { stroke: gold, width: 2, radius: 24 }),
    path(archClip(x - 16, y - 16, aw + 32, ah + 32), { stroke: gold, width: 2.5 }),
    path(archClip(x, y, aw, ah), { fill: mix(bg, '#000000', 0.25), stroke: gold, width: 7 }),
    {
      type: 'group',
      clip: archClip(x, y, aw, ah),
      items: [
        path(starry(r, x, y, aw, ah, 90), { fill: light }),
        path(burst(cx, y + ah * 0.46, aw * 0.74, 48, 0, 0.16), { fill: gold, opacity: 0.7 }),
        circle(cx, y + ah * 0.46, aw * 0.355, { fill: mix(haze, bg, 0.3), stroke: gold, width: 5 }),
        circle(cx, y + ah * 0.46, aw * 0.33, { stroke: gold, width: 2 }),
        ...(b.image
          ? []
          : [
              path(peaks(r, w, y + ah * 0.93, ah * 0.16, 9, h), {
                fill: mix(haze, bg, 0.45),
                stroke: gold,
                width: 3,
              }),
              path(peaks(r, w, y + ah * 1.0, ah * 0.12, 7, h), {
                fill: mix(bg, '#000000', 0.3),
                stroke: gold,
                width: 3,
              }),
            ]),
      ],
    },
    ...hero(
      b,
      { x, y, w: aw, h: ah, clip: archClip(x + 6, y + 6, aw - 12, ah - 12) },
      { x: cx, y: y + ah * 0.46, size: aw * 0.5, fill: gold, line: bg },
    ),
    ...eye(cx, y - 2, 62),
    ...side(1),
    ...side(-1),
    ...phases,
    ...block(words.title, cx, h * 0.772, w * 0.78, h * 0.09, {
      anchor: 'middle',
      weight: 700,
      fill: light,
      family: SERIF,
      lines: 1,
      max: 124,
    }).shapes,
    ...tracked(words.english.toUpperCase(), cx, h * 0.87, 24, 10, {
      anchor: 'middle',
      fill: gold,
      weight: 600,
      family: '"Cinzel"',
      fit: w * 0.7,
    }),
    fitted(words.tagline, cx, h * 0.896, 25, w * 0.72, {
      anchor: 'middle',
      fill: gold,
      weight: 500,
      family: SERIF,
    }),
    ...flow(everything(words), cx, h * 0.935, 22, w * 0.8, {
      anchor: 'middle',
      fill: ink,
      weight: 500,
      family: SERIF,
    }),
  ];
}

function gothic(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, blood, stone, light] = b.c;
  const cx = w / 2;
  /* 尖拱：兩段圓弧在頂點相接 */
  const pointed = (x: number, y: number, pw: number, ph: number): string => {
    const spring = y + pw * 0.86;
    return `M${num(x)} ${num(y + ph)}V${num(spring)}A${num(pw)} ${num(pw)} 0 0 1 ${num(x + pw / 2)} ${num(y)}A${num(pw)} ${num(pw)} 0 0 1 ${num(x + pw)} ${num(spring)}V${num(y + ph)}Z`;
  };
  const rosette = (x: number, y: number, s: number): Shape[] => [
    circle(x, y, s, { fill: bg, stroke: stone, width: 7 }),
    ...Array.from({ length: 8 }, (_, i) => {
      const [px, py] = polar(x, y, s * 0.58, i * 45);
      return circle(px, py, s * 0.25, {
        fill: i % 2 ? blood : mix(blood, light, 0.35),
        stroke: stone,
        width: 4,
      });
    }),
    circle(x, y, s * 0.26, { fill: light, stroke: stone, width: 4 }),
  ];
  const pillar = (s: 1 | -1): Shape => ({
    type: 'group',
    x: cx + s * w * 0.435,
    y: 0,
    items: [
      rect(-44, h * 0.16, 88, h, { fill: mix(bg, stone, 0.35) }),
      path([-26, -9, 9, 26].map((d) => `M${d} ${h * 0.18}V${h}`).join(''), {
        stroke: mix(bg, stone, 0.8),
        width: 4,
      }),
      path(`M-58 ${h * 0.16}H58L40 ${h * 0.19}H-40Z`, { fill: stone }),
      path(
        polygon([
          [-40, h * 0.16],
          [0, h * 0.03],
          [40, h * 0.16],
        ]),
        { fill: mix(bg, stone, 0.5), stroke: stone, width: 4 },
      ),
      path(sparkle(0, h * 0.02, 20, 0.3), { fill: stone }),
    ],
  });
  const [ox, oy, ow, oh] = [w * 0.17, h * 0.05, w * 0.66, h * 0.62];
  return [
    full(b, linear(0, 0, 0, h, [0, mix(bg, stone, 0.18)], [0.6, bg], [1, '#000000'])),
    path(pointed(ox - 34, oy - 30, ow + 68, oh + 60), {
      fill: mix(bg, stone, 0.3),
      stroke: stone,
      width: 5,
    }),
    path(pointed(ox, oy, ow, oh), {
      fill: radial(
        cx,
        h * 0.38,
        h * 0.42,
        [0, mix(blood, light, 0.25)],
        [0.4, blood],
        [1, mix(blood, bg, 0.8)],
      ),
      stroke: stone,
      width: 9,
    }),
    ...(b.image
      ? hero(
          b,
          { x: ox, y: oy, w: ow, h: oh, clip: pointed(ox + 5, oy + 5, ow - 10, oh - 10) },
          { x: 0, y: 0, size: 1, fill: ink },
        )
      : [
          {
            type: 'group' as const,
            clip: pointed(ox, oy, ow, oh),
            items: [
              path(burst(cx, h * 0.4, h * 0.6, 28), { fill: light, opacity: 0.07 }),
              path(
                [0.25, 0.5, 0.75].map((k) => `M${ox + ow * k} ${oy}V${oy + oh}`).join('') +
                  [0.45, 0.6, 0.75, 0.9].map((k) => `M${ox} ${oy + oh * k}H${ox + ow}`).join(''),
                { stroke: bg, width: 6, opacity: 0.55 },
              ),
            ],
          },
          ...rosette(cx, oy + ow * 0.36, ow * 0.13),
          ...hero(
            b,
            { x: 0, y: 0, w, h },
            {
              x: cx,
              y: h * 0.42,
              size: w * 0.5,
              fill: bg,
              line: blood,
              outline: mix(light, blood, 0.3),
              outlineWidth: 1.6,
            },
          ),
        ]),
    pillar(-1),
    pillar(1),
    ...[-1, 1].flatMap((s) =>
      [0, 1].flatMap((i): Shape[] => {
        const [x, y] = [cx + s * (w * 0.25 - i * 76), h * 0.655 + i * 24];
        return [
          circle(x, y - 118, 60, {
            fill: radial(x, y - 118, 60, [0, alpha(light, 0.55)], [1, alpha(light, 0)]),
          }),
          path(`M${x} ${y - 146}q17 28 0 44q-17 -16 0 -44Z`, { fill: light }),
          rect(x - 13, y - 98, 26, 130, { fill: mix(light, stone, 0.35) }),
        ];
      }),
    ),
    path(`M0 ${h * 0.69}H${w}V${h}H0Z`, {
      fill: linear(0, h * 0.69, 0, h, [0, mix(bg, '#000000', 0.3)], [1, '#000000']),
    }),
    line(w * 0.08, h * 0.69, w * 0.92, h * 0.69, { stroke: stone, width: 5 }),
    fitted(words.english, cx, h * 0.725, 58, w * 0.76, {
      anchor: 'middle',
      fill: blood,
      family: '"UnifrakturMaguntia"',
    }),
    ...block(words.title, cx, h * 0.752, w * 0.82, h * 0.1, {
      anchor: 'middle',
      weight: 900,
      fill: ink,
      family: SERIF,
      lines: 1,
      max: 134,
    }).shapes,
    fitted(words.tagline, cx, h * 0.872, 30, w * 0.7, {
      anchor: 'middle',
      fill: mix(light, blood, 0.2),
      weight: 500,
      family: SERIF,
    }),
    ...flow(words.info, cx, h * 0.922, 25, w * 0.8, {
      anchor: 'middle',
      fill: mix(ink, stone, 0.4),
      weight: 500,
      family: SERIF,
    }),
    fitted(words.credit, cx, h * 0.97, 19, w * 0.6, {
      anchor: 'middle',
      fill: stone,
      weight: 500,
      family: SERIF,
    }),
  ];
}

function romantasy(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, gold, deep, light] = b.c;
  const cx = w / 2;
  const petal = mix(deep, gold, 0.16);
  const bed: Shape[] = [];
  const bloom = (x: number, y: number, s: number): void => {
    for (let i = 0; i < 4; i++)
      bed.push(
        path(leaf(x, y, s * 1.35, r.range(0, 360), 0.5), {
          fill: mix(bg, gold, 0.1),
          stroke: gold,
          width: 2,
        }),
      );
    bed.push(...rose(x, y, s, deep, petal, gold));
  };
  for (let i = 0; i < 7; i++)
    bloom((w * (i + 0.3)) / 6.6, h * 0.985 - Math.abs(i - 3) ** 1.7 * 26, r.range(76, 104));
  for (const s of [0, 1] as const) {
    bloom(s ? w - 30 : 30, h * 0.05, 96);
    bloom(s ? w - 150 : 150, h * 0.02, 70);
    bloom(s ? w - 20 : 20, h * 0.13, 62);
  }
  const sword: Shape[] = [
    path(
      polygon([
        [cx - 24, h * 0.16],
        [cx, h * 0.68],
        [cx + 24, h * 0.16],
      ]),
      {
        fill: linear(
          cx - 24,
          0,
          cx + 24,
          0,
          [0, gold],
          [0.48, light],
          [0.52, mix(gold, deep, 0.4)],
          [1, gold],
        ),
      },
    ),
    path(
      `M${cx - 150} ${h * 0.15}Q${cx - 60} ${h * 0.172} ${cx} ${h * 0.158}Q${cx + 60} ${h * 0.172} ${cx + 150} ${h * 0.15}Q${cx + 70} ${h * 0.19} ${cx} ${h * 0.178}Q${cx - 70} ${h * 0.19} ${cx - 150} ${h * 0.15}Z`,
      { fill: gold },
    ),
    rect(cx - 11, h * 0.085, 22, h * 0.075, { fill: mix(gold, deep, 0.35) }),
    circle(cx, h * 0.075, 24, { fill: deep, stroke: gold, width: 7 }),
  ];
  const wing = (s: 1 | -1): Shape => ({
    type: 'group',
    x: cx,
    y: h * 0.37,
    mirror: s < 0,
    items: [
      path(
        Array.from({ length: 9 }, (_, i) =>
          leaf(60 + i * 6, 40 - i * 14, 370 - Math.abs(i - 3) * 26, 34 - i * 13, 0.2),
        ).join(''),
        { fill: mix(bg, gold, 0.18), stroke: gold, width: 3 },
      ),
      path(
        Array.from({ length: 6 }, (_, i) =>
          leaf(60, 30 - i * 14, 190 - i * 8, 24 - i * 17, 0.26),
        ).join(''),
        { fill: mix(bg, gold, 0.34), stroke: gold, width: 2.5 },
      ),
    ],
  });
  const R = w * 0.29;
  const t = block(words.title, cx, h * 0.6, w * 0.86, h * 0.13, {
    anchor: 'middle',
    weight: 900,
    fill: light,
    family: SERIF,
    lines: 1,
    max: 156,
    stroke: bg,
    width: 14,
  });
  return [
    full(
      b,
      radial(
        cx,
        h * 0.38,
        h * 0.72,
        [0, mix(bg, deep, 0.75)],
        [0.6, bg],
        [1, mix(bg, '#000000', 0.5)],
      ),
    ),
    path(starry(r, 0, 0, w, h, 170), { fill: light, opacity: 0.6 }),
    circle(cx, h * 0.37, w * 0.43, { stroke: gold, width: 2, opacity: 0.6 }),
    path(
      Array.from({ length: 60 }, (_, i) =>
        dot(...polar(cx, h * 0.37, w * 0.405, i * 6), i % 5 ? 2.5 : 7),
      ).join(''),
      { fill: gold },
    ),
    ...(b.image
      ? [
          ...hero(
            b,
            {
              x: cx - w * 0.36,
              y: h * 0.37 - w * 0.36,
              w: w * 0.72,
              h: w * 0.72,
              clip: circleClip(cx, h * 0.37, w * 0.36),
            },
            { x: 0, y: 0, size: 1, fill: gold },
          ),
          circle(cx, h * 0.37, w * 0.36, { stroke: gold, width: 8 }),
        ]
      : [
          wing(1),
          wing(-1),
          ...sword,
          circle(cx, h * 0.37, R * 0.62, { fill: mix(bg, deep, 0.6), stroke: gold, width: 8 }),
          circle(cx, h * 0.37, R * 0.55, { stroke: gold, width: 2 }),
          ...hero(
            b,
            { x: 0, y: 0, w, h },
            { x: cx, y: h * 0.37, size: R * 0.8, fill: gold, line: deep },
          ),
        ]),
    ...bed,
    full(
      b,
      linear(
        0,
        h * 0.5,
        0,
        h,
        [0, alpha(bg, 0)],
        [0.35, alpha(bg, 0.82)],
        [0.75, alpha(bg, 0.72)],
        [1, alpha(bg, 0)],
      ),
    ),
    ...t.shapes,
    ...block(words.title, cx, h * 0.6, w * 0.86, h * 0.13, {
      anchor: 'middle',
      weight: 900,
      fill: linear(0, h * 0.62, 0, h * 0.71, [0, light], [0.5, gold], [1, light]),
      family: SERIF,
      lines: 1,
      max: 156,
    }).shapes,
    ...tracked(words.english, cx, h * 0.745, 42, 6, {
      anchor: 'middle',
      fill: gold,
      weight: 600,
      family: '"Cormorant Garamond"',
      fit: w * 0.72,
    }),
    fitted(words.tagline, cx, h * 0.79, 30, w * 0.7, {
      anchor: 'middle',
      fill: ink,
      weight: 500,
      family: SERIF,
    }),
    ...flow(everything(words), cx, h * 0.846, 26, w * 0.82, {
      anchor: 'middle',
      fill: ink,
      weight: 500,
      family: SERIF,
    }),
    rect(24, 24, w - 48, h - 48, { stroke: gold, width: 3 }),
  ];
}

function steam(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, brass, copper, light] = b.c;
  const cog = (x: number, y: number, s: number, n: number, c: string): Shape[] => [
    path(gear(x + 6, y + 9, s, n, x % 20), { fill: '#000000', opacity: 0.35 }),
    path(gear(x, y, s, n, x % 20), {
      fill: linear(
        x - s,
        y - s,
        x + s,
        y + s,
        [0, mix(c, light, 0.45)],
        [0.5, c],
        [1, mix(c, bg, 0.5)],
      ),
      stroke: mix(c, bg, 0.65),
      width: 4,
    }),
    circle(x, y, s * 0.66, { stroke: mix(c, bg, 0.55), width: s * 0.05 }),
    path(
      Array.from({ length: 5 }, (_, i) => {
        const [p, q] = [polar(x, y, s * 0.42, i * 72), 0];
        return dot(p[0], p[1] + q, s * 0.13);
      }).join(''),
      { fill: bg },
    ),
    circle(x, y, s * 0.17, { fill: mix(c, light, 0.4), stroke: mix(c, bg, 0.6), width: 5 }),
  ];
  const rivet = (x: number, y: number): Shape[] => [
    circle(x + 2, y + 3, 11, { fill: '#000000', opacity: 0.4 }),
    circle(x, y, 10, {
      fill: radial(x - 3, y - 4, 12, [0, light], [0.5, brass], [1, mix(brass, bg, 0.6)]),
    }),
  ];
  const plate = (x: number, y: number, pw: number, ph: number, c: string): Shape[] => [
    rect(x + 5, y + 9, pw, ph, { fill: '#000000', opacity: 0.45, radius: 14 }),
    rect(x, y, pw, ph, {
      fill: linear(
        x,
        y,
        x + pw,
        y + ph,
        [0, mix(c, light, 0.5)],
        [0.3, c],
        [0.55, mix(c, light, 0.35)],
        [1, mix(c, bg, 0.45)],
      ),
      stroke: mix(c, bg, 0.6),
      width: 5,
      radius: 14,
    }),
    rect(x + 16, y + 16, pw - 32, ph - 32, { stroke: mix(c, bg, 0.5), width: 3, radius: 6 }),
    ...[
      [x + 30, y + 30],
      [x + pw - 30, y + 30],
      [x + 30, y + ph - 30],
      [x + pw - 30, y + ph - 30],
    ].flatMap(([a, c2]) => rivet(a!, c2!)),
  ];
  const [cx, cy, R] = [w / 2, h * 0.37, w * 0.3];
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const [p, q] = [
      polar(cx, cy, R * 0.98, i * 6),
      polar(cx, cy, R * (i % 5 ? 0.93 : 0.87), i * 6),
    ];
    return `M${num(p[0])} ${num(p[1])}L${num(q[0])} ${num(q[1])}`;
  }).join('');
  let seams = '';
  for (let y = 0; y < h; y += 190) seams += `M0 ${y}H${w}`;
  const pipe = (d: string): Shape[] => [
    path(d, { stroke: mix(copper, bg, 0.65), width: 54, join: 'round' }),
    path(d, { stroke: copper, width: 44, join: 'round' }),
    path(d, { stroke: mix(copper, light, 0.55), width: 10, join: 'round', opacity: 0.7 }),
  ];
  let steamD = '';
  for (let i = 0; i < 12; i++)
    steamD += dot(r.range(0, w), r.range(h * 0.02, h * 0.2), r.range(50, 130));
  return [
    full(
      b,
      radial(cx, cy, h * 0.8, [0, mix(bg, copper, 0.45)], [0.6, bg], [1, mix(bg, '#000000', 0.5)]),
    ),
    path(seams, { stroke: '#000000', width: 4, opacity: 0.35 }),
    path(steamD, { fill: light, opacity: 0.05 }),
    ...pipe(
      `M${w * 0.06} -20V${h * 0.3}Q${w * 0.06} ${h * 0.36} ${w * 0.14} ${h * 0.36}H${w * 0.3}`,
    ),
    ...pipe(
      `M${w * 0.94} ${h + 20}V${h * 0.5}Q${w * 0.94} ${h * 0.44} ${w * 0.86} ${h * 0.44}H${w * 0.7}`,
    ),
    ...cog(w * 0.17, h * 0.55, 132, 14, copper),
    ...cog(w * 0.86, h * 0.17, 150, 16, brass),
    ...cog(w * 0.31, h * 0.635, 84, 11, brass),
    ...cog(w * 0.8, h * 0.6, 108, 13, copper),
    ...cog(w * 0.2, h * 0.13, 90, 12, brass),
    ...cog(cx, cy, R * 1.24, 32, brass),
    circle(cx, cy, R + 8, {
      fill: mix(bg, '#000000', 0.4),
      stroke: mix(brass, bg, 0.5),
      width: 12,
    }),
    circle(cx, cy, R, {
      fill: radial(
        cx - R * 0.3,
        cy - R * 0.4,
        R * 1.5,
        [0, mix(ink, light, 0.5)],
        [1, mix(ink, copper, 0.45)],
      ),
    }),
    ...hero(
      b,
      { x: cx - R, y: cy - R, w: R * 2, h: R * 2, clip: circleClip(cx, cy, R) },
      { x: cx, y: cy, size: R * 1.24, fill: bg, line: ink },
    ),
    path(ticks, { stroke: bg, width: 5, opacity: b.image ? 0.7 : 1 }),
    path(
      `M${cx - R * 0.8} ${cy - R * 0.28}A${R * 0.86} ${R * 0.86} 0 0 1 ${cx + R * 0.1} ${cy - R * 0.84}`,
      { stroke: '#ffffff', width: 14, cap: 'round', opacity: 0.28 },
    ),
    ...plate(w * 0.07, h * 0.675, w * 0.86, h * 0.13, brass),
    ...block(words.title, cx, h * 0.686, w * 0.72, h * 0.108, {
      anchor: 'middle',
      weight: 900,
      fill: mix(bg, '#000000', 0.2),
      family: SERIF,
      lines: 1,
      max: 132,
    }).shapes,
    ...plate(w * 0.17, h * 0.825, w * 0.66, h * 0.132, ink),
    ...tracked(words.english.toUpperCase(), cx, h * 0.852, 27, 5, {
      anchor: 'middle',
      fill: mix(copper, bg, 0.5),
      weight: 400,
      family: '"Special Elite"',
      fit: w * 0.54,
    }),
    ...flow(words.info, cx, h * 0.897, 24, w * 0.56, {
      anchor: 'middle',
      fill: bg,
      weight: 700,
      family: SERIF,
    }),
    fitted(words.credit, cx, h * 0.936, 20, w * 0.5, {
      anchor: 'middle',
      fill: bg,
      weight: 500,
      family: SERIF,
    }),
    fitted(words.tagline, cx, h * 0.975, 23, w * 0.8, {
      anchor: 'middle',
      fill: brass,
      weight: 500,
      family: SERIF,
    }),
    ...wear(b, '#000000', 0.5),
  ];
}

function aurora(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, green, violet, blue] = b.c;
  const veils: Shape[] = [];
  for (let k = 0; k < 3; k++) {
    const c = [green, violet, blue][k]!;
    const base = h * (0.42 - k * 0.075);
    const [p1, p2, a] = [r.range(0, 6), r.range(0, 6), r.range(60, 110)];
    const n = 90;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const y = base + Math.sin(u * 5 + p1) * a + Math.sin(u * 11 + p2) * a * 0.34;
      const tall = h * (0.2 + 0.13 * Math.sin(u * 7 + p2) + r.range(0, 0.07));
      const x = u * w * 1.02 - 10;
      veils.push({
        type: 'rect',
        x,
        y: y - tall,
        w: w / n + 7,
        h: tall,
        opacity: 0.32 + 0.24 * Math.sin(u * 9 + p1),
        fill: linear(
          0,
          y - tall,
          0,
          y,
          [0, alpha(c, 0)],
          [0.75, alpha(c, 0.75)],
          [0.96, alpha(mix(c, '#ffffff', 0.35), 0.95)],
          [1, alpha(c, 0)],
        ),
      });
    }
  }
  let pines = '';
  for (let i = 0; i < 46; i++) {
    const [x, s] = [(w * i) / 45 + r.signed() * 12, r.range(60, 170)];
    const y = h * 0.68 + Math.abs(i / 45 - 0.5) * -60 + 30;
    for (let k = 0; k < 4; k++)
      pines += polygon([
        [x - s * (0.1 + k * 0.055), y - s + s * (0.36 + k * 0.22)],
        [x, y - s + s * k * 0.17],
        [x + s * (0.1 + k * 0.055), y - s + s * (0.36 + k * 0.22)],
      ]);
  }
  const title = block(words.title, w / 2, h * 0.045, w * 0.86, h * 0.12, {
    anchor: 'middle',
    weight: 700,
    fill: ink,
    family: SERIF,
    lines: 1,
    max: 150,
  });
  const scene: Shape[] = [
    ...veils,
    path(peaks(r, w, h * 0.6, h * 0.13, 8, h), { fill: mix(bg, blue, 0.28) }),
    path(peaks(r, w, h * 0.64, h * 0.08, 11, h), { fill: mix(bg, blue, 0.14) }),
    path(`${pines}${boxClip(0, h * 0.685, w, h * 0.02)}`, { fill: mix(bg, '#000000', 0.45) }),
  ];
  return [
    full(b, linear(0, 0, 0, h, [0, mix(bg, '#000000', 0.3)], [0.5, mix(bg, blue, 0.25)], [1, bg])),
    path(starry(r, 0, h * 0.14, w, h * 0.46, 170), { fill: '#ffffff', opacity: 0.85 }),
    ...(b.image
      ? [
          ...hero(b, { x: 0, y: 0, w, h: h * 0.72 }, { x: 0, y: 0, size: 1, fill: ink }),
          { type: 'group' as const, opacity: 0.75, items: veils },
          full(
            b,
            linear(
              0,
              0,
              0,
              h,
              [0, alpha(bg, 0.72)],
              [0.22, alpha(bg, 0)],
              [0.5, alpha(bg, 0)],
              [0.71, bg],
              [1, bg],
            ),
          ),
        ]
      : scene),
    /* 倒影 */
    ...(b.image
      ? []
      : [
          {
            type: 'group' as const,
            clip: boxClip(0, h * 0.7, w, h * 0.3),
            items: [
              full(b, mix(bg, '#000000', 0.2)),
              { type: 'group' as const, y: h * 1.4, stretch: -1, opacity: 0.5, items: scene },
              ...Array.from(
                { length: 34 },
                (_, i): Shape =>
                  rect(r.range(-100, w), h * 0.71 + i * i * 0.4, r.range(120, 420), 2 + i * 0.12, {
                    fill: mix(green, '#ffffff', 0.3),
                    opacity: 0.16,
                  }),
              ),
              full(b, linear(0, h * 0.72, 0, h * 0.96, [0, alpha(bg, 0)], [0.7, alpha(bg, 0.85)])),
            ],
          },
          ...hero(
            b,
            { x: 0, y: 0, w, h },
            {
              x: w / 2,
              y: h * 0.56,
              size: w * 0.4,
              fill: mix(bg, '#000000', 0.5),
              line: green,
              outline: mix(green, '#ffffff', 0.45),
              outlineWidth: 1.4,
            },
          ),
        ]),
    ...title.shapes,
    ...tracked(words.english.toUpperCase(), w / 2, h * 0.19, 27, 16, {
      anchor: 'middle',
      fill: mix(green, '#ffffff', 0.5),
      weight: 400,
      family: '"Poppins"',
      fit: w * 0.8,
    }),
    fitted(words.tagline, w / 2, h * 0.835, 36, w * 0.8, {
      anchor: 'middle',
      fill: ink,
      weight: 500,
      family: SERIF,
    }),
    line(w * 0.44, h * 0.868, w * 0.56, h * 0.868, { stroke: green, width: 3 }),
    ...flow(words.info, w / 2, h * 0.913, 27, w * 0.86, {
      anchor: 'middle',
      fill: ink,
      weight: 400,
      family: SERIF,
    }),
    fitted(words.credit, w / 2, h * 0.963, 22, w * 0.6, {
      anchor: 'middle',
      fill: mix(ink, bg, 0.35),
      weight: 400,
      family: SERIF,
    }),
  ];
}

export const FANTASY: readonly PosterStyle[] = [
  {
    id: 'tarot',
    name: '塔羅牌',
    group: 'fantasy',
    note: '深藍底的金線拱窗、月相。適合占卜、魔女、神祕學',
    palettes: [
      ['#0e1330', '#e9e2cf', '#d6ac5a', '#25306a', '#fbf0d0'],
      ['#20102a', '#ecdff0', '#dca37a', '#4a2560', '#fde9dc'],
      ['#0d211c', '#e2ecdf', '#cdb86a', '#1d4a3e', '#f8f4d2'],
    ],
    fonts: [
      ['Noto Serif TC', 700],
      ['Noto Serif TC', 500],
      ['Cinzel', 600],
    ],
    treat: 'engrave',
    ink: [0, 2],
    draw: tarot,
  },
  {
    id: 'gothic',
    name: '哥德',
    group: 'fantasy',
    note: '尖拱花窗、燭火與血紅。適合吸血鬼、教堂、古堡',
    palettes: [
      ['#0c0a0e', '#efe6dc', '#a4182a', '#77707e', '#ffd99a'],
      ['#0a0d14', '#e4ebf2', '#2f5a9a', '#6c7788', '#d8ecff'],
      ['#0d0b12', '#eee6f2', '#6d2e92', '#76688a', '#f4d0ff'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 500],
      ['UnifrakturMaguntia', 400],
    ],
    treat: 'duo',
    ink: [0, 4],
    draw: gothic,
  },
  {
    id: 'romantasy',
    name: '羅曼奇幻',
    group: 'fantasy',
    note: '玫瑰、羽翼與劍的燙金書封。適合騎士、宮廷、宿命的戀愛',
    palettes: [
      ['#170c18', '#f3e4dc', '#e0b070', '#6e1430', '#ffe9c0'],
      ['#0c1420', '#e4ecf2', '#c9b88a', '#1f3f68', '#fbf2d4'],
      ['#101a14', '#eaf0e0', '#d2b46a', '#2c5a3c', '#fff2c8'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 500],
      ['Cormorant Garamond', 600],
    ],
    treat: 'duo',
    ink: [0, 4],
    draw: romantasy,
  },
  {
    id: 'steam',
    name: '蒸汽龐克',
    group: 'fantasy',
    note: '黃銅齒輪、壓力錶、鉚釘銘牌。適合發明家、飛空艇、工業都市',
    palettes: [
      ['#241710', '#ecdcb8', '#c08e3e', '#a5562c', '#ffe7ae'],
      ['#141c20', '#dfe4dc', '#a89a6a', '#4f7a74', '#f0f2d8'],
      ['#1f1416', '#eed8cc', '#b87a5a', '#8a3a34', '#ffdcc0'],
    ],
    fonts: [
      ['Noto Serif TC', 900],
      ['Noto Serif TC', 700],
      ['Noto Serif TC', 500],
      ['Special Elite', 400],
    ],
    treat: 'duo',
    ink: [0, 1],
    draw: steam,
  },
  {
    id: 'aurora',
    name: '極光',
    group: 'fantasy',
    note: '光幕、雪山與湖面倒影。適合北國、旅途、溫柔的結局',
    palettes: [
      ['#07142a', '#f1f8ff', '#48eab0', '#a45cf0', '#3a80e8'],
      ['#1a0c2a', '#fff2fa', '#ff8ac0', '#8a5cf0', '#4a70e0'],
      ['#081c20', '#f0fff8', '#b8f070', '#30c8b8', '#2a88a8'],
    ],
    fonts: [
      ['Noto Serif TC', 700],
      ['Noto Serif TC', 500],
      ['Noto Serif TC', 400],
      ['Poppins', 400],
    ],
    treat: 'plain',
    ink: [0, 1],
    draw: aurora,
  },
];
