/** 沒有放圖片時，畫在標題下面的插圖：照種類換背景，中間是這張卡的圖示。左上角 (0, 0)，寬 w、高 h */
import type { Shape } from '@/core/vector';
import { type EmblemId, emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  createRandom,
  line,
  linear,
  mix,
  type Pt,
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
} from '@/core/vector/kit';
import type { Kind } from './model';

interface Metal {
  top: string;
  mid: string;
  low: string;
  edge: string;
}
const GOLD: Metal = { top: '#fff0bd', mid: '#dba94a', low: '#8a5a1e', edge: '#3d2409' };
const STEEL: Metal = { top: '#ffffff', mid: '#b9c3cf', low: '#66717f', edge: '#1b2129' };

const glow = (x: number, y: number, r: number, color: string, a: number, flat = 1): Shape => ({
  type: 'group',
  x,
  y,
  stretch: flat,
  items: [
    circle(0, 0, r, {
      fill: radial(
        0,
        0,
        r,
        [0, alpha(color, a)],
        [0.45, alpha(color, a * 0.42)],
        [1, alpha(color, 0)],
      ),
    }),
  ],
});
/** 有厚度的圖示：影子、深色的邊、由上到下的金屬光 */
function relief(id: EmblemId, x: number, y: number, size: number, m: Metal, turn = 0): Shape {
  const k = size / 100;
  return {
    type: 'group',
    x,
    y,
    rotate: turn,
    items: [
      {
        ...emblem(id, 5 * k, 8 * k, size, { fill: '#000000', outline: '#000000', outlineWidth: 5 }),
        opacity: 0.34,
      },
      emblem(id, 0, 2.4 * k, size, { fill: m.low, outline: m.edge, outlineWidth: 6 }),
      emblem(id, 0, 0, size, {
        fill: linear(
          0,
          -48,
          0,
          48,
          [0, m.top],
          [0.45, m.mid],
          [0.55, mix(m.mid, m.low, 0.35)],
          [1, m.low],
        ),
        line: m.edge,
        lineWidth: 2.2,
      }),
    ],
  };
}
const spark = (x: number, y: number, r: number, color: string, a = 1): Shape =>
  path(polygon(star(x, y, r, 4, 0.16)), { fill: color, opacity: a });

