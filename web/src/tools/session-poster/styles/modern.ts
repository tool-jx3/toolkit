/** 現代、極簡：包浩斯、貨運標籤、日系留白、剪紙有機形 */
import type { Shape } from '@/core/vector';
import {
  circle,
  line,
  mix,
  path,
  polygon,
  rect,
  smooth,
  star,
  text,
  vertical,
} from '@/core/vector/kit';
import {
  type Board,
  block,
  burst,
  circleClip,
  everything,
  fitted,
  full,
  hero,
  leaf,
  polar,
  ridge,
  rows,
  SANS,
  SERIF,
  splitTitle,
  tracked,
  vine,
  wear,
} from '../kit';
import type { PosterStyle } from './types';

function bauhaus(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, red, blue, gold] = b.c;
  const [cx, cy, R] = [w * 0.55, h * 0.56, w * 0.34];
  const half = (s: 1 | -1) =>
    `M${cx - R * 0.72} ${cy + R * 0.72}A${R} ${R} 0 0 ${s > 0 ? 1 : 0} ${cx + R * 0.72} ${cy - R * 0.72}Z`;
  const t = block(words.title, 70, 60, w * 0.66, h * 0.2, {
    weight: 900,
    fill: ink,
    family: SANS,
    align: 'top',
    tall: 1.15,
  });
  return [
    full(b, bg),
    circle(w * 0.86, h * 0.12, w * 0.095, { fill: gold }),
    path(half(1), { fill: red }),
    path(half(-1), { fill: blue }),
    rect(0, h * 0.68, w * 0.4, h * 0.2, { fill: gold }),
    path(burst(w * 0.2, h * 0.88, w * 0.2, 24, 180, 0.42), { fill: ink, opacity: 0.12 }),
    ...hero(
      b,
      {
        x: cx - R * 0.74,
        y: cy - R * 0.74,
        w: R * 1.48,
        h: R * 1.48,
        clip: circleClip(cx, cy, R * 0.74),
      },
      { x: cx, y: cy, size: R * 1.24, fill: bg, line: ink, outline: ink, outlineWidth: 2.4 },
    ),
    line(-20, h * 0.86, w + 20, h * 0.86 - (w + 40) * 0.98, { stroke: ink, width: 22 }),
    line(w * 0.58, h * 0.22, w * 0.58, h * 0.4, { stroke: ink, width: 9 }),
    line(w * 0.4, h * 0.6, w * 0.4, h, { stroke: ink, width: 9 }),
    ...t.shapes,
    rect(70, t.bottom + 14, 150, 10, { fill: ink }),
    fitted(words.english.toUpperCase(), 70, t.bottom + 62, 34, w * 0.36, {
      fill: ink,
      weight: 700,
      family: SANS,
    }),
    fitted(words.tagline, 70, t.bottom + 106, 26, w * 0.36, {
      fill: ink,
      weight: 500,
      family: SANS,
    }),
    line(w * 0.6, h * 0.79, w - 70, h * 0.79, { stroke: ink, width: 5 }),
    ...rows(words.info, w * 0.6, h * 0.79 + 44, 30, 46, w * 0.4 - 70, {
      fill: ink,
      weight: 700,
      family: SANS,
    }),
    fitted(words.credit, w - 70, h - 50, 22, w * 0.4, {
      fill: ink,
      weight: 500,
      anchor: 'end',
      family: SANS,
    }),
    ...wear(b, bg, 0.7),
  ];
}

