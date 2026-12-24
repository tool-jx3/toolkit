/** 開場圖：醫院、酒吧、太空船、貨艙、停車場 */
import type { Shape } from '../index';
import {
  beam,
  bottle,
  circle,
  createRandom,
  dust,
  glow,
  H,
  linear,
  mix,
  num,
  type Pt,
  path,
  persp,
  polygon,
  pool,
  rect,
  smoke,
  vignette,
  W,
} from './kit';

const group = (
  items: Shape[],
  at: Omit<Extract<Shape, { type: 'group' }>, 'type' | 'items'> = {},
): Shape => ({
  type: 'group',
  items,
  ...at,
});
/** 透視房間的四面：左右牆 x0、x1，天花板 y0，地板 y1，從 z＝near 到 far */
function room(
  p: (x: number, y: number, z: number) => Pt,
  [x0, x1, y0, y1]: readonly [number, number, number, number],
  far: number,
  c: { wall: string; floor: string; ceiling: string; end: string },
): Shape[] {
  const near = 0.3;
  const quad = (a: Pt, b: Pt, d: Pt, e: Pt, fill: string, axis: 'x' | 'y'): Shape => {
    const [n, f] = [a, b];
    return path(polygon([a, b, d, e]), {
      fill:
        axis === 'x'
          ? linear(
              n[0],
              0,
              f[0],
              0,
              [0, mix(fill, '#000000', 0.35)],
              [0.6, fill],
              [1, mix(fill, '#000000', 0.62)],
            )
          : linear(
              0,
              n[1],
              0,
              f[1],
              [0, mix(fill, '#000000', 0.5)],
              [0.6, fill],
              [1, mix(fill, '#000000', 0.62)],
            ),
    });
  };
  const [e0, e1] = [p(x0, y0, far), p(x1, y1, far)];
  return [
    quad(p(x0, y0, near), p(x0, y0, far), p(x1, y0, far), p(x1, y0, near), c.ceiling, 'y'),
    quad(p(x0, y1, near), p(x0, y1, far), p(x1, y1, far), p(x1, y1, near), c.floor, 'y'),
    quad(p(x0, y0, near), p(x0, y0, far), p(x0, y1, far), p(x0, y1, near), c.wall, 'x'),
    quad(p(x1, y0, near), p(x1, y0, far), p(x1, y1, far), p(x1, y1, near), c.wall, 'x'),
    rect(e0[0], e0[1], e1[0] - e0[0], e1[1] - e0[1], { fill: c.end }),
  ];
}

