/** 復古：像素、孟菲斯、太空世紀、普普漫畫、火箭時代 */
import { num, type Shape } from '@/core/vector';
import {
  circle,
  linear,
  mix,
  type Pt,
  path,
  polygon,
  rect,
  smooth,
  star,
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
  flow,
  full,
  halftone,
  hero,
  polar,
  readable,
  rows,
  SANS,
  sparkle,
  tracked,
  wear,
} from '../kit';
import type { PosterStyle } from './types';

function pixel(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, pink, teal, gold] = b.c;
  const u = 12;
  const px = (x: number, y: number, n = 1, m = 1) =>
    `M${Math.round(x / u) * u} ${Math.round(y / u) * u}h${u * n}v${u * m}h${-u * n}z`;
  let stars = '';
  for (let i = 0; i < 90; i++) stars += px(r.range(0, w), r.range(0, h * 0.7));
  /* 鋸齒的城市與火 */
  let town = '';
  let lit = '';
  for (let x = 0; x < w; ) {
    const n = r.int(4, 9);
    const top = Math.round((h * r.range(0.66, 0.76)) / u) * u;
    town += px(x, top, n, Math.ceil((h * 0.82 - top) / u));
    for (let k = 0; k < n * 3; k++)
      if (r.next() < 0.5) lit += px(x + u * r.int(1, Math.max(1, n - 2)), top + u * r.int(2, 9));
    x += n * u;
  }
  let fire = '';
  for (let x = 0; x < w; x += u) {
    const t = Math.round(r.range(3, 12));
    fire += px(x, h * 0.82 - t * u, 1, t);
  }
  const ring = (x: number, y: number) =>
    [
      [0, -4],
      [3, -3],
      [4, 0],
      [3, 3],
      [0, 4],
      [-3, 3],
      [-4, 0],
      [-3, -3],
    ]
      .map(([a, c]) => px(x + a! * u, y + c! * u))
      .join('');
  const t = block(words.title, w / 2, 90, w - 130, h * 0.2, {
    anchor: 'middle',
    weight: 900,
    fill: pink,
    family: SANS,
    tall: 1.2,
  });
  return [
    full(b, bg),
    path(stars, { fill: ink, opacity: 0.5 }),
    ...hero(
      b,
      { x: w * 0.14, y: h * 0.32, w: w * 0.72, h: h * 0.42 },
      {
        x: w / 2,
        y: h * 0.53,
        size: w * 0.62,
        fill: teal,
        line: bg,
        outline: mix(teal, '#ffffff', 0.45),
        outlineWidth: 3,
      },
    ),
    path(ring(w * 0.14, h * 0.44) + ring(w * 0.87, h * 0.58), { fill: gold }),
    path(town, { fill: mix(bg, teal, 0.28) }),
    path(lit, { fill: gold }),
    path(fire, { fill: pink }),
    path(px(0, h * 0.82, Math.ceil(w / u), Math.ceil((h * 0.18) / u) + 1), {
      fill: mix(bg, '#000000', 0.3),
    }),
    ...t.lines.map((l, i) =>
      text(l, w / 2 + 10, t.top + ((t.bottom - t.top) * (i + 0.5)) / t.lines.length + 12, t.size, {
        anchor: 'middle',
        weight: 900,
        fill: mix(pink, '#000000', 0.62),
        family: SANS,
      }),
    ),
    ...t.shapes,
    fitted(words.english.toUpperCase(), w / 2, 60, 26, (w - 160) / 1.85, {
      anchor: 'middle',
      fill: gold,
      family: '"Press Start 2P"',
    }),
    fitted(words.tagline, w / 2, h * 0.82 + 50, 40, w - 160, {
      anchor: 'middle',
      fill: gold,
      family: '"DotGothic16"',
    }),
    ...rows(everything(words), w / 2, h * 0.82 + 100, 27, 38, w - 160, {
      anchor: 'middle',
      fill: ink,
      family: '"DotGothic16"',
    }),
  ];
}

