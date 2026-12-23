import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, PICTURE_SERIF, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet, squareSeal } from '@/core/vector/paper';
import type { Icon, SignDoc } from './model';

const mid = { anchor: 'middle' } as const;
const pen = (c: string, w: number) =>
  ({ stroke: c, width: w, cap: 'round', join: 'round' }) as const;

/** 圖示，中心在 (0, 0)，大約 200 × 200 */
export function iconShapes(
  d: Pick<SignDoc, 'icon' | 'emblem' | 'turn'>,
  c: string,
  hole: string,
): Shape[] {
  const p = (w: number) => pen(c, w);
  const draw: Record<Exclude<Icon, 'none'>, () => Shape[]> = {
    walk: () => [
      circle(8, -76, 18, { fill: c }),
      path(
        'M4 -46L-4 6M4 -40L-34 -14L-40 14M4 -40L34 -18L46 6M-4 6L24 42L26 88M-4 6L-14 48L-44 86',
        p(21),
      ),
    ],
    swim: () => [
      circle(46, -34, 19, { fill: c }),
      path('M-46 6L4 -18L24 14M4 -18L-20 -48L22 -62', p(20)),
      path('M-90 34q22 -20 45 0t45 0t45 0t45 0M-90 68q22 -20 45 0t45 0t45 0t45 0', p(13)),
    ],
    fire: () => [
      path(
        'M4 -92C10 -52 52 -40 52 16C52 60 26 86 0 86C-30 86 -54 62 -54 24C-54 -4 -36 -18 -30 -46C-16 -36 -10 -26 -10 -12C4 -34 6 -60 4 -92Z',
        { fill: c },
      ),
      path('M2 6C8 26 26 32 26 54C26 72 14 80 0 80C-16 80 -26 68 -26 54C-26 38 -10 30 2 6Z', {
        fill: hole,
      }),
    ],
    photo: () => [
      path('M-84 -42h40l14 -24h60l14 24h40v100h-168z', {
        fill: c,
        stroke: c,
        width: 12,
        join: 'round',
      }),
      circle(0, 10, 38, { fill: hole }),
      circle(0, 10, 23, { fill: c }),
      circle(62, -24, 7, { fill: hole }),
    ],
    talk: () => [
      path(
        'M-30 -84C-66 -84 -84 -54 -80 -20C-94 4 -90 8 -78 12C-78 40 -70 48 -44 46V84H10V-10C26 -52 4 -84 -30 -84Z',
        { fill: c },
      ),
      path('M34 -24q18 24 0 48M56 -44q34 44 0 88M78 -64q50 64 0 128', p(11)),
    ],
    hand: () => [
      path('M-40 6V-56M-14 -2V-80M12 -2V-76M38 6V-54', p(23)),
      path(
        'M-52 0H50V34C50 66 26 90 -4 90C-28 90 -42 78 -56 58L-88 8C-92 -4 -76 -14 -66 -4L-46 18Z',
        { fill: c },
      ),
    ],
    alert: () => [
      path('M-14 -86H14L8 28H-8Z', { fill: c, stroke: c, width: 8, join: 'round' }),
      circle(0, 66, 16, { fill: c }),
    ],
    shock: () => [path('M24 -94L-46 10H-6L-26 94L50 -20H8Z', { fill: c })],
    fall: () => [
      circle(-34, -62, 17, { fill: c }),
      path('M-24 -38L4 -4M-22 -34L26 -46M-22 -32L-60 -6M4 -4L42 0L58 30M4 -4L16 34L-8 58', p(19)),
      path('M-92 50H-46V92M-46 92', p(11)),
      path('M46 92H92', p(11)),
    ],
    rock: () => [
      path('M-96 88L-40 -84L-14 -84L8 -30L-6 10L24 44L20 88Z', { fill: c }),
      path(polygon(star(44, -34, 23, 6)), { fill: c }),
      path(polygon(star(72, 26, 18, 5)), { fill: c }),
      path(polygon(star(54, 72, 13, 5)), { fill: c }),
    ],
    bio: () => [
      ...[0, 120, 240].map(
        (r): Shape => ({
          type: 'group',
          rotate: r,
          items: [path('M-34 -84A44 44 0 1 0 34 -84A38 38 0 1 1 -34 -84Z', { fill: c })],
        }),
      ),
      circle(0, 0, 52, { stroke: c, width: 9 }),
      circle(0, 0, 15, { fill: hole, stroke: c, width: 5 }),
    ],
    tentacle: () => [
      path(
        'M-70 92C-60 20 -96 -10 -72 -54C-60 -76 -30 -66 -38 -46C-42 -34 -54 -38 -54 -46M-14 92C-6 30 -26 -20 0 -68C12 -92 42 -80 32 -58C26 -46 14 -52 16 -60M42 92C40 44 74 26 66 -14C60 -36 34 -26 42 -8',
        p(20),
      ),
      path('M-92 92H92', p(12)),
    ],
    exit: () => [
      path('M18 -92H86V92H18', p(12)),
      circle(-22, -62, 17, { fill: c }),
      path(
        'M-26 -36L-40 10M-26 -32L8 -14L34 -24M-26 -32L-62 -26L-76 2M-40 10L-6 34L-8 76M-40 10L-60 48L-92 52',
        p(18),
      ),
    ],
    arrow: () => [
      {
        type: 'group',
        rotate: d.turn,
        items: [
          path('M-86 -18H10V-58L88 0L10 58V18H-86Z', {
            fill: c,
            stroke: c,
            width: 6,
            join: 'round',
          }),
        ],
      },
    ],
    emblem: () => [emblem(d.emblem, 0, 0, 190, { fill: c })],
  };
  return d.icon === 'none' ? [] : draw[d.icon]();
}
/** 鏽斑、掉漆：往下流的痕跡 */
function rust(
  w: number,
  h: number,
  wear: number,
  seed: string,
  bolts: readonly (readonly [number, number])[],
): Shape[] {
  if (!wear) return [];
  const k = wear / 100;
  const r = createRandom(`rust-${seed}`);
  const out: Shape[] = [];
  const blob = (x: number, y: number, s: number, fill: string, opacity: number) =>
    path(
      smooth(
        Array.from({ length: 11 }, (_, i) => {
          const a = (i / 11) * Math.PI * 2;
          const q = s * r.range(0.55, 1.25);
          return [x + Math.cos(a) * q, y + Math.sin(a) * q] as const;
        }),
        true,
      ),
      { fill, opacity },
    );
  const run = (x: number, y: number, len: number, wide: number) =>
    path(
      `M${x - wide} ${y}Q${x - wide * 0.4} ${y + len * 0.6} ${x} ${y + len}Q${x + wide * 0.5} ${y + len * 0.5} ${x + wide} ${y}Z`,
      { fill: linear(0, y, 0, y + len, [0, '#6b3410d0'], [1, '#6b341000']) },
    );
  for (const [x, y] of bolts)
    out.push(
      run(x, y, h * k * r.range(0.2, 0.7), 5 + k * 9),
      blob(x, y, 8 + k * 16, '#7a3d14', 0.5 * k + 0.2),
    );
  const n = Math.round(k * 26);
  for (let i = 0; i < n; i++) {
    /* 多半在邊上 */
    const edge = r.next() < 0.7;
    const top = r.next() < 0.5;
    const x =
      edge && top
        ? r.range(0, w)
        : edge
          ? r.next() < 0.5
            ? r.range(0, 24)
            : w - r.range(0, 24)
          : r.range(0, w);
    const y = edge && top ? (r.next() < 0.5 ? r.range(0, 20) : h - r.range(0, 20)) : r.range(0, h);
    const s = r.range(6, 14 + k * 40) * (edge ? 1 : 0.55);
    out.push(
      blob(x, y, s * 1.25, '#8a4a1c', 0.55),
      blob(x, y, s, '#5a2b10', 0.75),
      blob(x + s * 0.2, y, s * 0.45, '#b0672c', 0.6),
    );
    if (r.next() < 0.5) out.push(run(x, y, r.range(30, 60 + k * 150), s * 0.4));
  }
  return out;
}
/** 彈孔 */
function bullet(x: number, y: number, s: number, seed: string): Shape[] {
  const r = createRandom(`hole-${seed}`);
  return [
    path(polygon(star(x, y, s * 1.9, 9, 0.62, r.range(0, 60))), { fill: '#c8cbce', opacity: 0.9 }),
    circle(x, y, s * 1.12, { fill: '#7d8286' }),
    circle(x, y, s * 0.86, {
      fill: radial(x - s * 0.2, y - s * 0.2, s, [0, '#0b0c0e'], [1, '#26282b']),
    }),
    path(
      Array.from({ length: 5 }, () => {
        const a = r.range(0, Math.PI * 2);
        return `M${x + Math.cos(a) * s * 1.6} ${y + Math.sin(a) * s * 1.6}L${x + Math.cos(a + 0.15) * s * r.range(2.3, 3.4)} ${y + Math.sin(a + 0.15) * s * r.range(2.3, 3.4)}`;
      }).join(''),
      { stroke: '#5c6165', width: 1.8, opacity: 0.7 },
    ),
  ];
}
const bolt = (x: number, y: number): Shape[] => [
  circle(x + 1, y + 2, 10, { fill: '#000000', opacity: 0.3 }),
  circle(x, y, 9.5, { fill: radial(x - 3, y - 3, 13, [0, '#e4e6e8'], [1, '#777c81']) }),
  line(x - 5, y - 3, x + 5, y + 3, { stroke: '#4a4e52', width: 2.4 }),
];
const post = (x: number, top: number, h: number, w = 34): Shape =>
  rect(x - w / 2, top, w, h, {
    fill: linear(x - w / 2, 0, x + w / 2, 0, [0, '#878d92'], [0.35, '#d3d7da'], [1, '#6b7176']),
  });