/** 廢棄病院的走廊：壞掉的燈、推床 */
export function ward(): Shape[] {
  const r = createRandom('opening-ward');
  const p = persp(600, 232);
  const light = '#d8ffe6';
  const box = [110, 1090, -110, 560] as const;
  const out = room(p, box, 7, {
    wall: '#5f7a70',
    floor: '#46564f',
    ceiling: '#3a4a45',
    end: '#0e1513',
  });
  const strip = (y0: number, y1: number, fill: string): void => {
    for (const x of [box[0], box[1]])
      out.push(
        path(polygon([p(x, y0, 0.3), p(x, y0, 7), p(x, y1, 7), p(x, y1, 0.3)]), {
          fill,
          opacity: 0.55,
        }),
      );
  };
  strip(330, 560, '#26433a');
  strip(322, 332, '#c9b678');
  /* 地磚的線 */
  for (let z = 7; z > 0.7; z *= 0.8)
    out.push(
      path(`M${p(box[0], 560, z).map(num).join(' ')}L${p(box[1], 560, z).map(num).join(' ')}`, {
        stroke: '#1c2723',
        width: 2 / z,
        opacity: 0.7,
      }),
    );
  for (let i = 1; i < 7; i++) {
    const x = box[0] + ((box[1] - box[0]) * i) / 7;
    out.push(
      path(`M${p(x, 560, 0.5).map(num).join(' ')}L${p(x, 560, 7).map(num).join(' ')}`, {
        stroke: '#1c2723',
        width: 1.6,
        opacity: 0.7,
      }),
    );
  }
  /* 兩邊的門 */
  for (const [z0, z1] of [
    [4.6, 5.8],
    [3, 3.7],
    [1.95, 2.4],
    [1.24, 1.52],
  ] as const)
    for (const x of [box[0], box[1]]) {
      const open = z0 === 1.95 && x > 600;
      out.push(
        path(
          polygon([
            p(x, 96, z0 * 0.985),
            p(x, 96, z1 * 1.015),
            p(x, 560, z1 * 1.015),
            p(x, 560, z0 * 0.985),
          ]),
          { fill: '#1a2622' },
        ),
        path(polygon([p(x, 112, z0), p(x, 112, z1), p(x, 560, z1), p(x, 560, z0)]), {
          fill: open ? '#050807' : '#8fa89a',
        }),
      );
      if (!open) {
        const [a, b] = [z0 + (z1 - z0) * 0.3, z0 + (z1 - z0) * 0.7];
        out.push(
          path(polygon([p(x, 170, a), p(x, 170, b), p(x, 280, b), p(x, 280, a)]), {
            fill: '#16211d',
          }),
        );
      }
    }
  /* 盡頭的門與逃生燈 */
  const [cx, cy] = p(600, 200, 7);
  out.push(
    rect(cx - 30, cy - 14, 28, 56, { fill: '#46584f' }),
    rect(cx + 2, cy - 14, 28, 56, { fill: '#46584f' }),
    rect(cx - 16, cy - 32, 32, 10, { fill: '#6dffb0' }),
    glow(cx, cy - 26, 90, '#6dffb0', 0.8),
  );
  /* 天花板的燈：亮、暗、一閃一閃 */
  [5, 3.4, 2.3, 1.55, 1.05].forEach((z, i) => {
    const [x, y] = p(600, -106, z);
    const w = 250 / z;
    const on = i === 1 || i === 3;
    out.push(rect(x - w / 2, y, w, 15 / z, { fill: on ? '#f4fff8' : '#28332f', radius: 3 / z }));
    if (on) {
      const [, fy] = p(600, 560, z);
      out.push(
        glow(x, y + 8, 430 / z, light, 0.62),
        beam(
          [
            [x - w / 2, y + 12 / z],
            [x + w / 2, y + 12 / z],
            [x + w * 1.2, fy],
            [x - w * 1.2, fy],
          ],
          [0, y],
          [0, fy],
          light,
          0.3,
        ),
        pool(x, fy, 380 / z, light, 0.4, 0.2),
      );
    }
  });
  /* 推床 */
  out.push(
    group(
      [
        group([circle(0, 0, 170, { fill: '#000000', opacity: 0.45 })], {
          x: 0,
          y: 118,
          stretch: 0.14,
        }),
        path('M-150 30V104M150 30V104M-150 60L150 92M150 60L-150 92', {
          stroke: '#7d8a86',
          width: 7,
        }),
        ...[-150, 150].map((x) =>
          circle(x, 112, 11, { fill: '#141a18', stroke: '#9fb0aa', width: 4 }),
        ),
        path('M-176 -52V34M176 -30V34', { stroke: '#a9b8b2', width: 8, cap: 'round' }),
        path('M-172 2H172V32H-172Z', { fill: '#4d5c57' }),
        path(
          'M-166 6C-150 -22 -104 -30 -84 -12C-40 -34 40 -30 82 -14C120 -20 156 -12 168 6C178 40 166 62 170 82C140 70 120 86 92 74C60 88 30 70 -2 80C-40 90 -60 70 -96 80C-124 74 -150 84 -172 72C-166 46 -176 28 -166 6Z',
          { fill: linear(0, -30, 0, 86, [0, '#f2f7f3'], [1, '#8a9f97']) },
        ),
        path(
          'M-120 -14C-110 16 -118 50 -124 78M-40 -20C-30 10 -40 48 -34 76M52 -18C60 14 48 40 54 74M118 -14C112 20 124 46 118 76',
          { stroke: '#7d938b', width: 3, opacity: 0.8 },
        ),
        path('M-158 -14C-150 -40 -100 -40 -92 -14C-104 -4 -144 -4 -158 -14Z', {
          fill: '#dfe9e3',
          stroke: '#8a9f97',
          width: 2,
        }),
      ],
      { x: 470, y: 372, scale: 0.86 },
    ),
  );
  return [...out, ...dust(r, 40, [300, 40, 900, 460], '#eafff2'), ...vignette()];
}