function cargo(b: Board): Shape[] {
  const { w, h, words } = b;
  const [bg, ink, red] = b.c;
  const m = 56;
  const [x0, x1] = [m + 54, w - m];
  const W = x1 - x0;
  const cell = (y: number, hh: number): Shape => rect(x0, y, W, hh, { stroke: ink, width: 7 });
  const y = [m, h * 0.3, h * 0.55, h * 0.66, h - m] as const;
  const r = b.r;
  let bars = '';
  for (let x = x0 + 24; x < x0 + W * 0.52; ) {
    const k = r.pick([4, 4, 7, 11]);
    bars += `M${x} ${y[3] + (y[4] - y[3]) * 0.52}h${k}v${(y[4] - y[3]) * 0.36}h${-k}z`;
    x += k + r.pick([4, 6, 9]);
  }
  const code = String(10000 + ((b.seed * 7919) % 89999));
  const info = words.info.slice(0, 5);
  const cy = (y[0] + y[1]) / 2;
  const s = y[1] - y[0];
  return [
    full(b, bg),
    ...['top', 'side']
      .map(
        (): Shape =>
          fitted(
            [words.english.toUpperCase(), words.tagline].filter(Boolean).join('　●　'),
            m + 14,
            h / 2,
            21,
            h - 180,
            {
              fill: ink,
              rotate: -90,
              anchor: 'middle',
              weight: 500,
              family: SANS,
            },
          ),
      )
      .slice(0, 1),
    cell(y[0], y[4] - y[0]),
    ...y.slice(1, 4).map((v) => line(x0, v, x1, v, { stroke: ink, width: 7 })),
    /* 上：警告圖示與主圖 */
    line(x1 - s, y[0], x1 - s, y[1], { stroke: ink, width: 7 }),
    ...hero(
      b,
      { x: x1 - s + 4, y: y[0] + 4, w: s - 8, h: s - 8 },
      { x: x1 - s / 2, y: cy, size: s * 0.76, fill: ink, line: bg },
    ),
    text('↑↑', x0 + 26, y[0] + 78, 120, { fill: ink, weight: 900, family: SANS }),
    fitted(words.credit, x0 + 28, y[1] - 40, 30, W - s - 60, {
      fill: ink,
      weight: 700,
      family: SANS,
    }),
    text(`NO. ${code}`, x0 + 28, y[1] - 86, 30, { fill: red, weight: 700, family: SANS }),
    /* 中：標題 */
    ...block(words.title, x0 + 26, y[1] + 12, W - 52, y[2] - y[1] - 24, {
      weight: 900,
      fill: red,
      family: SANS,
      tall: 1.5,
      leading: 1.04,
    }).shapes,
    fitted(words.english.toUpperCase(), x0 + 26, (y[2] + y[3]) / 2, 74, W - 52, {
      fill: ink,
      weight: 400,
      family: '"Bebas Neue"',
    }),
    /* 下：條碼與資訊 */
    line(x0 + W * 0.56, y[3], x0 + W * 0.56, y[4], { stroke: ink, width: 7 }),
    ...block(words.tagline, x0 + 24, y[3] + 16, W * 0.56 - 48, (y[4] - y[3]) * 0.44, {
      weight: 700,
      fill: red,
      family: SANS,
      max: 44,
      lines: 3,
      leading: 1.3,
    }).shapes,
    path(bars, { fill: ink }),
    ...info.flatMap((t, i): Shape[] => {
      const k = (y[4] - y[3]) / info.length;
      const at = y[3] + k * i;
      return [
        ...(i ? [line(x0 + W * 0.56, at, x1, at, { stroke: ink, width: 4 })] : []),
        fitted(t, x0 + W * 0.56 + 22, at + k / 2, 34, W * 0.44 - 44, {
          fill: ink,
          weight: 700,
          family: SANS,
        }),
      ];
    }),
    ...wear(b, bg, 1.2),
  ];
}