/** 字排在框裡：自動縮放、置中 */
function block(
  t: string,
  cx: number,
  top: number,
  w: number,
  h: number,
  max: number,
  fill: string,
  o: { weight?: number; family?: string; left?: boolean; top?: boolean } = {},
): Shape[] {
  const rows = t.trim();
  if (!rows) return [];
  for (let size = max; ; size--) {
    const lines = wrapEstimated(rows, size, w);
    const lead = size * 1.45;
    if (lines.length * lead > h && size > 12) continue;
    const y = o.top ? top : top + (h - lines.length * lead) / 2;
    return lines.map((l, i) =>
      text(l, o.left ? cx - w / 2 : cx, y + (i + 0.5) * lead, size, {
        ...(o.left ? {} : mid),
        fill,
        weight: o.weight,
        family: o.family,
      }),
    );
  }
}
interface Plate {
  w: number;
  h: number;
  /** 牌子的外形 */
  outline: string;
  items: Shape[];
  bolts: readonly (readonly [number, number])[];
  /** 牌子後面、下面的東西 */
  behind: Shape[];
  metal: boolean;
}
const roundRect = (w: number, h: number, r: number): string =>
  `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
function ban(d: SignDoc): Plate {
  const [w, h] = [760, 960];
  const c = d.color;
  const has = d.icon !== 'none';
  const R = 205;
  const [cx, cy] = [w / 2, 270];
  const k = R * Math.SQRT1_2 * 0.92;
  return {
    w,
    h,
    metal: true,
    outline: roundRect(w, h, 34),
    bolts: [
      [w / 2, 26],
      [w / 2, h - 26],
    ],
    behind: [post(w / 2, -40, h + 260)],
    items: [
      rect(0, 0, w, h, { fill: '#f4f3ee' }),
      rect(16, 16, w - 32, h - 32, { stroke: c, width: 9, radius: 24 }),
      ...(has
        ? [
            {
              type: 'group',
              x: cx,
              y: cy,
              scale: 1.12,
              items: iconShapes(d, '#1b1b1f', '#f4f3ee'),
            } as Shape,
            circle(cx, cy, R, { stroke: c, width: 42 }),
            line(cx - k, cy - k, cx + k, cy + k, { stroke: c, width: 40 }),
          ]
        : []),
      rect(16, has ? 508 : 120, w - 32, 164, { fill: c }),
      text(d.title.trim(), cx, (has ? 508 : 120) + 84, fitSize(d.title.trim(), 118, w - 90), {
        ...mid,
        weight: 700,
        fill: '#ffffff',
      }),
      ...block(d.body, cx, has ? 690 : 310, w - 110, has ? 180 : 520, 46, '#1b1b1f', {
        weight: 700,
      }),
      ...(d.foot.trim()
        ? [
            text(d.foot.trim(), cx, h - 56, fitSize(d.foot.trim(), 25, w - 120), {
              ...mid,
              fill: '#1b1b1f',
            }),
          ]
        : []),
    ],
  };
}
function warn(d: SignDoc): Plate {
  const [w, h] = [860, 1000];
  const dark = '#1b1b1f';
  const tri =
    'M430 34Q458 34 474 62L826 672Q846 716 800 722H60Q14 716 34 672L386 62Q402 34 430 34Z';
  const has = d.body.trim() || d.foot.trim();
  return {
    w,
    h: has ? h : 740,
    metal: true,
    outline: has ? `${tri}M90 752H770V${h}H90Z` : tri,
    bolts: has
      ? [
          [430, 82],
          [130, 784],
          [730, 784],
        ]
      : [[430, 82]],
    behind: [post(430, 40, h + 200)],
    items: [
      rect(0, 0, w, h, { fill: d.color }),
      {
        type: 'group',
        x: 430,
        y: 416,
        scale: 0.905,
        items: [
          {
            type: 'group',
            x: -430,
            y: -416,
            items: [path(tri, { stroke: dark, width: 24, join: 'round' })],
          },
        ],
      },
      ...(d.icon !== 'none'
        ? [
            {
              type: 'group',
              x: 430,
              y: 372,
              scale: 1.22,
              items: iconShapes(d, dark, d.color),
            } as Shape,
          ]
        : []),
      text(d.title.trim(), 430, 584, fitSize(d.title.trim(), 88, 500), {
        ...mid,
        weight: 700,
        fill: dark,
      }),
      ...(has
        ? [
            rect(90, 752, 680, h - 752, { fill: '#f4f3ee' }),
            rect(102, 764, 656, h - 776, { stroke: dark, width: 6 }),
            ...block(d.body, 430, 772, 600, d.foot.trim() ? 160 : 216, 48, dark, { weight: 700 }),
            ...(d.foot.trim()
              ? [
                  text(d.foot.trim(), 430, h - 42, fitSize(d.foot.trim(), 24, 560), {
                    ...mid,
                    fill: dark,
                  }),
                ]
              : []),
          ]
        : []),
    ],
  };
}
function guide(d: SignDoc): Plate {
  const [w, h] = [1240, 560];
  const has = d.icon !== 'none';
  const lx = has ? 460 : 70;
  const tw = w - lx - 60;
  const ink = lightness(d.color) > 0.62 ? '#17181b' : '#ffffff';
  return {
    w,
    h,
    metal: true,
    outline: roundRect(w, h, 28),
    bolts: [
      [34, 34],
      [w - 34, 34],
      [34, h - 34],
      [w - 34, h - 34],
    ],
    behind: [],
    items: [
      rect(0, 0, w, h, { fill: d.color }),
      rect(16, 16, w - 32, h - 32, { stroke: ink, width: 6, radius: 18 }),
      ...(has
        ? [
            rect(64, 92, 340, h - 184, { fill: ink, radius: 20 }),
            {
              type: 'group',
              x: 234,
              y: h / 2,
              scale: 1.45,
              items: iconShapes(d, d.color, ink),
            } as Shape,
          ]
        : []),
      text(d.title.trim(), lx, 156, fitSize(d.title.trim(), 132, tw), { weight: 700, fill: ink }),
      ...block(d.body, lx + tw / 2, 240, tw, d.foot.trim() ? 180 : 250, 56, ink, {
        left: true,
        weight: 700,
      }),
      ...(d.foot.trim()
        ? [
            line(lx, h - 118, w - 60, h - 118, { stroke: ink, width: 3 }),
            text(d.foot.trim(), lx, h - 78, fitSize(d.foot.trim(), 30, tw), { fill: ink }),
          ]
        : []),
    ],
  };
}
function wood(d: SignDoc): Plate {
  const r = createRandom(`wood-${d.seed}`);
  const [w, h] = [1080, 640];
  const c = d.color;
  /* 接縫避開字：大字一片、內容一片、小字一片 */
  const seams = d.body.trim() ? (d.foot.trim() ? [0, 272, 524, h] : [0, 272, h]) : [0, h / 2, h];
  const jag = (y0: number, ph: number): string => {
    let left = '';
    let right = '';
    for (let i = 0; i <= 5; i++) {
      left = `L${r.range(4, 26)} ${y0 + ph - (i / 5) * ph}${left}`;
      right += `L${w - r.range(4, 26)} ${y0 + (i / 5) * ph}`;
    }
    return `M${20} ${y0}${right}${left
      .split('L')
      .reverse()
      .filter(Boolean)
      .map((v) => `L${v}`)
      .join('')}Z`;
  };
  const shapes = seams.slice(1).map((y, i) => jag(seams[i]!, y - seams[i]!));
  const carve = mix(c, '#1a0d04', 0.78);
  const write = (s: Shape[]): Shape[] => [
    {
      type: 'group',
      x: 2,
      y: 3,
      opacity: 0.5,
      items: s.map((t) => (t.type === 'text' ? { ...t, fill: mix(c, '#ffffff', 0.45) } : t)),
    },
    ...s,
  ];
  const body = d.body.trim();
  const has = d.icon !== 'none';
  return {
    w,
    h,
    metal: false,
    outline: shapes.join(''),
    bolts: [
      [210, 26],
      [870, 26],
      [210, h - 28],
      [870, h - 28],
    ],
    behind: [210, 870].map((x) =>
      rect(x - 32, -60, 64, h + 330, {
        fill: linear(
          x - 32,
          0,
          x + 32,
          0,
          [0, mix(c, '#000000', 0.5)],
          [0.4, mix(c, '#000000', 0.18)],
          [1, mix(c, '#000000', 0.55)],
        ),
      }),
    ),
    items: [
      ...shapes.flatMap((s, i): Shape[] => {
        const base = mix(c, i % 2 ? '#ffffff' : '#000000', r.range(0.02, 0.12));
        const y0 = seams[i]!;
        const ph = seams[i + 1]! - y0;
        return [
          path(s, { fill: base }),
          ...Array.from({ length: 9 }, (_, k) => {
            const y = y0 + ((k + 0.5) / 9) * ph;
            return path(
              `M0 ${y}C${w * 0.3} ${y + r.signed() * 12} ${w * 0.6} ${y + r.signed() * 12} ${w} ${y + r.signed() * 5}`,
              { stroke: mix(c, '#1a0d04', 0.5), width: r.range(0.8, 3), opacity: 0.4 },
            );
          }),
          line(0, y0 + ph - 3, w, y0 + ph - 3, { stroke: '#120802', width: 7, opacity: 0.8 }),
          line(0, y0 + 3, w, y0 + 3, { stroke: '#ffffff', width: 3, opacity: 0.16 }),
        ];
      }),
      ...Array.from({ length: Math.round(d.wear / 8) }, (): Shape => {
        const [x, y] = [r.range(30, w - 30), r.range(20, h - 20)];
        return path(
          `M${x} ${y}q${r.range(20, 70)} ${r.signed() * 8} ${r.range(60, 160)} ${r.signed() * 6}`,
          { stroke: '#180b03', width: r.range(1.5, 5), cap: 'round', opacity: 0.7 },
        );
      }),
      ...write([
        ...(has
          ? [
              {
                type: 'group',
                x: 190,
                y: h / 2,
                scale: 1.2,
                items: iconShapes(d, carve, c),
              } as Shape,
            ]
          : []),
        text(
          d.title.trim(),
          has ? w / 2 + 130 : w / 2,
          body ? 178 : h / 2,
          fitSize(d.title.trim(), body ? 158 : 210, w - (has ? 460 : 160)),
          { ...mid, weight: 700, fill: carve, family: PICTURE_SERIF },
        ),
        ...block(
          d.body,
          has ? w / 2 + 130 : w / 2,
          300,
          w - (has ? 460 : 190),
          d.foot.trim() ? 220 : 280,
          62,
          carve,
          { weight: 700, family: PICTURE_SERIF },
        ),
        ...(d.foot.trim()
          ? [
              text(d.foot.trim(), w / 2, h - 62, fitSize(d.foot.trim(), 34, w - 300), {
                ...mid,
                fill: carve,
                family: PICTURE_SERIF,
              }),
            ]
          : []),
      ]),
    ],
  };
}
const ARROW: Record<string, number> = {
  '→': 0,
  '↓': 90,
  '←': 180,
  '↑': -90,
  '↗': -45,
  '↘': 45,
  '↖': -135,
  '↙': 135,
};
function road(d: SignDoc): Plate {
  const rows = d.body
    .split('\n')
    .filter((l) => l.trim())
    .slice(0, 6)
    .map((l) => l.split(/[｜|]/).map((v) => v.trim()));
  const list = rows.length ? rows : [[d.title.trim()]];
  const rh = 150;
  const w = 1080;
  const h = list.length * rh + 40 + (d.foot.trim() ? 60 : 0);
  const ink = lightness(d.color) > 0.62 ? '#17181b' : '#ffffff';
  return {
    w,
    h,
    metal: true,
    outline: roundRect(w, h, 30),
    bolts: [
      [270, 26],
      [810, 26],
      [270, h - 26],
      [810, h - 26],
    ],
    behind: [post(270, -40, h + 300), post(810, -40, h + 300)],
    items: [
      rect(0, 0, w, h, { fill: d.color }),
      rect(14, 14, w - 28, h - 28, { stroke: ink, width: 6, radius: 20 }),
      ...list.flatMap(([name = '', far = '', way = ''], i): Shape[] => {
        const y = 20 + (i + 0.5) * rh;
        const a = ARROW[way];
        const lx = a === undefined ? 70 : 200;
        const fw = far ? Math.min(330, estimateTextWidth(far, 60)) : 0;
        return [
          ...(i
            ? [line(40, y - rh / 2, w - 40, y - rh / 2, { stroke: ink, width: 3, opacity: 0.7 })]
            : []),
          ...(a === undefined
            ? []
            : [
                {
                  type: 'group',
                  x: 118,
                  y,
                  rotate: a,
                  scale: 0.5,
                  items: [path('M-86 -16H20V-56L90 0L20 56V16H-86Z', { fill: ink })],
                } as Shape,
              ]),
          text(name, lx, y + 2, fitSize(name, 88, w - lx - fw - 110), { weight: 700, fill: ink }),
          ...(far
            ? [
                text(far, w - 62, y + 2, fitSize(far, 60, 330), {
                  anchor: 'end',
                  weight: 700,
                  fill: ink,
                }),
              ]
            : []),
        ];
      }),
      ...(d.foot.trim()
        ? [
            text(d.foot.trim(), w / 2, h - 52, fitSize(d.foot.trim(), 34, w - 160), {
              ...mid,
              fill: ink,
            }),
          ]
        : []),
    ],
  };
}
function board(d: SignDoc): Plate {
  const [w, h] = [840, 1140];
  return {
    w,
    h,
    metal: false,
    outline: `M0 0H${w}V${h}H0Z`,
    bolts: [],
    behind: [],
    items: [
      ...paperSheet(w, h, { color: '#fbf8ee', wear: d.wear, seed: d.seed, folds: true }, [
        text(
          [...d.title.trim()].join('　'),
          w / 2,
          118,
          fitSize([...d.title.trim()].join('　'), 104, w - 140),
          { ...mid, weight: 700, fill: d.color, family: PICTURE_SERIF },
        ),
        line(70, 196, w - 70, 196, { stroke: d.color, width: 6 }),
        line(70, 206, w - 70, 206, { stroke: d.color, width: 2 }),
        ...(d.icon !== 'none'
          ? [
              {
                type: 'group',
                x: w / 2,
                y: h * 0.52,
                scale: 2.4,
                opacity: 0.09,
                items: iconShapes(d, d.color, '#fbf8ee'),
              } as Shape,
            ]
          : []),
        ...block(d.body, w / 2, 240, w - 160, h - 440, 42, '#1f1d1a', {
          left: true,
          top: true,
          family: PICTURE_SERIF,
        }),
        ...(d.foot.trim()
          ? [
              text(d.foot.trim(), w - 80, h - 118, fitSize(d.foot.trim(), 34, w - 300), {
                anchor: 'end',
                fill: '#1f1d1a',
                family: PICTURE_SERIF,
                weight: 700,
              }),
              ...squareSeal(
                d.foot
                  .trim()
                  .split(/[\s　]/)[0]!
                  .slice(0, 8),
                w - 160,
                h - 214,
                120,
                d.color,
                -3,
              ),
            ]
          : []),
      ]),
      /* 透明膠帶 */
      ...[
        [60, 14, -38],
        [w - 60, 14, 38],
        [60, h - 14, 38],
        [w - 60, h - 14, -38],
      ].map(
        ([x, y, r]): Shape => ({
          type: 'group',
          x: x!,
          y: y!,
          rotate: r!,
          items: [
            rect(-70, -20, 140, 40, { fill: '#e8dfb8', opacity: 0.55 }),
            line(-70, -20, 70, -20, { stroke: '#ffffff', width: 1.5, opacity: 0.5 }),
          ],
        }),
      ),
    ],
  };
}
export function signPicture(d: SignDoc): Picture {
  const p = { ban, warn, guide, wood, road, board }[d.style](d);
  const r = createRandom(`sign-${d.seed}`);
  const pad = 120;
  const below = p.behind.length ? 200 : 0;
  const width = p.w + pad * 2;
  const height = p.h + pad + below + (below ? 0 : pad);
  const spray = d.spray.trim();
  const ss = Math.min(p.h * 0.42, (p.w * 0.9) / Math.max(1, estimateTextWidth(spray, 1)));
  const [sx, sy] = [p.w / 2, p.h * 0.52];
  return {
    width,
    height,
    items: [
      {
        type: 'group',
        clip: `M0 0H${width}V${height}H0Z`,
        items: [
          {
            type: 'group',
            x: pad + p.w / 2,
            y: pad + p.h / 2,
            rotate: d.tilt,
            items: [
              {
                type: 'group',
                x: -p.w / 2,
                y: -p.h / 2,
                items: [
                  ...p.behind,
                  {
                    type: 'group',
                    x: 5,
                    y: 9,
                    items: [path(p.outline, { fill: '#000000', opacity: 0.3 })],
                  },
                  {
                    type: 'group',
                    clip: p.outline,
                    items: [
                      ...p.items,
                      ...(p.metal
                        ? [
                            ...rust(p.w, p.h, d.wear, `${d.style}${d.seed}`, p.bolts),
                            rect(0, 0, p.w, p.h, {
                              fill: linear(
                                0,
                                0,
                                p.w,
                                p.h,
                                [0, '#ffffff2e'],
                                [0.45, '#ffffff00'],
                                [1, '#00000030'],
                              ),
                            }),
                          ]
                        : []),
                      ...(spray
                        ? [
                            {
                              type: 'group',
                              x: sx,
                              y: sy,
                              rotate: -7,
                              items: [
                                text(spray, 0, 0, ss, {
                                  ...mid,
                                  fill: d.sprayColor,
                                  family: `"${HAND_FONT}", ${PICTURE_SERIF}`,
                                  stroke: d.sprayColor,
                                  width: ss * 0.09,
                                  opacity: 0.9,
                                }),
                                ...Array.from({ length: 9 }, (): Shape => {
                                  const x = (r.next() - 0.5) * estimateTextWidth(spray, ss) * 0.9;
                                  const len = r.range(0.12, 0.62) * ss;
                                  return path(
                                    `M${x - 3.5} ${ss * 0.2}H${x + 3.5}L${x + 2} ${ss * 0.3 + len}a4 5 0 0 1 -4 0Z`,
                                    { fill: d.sprayColor, opacity: 0.85 },
                                  );
                                }),
                                ...Array.from({ length: 40 }, () =>
                                  circle(
                                    (r.next() - 0.5) * p.w,
                                    (r.next() - 0.5) * ss * 1.7,
                                    r.range(1, 4),
                                    { fill: d.sprayColor, opacity: 0.6 },
                                  ),
                                ),
                              ],
                            } as Shape,
                          ]
                        : []),
                      ...Array.from({ length: d.holes }, (_, i) =>
                        bullet(
                          r.range(0.1, 0.9) * p.w,
                          r.range(0.12, 0.88) * p.h,
                          r.range(11, 18),
                          `${d.seed}-${i}`,
                        ),
                      ).flat(),
                    ],
                  },
                  ...p.bolts.flatMap(([x, y]) => bolt(x, y)),
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}