/** 打烊前的酒吧 */
export function bar(): Shape[] {
  const r = createRandom('opening-bar');
  const [amber, pink] = ['#ffb45a', '#ff5f9e'];
  const tones = ['#d9843a', '#7fbf8a', '#c9504a', '#e8c15a', '#6fa8c9', '#a86fc4', '#e8e2cf'];
  const out: Shape[] = [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 440, [0, '#1d1016'], [1, '#33201f']) }),
    ...Array.from({ length: 15 }, (_, i) =>
      rect(i * 82, 0, 78, 440, { fill: i % 2 ? '#2a181b' : '#25151a' }),
    ),
    rect(216, 86, 768, 330, { fill: '#120a0c' }),
    rect(230, 98, 740, 306, { fill: linear(0, 98, 0, 404, [0, '#5b3524'], [1, '#2a1712']) }),
  ];
  for (let row = 0; row < 3; row++) {
    const y = 190 + row * 100;
    out.push(
      rect(236, y - 3, 728, 3, { fill: '#ffe2a8' }),
      beam(
        [
          [236, y],
          [964, y],
          [964, y - 90],
          [236, y - 90],
        ],
        [0, y],
        [0, y - 90],
        amber,
        0.5,
      ),
    );
    let x = 262;
    let k = row;
    while (x < 946) {
      const w = r.range(24, 38);
      out.push(...bottle(x, y - 3, w, r.range(56, 82), r.pick(tones), k++ * 2 + 1));
      x += w + r.range(3, 13);
    }
    out.push(
      rect(230, y, 740, 11, { fill: linear(0, y, 0, y + 11, [0, '#9a6238'], [1, '#2c1710']) }),
    );
  }
  out.push(
    rect(592, 98, 16, 306, { fill: '#3a2116' }),
    /* 霓虹杯子 */
    ...[1, -1].map((s) =>
      group(
        [
          glow(0, 40, 170, s > 0 ? pink : '#5fe0ff', 0.6),
          path('M-46 -28H46L6 26V76M6 76H-6M-6 76V26L-46 -28M-28 84H28M10 -28L34 -58', {
            stroke: s > 0 ? pink : '#5fe0ff',
            width: 11,
            cap: 'round',
            join: 'round',
            opacity: 0.45,
          }),
          path('M-46 -28H46L6 26V76M-6 76V26L-46 -28M-28 84H28M10 -28L34 -58', {
            stroke: '#fff3fa',
            width: 4,
            cap: 'round',
            join: 'round',
          }),
          circle(10, -8, 7, { fill: '#fff3fa' }),
        ],
        { x: 600 + s * 490, y: 190, mirror: s < 0 },
      ),
    ),
    /* 吊燈 */
    ...[330, 600, 870].flatMap((x) => [
      rect(x - 1.5, 0, 3, 34, { fill: '#0b0608' }),
      path(
        `M${x - 44} 70C${x - 42} 42 ${x - 20} 32 ${x} 32C${x + 20} 32 ${x + 42} 42 ${x + 44} 70Z`,
        { fill: linear(x - 44, 0, x + 44, 0, [0, '#4a1d16'], [0.4, '#b85a34'], [1, '#3a1611']) },
      ),
      path(`M${x - 40} 70H${x + 40}Q${x} 82 ${x - 40} 70Z`, { fill: '#fff0c8' }),
      glow(x, 78, 210, amber, 0.6),
      beam(
        [
          [x - 40, 74],
          [x + 40, 74],
          [x + 150, 470],
          [x - 150, 470],
        ],
        [0, 74],
        [0, 470],
        amber,
        0.24,
      ),
    ]),
    /* 吧檯 */
    rect(0, 416, W, 34, {
      fill: linear(0, 416, 0, 450, [0, '#e0a068'], [0.14, '#8f5632'], [1, '#47271a']),
    }),
    rect(0, 450, W, H - 450, { fill: linear(0, 450, 0, H, [0, '#3a2018'], [1, '#0c0605']) }),
    ...Array.from({ length: 9 }, (_, i) =>
      rect(24 + i * 134, 474, 108, 190, { stroke: '#1d0f0b', width: 4 }),
    ),
    ...[330, 600, 870].map((x) => pool(x, 430, 190, amber, 0.5, 0.14)),
    /* 雪克杯與那一杯 */
    path('M512 420L502 322H574L564 420Z', {
      fill: linear(
        502,
        0,
        574,
        0,
        [0, '#59616e'],
        [0.35, '#f4f7fb'],
        [0.6, '#9aa4b3'],
        [1, '#444b57'],
      ),
    }),
    path('M506 322C508 292 522 284 526 262H550C554 284 568 292 570 322Z', {
      fill: linear(502, 0, 574, 0, [0, '#4c5461'], [0.35, '#dfe5ee'], [1, '#3c434e']),
    }),
    rect(524, 240, 28, 24, {
      fill: linear(524, 0, 552, 0, [0, '#59616e'], [0.4, '#ffffff'], [1, '#444b57']),
      radius: 5,
    }),
    path('M612 306H712L668 366V408H694V418H630V408H656V366Z', { fill: '#ffffff', opacity: 0.28 }),
    path('M622 318H702L664 368H660Z', {
      fill: linear(0, 318, 0, 368, [0, '#ff9f6b'], [1, '#e0324f']),
    }),
    path('M612 306H712L668 366V408H694M612 306L656 366V408H630', {
      stroke: '#fff6ea',
      width: 3,
      join: 'round',
      cap: 'round',
      opacity: 0.9,
    }),
    circle(694, 306, 13, { fill: '#ffe07a', stroke: '#fff6d0', width: 3 }),
    glow(662, 338, 110, '#ff7a5a', 0.45),
  );
  return [
    ...out,
    smoke(806, 410, 220, 46, '#ffe6cc', 0.24),
    ...dust(r, 34, [250, 60, 950, 420], '#ffe3b8'),
    ...vignette(),
  ];
}