function memphis(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, mint, lilac, coral] = b.c;
  let spots = '';
  for (let y = -10; y < h + 20; y += 34)
    for (let x = -10; x < w + 20; x += 34) {
      const [px, py] = [x + r.signed() * 8, y + r.signed() * 8];
      spots += smooth(
        Array.from({ length: 5 }, (_, i) => polar(px, py, r.range(9, 15), i * 72 + r.range(0, 30))),
        true,
      );
    }
  let worms = '';
  for (let i = 0; i < 90; i++) {
    const [x, y] = [w * 0.62 + r.range(0, w * 0.3), h * 0.7 + r.range(0, w * 0.26)];
    worms += `M${num(x)} ${num(y)}q${r.int(-12, 12)} ${r.int(6, 14)} ${r.int(4, 18)} ${r.int(4, 18)}t${r.int(-14, 14)} ${r.int(4, 14)}`;
  }
  const zig = (x: number, y: number, n: number, s: number) =>
    `M${x} ${y}${Array.from({ length: n }, (_, i) => `l${s} ${i % 2 ? s : -s}`).join('')}`;
  const [px, py, pw, ph] = [w * 0.13, h * 0.1, w * 0.74, h * 0.8];
  const yellow = '#ffd21f';
  const t = block(words.title, w / 2, h * 0.36, w * 0.92, h * 0.2, {
    anchor: 'middle',
    weight: 900,
    fill: ink,
    family: SANS,
    lines: 2,
  });
  return [
    full(b, '#ffffff'),
    path(spots, { fill: ink }),
    rect(px, py, pw, ph, { fill: bg, stroke: ink, width: 8 }),
    {
      type: 'group',
      clip: boxClip(px, py, pw, ph),
      items: [
        rect(px, py, pw * 0.55, ph, { fill: mint }),
        path(
          polygon([
            [w * 0.2, h * 0.62],
            [w * 0.62, h * 0.04],
            [w * 0.52, h * 0.7],
          ]),
          { fill: coral, stroke: ink, width: 7 },
        ),
        path(
          polygon([
            [w * 0.44, h * 0.92],
            [w * 0.62, h * 0.4],
            [w * 0.95, h * 0.84],
          ]),
          { fill: lilac, stroke: ink, width: 7 },
        ),
      ],
    },
    circle(w * 0.8, h * 0.17, w * 0.13, { fill: coral, stroke: ink, width: 8 }),
    path(zig(w * 0.42, h * 0.15, 9, 22), { stroke: ink, width: 8, join: 'round', cap: 'round' }),
    {
      type: 'group',
      x: w * 0.08,
      y: h * 0.14,
      rotate: -42,
      items: [rect(-60, -18, 230, 36, { fill: yellow, stroke: ink, width: 7 })],
    },
    rect(w * 0.62, h * 0.7, w * 0.3, w * 0.26, { fill: '#ffffff', stroke: ink, width: 8 }),
    {
      type: 'group',
      clip: boxClip(w * 0.62, h * 0.7, w * 0.3, w * 0.26),
      items: [path(worms, { stroke: ink, width: 6, cap: 'round' })],
    },
    ...hero(
      b,
      {
        x: w * 0.24,
        y: h * 0.56,
        w: w * 0.4,
        h: w * 0.4,
        clip: circleClip(w * 0.44, h * 0.56 + w * 0.2, w * 0.2),
      },
      {
        x: w * 0.42,
        y: h * 0.7,
        size: w * 0.4,
        fill: ink,
        line: bg,
        outline: '#ffffff',
        outlineWidth: 5,
      },
    ),
    ...t.lines.map((l, i, all) => {
      const y = t.top + ((t.bottom - t.top) * (i + 0.5)) / all.length;
      return text(l, w / 2 + 9, y + 9, t.size, {
        anchor: 'middle',
        weight: 900,
        family: SANS,
        fill: yellow,
        stroke: yellow,
        width: 14,
      });
    }),
    ...t.lines.map((l, i, all) => {
      const y = t.top + ((t.bottom - t.top) * (i + 0.5)) / all.length;
      return text(l, w / 2, y, t.size, {
        anchor: 'middle',
        weight: 900,
        family: SANS,
        fill: ink,
        stroke: '#ffffff',
        width: 16,
      });
    }),
    rect(w * 0.18, h * 0.29, w * 0.4, 52, { fill: ink }),
    fitted(words.english.toUpperCase(), w * 0.2, h * 0.29 + 26, 28, w * 0.3, {
      fill: yellow,
      weight: 700,
      family: SANS,
    }),
    rect(0, h * 0.905, w, h * 0.095, { fill: ink }),
    ...flow(words.info, w / 2, h * 0.938, 28, w - 90, {
      sep: '　／　',
      anchor: 'middle',
      fill: '#ffffff',
      weight: 700,
      family: SANS,
    }),
    fitted(`${words.tagline}　${words.credit}`, w / 2, h * 0.979, 22, w - 90, {
      anchor: 'middle',
      fill: mint,
      weight: 700,
      family: SANS,
    }),
  ];
}