/** 絨布與聚光 */
function weapon(id: EmblemId, color: string, w: number, h: number, seed: string): Shape[] {
  const r = createRandom(seed);
  const deep = mix(color, '#12060a', 0.62);
  const folds: Shape[] = [];
  for (let x = -20; x < w + 20; ) {
    const s = r.range(34, 66);
    folds.push(
      path(
        `M${x} 0H${x + s}C${x + s + 8} ${h * 0.4} ${x + s - 10} ${h * 0.7} ${x + s + 4} ${h}H${x - 4}C${x + 8} ${h * 0.6} ${x - 8} ${h * 0.3} ${x} 0Z`,
        {
          fill: linear(
            x,
            0,
            x + s,
            0,
            [0, deep],
            [0.4, mix(color, '#ffffff', 0.1)],
            [1, mix(color, '#12060a', 0.7)],
          ),
        },
      ),
    );
    x += s;
  }
  return [
    rect(0, 0, w, h, { fill: deep }),
    ...folds,
    glow(w / 2, h * 0.46, h * 0.95, '#ffe2b0', 0.5),
    glow(w / 2, h * 0.94, w * 0.34, '#000000', 0.6, 0.16),
    relief(id, w / 2, h * 0.49, h * 0.78, STEEL, id === 'sword' ? 38 : 0),
    spark(w / 2 + h * 0.3, h * 0.2, h * 0.09, '#ffffff'),
    spark(w / 2 - h * 0.36, h * 0.68, h * 0.05, '#ffffff', 0.8),
  ];
}
/** 木架子，兩邊擺著別的東西 */
function item(id: EmblemId, color: string, w: number, h: number, seed: string): Shape[] {
  const r = createRandom(seed);
  const shelf = h * 0.84;
  const out: Shape[] = [rect(0, 0, w, h, { fill: '#3a2618' })];
  for (let y = 0; y < shelf; y += h / 5)
    out.push(
      rect(0, y, w, h / 5, {
        fill: linear(
          0,
          y,
          0,
          y + h / 5,
          [0, r.pick(['#5a3c26', '#533722', '#614229'])],
          [1, '#3b2617'],
        ),
      }),
      line(0, y, w, y, { stroke: '#24160c', width: 2.4 }),
    );
  out.push(glow(w / 2, h * 0.42, h * 1.05, '#ffcf86', 0.62));
  const jar = (x: number, s: number, tone: string): Shape => ({
    type: 'group',
    x,
    y: shelf,
    scale: s,
    items: [
      path('M-20 0C-26 -8 -26 -44 -14 -54V-68H14V-54C26 -44 26 -8 20 0Z', {
        fill: linear(
          -24,
          0,
          24,
          0,
          [0, mix(tone, '#ffffff', 0.18)],
          [0.5, tone],
          [1, mix(tone, '#120a06', 0.5)],
        ),
        stroke: '#1d120a',
        width: 2,
      }),
      path('M-10 -68V-80H10V-68Z', { fill: '#a37a4c', stroke: '#1d120a', width: 2 }),
      path('M-15 -40V-14', { stroke: '#ffffff', width: 4, opacity: 0.35, cap: 'round' }),
    ],
  });
  const book = (x: number, tall: number, tone: string): Shape[] => [
    rect(x, shelf - tall, 20, tall, {
      fill: linear(
        x,
        0,
        x + 20,
        0,
        [0, mix(tone, '#ffffff', 0.12)],
        [1, mix(tone, '#120a06', 0.35)],
      ),
      stroke: '#1d120a',
      width: 2,
      radius: 2,
    }),
    line(x + 3, shelf - tall + 12, x + 17, shelf - tall + 12, { stroke: '#d9b872', width: 2.4 }),
    line(x + 3, shelf - 12, x + 17, shelf - 12, { stroke: '#d9b872', width: 2.4 }),
  ];
  const k = h / 214;
  out.push(
    ...book(18, 112 * k, '#4c5a44'),
    ...book(39, 98 * k, '#6b3a34'),
    ...book(60, 118 * k, '#3a4a60'),
    jar(118, 1.06 * k, '#4f6a63'),
    jar(w - 116, 1.24 * k, '#6a5a86'),
    jar(w - 58, 0.9 * k, '#8a5a3a'),
    rect(0, 0, w, h, { fill: '#1a0f08', opacity: 0.24 }),
    glow(w / 2, h * 0.46, h * 0.72, '#ffdca0', 0.5),
    rect(0, shelf, w, h - shelf, {
      fill: linear(0, shelf, 0, h, [0, '#a4754a'], [0.2, '#7a5232'], [1, '#4b301c']),
    }),
    line(0, shelf, w, shelf, { stroke: '#d3a572', width: 2.4 }),
    glow(w / 2, shelf + 4, h * 0.44, '#000000', 0.65, 0.12),
    relief(id, w / 2, h * 0.45, h * 0.74, {
      ...GOLD,
      mid: mix('#dba94a', color, 0.4),
      low: mix('#7d4f1b', color, 0.5),
    }),
    spark(w / 2 + h * 0.3, h * 0.18, h * 0.08, '#fff6dc'),
  );
  return out;
}
/** 發光的魔法陣 */
function spell(id: EmblemId, color: string, w: number, h: number, seed: string): Shape[] {
  const r = createRandom(seed);
  const [x, y] = [w / 2, h / 2];
  const lit = mix(color, '#ffffff', 0.62);
  const R = h * 0.62;
  const ring = (k: number, width: number, dash?: number[]): Shape =>
    circle(x, y, R * k, { stroke: lit, width, dash, opacity: 0.85 });
  const tri = (turn: number): string =>
    polygon(
      Array.from({ length: 3 }, (_, i): Pt => {
        const a = turn + (i * Math.PI * 2) / 3;
        return [x + Math.cos(a) * R * 0.98, y + Math.sin(a) * R * 0.98];
      }),
    );
  return [
    rect(0, 0, w, h, {
      fill: radial(
        x,
        y,
        w * 0.56,
        [0, mix(color, '#ffffff', 0.12)],
        [0.4, mix(color, '#0a0618', 0.45)],
        [1, mix(color, '#05030e', 0.86)],
      ),
    }),
    ...Array.from({ length: 34 }, () => {
      const [a, k] = [r.range(0, Math.PI * 2), r.range(0.5, 1)];
      return spark(
        x + Math.cos(a) * w * 0.5 * k,
        y + Math.sin(a) * h * 0.62 * k,
        r.range(2, 8),
        lit,
        r.range(0.3, 0.95),
      );
    }),
    glow(x, y, R * 1.5, lit, 0.35),
    ring(1.32, 1.6, [3, 9]),
    ring(1.16, 2),
    ring(1, 3.4),
    ring(0.7, 1.8),
    path(tri(-Math.PI / 2) + tri(Math.PI / 2), { stroke: lit, width: 1.8, opacity: 0.6 }),
    path(
      Array.from({ length: 36 }, (_, i) => {
        const a = (i * Math.PI) / 18;
        const [p, q] = [R * 1.03, R * (i % 3 ? 1.08 : 1.14)];
        return `M${x + Math.cos(a) * p} ${y + Math.sin(a) * p}L${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`;
      }).join(''),
      { stroke: lit, width: 2, opacity: 0.8 },
    ),
    glow(x, y, R * 0.8, mix(color, '#0a0618', 0.5), 0.9),
    glow(x, y, R * 0.72, lit, 0.6),
    { ...emblem(id, x, y, h * 0.66, { fill: lit, outline: lit, outlineWidth: 9 }), opacity: 0.3 },
    emblem(id, x, y, h * 0.62, {
      fill: linear(0, -48, 0, 48, [0, '#ffffff'], [1, mix(color, '#ffffff', 0.66)]),
      line: mix(color, '#0a0618', 0.4),
      lineWidth: 2.4,
    }),
  ];
}
/** 月亮前面的影子 */
function monster(id: EmblemId, color: string, w: number, h: number, seed: string): Shape[] {
  const r = createRandom(seed);
  const [x, y] = [w / 2, h * 0.45];
  const night = mix(color, '#080c18', 0.72);
  const R = h * 0.43;
  const trees = (base: number, tall: number, tone: string, gap: number): Shape => {
    let d = '';
    for (let a = -20; a < w + 20; a += r.range(gap * 0.6, gap)) {
      /* 中間矮一點，不要擋住 */
      const s =
        tall * r.range(0.65, 1.1) * (0.42 + Math.min(1, Math.abs(a - w / 2) / (w * 0.34)) * 0.7);
      for (let i = 0; i < 4; i++) {
        const [t, b, half] = [
          base - s + i * s * 0.2,
          base - s + (i + 1.5) * s * 0.25,
          s * (0.09 + i * 0.055),
        ];
        d += `M${a} ${t}L${a + half} ${b}H${a - half}Z`;
      }
      d += `M${a - 2} ${base - s * 0.2}H${a + 2}V${base + 4}H${a - 2}Z`;
    }
    return path(d, { fill: tone });
  };
  return [
    rect(0, 0, w, h, { fill: linear(0, 0, 0, h, [0, night], [1, mix(color, '#aab8c0', 0.12)]) }),
    ...Array.from({ length: 40 }, () =>
      circle(r.range(0, w), r.range(0, h * 0.7), r.range(0.6, 1.8), {
        fill: '#ffffff',
        opacity: r.range(0.3, 0.9),
      }),
    ),
    glow(x, y, R * 2.1, '#fff2c4', 0.5),
    circle(x, y, R, {
      fill: radial(
        x - R * 0.3,
        y - R * 0.3,
        R * 1.5,
        [0, '#fffbe6'],
        [0.7, '#f0dca0'],
        [1, '#cfae6a'],
      ),
    }),
    ...[
      [-0.5, 0.1, 0.16],
      [0.42, -0.42, 0.13],
      [0.56, 0.34, 0.18],
      [-0.28, -0.56, 0.09],
    ].map(([a, b, s]) =>
      circle(x + a! * R, y + b! * R, s! * R, { fill: '#c9a865', opacity: 0.35 }),
    ),
    path(
      `M0 ${h * 0.34}C${w * 0.2} ${h * 0.28} ${w * 0.3} ${h * 0.4} ${w * 0.46} ${h * 0.33}C${w * 0.3} ${h * 0.46} ${w * 0.14} ${h * 0.4} 0 ${h * 0.44}Z`,
      { fill: night, opacity: 0.5 },
    ),
    trees(h * 0.96, h * 0.52, mix(night, color, 0.45), 26),
    glow(x, h * 0.92, w * 0.5, mix(color, '#ffffff', 0.55), 0.35, 0.2),
    emblem(id, x, h * 0.49, h * 0.74, {
      fill: '#10131c',
      outline: mix(color, '#fff2c4', 0.75),
      outlineWidth: 3.4,
      line: mix(color, '#fff2c4', 0.6),
      lineWidth: 1.8,
    }),
    trees(h + 6, h * 0.42, '#0a0d14', 34),
    path(
      `${smooth([
        [0, h * 0.95],
        [w * 0.25, h * 0.91],
        [w * 0.55, h * 0.95],
        [w * 0.8, h * 0.9],
        [w, h * 0.94],
      ])}V${h}H0Z`,
      { fill: '#0a0d14' },
    ),
  ];
}
/** 書桌上攤開的紙，用圖釘和紅線連著 */
function clue(id: EmblemId, color: string, w: number, h: number, seed: string): Shape[] {
  const r = createRandom(seed);
  const sheet = (
    x: number,
    y: number,
    a: number,
    b: number,
    turn: number,
    fill: string,
    art: Shape[],
  ): Shape => ({
    type: 'group',
    x,
    y,
    rotate: turn,
    items: [
      rect(-a / 2 + 4, -b / 2 + 6, a, b, { fill: '#000000', opacity: 0.34 }),
      rect(-a / 2, -b / 2, a, b, {
        fill: linear(
          -a / 2,
          -b / 2,
          a / 2,
          b / 2,
          [0, mix(fill, '#ffffff', 0.3)],
          [1, mix(fill, '#6b5a3a', 0.2)],
        ),
      }),
      ...art,
    ],
  });
  const lines = (a: number, y0: number, n: number): Shape =>
    path(
      Array.from(
        { length: n },
        (_, i) => `M${-a / 2} ${y0 + i * 11}H${a / 2 - (i % 3 === 2 ? a * 0.36 : r.range(0, 10))}`,
      ).join(''),
      { stroke: '#5b513f', width: 2, opacity: 0.6 },
    );
  const pin = (x: number, y: number): Shape[] => [
    circle(x + 2, y + 4, 7, { fill: '#000000', opacity: 0.35 }),
    circle(x, y, 7, { fill: radial(x - 2, y - 2, 9, [0, '#ff9a8a'], [1, '#a8231c']) }),
  ];
  const k = Math.min(h / 214, w / 430);
  const ink = mix(color, '#1a1c22', 0.6);
  const A: Pt = [w * 0.17, h * 0.2];
  const B: Pt = [w * 0.5, h * 0.13];
  const C: Pt = [w * 0.83, h * 0.22];
  return [
    rect(0, 0, w, h, { fill: '#6f5136' }),
    ...Array.from({ length: 7 }, (_, i) =>
      rect(0, (i * h) / 7, w, h / 7, {
        fill: r.pick(['#73553a', '#684b31', '#7a5b3e']),
        stroke: '#46301d',
        width: 1.6,
      }),
    ),
    glow(w * 0.5, h * 0.4, w * 0.5, '#ffe0a4', 0.55),
    sheet(w * 0.17, h * 0.56, 132 * k, 158 * k, -7, '#e2d7ba', [lines(100 * k, -42 * k, 9)]),
    sheet(w * 0.83, h * 0.56, 128 * k, 146 * k, 6, '#d9cdb0', [
      rect(-50 * k, -58 * k, 100 * k, 72 * k, {
        fill: linear(0, -58 * k, 0, 14 * k, [0, '#8b98a0'], [1, '#4a5560']),
      }),
      path(
        `M${-50 * k} ${14 * k}L${-14 * k} ${-26 * k}L${10 * k} ${-4 * k}L${26 * k} ${-20 * k}L${50 * k} ${14 * k}Z`,
        { fill: '#2f3840' },
      ),
      lines(92 * k, 34 * k, 3),
    ]),
    sheet(w * 0.5, h * 0.54, 190 * k, 186 * k, -1.5, '#f1e8cf', [
      circle(0, 2 * k, 74 * k, { stroke: ink, width: 1.8, dash: [5, 6], opacity: 0.5 }),
      emblem(id, 0, 2 * k, 118 * k, { fill: ink, line: '#f1e8cf', lineWidth: 2 }),
    ]),
    path(polygon([A, B, C], false), { stroke: '#c2342b', width: 3, join: 'round' }),
    ...[A, B, C].flatMap(([x, y]) => pin(x, y)),
  ];
}
/** 往外放射的光 */
function skill(id: EmblemId, color: string, w: number, h: number): Shape[] {
  const [x, y] = [w / 2, h * 0.52];
  const far = w * 0.62;
  let rays = '';
  for (let i = 0; i < 24; i++) {
    const [a, b] = [((i - 0.26) * Math.PI) / 12, ((i + 0.26) * Math.PI) / 12];
    rays += polygon([
      [x, y],
      [x + Math.cos(a) * far, y + Math.sin(a) * far],
      [x + Math.cos(b) * far, y + Math.sin(b) * far],
    ]);
  }
  const R = h * 0.42;
  return [
    rect(0, 0, w, h, {
      fill: radial(
        x,
        y,
        far,
        [0, mix(color, '#ffffff', 0.5)],
        [0.5, color],
        [1, mix(color, '#120a06', 0.6)],
      ),
    }),
    path(rays, {
      fill: radial(x, y, far, [0, alpha('#fff3c8', 0.9)], [1, alpha('#fff3c8', 0.05)]),
    }),
    glow(x, y, h * 0.8, '#fff6d8', 0.8),
    circle(x, y + 3, R, { fill: '#000000', opacity: 0.25 }),
    circle(x, y, R, {
      fill: radial(
        x,
        y - R * 0.4,
        R * 1.6,
        [0, mix(color, '#ffffff', 0.12)],
        [1, mix(color, '#120a06', 0.62)],
      ),
      stroke: '#e9c777',
      width: 5,
    }),
    circle(x, y, R - 9, { stroke: '#e9c777', width: 1.6, opacity: 0.8 }),
    relief(id, x, y, R * 1.24, GOLD),
  ];
}

export function plateShapes(
  kind: Kind,
  id: EmblemId,
  color: string,
  w: number,
  h: number,
): Shape[] {
  const seed = `${kind}-${id}`;
  const art =
    kind === 'skill'
      ? skill(id, color, w, h)
      : { weapon, item, spell, monster, clue }[kind](id, color, w, h, seed);
  return [
    {
      type: 'group',
      clip: `M0 0H${w}V${h}H0Z`,
      items: [
        ...art,
        /* 四邊暗一點 */
        rect(0, 0, w, h, {
          fill: radial(
            w / 2,
            h / 2,
            w * 0.62,
            [0, '#00000000'],
            [0.6, '#00000000'],
            [1, '#00000066'],
          ),
        }),
      ],
    },
  ];
}