/** 太空船的走道：警示燈與窗外的行星 */
export function ship(): Shape[] {
  const r = createRandom('opening-ship');
  const p = persp(600, 226);
  const [cyan, red] = ['#7fe9ff', '#ff5a3c'];
  const frame = (k: number): Pt[] =>
    (
      [
        [-250, -230],
        [250, -230],
        [560, -40],
        [560, 260],
        [330, 470],
        [-330, 470],
        [-560, 260],
        [-560, -40],
      ] as const
    ).map(([x, y]) => p(600 + x * 1.22, 226 + y * 1.04, k));
  const zs = [0.72, 1, 1.42, 2.05, 3, 4.4];
  const out: Shape[] = [rect(0, 0, W, H, { fill: '#0a0d14' })];
  zs.slice(0, -1).forEach((z, i) => {
    const [a, b] = [frame(z), frame(zs[i + 1]!)];
    a.forEach((q, n) => {
      const m = (n + 1) % a.length;
      const c = mix(
        ['#39465c', '#46546d', '#55657f', '#404d64', '#2b3547', '#404d64', '#55657f', '#46546d'][
          n
        ]!,
        '#05070c',
        0.1 + i * 0.13,
      );
      out.push(
        path(polygon([q, a[m]!, b[m]!, b[n]!]), { fill: c, stroke: '#0a0d14', width: 3 / z }),
      );
      const inset = (u: number, v: number): Pt => {
        const [e, f] = [
          [q, a[m]!],
          [b[n]!, b[m]!],
        ] as const;
        const l = (s: readonly [Pt, Pt]): Pt => [
          s[0][0] + (s[1][0] - s[0][0]) * u,
          s[0][1] + (s[1][1] - s[0][1]) * u,
        ];
        const [g, h] = [l(e), l(f)];
        return [g[0] + (h[0] - g[0]) * v, g[1] + (h[1] - g[1]) * v];
      };
      if (n === 0)
        out.push(
          path(polygon([inset(0.34, 0.2), inset(0.66, 0.2), inset(0.66, 0.8), inset(0.34, 0.8)]), {
            fill: i === 1 ? '#263043' : '#eafcff',
          }),
        );
      else if (n === 4)
        for (const v of [0.12, 0.42, 0.72])
          out.push(
            path(
              polygon([
                inset(0.14, v),
                inset(0.86, v),
                inset(0.86, v + 0.18),
                inset(0.14, v + 0.18),
              ]),
              { fill: mix(c, '#000000', 0.5) },
            ),
          );
      else if (n === 3 || n === 5)
        out.push(
          path(
            polygon([inset(0.3, 0.14), inset(0.42, 0.14), inset(0.42, 0.86), inset(0.3, 0.86)]),
            { fill: cyan, opacity: 0.8 },
          ),
        );
      else if (n === 2 || n === 6)
        out.push(
          path(polygon([inset(0.2, 0.18), inset(0.8, 0.18), inset(0.8, 0.82), inset(0.2, 0.82)]), {
            fill: mix(c, '#000000', 0.3),
            stroke: mix(c, '#ffffff', 0.2),
            width: 2 / z,
          }),
        );
    });
    out.push(
      path(polygon(a), {
        stroke: mix('#8a9cb8', '#05070c', i * 0.14),
        width: 15 / z,
        join: 'round',
      }),
    );
    if (i !== 1 && i < 4)
      out.push(
        glow(
          p(600, 226 - 236, (z + zs[i + 1]!) / 2)[0],
          p(600, -14, (z + zs[i + 1]!) / 2)[1],
          330 / z,
          cyan,
          0.3,
        ),
      );
  });
  /* 盡頭的圓窗 */
  const end = polygon(frame(4.4));
  out.push(
    path(end, { fill: '#0c1120' }),
    group(
      [
        ...Array.from({ length: 34 }, () =>
          circle(r.range(430, 770), r.range(150, 330), r.range(0.6, 1.8), {
            fill: '#ffffff',
            opacity: r.range(0.4, 1),
          }),
        ),
        circle(646, 284, 74, {
          fill: linear(590, 230, 700, 340, [0, '#ffc98a'], [0.5, '#c4623e'], [1, '#2a1020']),
        }),
        path('M572 268C610 284 680 276 722 262M576 296C620 306 690 304 722 292', {
          stroke: '#ffe2bd',
          width: 6,
          opacity: 0.45,
        }),
      ],
      { clip: end },
    ),
    path(end, { stroke: '#a9bad4', width: 7, join: 'round' }),
    path(
      `M${frame(4.4)[0]!.map(num).join(' ')}L${frame(4.4)[5]!.map(num).join(' ')}M${frame(4.4)[1]!.map(num).join(' ')}L${frame(4.4)[4]!.map(num).join(' ')}`,
      { stroke: '#1d2636', width: 5 },
    ),
    glow(640, 268, 230, '#ffb27a', 0.4),
    /* 旋轉的警示燈 */
    ...[1, -1].flatMap((s) => {
      const [x, y] = p(600 + s * 500, 60, 1.18);
      return [
        glow(x, y, 300, red, 0.85),
        rect(x - 11, y - 18, 22, 36, { fill: '#ffd6c8', radius: 9 }),
        rect(x - 16, y + 14, 32, 9, { fill: '#151b27', radius: 3 }),
      ];
    }),
    pool(600, 520, 420, red, 0.28),
    /* 飄著的頭盔 */
    group(
      [
        glow(0, 0, 150, cyan, 0.3),
        circle(0, 0, 66, {
          fill: linear(-50, -50, 50, 60, [0, '#ffffff'], [0.5, '#b9c5d8'], [1, '#55617a']),
        }),
        path('M-48 -14C-46 -48 44 -48 48 -14C50 26 30 38 0 38C-30 38 -50 26 -48 -14Z', {
          fill: linear(-40, -40, 40, 40, [0, '#ffcf8a'], [0.5, '#8a4a2c'], [1, '#1a1018']),
          stroke: '#3a4660',
          width: 5,
        }),
        path('M14 -34L-2 -8L12 0L-8 34M12 0L36 10', {
          stroke: '#fff6e6',
          width: 2.6,
          join: 'round',
          opacity: 0.9,
        }),
        path('M-34 -20C-28 -32 -14 -36 -4 -36', {
          stroke: '#ffffff',
          width: 6,
          cap: 'round',
          opacity: 0.8,
        }),
        rect(-74, -10, 14, 34, { fill: '#e8683c', radius: 5 }),
        rect(60, -10, 14, 34, { fill: '#e8683c', radius: 5 }),
        path('M-44 50C-20 68 20 68 44 50L38 72C14 84 -14 84 -38 72Z', { fill: '#7f8ca6' }),
      ],
      { x: 420, y: 346, rotate: -24 },
    ),
  );
  return [...out, ...dust(r, 40, [300, 60, 900, 460], '#dff8ff'), ...vignette()];
}