function calm(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, sand, stone, clay] = b.c;
  const lines = splitTitle(words.title, words.title.length > 9 ? 2 : 1);
  const cx = w * (lines.length > 1 ? 0.54 : 0.62);
  const layer = (y: number, amp: number, c: string) =>
    path(ridge(r, w, h * y, amp, 4, h), { fill: c });
  return [
    full(b, bg),
    circle(w * 0.4, h * 0.3, w * 0.25, { fill: sand }),
    circle(w * 0.4, h * 0.3, w * 0.25, { fill: clay, opacity: 0.35 }),
    layer(0.5, 60, mix(bg, stone, 0.25)),
    layer(0.58, 80, mix(bg, stone, 0.5)),
    ...hero(
      b,
      { x: w * 0.34, y: h * 0.17, w: w * 0.44, h: h * 0.42 },
      { x: cx, y: h * 0.42, size: w * 0.42, fill: ink, line: bg },
    ),
    layer(0.66, 60, stone),
    layer(0.75, 40, mix(stone, ink, 0.45)),
    path(`M0 ${h * 0.83}Q${w * 0.3} ${h * 0.79} ${w * 0.6} ${h * 0.83}T${w} ${h * 0.82}V${h}H0Z`, {
      fill: bg,
    }),
    ...lines.flatMap((l, col, all) => {
      const most = Math.max(...all.map((t) => t.length));
      const s = Math.min(all.length > 1 ? 74 : 104, (h * 0.58) / most / 1.14);
      return vertical(l, w - 112 - col * s * 1.4, 112 + s / 2 + col * s, s, {
        pitch: s * 1.14,
        fill: ink,
        weight: 700,
        family: SERIF,
      });
    }),
    ...tracked(words.english.toUpperCase(), 76, h * 0.88, 26, 10, {
      fill: ink,
      family: SERIF,
      weight: 500,
      fit: w * 0.5,
    }),
    fitted(words.tagline, 76, h * 0.88 + 50, 30, w * 0.5, {
      fill: ink,
      family: SERIF,
      weight: 500,
    }),
    fitted(words.credit, 76, h * 0.88 + 96, 22, w * 0.5, {
      fill: mix(ink, bg, 0.3),
      family: SERIF,
    }),
    ...rows(words.info, w - 76, h * 0.88 - 10, 24, 38, w * 0.36, {
      fill: ink,
      anchor: 'end',
      family: SERIF,
      weight: 500,
    }),
    rect(30, 30, w - 60, h - 60, { stroke: ink, width: 2, opacity: 0.5 }),
    ...wear(b, ink, 0.5),
  ];
}

function organic(b: Board): Shape[] {
  const { w, h, words, r } = b;
  const [bg, ink, red, blue, green] = b.c;
  const blob = (x: number, y: number, s: number, c: string): Shape =>
    path(
      smooth(
        Array.from({ length: 7 }, (_, i) => polar(x, y, s * r.range(0.6, 1.08), (360 * i) / 7)),
        true,
      ),
      { fill: c },
    );
  const [vineStem, vineLeaf] = vine(
    Array.from(
      { length: 7 },
      (_, i) => [w * 0.17 + Math.sin(i * 0.7) * 34, h * (0.66 - i * 0.065)] as const,
    ),
    120,
    1,
    0.24,
  );
  const gold = mix(red, '#ffc93a', 0.72);
  return [
    full(b, bg),
    blob(w * 0.72, h * 0.3, 190, red),
    blob(w * 0.86, h * 0.55, 150, gold),
    blob(w * 0.12, h * 0.8, 140, mix(blue, '#a68ad0', 0.6)),
    blob(w * 0.8, h * 0.8, 120, blue),
    path(vineStem, { stroke: green, width: 9, cap: 'round' }),
    path(vineLeaf, { fill: green }),
    ...[0, 1, 2, 3, 4].map((i) =>
      path(leaf(w * 0.9, h * 0.94, 190, -150 + i * 30, 0.2), { fill: gold }),
    ),
    path(
      star(w * 0.42, h * 0.27, 40, 8, 0.4).length
        ? polygon(star(w * 0.42, h * 0.27, 40, 8, 0.4))
        : '',
      { fill: ink },
    ),
    ...hero(
      b,
      {
        x: w * 0.22,
        y: h * 0.31,
        w: w * 0.56,
        h: w * 0.56,
        clip: circleClip(w * 0.5, h * 0.31 + w * 0.28, w * 0.28),
      },
      { x: w * 0.52, y: h * 0.5, size: w * 0.5, fill: ink, line: bg },
    ),
    ...block(words.title, w / 2, 50, w - 130, h * 0.17, {
      anchor: 'middle',
      weight: 900,
      fill: ink,
      family: SANS,
    }).shapes,
    ...block(words.tagline, w / 2, h * 0.725, w * 0.62, h * 0.06, {
      anchor: 'middle',
      weight: 700,
      fill: ink,
      family: SANS,
      max: 36,
    }).shapes,
    ...rows(everything(words), w / 2, h * 0.795, 28, 42, w * 0.5, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SANS,
    }),
    ...tracked(words.english.toUpperCase(), w / 2, h - 46, 24, 9, {
      anchor: 'middle',
      fill: ink,
      weight: 700,
      family: SANS,
      fit: w * 0.8,
    }),
    ...wear(b, bg, 0.6),
  ];
}