const boomerang = (x: number, y: number, s: number, deg: number, fill: string): Shape => ({
  type: 'group',
  x,
  y,
  rotate: deg,
  scale: s / 100,
  items: [
    path(
      'M-100 -20C-60 -50 20 -40 100 20C40 0 10 10 -10 70C-20 90 -44 84 -40 60C-34 20 -60 10 -100 -20Z',
      { fill },
    ),
  ],
});
function atomic(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, red, teal, gold] = b.c;
  const atom = (x: number, y: number, s: number, c: string): Shape[] => [
    ...[0, 60, 120].map(
      (a): Shape => ({
        type: 'group',
        x,
        y,
        rotate: a,
        items: [
          path(`M${-s} 0a${s} ${s * 0.36} 0 1 0 ${s * 2} 0a${s} ${s * 0.36} 0 1 0 ${-s * 2} 0Z`, {
            stroke: ink,
            width: 4,
          }),
          circle(s * 0.92, s * 0.14, 9, { fill: c }),
        ],
      }),
    ),
    circle(x, y, s * 0.2, { fill: c }),
  ];
  let sticks = '';
  const tips: Shape[] = [];
  for (let i = 0; i < 9; i++) {
    const [x, y, l] = [w * (0.06 + i * 0.11), h * r.range(0.08, 0.7), r.range(90, 260)];
    sticks += `M${num(x)} ${num(y)}v${num(l)}`;
    tips.push(circle(x, y, r.range(8, 16), { fill: r.pick([red, teal, gold, ink]) }));
    tips.push(circle(x, y + l, r.range(6, 12), { fill: r.pick([red, teal, gold, ink]) }));
  }
  let small = '';
  for (let i = 0; i < 16; i++)
    small += sparkle(r.range(40, w - 40), r.range(40, h * 0.72), r.range(12, 34), 0.1);
  const [cx, cy] = [w * 0.52, h * 0.38];
  const on = readable(teal, bg, ink);
  return [
    full(b, bg),
    path(sticks, { stroke: ink, width: 3, opacity: 0.65 }),
    boomerang(w * 0.24, h * 0.17, 210, 8, teal),
    boomerang(w * 0.84, h * 0.3, 220, 118, gold),
    boomerang(w * 0.2, h * 0.58, 220, -24, red),
    ...tips,
    path(small, { fill: red }),
    ...atom(w * 0.82, h * 0.12, 110, gold),
    ...atom(w * 0.13, h * 0.38, 92, teal),
    path(sparkle(cx, cy, w * 0.4, 0.05) + polygon(star(cx, cy, w * 0.27, 8, 0.14, -67.5)), {
      fill: ink,
    }),
    circle(cx, cy, w * 0.2, { fill: bg, stroke: ink, width: 7 }),
    ...hero(
      b,
      {
        x: cx - w * 0.19,
        y: cy - w * 0.19,
        w: w * 0.38,
        h: w * 0.38,
        clip: circleClip(cx, cy, w * 0.19),
      },
      { x: cx, y: cy, size: w * 0.28, fill: red, line: bg },
    ),
    path(`M0 ${h * 0.7}Q${w * 0.5} ${h * 0.62} ${w} ${h * 0.71}V${h}H0Z`, { fill: teal }),
    ...block(words.title, w / 2, h * 0.715, w - 140, h * 0.13, {
      anchor: 'middle',
      weight: 900,
      fill: on,
      family: SANS,
    }).shapes,
    ...tracked(words.english.toUpperCase(), w / 2, h * 0.868, 26, 8, {
      anchor: 'middle',
      fill: gold,
      weight: 700,
      family: SANS,
      fit: w - 160,
    }),
    ...flow(words.info, w / 2, h * 0.912, 28, w - 140, {
      anchor: 'middle',
      fill: on,
      weight: 700,
      family: SANS,
    }),
    fitted(`${words.tagline}　${words.credit}`, w / 2, h * 0.962, 22, w - 140, {
      anchor: 'middle',
      fill: on,
      weight: 500,
      family: SANS,
    }),
    ...wear(b, bg, 0.8),
  ];
}