/** 走私船的貨艙：木箱、晃動的燈 */
export function hold(): Shape[] {
  const r = createRandom('opening-hold');
  const warm = '#ffc069';
  const crate = (x: number, y: number, s: number, tone: string, mark = 0): Shape[] => {
    const w = s;
    const h = s * 0.86;
    const c = mix('#8a5f36', '#05070a', 1 - 0.78);
    const b = mix(tone, '#ffffff', 0);
    const plank = h / 5;
    return [
      rect(x, y - h, w, h, { fill: mix(b, '#000000', 0.6) }),
      ...[0, 1, 2, 3, 4].map((i) =>
        rect(x + 3, y - h + i * plank + 2, w - 6, plank - 4, {
          fill: linear(
            x,
            0,
            x + w,
            0,
            [0, mix(b, '#000000', 0.3)],
            [0.5, mix(b, '#ffffff', r.range(0, 0.1))],
            [1, mix(b, '#000000', 0.4)],
          ),
        }),
      ),
      path(
        `M${num(x + s * 0.1)} ${num(y - s * 0.04)}L${num(x + w - s * 0.1)} ${num(y - h + s * 0.04)}`,
        { stroke: mix(b, '#000000', 0.55), width: s * 0.13 },
      ),
      path(
        `M${num(x + s * 0.1)} ${num(y - s * 0.04)}L${num(x + w - s * 0.1)} ${num(y - h + s * 0.04)}`,
        { stroke: mix(b, '#ffffff', 0.08), width: s * 0.09 },
      ),
      ...[
        [x, y - h, w, s * 0.11],
        [x, y - s * 0.11, w, s * 0.11],
        [x, y - h, s * 0.11, h],
        [x + w - s * 0.11, y - h, s * 0.11, h],
      ].map(([a, d, e, f]) =>
        rect(a!, d!, e!, f!, {
          fill: mix(b, '#ffffff', 0.14),
          stroke: mix(b, '#000000', 0.6),
          width: 2,
        }),
      ),
      ...[
        [0.055, 0.8],
        [0.945, 0.8],
        [0.055, 0.055],
        [0.945, 0.055],
      ].map(([u, v]) => circle(x + w * u!, y - s * v!, s * 0.018, { fill: c })),
      ...(mark
        ? [
            group(
              [
                mark === 1
                  ? path(
                      'M0 -26C-18 -26 -26 -12 -22 2L-12 8V18H12V8L22 2C26 -12 18 -26 0 -26ZM-30 26L30 40M30 26L-30 40',
                      { stroke: '#1c0f08', width: 6, join: 'round', cap: 'round' },
                    )
                  : path('M0 -28V18M-12 -18H12M-24 6C-20 20 -10 26 0 28C10 26 20 20 24 6', {
                      stroke: '#1c0f08',
                      width: 6,
                      cap: 'round',
                      join: 'round',
                    }),
                ...(mark === 1
                  ? [circle(-9, -6, 5, { fill: '#1c0f08' }), circle(9, -6, 5, { fill: '#1c0f08' })]
                  : []),
              ],
              { x: x + w / 2, y: y - h / 2 - 4, scale: s / 150 },
            ),
          ]
        : []),
    ];
  };
  return [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, 480, [0, '#0c1216'], [1, '#22303a']) }),
    ...Array.from({ length: 9 }, (_, i) =>
      path(`M0 ${40 + i * 52}Q600 ${100 + i * 52} 1200 ${40 + i * 52}`, {
        stroke: '#0a0f13',
        width: 4,
      }),
    ),
    ...[40, 210, 380, 750, 920, 1090].map((x) => {
      const lean = (x - 565) * 0.1;
      return path(`M${x} 500L${num(x + lean)} 0H${num(x + lean + 40)}L${x + 40} 500Z`, {
        fill: linear(x, 0, x + 40, 0, [0, '#14202a'], [0.5, '#3d5262'], [1, '#111a21']),
      });
    }),
    /* 舷窗：海 */
    circle(600, 128, 78, { fill: '#0a0f13' }),
    circle(600, 128, 72, { stroke: '#8a744a', width: 16 }),
    circle(600, 128, 60, {
      fill: linear(
        0,
        70,
        0,
        188,
        [0, '#1d3560'],
        [0.6, '#6f93c8'],
        [0.61, '#1b3a4e'],
        [1, '#0c1d2a'],
      ),
    }),
    circle(620, 104, 14, { fill: '#fdf6dc' }),
    glow(620, 104, 60, '#dfe9ff', 0.6),
    path('M542 146Q560 138 580 146T620 146T658 146M546 160Q566 154 586 160T630 160T654 160', {
      stroke: '#9fc4e0',
      width: 3,
      opacity: 0.7,
    }),
    ...[0, 60, 120, 180, 240, 300].map((a) =>
      circle(
        600 + Math.cos((a * Math.PI) / 180) * 72,
        128 + Math.sin((a * Math.PI) / 180) * 72,
        4.4,
        { fill: '#e0c283' },
      ),
    ),
    rect(0, 470, W, H - 470, { fill: linear(0, 470, 0, H, [0, '#4a3524'], [1, '#0d0906']) }),
    ...[494, 528, 574, 630].map((y) => rect(0, y, W, 3, { fill: '#170e08' })),
    glow(600, 330, 560, warm, 0.36),
    ...crate(170, 470, 190, '#7a5231'),
    ...crate(366, 470, 176, '#8f6238', 2),
    ...crate(652, 470, 200, '#80552f'),
    ...crate(858, 470, 186, '#6f4a2c', 2),
    ...crate(262, 306, 164, '#8a5d35', 1),
    ...crate(760, 298, 172, '#93673c'),
    ...crate(20, 520, 170, '#5a3c24'),
    ...crate(1020, 520, 190, '#5a3c24', 1),
    /* 蓋子撬開、裡面發光的那一箱 */
    glow(600, 400, 210, '#ffd978', 0.8),
    ...crate(508, 520, 184, '#a87440'),
    path('M516 364L684 364L700 340L508 332Z', { fill: '#ffe9a8' }),
    path('M500 330L696 300L702 322L506 354Z', {
      fill: linear(500, 300, 700, 350, [0, '#c98c50'], [1, '#6b4425']),
      stroke: '#2a180c',
      width: 3,
    }),
    beam(
      [
        [520, 356],
        [684, 350],
        [800, 120],
        [420, 120],
      ],
      [600, 356],
      [600, 120],
      '#ffe08a',
      0.4,
    ),
    /* 吊燈 */
    path('M600 -10L500 86', { stroke: '#0a0f13', width: 4 }),
    group(
      [
        glow(0, 34, 230, warm, 0.8),
        rect(-9, -8, 18, 14, { fill: '#2a2118' }),
        path('M-24 6H24L30 50H-30Z', { fill: '#fff0c4' }),
        path('M-24 6H24L30 50H-30ZM-10 6L-12 50M10 6L12 50', {
          stroke: '#2a2118',
          width: 5,
          join: 'round',
        }),
        rect(-33, 48, 66, 9, { fill: '#2a2118', radius: 2 }),
      ],
      { x: 498, y: 90, rotate: 22 },
    ),
    /* 繩圈 */
    group(
      [
        circle(0, 0, 60, { stroke: '#8f7448', width: 16 }),
        circle(0, -14, 56, { stroke: '#b89a64', width: 14 }),
        circle(0, -28, 52, { stroke: '#8f7448', width: 12 }),
      ],
      { x: 300, y: 540, stretch: 0.34 },
    ),
    ...dust(r, 48, [260, 60, 940, 480], '#ffe6b8'),
    ...vignette(),
  ];
}