export const MODERN: readonly PosterStyle[] = [
  {
    id: 'bauhaus',
    name: '包浩斯',
    group: 'modern',
    note: '幾何色塊、粗黑線。適合學院、組織、都市事件',
    palettes: [
      ['#efe6d6', '#17161a', '#d5281f', '#1a4a80', '#f0ab17'],
      ['#1b1c22', '#f3ead8', '#e8562c', '#2f7d86', '#e9c46a'],
      ['#f2efe9', '#22242c', '#6b4ea0', '#22242c', '#e37ca2'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
      ['Noto Sans TC', 500],
    ],
    treat: 'duo',
    ink: [1, 0],
    polish: 'print',
    draw: bauhaus,
  },
  {
    id: 'cargo',
    name: '貨運標籤',
    group: 'modern',
    note: '格線、條碼、警示字。適合走私、收容物、末日物流',
    palettes: [
      ['#f8f4e8', '#14130f', '#e0432f', '#14130f', '#14130f'],
      ['#f2c230', '#17140c', '#17140c', '#17140c', '#17140c'],
      ['#1b1d1f', '#eceae2', '#ff7a2e', '#eceae2', '#eceae2'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
      ['Noto Sans TC', 500],
      ['Bebas Neue', 400],
    ],
    treat: 'halftone',
    ink: [1, 0],
    polish: 'print',
    draw: cargo,
  },
  {
    id: 'calm',
    name: '日系留白',
    group: 'modern',
    note: '沙色的遠山與圓日、直書標題。適合旅途、日常、靜的怪談',
    palettes: [
      ['#efe7da', '#3b3029', '#cbb69a', '#a08a70', '#b0744a'],
      ['#e8ecea', '#26353a', '#b9c8c5', '#7c9696', '#d08a6a'],
      ['#23262b', '#ece4d4', '#c2703f', '#4a5058', '#d8a25a'],
    ],
    fonts: [
      ['Noto Serif TC', 700],
      ['Noto Serif TC', 500],
      ['Noto Serif TC', 400],
    ],
    treat: 'duo',
    ink: [1, 0],
    polish: 'print',
    draw: calm,
  },
  {
    id: 'organic',
    name: '剪紙拼貼',
    group: 'modern',
    note: '彩色的剪紙與枝葉。適合童話、小鎮、輕鬆的短團',
    palettes: [
      ['#fbf4e4', '#1c1b22', '#d9402b', '#2453b8', '#2d7a4a'],
      ['#20233a', '#fdf3df', '#f0705a', '#5a8de0', '#5fb98a'],
      ['#f6e9ea', '#3a2438', '#d2557c', '#7a68b8', '#5a8f7a'],
    ],
    fonts: [
      ['Noto Sans TC', 900],
      ['Noto Sans TC', 700],
    ],
    treat: 'cut',
    ink: [1, 0, 3],
    polish: 'print',
    draw: organic,
  },
];