function pop(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, red, blue, gold] = b.c;
  const [cx, cy] = [w / 2, h * 0.43];
  const wavy = (R: number, n: number, k: number): string =>
    smooth(
      Array.from({ length: n * 2 }, (_, i) =>
        polar(cx, cy, R * (i % 2 ? 1 : k), (360 * i) / (n * 2)),
      ),
      true,
    );
  const spiky = (R: number, k: number) =>
    polygon(
      Array.from({ length: 28 }, (_, i): Pt => {
        const [x, y] = polar(0, 0, R * (i % 2 ? k : 1 + ((i * 37) % 10) / 60), (360 * i) / 28);
        return [cx + x * 1.12, cy + y * 0.9];
      }),
    );
  const t = block(words.title, 0, -h * 0.13, w * 0.76, h * 0.26, {
    anchor: 'middle',
    weight: 900,
    family: SANS,
    tall: 1.2,
  });
  const over = (
    dx: number,
    dy: number,
    p: { fill: string; stroke: string; width: number },
  ): Shape[] =>
    block(words.title, dx, dy - h * 0.13, w * 0.76, h * 0.26, {
      anchor: 'middle',
      weight: 900,
      family: SANS,
      tall: 1.2,
      ...p,
    }).shapes;
  return [
    full(b, red),
    path(wavy(w * 0.98, 12, 0.9), { fill: gold, stroke: ink, width: 9 }),
    path(wavy(w * 0.86, 12, 0.9), { fill: blue, stroke: ink, width: 9 }),
    path(wavy(w * 0.74, 12, 0.9), { fill: bg, stroke: ink, width: 9 }),
    path(
      halftone(0, 0, w, h * 0.86, 26, (u, v) => {
        const d = Math.hypot((u - 0.5) * 1.1, v - 0.5);
        return d < 0.52 && d > 0.2 ? (d - 0.2) * 1.8 : 0;
      }),
      { fill: red, opacity: 0.85 },
    ),
    path(spiky(w * 0.47, 0.8), { fill: ink }),
    {
      type: 'group',
      x: -12,
      y: -14,
      items: [path(spiky(w * 0.47, 0.8), { fill: gold, stroke: ink, width: 9, join: 'round' })],
    },
    ...hero(
      b,
      {
        x: cx - w * 0.27,
        y: cy - w * 0.4,
        w: w * 0.54,
        h: w * 0.54,
        clip: circleClip(cx, cy - w * 0.13, w * 0.27),
      },
      { x: cx, y: cy - h * 0.1, size: w * 0.4, fill: bg, line: ink, outline: ink, outlineWidth: 6 },
    ),
    {
      type: 'group',
      x: cx,
      y: cy + h * 0.1,
      rotate: -7,
      items: [
        ...over(14, 16, { fill: ink, stroke: ink, width: 34 }),
        ...over(0, 0, { fill: ink, stroke: ink, width: 34 }),
        ...over(0, 0, { fill: '#ffffff', stroke: '#ffffff', width: 14 }),
        ...t.shapes.map((s) =>
          s.type === 'text'
            ? { ...s, fill: red }
            : s.type === 'group'
              ? { ...s, items: s.items.map((i) => ({ ...i, fill: red }) as Shape) }
              : s,
        ),
      ],
    },
    rect(0, h * 0.82, w, h * 0.18, { fill: bg, stroke: ink, width: 10 }),
    path(
      halftone(0, h * 0.825, w, h * 0.175, 22, (u) => Math.max(0, u - 0.45) * 1.2),
      { fill: gold },
    ),
    ...(words.tagline
      ? [
          rect(46, h * 0.82 - 36, Math.min(w - 92, 60 + words.tagline.length * 38), 72, {
            fill: '#ffffff',
            stroke: ink,
            width: 8,
          }),
          fitted(words.tagline, 74, h * 0.82, 36, w - 150, {
            fill: ink,
            weight: 900,
            family: SANS,
          }),
        ]
      : []),
    fitted(words.english.toUpperCase(), 56, h * 0.82 + 78, 46, (w - 112) / 1.2, {
      fill: blue,
      weight: 900,
      family: SANS,
    }),
    ...flow(words.info, 56, h * 0.82 + 144, 28, w - 112, {
      sep: '　／　',
      fill: ink,
      weight: 700,
      family: SANS,
    }),
    fitted(words.credit, 56, h * 0.82 + 206, 23, w - 112, { fill: ink, weight: 700, family: SANS }),
  ];
}