/** 地下二樓的停車場 */
export function garage(): Shape[] {
  const r = createRandom('opening-garage');
  const p = persp(600, 214);
  const [cool, red] = ['#e6f1ff', '#ff3b30'];
  const out = room(p, [-260, 1460, -90, 520], 6, {
    wall: '#4b525e',
    floor: '#3b414b',
    ceiling: '#2a2f38',
    end: '#1a1e25',
  });
  /* 停車格的線、箭頭 */
  for (const x of [90, 1110])
    for (let z = 0.9; z < 6; z *= 1.32) {
      const far = x < 600 ? -260 : 1460;
      out.push(
        path(
          polygon([p(x, 520, z), p(far, 520, z), p(far, 520, z * 1.025), p(x, 520, z * 1.025)]),
          { fill: '#d8dde6', opacity: 0.7 },
        ),
      );
    }
  out.push(
    path(
      polygon([
        p(590, 520, 1.4),
        p(610, 520, 1.4),
        p(610, 520, 2.1),
        p(650, 520, 2.1),
        p(600, 520, 2.8),
        p(550, 520, 2.1),
        p(590, 520, 2.1),
      ]),
      { fill: '#e8c04a', opacity: 0.8 },
    ),
  );
  /* 一輛車：背面 */
  const car = (x: number, z: number, c: string, lit: boolean): Shape => {
    const [cx, cy] = p(x, 520, z);
    return group(
      [
        group([circle(0, 0, 150, { fill: '#000000', opacity: 0.5 })], { y: -2, stretch: 0.12 }),
        ...[-104, 74].map((t) => rect(t, -34, 30, 38, { fill: '#08090c', radius: 7 })),
        path(
          'M-128 -26C-134 -74 -122 -92 -100 -98L-82 -146C-78 -160 -66 -164 -50 -164H50C66 -164 78 -160 82 -146L100 -98C122 -92 134 -74 128 -26C126 -16 -126 -16 -128 -26Z',
          {
            fill: linear(
              0,
              -164,
              0,
              -16,
              [0, mix(c, '#ffffff', 0.35)],
              [0.42, c],
              [1, mix(c, '#000000', 0.6)],
            ),
          },
        ),
        path('M-84 -102L-68 -144C-66 -150 -60 -152 -52 -152H52C60 -152 66 -150 68 -144L84 -102Z', {
          fill: linear(0, -152, 0, -102, [0, '#0d1218'], [1, '#3a4656']),
        }),
        path('M-40 -148L-66 -104H-30L-6 -148Z', { fill: '#ffffff', opacity: 0.12 }),
        ...[-1, 1].flatMap((s) => [
          ...(lit ? [glow(s * 98, -76, 120, red, 0.9)] : []),
          path(`M${s * 122} -88L${s * 76} -84V-66L${s * 124} -64Z`, {
            fill: lit ? '#ffb0a6' : '#6b1f1c',
            stroke: '#1a0808',
            width: 2,
          }),
        ]),
        rect(-32, -66, 64, 20, { fill: '#e6e8ea', radius: 2 }),
        path('M-22 -56H22', { stroke: '#1b1e24', width: 7, dash: [8, 4] }),
        rect(-126, -38, 252, 10, { fill: mix(c, '#000000', 0.55), radius: 4 }),
      ],
      { x: cx, y: cy, scale: 1.7 / z },
    );
  };
  out.push(
    car(-60, 3.1, '#5b6472', false),
    car(1230, 3.3, '#7a6a58', false),
    car(-90, 1.95, '#33495e', false),
    car(1290, 2.05, '#8a2f2c', false),
  );
  /* 燈與柱子，由遠到近 */
  [4.4, 3, 2.05, 1.4].forEach((z, i) => {
    const [x, y] = p(600, -84, z);
    const w = 300 / z;
    const fy = p(600, 520, z)[1];
    const on = i !== 1;
    out.push(rect(x - w / 2, y, w, 14 / z, { fill: on ? '#ffffff' : '#4a515e' }));
    if (on)
      out.push(
        glow(x, y + 8 / z, 420 / z, cool, 0.5),
        beam(
          [
            [x - w / 2, y + 12 / z],
            [x + w / 2, y + 12 / z],
            [x + w * 1.3, fy],
            [x - w * 1.3, fy],
          ],
          [0, y],
          [0, fy],
          cool,
          0.24,
        ),
        pool(x, fy, 380 / z, cool, 0.34, 0.18),
      );
    for (const s of [-1, 1]) {
      const [a, t] = p(600 + s * 470, -90, z);
      const b = p(0, 520, z)[1];
      const pw = 100 / z;
      out.push(
        rect(a - pw / 2, t, pw, b - t, {
          fill: linear(
            a - pw / 2,
            0,
            a + pw / 2,
            0,
            s < 0 ? [0, '#3a404b'] : [0, '#a3adbd'],
            [0.5, '#717b8b'],
            s < 0 ? [1, '#a3adbd'] : [1, '#3a404b'],
          ),
        }),
        ...[0, 1, 2, 3, 4].map((n) =>
          rect(a - pw / 2, b - (150 - n * 24) / z, pw, 24 / z, {
            fill: n % 2 ? '#1c1f25' : '#e8b93c',
          }),
        ),
        rect(a - pw * 0.34, t + 170 / z, pw * 0.68, 74 / z, { fill: '#2f6fb0' }),
        path(
          `M${num(a - pw * 0.16)} ${num(t + 186 / z)}V${num(t + 230 / z)}M${num(a - pw * 0.16)} ${num(t + 186 / z)}H${num(a + pw * 0.02)}Q${num(a + pw * 0.16)} ${num(t + 198 / z)} ${num(a + pw * 0.02)} ${num(t + 210 / z)}H${num(a - pw * 0.16)}`,
          { stroke: '#ffffff', width: 7 / z },
        ),
      );
    }
  });
  /* 還亮著煞車燈的那一輛 */
  const [cx, cy] = p(600, 520, 1.62);
  out.push(pool(cx, cy + 8, 340, red, 0.42, 0.22), car(600, 1.62, '#b98a2e', true));
  return [...out, ...dust(r, 30, [300, 40, 900, 440], '#eef5ff'), ...vignette()];
}