function rocket(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, , red, navy, gold] = b.c;
  let stars = '';
  for (let i = 0; i < 130; i++) {
    const [x, y] = [r.range(0, w), r.range(0, h * 0.7)];
    stars += i % 9 ? dot(x, y, r.range(1, 3)) : sparkle(x, y, r.range(9, 22), 0.1);
  }
  const beam = (a: number, c: number, fill: string, o = 1) =>
    path(
      polygon([
        [-40, h * 0.86],
        [w * a, -40],
        [w * c, -40],
      ]),
      { fill, opacity: o },
    );
  const t = block(words.title, 0, -h * 0.075, w * 0.84, h * 0.15, {
    weight: 900,
    fill: bg,
    family: SANS,
    anchor: 'end',
    lines: 1,
    max: 150,
  });
  return [
    full(b, navy),
    path(stars, { fill: bg }),
    beam(0.3, 0.62, red),
    beam(0.62, 0.8, gold, 0.9),
    beam(0.1, 0.22, gold, 0.5),
    circle(w * 0.2, h * 0.17, w * 0.1, { fill: gold }),
    circle(w * 0.2 + 16, h * 0.17 + 12, w * 0.09, { fill: mix(gold, red, 0.35) }),
    {
      type: 'group',
      x: w * 0.2,
      y: h * 0.17,
      rotate: -18,
      items: [
        path(
          `M${-w * 0.17} 0a${w * 0.17} ${w * 0.035} 0 1 0 ${w * 0.34} 0a${w * 0.17} ${w * 0.035} 0 1 0 ${-w * 0.34} 0Z`,
          { stroke: bg, width: 9 },
        ),
      ],
    },
    /* 火箭 */
    {
      type: 'group',
      x: w * 0.71,
      y: h * 0.2,
      rotate: 33,
      scale: 1.35,
      items: [
        path('M-26 128Q-40 220 0 300Q40 220 26 128Z', { fill: gold }),
        path('M-13 128Q-18 190 0 236Q18 190 13 128Z', { fill: bg }),
        path('M-40 60Q-92 100 -84 164Q-50 124 -30 118ZM40 60Q92 100 84 164Q50 124 30 118Z', {
          fill: red,
        }),
        path('M0 -160C56 -90 58 40 32 128H-32C-58 40 -56 -90 0 -160Z', { fill: bg }),
        path('M0 -160C56 -90 58 40 32 128H4Z', { fill: mix(bg, navy, 0.24) }),
        path('M0 -160C28 -126 42 -90 47 -52H-47C-42 -90 -28 -126 0 -160Z', { fill: red }),
        circle(0, 0, 20, { fill: navy, stroke: gold, width: 7 }),
        path('M-6 90H6V150H-6Z', { fill: red }),
      ],
    },
    ...hero(
      b,
      {
        x: 0,
        y: h * 0.4,
        w: w * 0.6,
        h: h * 0.36,
        clip: polygon([
          [0, h * 0.42],
          [w * 0.52, h * 0.36],
          [w * 0.6, h * 0.74],
          [0, h * 0.8],
        ]),
      },
      {
        x: w * 0.27,
        y: h * 0.56,
        size: w * 0.44,
        fill: bg,
        line: navy,
        outline: navy,
        outlineWidth: 5,
      },
    ),
    path(
      polygon([
        [0, h * 0.75],
        [w, h * 0.62],
        [w, h],
        [0, h],
      ]),
      { fill: navy },
    ),
    path(
      polygon([
        [0, h * 0.75],
        [w, h * 0.62],
        [w, h * 0.632],
        [0, h * 0.762],
      ]),
      { fill: gold },
    ),
    path(
      polygon([
        [0, h * 0.77],
        [w, h * 0.64],
        [w, h * 0.86],
        [0, h * 0.94],
      ]),
      { fill: red },
    ),
    { type: 'group', x: w - 60, y: h * 0.735, rotate: -7.4, items: t.shapes },
    path(
      polygon([
        [0, h * 0.94],
        [w, h * 0.86],
        [w, h * 0.872],
        [0, h * 0.952],
      ]),
      { fill: gold },
    ),
    {
      type: 'group',
      x: w - 60,
      y: h * 0.823,
      rotate: -6.4,
      items: [
        fitted(`${words.english.toUpperCase()}　${words.tagline}`, 0, 0, 34, w - 130, {
          fill: gold,
          weight: 700,
          family: SANS,
          anchor: 'end',
        }),
      ],
    },
    ...flow(words.info, w - 60, h * 0.924, 26, w * 0.66, {
      fill: bg,
      weight: 700,
      family: SANS,
      anchor: 'end',
    }),
    fitted(words.credit, w - 60, h * 0.963, 21, w * 0.5, {
      fill: bg,
      weight: 500,
      family: SANS,
      anchor: 'end',
    }),
    rect(22, 22, w - 44, h - 44, { stroke: bg, width: 12 }),
    full(b, linear(0, 0, w, h, [0, 'rgba(255,220,160,0.12)'], [1, 'rgba(60,20,0,0.14)'])),
    ...wear(b, bg, 1.3),
  ];
}

export const RETRO: readonly PosterStyle[] = [
  {
    id: 'pixel',
    name: '像素遊戲',
    group: 'retro',
    note: '方格星空、起火的城。適合遊戲世界、勇者與魔王',
    palettes: [
      ['#0a0e1f', '#dfe9ff', '#ff4f6e', '#1fa89a', '#ffd23f'],
      ['#0f1b12', '#d8f7c0', '#8bd24a', '#4a9a5a', '#e9f58a'],
      ['#1c0f2e', '#ffe6fb', '#ff6ad0', '#6a7bff', '#7df3ff'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Press Start 2P', 400],
      ['DotGothic16', 400],
    ],
    treat: 'pixel',
    ink: [0, 4, 3],
    draw: pixel,
  },
  {
    id: 'memphis',
    name: '孟菲斯',
    group: 'retro',
    note: '黑白花紋撞粉彩幾何。適合校園、派對、荒唐的一夜',
    palettes: [
      ['#ffffff', '#101014', '#a4f0d8', '#a9b0ff', '#ff8a86'],
      ['#fff7e0', '#1a1030', '#ffd23f', '#58c7f0', '#ff6fa8'],
      ['#f4f0ff', '#141826', '#7fe0ff', '#ffb0e0', '#b7f06a'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
    ],
    treat: 'halftone',
    ink: [1, 0],
    draw: memphis,
  },
  {
    id: 'atomic',
    name: '太空世紀',
    group: 'retro',
    note: '回力鏢、原子、星芒。適合五〇年代、實驗室、外星人',
    palettes: [
      ['#f5e6c4', '#1c1a18', '#d8452c', '#1d6f6c', '#eba127'],
      ['#24303a', '#f6ead0', '#f0785a', '#3f8f8a', '#f2c14e'],
      ['#f0e2d0', '#2a2230', '#b5446e', '#4a5a8a', '#e0a04a'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
      ['Noto Sans TC', 500],
    ],
    treat: 'duo',
    ink: [1, 0],
    polish: 'print',
    draw: atomic,
  },
  {
    id: 'pop',
    name: '普普漫畫',
    group: 'retro',
    note: '爆炸框、網點、粗黑邊。適合動作、超級英雄、熱鬧的團',
    palettes: [
      ['#fff6df', '#120f12', '#e0261c', '#2251b8', '#ffd018'],
      ['#f6f0ff', '#160f26', '#e0348a', '#2aa6c8', '#ffe14a'],
      ['#fdf3e4', '#101418', '#f0641e', '#0f7a6a', '#ffcf3a'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
    ],
    treat: 'halftone',
    ink: [1, 0],
    draw: pop,
  },
  {
    id: 'rocket',
    name: '火箭時代',
    group: 'retro',
    note: '斜切的光束與火箭。適合太空冒險、復古科幻',
    palettes: [
      ['#f3e3c0', '#1a1d28', '#cf4326', '#18364a', '#e39a3a'],
      ['#f0ead8', '#1a1d28', '#b83a5a', '#2a2450', '#e8b04a'],
      ['#e8f0e0', '#14201c', '#d8652a', '#1a4a42', '#e8c860'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
      ['Noto Sans TC', 500],
    ],
    treat: 'duo',
    ink: [3, 0],
    polish: 'print',
    draw: rocket,
  },
];
