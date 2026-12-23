import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, PICTURE_FONT, PICTURE_SERIF, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  type Pt,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
  text,
  vertical,
} from '@/core/vector/kit';
import { HAND_FONT, mistyPhoto } from '@/core/vector/paper';
import type { BookDoc } from './model';

/** 封面的大小（px；換成實際尺寸約 15 × 21 cm） */
export const W = 900;
export const H = 1260;
const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
const mid = { anchor: 'middle' } as const;
export type Cover = { source: CanvasImageSource; width: number; height: number } | null;
const inkOn = (c: string): string => (lightness(c) > 0.55 ? '#1d1a17' : '#ffffff');
/** 圖片填滿方框（多的裁掉） */
function fill(img: NonNullable<Cover>, x: number, y: number, w: number, h: number): Shape {
  const k = Math.max(w / img.width, h / img.height);
  const [cw, ch] = [w / k, h / k];
  return {
    type: 'image',
    source: img.source,
    x,
    y,
    w,
    h,
    crop: { x: (img.width - cw) / 2, y: (img.height - ch) / 2, w: cw, h: ch },
  };
}
/** 一行一行往下排，超過寬度會換行 */
function lines(
  t: string,
  x: number,
  y: number,
  w: number,
  size: number,
  o: { fill: string; family?: string; lead?: number; center?: boolean; weight?: number },
): Shape[] {
  const lead = o.lead ?? size * 1.65;
  return t
    .split('\n')
    .flatMap((p) => (p.trim() ? wrapEstimated(p, size, w) : ['']))
    .slice(0, Math.floor((H - y - 60) / lead))
    .flatMap((l, i) =>
      l
        ? [
            text(l, x, y + i * lead, size, {
              fill: o.fill,
              family: o.family,
              weight: o.weight,
              anchor: o.center ? 'middle' : 'start',
            }),
          ]
        : [],
    );
}
/** 皮革：深淺不一的斑與細紋 */
function leather(w: number, h: number, color: string, seed: string): Shape[] {
  const r = createRandom(`leather-${seed}`);
  const blots = Array.from({ length: Math.ceil((w * h) / 42000) }, (): Shape => {
    const [x, y, q] = [r.range(0, w), r.range(0, h), r.range(70, 210)];
    const c = r.next() < 0.5 ? '#000000' : mix(color, '#ffffff', 0.4);
    return circle(x, y, q, { fill: radial(x, y, q, [0, alpha(c, 0.13)], [1, alpha(c, 0)]) });
  });
  let d = '';
  for (let i = 0; i < (w * h) / 700; i++) {
    const [x, y] = [r.range(0, w), r.range(0, h)];
    d += `M${x.toFixed(0)} ${y.toFixed(0)}q${(r.signed() * 6).toFixed(1)} ${(r.signed() * 6).toFixed(1)} ${(r.signed() * 11).toFixed(1)} ${(r.signed() * 11).toFixed(1)}`;
  }
  return [
    rect(0, 0, w, h, { fill: color }),
    ...blots,
    path(d, { stroke: '#000000', width: 1.3, opacity: 0.2 }),
  ];
}
/** 燙金的角花 */
const corner = (x: number, y: number, sx: number, sy: number, gold: string): Shape[] => {
  const p = (a: number, b: number) => `${x + a * sx} ${y + b * sy}`;
  return [
    path(`M${p(0, 128)}Q${p(6, 62)} ${p(48, 48)}Q${p(62, 6)} ${p(128, 0)}`, {
      stroke: gold,
      width: 5,
      cap: 'round',
    }),
    path(`M${p(0, 92)}Q${p(42, 88)} ${p(34, 34)}Q${p(88, 42)} ${p(92, 0)}`, {
      stroke: gold,
      width: 3,
      cap: 'round',
    }),
    circle(x + 24 * sx, y + 24 * sy, 9, { fill: gold }),
    circle(x + 66 * sx, y + 66 * sy, 5, { fill: gold }),
  ];
};
const barcode = (x: number, y: number, seed: number): Shape[] => {
  const r = createRandom(`bar-${seed}`);
  let d = '';
  for (let i = 12; i < 188; ) {
    const w = r.pick([2, 2, 3, 4, 6]);
    d += `M${x + i} ${y + 12}h${w}v70h${-w}z`;
    i += w + r.pick([2, 3, 4, 5]);
  }
  const n = Array.from({ length: 12 }, () => r.int(0, 9)).join('');
  return [
    rect(x, y, 200, 112, { fill: '#ffffff' }),
    path(d, { fill: '#111111' }),
    text(`9 ${n.slice(0, 6)} ${n.slice(6)}`, x + 100, y + 97, 19, { ...mid, fill: '#111111' }),
  ];
};
const toc = (extra: string) => {
  const [issue = '', ...rest] = extra.split('\n').filter((l) => l.trim());
  return { issue, rows: rest.map((l) => l.split(/[|｜]/).map((v) => v.trim())) };
};

/* ---------- 封面 ---------- */
function front(d: BookDoc, img: Cover): Shape[] {
  const { color, accent } = d;
  const ink = inkOn(color);
  const title = d.title.trim();
  if (d.kind === 'tome') {
    const vert = [...title].length <= 9 && !/^[\x20-\x7e]+$/.test(title);
    const size = vert
      ? Math.min(118, 700 / Math.max(1, [...title].length))
      : fitSize(title, 92, W - 260);
    return [
      ...leather(W, H, color, `f${d.seed}`),
      rect(56, 56, W - 112, H - 112, { stroke: accent, width: 7 }),
      rect(74, 74, W - 148, H - 148, { stroke: accent, width: 2.5 }),
      ...(
        [
          [96, 96, 1, 1],
          [W - 96, 96, -1, 1],
          [96, H - 96, 1, -1],
          [W - 96, H - 96, -1, -1],
        ] as const
      ).flatMap(([x, y, a, b]) => corner(x, y, a, b, accent)),
      ...(vert
        ? [
            rect(
              W / 2 - size * 0.86,
              190,
              size * 1.72,
              size * 1.12 * [...title].length + size * 0.44,
              { stroke: accent, width: 3 },
            ),
            ...vertical(title, W / 2, 190 + size * 0.78, size, {
              fill: accent,
              weight: 700,
              family: PICTURE_SERIF,
            }),
          ]
        : [
            text(title, W / 2, 330, size, {
              ...mid,
              fill: accent,
              weight: 700,
              family: PICTURE_SERIF,
            }),
          ]),
      emblem(d.emblem, W / 2, vert ? 1010 : 690, vert ? 150 : 330, { fill: accent }),
      ...(d.sub.trim()
        ? vert
          ? vertical(d.sub.trim(), W - 190, 260, 38, { fill: accent, family: PICTURE_SERIF })
          : [
              text(d.sub, W / 2, 430, fitSize(d.sub, 40, W - 280), {
                ...mid,
                fill: accent,
                family: PICTURE_SERIF,
              }),
            ]
        : []),
      ...(d.author.trim()
        ? vert
          ? vertical(d.author.trim(), 190, 560, 38, { fill: accent, family: PICTURE_SERIF })
          : [
              text(d.author, W / 2, 1000, fitSize(d.author, 42, W - 280), {
                ...mid,
                fill: accent,
                family: PICTURE_SERIF,
              }),
            ]
        : []),
    ];
  }
  if (d.kind === 'novel') {
    const band = d.extra.trim();
    const bottom = band ? 1010 : H;
    const size = Math.min(132, 760 / Math.max(1, [...title].length));
    const latin = /^[\x20-\x7e]+$/.test(title);
    return [
      ...(img
        ? [fill(img, 0, 0, W, H)]
        : [
            ...mistyPhoto(0, 0, W, H, d.seed, color),
            emblem(d.emblem, 250, 260, 200, { fill: '#ffffff' }) as Shape,
          ].map((s, i, a) =>
            i === a.length - 1 ? ({ type: 'group', opacity: 0.2, items: [s] } as Shape) : s,
          )),
      rect(0, 0, W, H, {
        fill: linear(
          0,
          0,
          0,
          H,
          [0, alpha(color, 0.55)],
          [0.4, alpha(color, 0.12)],
          [1, alpha(color, 0.75)],
        ),
      }),
      ...(latin
        ? [
            text(title, W / 2, 330, fitSize(title, 110, W - 120), {
              ...mid,
              fill: '#ffffff',
              weight: 700,
              family: PICTURE_SERIF,
            }),
          ]
        : vertical(title, W - 150, 150, size, {
            fill: '#ffffff',
            weight: 700,
            family: PICTURE_SERIF,
          })),
      ...(latin
        ? [text(d.author, W / 2, 450, 44, { ...mid, fill: '#ffffff', family: PICTURE_SERIF })]
        : vertical(d.author.trim(), W - 280, 170, 46, { fill: '#ffffff', family: PICTURE_SERIF })),
      ...(d.sub.trim()
        ? [
            rect(60, 70, estimateTextWidth(d.sub, 27) + 36, 50, { fill: accent }),
            text(d.sub, 78, 96, 27, { fill: inkOn(accent), weight: 700 }),
          ]
        : []),
      ...(band
        ? [
            rect(0, bottom, W, H - bottom, { fill: accent }),
            rect(0, bottom, W, 10, { fill: '#000000', opacity: 0.14 }),
            ...band
              .split('\n')
              .slice(0, 3)
              .map((l, i, a) =>
                text(
                  l,
                  W / 2,
                  bottom + 118 + (i - (a.length - 1) / 2) * 62,
                  fitSize(l, a.length > 1 ? 44 : 50, W - 90),
                  { ...mid, fill: inkOn(accent), weight: 700, family: PICTURE_SERIF },
                ),
              ),
          ]
        : []),
      text(d.publisher, band ? W / 2 : 60, H - 34, 26, {
        anchor: band ? 'middle' : 'start',
        fill: band ? inkOn(accent) : '#ffffff',
      }),
    ];
  }
  if (d.kind === 'journal') {
    const { issue, rows } = toc(d.extra);
    return [
      rect(0, 0, W, H, { fill: color }),
      rect(0, 0, W, 430, { fill: accent }),
      text(title, 64, 156, fitSize(title, 92, W - 128), {
        fill: inkOn(accent),
        weight: 700,
        family: PICTURE_SERIF,
      }),
      text(d.sub, 66, 252, fitSize(d.sub, 40, W - 132), {
        fill: inkOn(accent),
        family: PICTURE_SERIF,
      }),
      line(66, 308, W - 66, 308, { stroke: inkOn(accent), width: 2, opacity: 0.6 }),
      text(issue, 66, 362, 34, { fill: inkOn(accent) }),
      text(d.publisher, W - 66, 362, 27, { anchor: 'end', fill: inkOn(accent) }),
      {
        type: 'group',
        opacity: 0.09,
        items: [emblem(d.emblem, W / 2, 830, 520, { fill: accent })],
      },
      text('目錄', 66, 512, 34, { fill: accent, weight: 700 }),
      ...rows.slice(0, 9).flatMap(([t = '', p = ''], i): Shape[] => {
        const y = 584 + i * 62;
        const size = fitSize(t, 32, W - 250);
        const x = 78 + estimateTextWidth(t, size);
        return [
          text(t, 66, y, size, { fill: ink, family: PICTURE_SERIF }),
          ...(p
            ? [
                line(x, y + 6, W - 140, y + 6, {
                  stroke: ink,
                  width: 2,
                  dash: [2, 9],
                  opacity: 0.45,
                }),
                text(p, W - 66, y, 30, { anchor: 'end', fill: ink }),
              ]
            : []),
        ];
      }),
      text(d.author, W / 2, H - 66, 32, { ...mid, fill: ink, family: PICTURE_SERIF }),
    ];
  }
  if (d.kind === 'kids') {
    const r = createRandom(`kids-${d.seed}`);
    const hill = (y: number, amp: number, c: string): Shape => {
      const pts = Array.from({ length: 6 }, (_, i): Pt => [(i * W) / 5, y + r.signed() * amp]);
      return path(`${smooth(pts)}L${W} ${H}L0 ${H}Z`, { fill: c });
    };
    const chars = [...title];
    const per = chars.length > 6 ? Math.ceil(chars.length / 2) : chars.length;
    const size = Math.min(142, (W - 100) / per);
    const colors = ['#ffffff', accent, mix(accent, '#ffffff', 0.55)];
    const badge = d.extra.split('\n')[0]!.trim();
    const hare = (x: number, y: number): Shape => ({
      type: 'group',
      x,
      y,
      items: [
        path('M-34 -96C-58 -200 -38 -250 -22 -246C0 -240 -4 -150 -8 -104Z', { fill: '#fffaf0' }),
        path('M34 -96C62 -196 48 -248 30 -246C8 -242 4 -150 6 -104Z', { fill: '#fffaf0' }),
        path(
          'M-26 -122C-38 -186 -30 -222 -23 -222C-13 -220 -13 -160 -14 -118ZM27 -122C40 -186 36 -220 29 -221C18 -220 14 -160 14 -118Z',
          { fill: '#f3b9b2' },
        ),
        path('M-62 82C-70 10 -44 -20 0 -20C44 -20 70 10 62 82Z', {
          fill: mix(accent, '#c4532e', 0.45),
        }),
        circle(0, -56, 60, { fill: '#fffaf0' }),
        circle(-22, -60, 7, { fill: '#33261f' }),
        circle(22, -60, 7, { fill: '#33261f' }),
        circle(-34, -40, 10, { fill: '#f3b9b2', opacity: 0.8 }),
        circle(34, -40, 10, { fill: '#f3b9b2', opacity: 0.8 }),
        path('M-7 -42L7 -42L0 -34ZM0 -34V-26M-9 -22Q0 -14 9 -22', {
          fill: '#33261f',
          stroke: '#33261f',
          width: 2.5,
          cap: 'round',
        }),
        circle(-26, 88, 20, { fill: '#fffaf0' }),
        circle(26, 88, 20, { fill: '#fffaf0' }),
      ],
    });
    return [
      ...(img
        ? [fill(img, 0, 0, W, H)]
        : [
            rect(0, 0, W, H, {
              fill: linear(0, 0, 0, H, [0, mix(color, '#0e2150', 0.42)], [0.7, color]),
            }),
            ...Array.from({ length: 34 }, () =>
              circle(r.range(0, W), r.range(0, 720), r.range(2, 6), {
                fill: '#fff6cf',
                opacity: 0.85,
              }),
            ),
            circle(640, 640, 186, { fill: '#fff1c2' }),
            {
              type: 'group',
              opacity: 0.16,
              items: [emblem(d.emblem, 640, 640, 250, { fill: '#5b3d1a' })],
            } as Shape,
            hill(850, 60, mix(color, '#1f6b48', 0.6)),
            hill(960, 40, mix(color, '#3f9a55', 0.75)),
            path(
              `M330 ${H}C400 1130 520 1080 470 1000C440 960 560 930 600 900C590 950 500 980 560 1040C620 1110 560 1180 620 ${H}Z`,
              { fill: '#f3e3b1' },
            ),
            hare(360, 1040),
          ]),
      ...chars.map((c, i): Shape => {
        const row = Math.floor(i / per);
        const n = row ? chars.length - per : per;
        const x = W / 2 + ((i % per) - (n - 1) / 2) * size * 1.02;
        return {
          type: 'group',
          x,
          y: 170 + row * size * 1.16 + r.signed() * 12,
          rotate: r.range(-8, 8),
          items: [
            text(c, 0, 0, size * 0.92, {
              ...mid,
              weight: 900,
              stroke: mix(color, '#0a1a3c', 0.7),
              width: size * 0.15,
              join: 'round',
              fill: colors[i % 3]!,
            }),
          ],
        };
      }),
      text(d.sub, W / 2, 62, 32, { ...mid, fill: '#ffffff', weight: 700 }),
      ...(badge
        ? [
            circle(W - 120, H - 150, 78, { fill: accent }),
            circle(W - 120, H - 150, 68, { stroke: '#ffffff', width: 4 }),
            text(badge, W - 120, H - 150, fitSize(badge, 34, 118), {
              ...mid,
              fill: inkOn(accent),
              weight: 700,
            }),
          ]
        : []),
      text(d.author, 50, H - 52, 32, {
        fill: '#ffffff',
        weight: 700,
        stroke: mix(color, '#0a1a3c', 0.7),
        width: 7,
        join: 'round',
      }),
    ];
  }
  if (d.kind === 'magazine') {
    const heads = d.extra
      .split('\n')
      .map((v) => v.trim())
      .filter(Boolean)
      .slice(0, 6);
    return [
      ...(img ? [fill(img, 0, 0, W, H)] : [...mistyPhoto(0, 0, W, H, d.seed, color), radialEye(d)]),
      rect(0, 0, W, H, {
        fill: linear(
          0,
          0,
          0,
          H,
          [0, alpha(color, 0.7)],
          [0.3, alpha(color, 0)],
          [0.6, alpha(color, 0.1)],
          [1, alpha(color, 0.82)],
        ),
      }),
      text(title, W / 2, 150, fitSize(title, 204, W - 70), { ...mid, fill: accent, weight: 900 }),
      text(d.sub, 48, 284, 34, { fill: '#ffffff', weight: 700 }),
      text(d.author, W - 48, 284, 36, { anchor: 'end', fill: '#ffffff', weight: 700 }),
      ...heads.flatMap((h, i): Shape[] => {
        const big = i === 0;
        const s = big ? fitSize(h, 66, W - 130) : fitSize(h, 38, 580);
        const y = big ? 800 : 846 + i * 72;
        return big
          ? [
              rect(48, y - 50, estimateTextWidth(h, s) + 34, 100, { fill: accent }),
              text(h, 64, y, s, { fill: inkOn(accent), weight: 900 }),
            ]
          : [
              rect(48, y - 17, 8, 34, { fill: accent }),
              text(h, 72, y, s, { fill: '#ffffff', weight: 700 }),
            ];
      }),
      ...barcode(W - 248, H - 170, d.seed),
      text(d.publisher, W - 248, H - 196, 25, { fill: '#ffffff' }),
    ];
  }
  const note = d.extra.trim();
  return [
    ...leather(W, H, color, `n${d.seed}`),
    {
      type: 'group',
      opacity: 0.5,
      items: [emblem(d.emblem, W / 2 - 30, 900, 190, { fill: mix(color, '#000000', 0.5) })],
    },
    ...[7, 4].map((g) =>
      rect(170 - g, 240 + g, 500 + g * 2, 300, { fill: '#000000', opacity: 0.12, radius: 6 }),
    ),
    rect(170, 236, 500, 300, { fill: '#f3ecd9', radius: 6 }),
    rect(186, 252, 468, 268, { stroke: accent, width: 4, radius: 3 }),
    line(214, 430, 626, 430, { stroke: '#8d8270', width: 2 }),
    line(214, 496, 626, 496, { stroke: '#8d8270', width: 2 }),
    text(title, 420, 340, fitSize(title, 82, 420), { ...mid, fill: '#23324f', family: HAND }),
    text(d.sub, 224, 408, 38, { fill: '#23324f', family: HAND }),
    text(d.author, 616, 472, 42, { anchor: 'end', fill: '#23324f', family: HAND }),
    ...(note
      ? [
          {
            type: 'group',
            x: 540,
            y: 830,
            rotate: 5,
            items: [
              rect(-160, -118, 330, 250, { fill: '#000000', opacity: 0.2 }),
              rect(-165, -125, 330, 250, { fill: '#f7e27c' }),
              rect(-165, -125, 330, 44, { fill: '#000000', opacity: 0.05 }),
              ...note
                .split('\n')
                .slice(0, 4)
                .map((l, i, a) =>
                  text(l, 0, 14 + (i - (a.length - 1) / 2) * 54, fitSize(l, 40, 296), {
                    ...mid,
                    fill: '#3a2a1a',
                    family: HAND,
                  }),
                ),
            ],
          } as Shape,
        ]
      : []),
    rect(W - 128, 0, 30, H, { fill: accent }),
    rect(W - 128, 0, 6, H, { fill: '#ffffff', opacity: 0.16 }),
    rect(W - 98, 0, 7, H, { fill: '#000000', opacity: 0.3 }),
  ];
}
const radialEye = (d: BookDoc): Shape => ({
  type: 'group',
  opacity: 0.32,
  items: [emblem(d.emblem, W / 2, 520, 330, { fill: '#ffffff' })],
});

/* ---------- 書脊與封底 ---------- */
function spine(d: BookDoc): Shape[] {
  const w = d.thick;
  const { color, accent } = d;
  const title = d.title.trim();
  const base = d.kind === 'journal' ? accent : color;
  const ink = d.kind === 'tome' ? accent : d.kind === 'magazine' ? accent : inkOn(base);
  const size = Math.min(w * 0.6, 640 / Math.max(1, [...title].length), 76);
  const latin = /^[\x20-\x7e]+$/.test(title);
  const small = Math.min(w * 0.36, 34);
  const name = (t: string, y: number, s: number, weight = 700): Shape[] =>
    /^[\x20-\x7e]+$/.test(t)
      ? [
          text(t, w / 2, y, fitSize(t, s, 460), {
            rotate: 90,
            fill: ink,
            weight,
            family: PICTURE_SERIF,
          }),
        ]
      : vertical(t, w / 2, y + s / 2, s, {
          fill: ink,
          weight,
          family: d.kind === 'notebook' ? HAND : PICTURE_SERIF,
        });
  const bands = d.kind === 'tome' ? [150, 330, 940, 1110] : [];
  return [
    ...(d.kind === 'tome' || d.kind === 'notebook'
      ? leather(w, H, base, `s${d.seed}`)
      : [rect(0, 0, w, H, { fill: base })]),
    ...(d.kind === 'notebook'
      ? []
      : [
          ...name(title, d.kind === 'tome' ? 380 : 210, latin ? w * 0.5 : size),
          ...(w >= 50 && d.kind !== 'tome'
            ? name(d.author.trim().slice(0, 14), 880, small, 400)
            : []),
          emblem(d.emblem, w / 2, d.kind === 'tome' ? 240 : 118, Math.min(w * 0.7, 110), {
            fill: ink,
          }),
        ]),
    ...(d.kind === 'tome'
      ? vertical(
          (d.sub.trim().split(/[\s　]/)[0] ?? '').slice(0, 5),
          w / 2,
          1000,
          Math.min(w * 0.26, 26),
          { fill: accent, family: PICTURE_SERIF },
        )
      : []),
    ...(d.kind === 'novel' && d.extra.trim()
      ? [
          rect(0, 1010, w, H - 1010, { fill: accent }),
          ...(w > 44
            ? [
                text(d.publisher.slice(0, 2), w / 2, 1130, Math.min(30, w * 0.36), {
                  ...mid,
                  fill: inkOn(accent),
                  weight: 700,
                }),
              ]
            : []),
        ]
      : []),
    ...bands.flatMap((y) => [
      rect(0, y - 16, w, 32, {
        fill: linear(
          0,
          y - 16,
          0,
          y + 16,
          [0, mix(color, '#000000', 0.25)],
          [0.35, mix(color, '#ffffff', 0.3)],
          [1, mix(color, '#000000', 0.55)],
        ),
      }),
      line(0, y - 24, w, y - 24, { stroke: accent, width: 3 }),
      line(0, y + 24, w, y + 24, { stroke: accent, width: 3 }),
    ]),
    /* 圓弧的明暗 */
    rect(0, 0, w, H, {
      fill: linear(
        0,
        0,
        w,
        0,
        [0, 'rgba(0,0,0,0.34)'],
        [0.3, 'rgba(255,255,255,0.13)'],
        [0.62, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,0.36)'],
      ),
    }),
  ];
}
function back(d: BookDoc, img: Cover): Shape[] {
  const { color, accent } = d;
  const ink = d.kind === 'tome' ? accent : inkOn(color);
  if (d.kind === 'tome')
    return [
      ...leather(W, H, color, `b${d.seed}`),
      rect(56, 56, W - 112, H - 112, { stroke: accent, width: 7 }),
      rect(74, 74, W - 148, H - 148, { stroke: accent, width: 2.5 }),
      emblem(d.emblem, W / 2, 520, 240, { fill: accent }),
      ...lines(d.blurb, W / 2, 760, W - 300, 40, {
        fill: accent,
        family: PICTURE_SERIF,
        center: true,
      }),
      text(d.publisher, W / 2, H - 140, fitSize(d.publisher, 32, W - 260), {
        ...mid,
        fill: accent,
        family: PICTURE_SERIF,
      }),
    ];
  if (d.kind === 'notebook')
    return [
      ...leather(W, H, color, `b${d.seed}`),
      ...lines(d.blurb, 120, 240, W - 260, 44, {
        fill: mix(inkOn(color), color, 0.2),
        family: HAND,
      }),
      rect(98, 0, 30, H, { fill: accent }),
      rect(91, 0, 7, H, { fill: '#000000', opacity: 0.3 }),
    ];
  return [
    rect(0, 0, W, H, {
      fill:
        d.kind === 'kids'
          ? linear(0, 0, 0, H, [0, mix(color, '#0e2150', 0.42)], [0.8, color])
          : color,
    }),
    ...(d.kind === 'magazine' && img
      ? [{ type: 'group', opacity: 0.25, items: [fill(img, 0, 0, W, H)] } as Shape]
      : []),
    ...lines(d.blurb, d.kind === 'kids' ? W / 2 : 90, 250, W - 180, d.kind === 'kids' ? 44 : 36, {
      fill: ink,
      family: d.kind === 'kids' ? PICTURE_FONT : PICTURE_SERIF,
      center: d.kind === 'kids',
      weight: d.kind === 'kids' ? 700 : 400,
      lead: d.kind === 'kids' ? 80 : 66,
    }),
    ...(d.kind === 'novel' && d.extra.trim() ? [rect(0, 1010, W, H - 1010, { fill: accent })] : []),
    text(d.publisher, 90, H - 90, 30, {
      fill: d.kind === 'novel' && d.extra.trim() ? inkOn(accent) : ink,
    }),
    ...(d.kind === 'journal' ? [] : barcode(W - 290, H - 190, d.seed)),
  ];
}

/* ---------- 舊化與組合 ---------- */
/** 磨損：邊角的刮痕與露出的底色 */
function worn(items: readonly Shape[], w: number, h: number, d: BookDoc, part: string): Shape[] {
  const k = d.wear / 100;
  const clip = `M0 0H${w}V${h}H0Z`;
  if (k <= 0) return [{ type: 'group', clip, items }];
  const r = createRandom(`wear-${part}-${d.seed}`);
  const bare = d.kind === 'tome' || d.kind === 'notebook' ? '#b88f66' : '#f2ece0';
  const chips: Shape[] = Array.from({ length: Math.round(k * (part === 's' ? 24 : 58)) }, () => {
    const side = r.int(0, 3);
    const t = r.next() < 0.45 ? (r.next() < 0.5 ? r.range(0, 0.1) : r.range(0.9, 1)) : r.next();
    const len = r.range(8, 46) * (0.6 + k);
    const deep = r.range(2, 11) * (0.4 + k);
    const [x, y] =
      side === 0 ? [t * w, 0] : side === 1 ? [t * w, h] : side === 2 ? [0, t * h] : [w, t * h];
    const pts = Array.from({ length: 9 }, (_, i): Pt => {
      const a = (i / 9) * Math.PI * 2;
      const q = r.range(0.6, 1.1);
      return [
        x + Math.cos(a) * (side < 2 ? len : deep) * q,
        y + Math.sin(a) * (side < 2 ? deep : len) * q,
      ];
    });
    return path(polygon(pts), { fill: bare, opacity: r.range(0.35, 0.85) });
  });
  let scratch = '';
  for (let i = 0; i < k * (part === 's' ? 5 : 26); i++) {
    const [x, y] = [r.range(0, w), r.range(0, h)];
    scratch += `M${x.toFixed(0)} ${y.toFixed(0)}q${(r.signed() * 40).toFixed(0)} ${(r.signed() * 40).toFixed(0)} ${(r.signed() * 130).toFixed(0)} ${(r.signed() * 90).toFixed(0)}`;
  }
  return [
    {
      type: 'group',
      clip,
      items: [
        ...items,
        rect(0, 0, w, h, { fill: '#7a5a2c', opacity: k * 0.14 }),
        ...paperGrain(w, h, `${part}${d.seed}`, { color: '#2a1c0c', amount: k }),
        path(scratch, { stroke: bare, width: 1.8, opacity: 0.32, cap: 'round' }),
        ...chips,
      ],
    },
  ];
}
/** 封面靠書脊那邊的摺痕 */
const hinge = (x: number, dir: 1 | -1): Shape =>
  rect(dir > 0 ? x : x - 46, 0, 46, H, {
    fill: linear(
      x,
      0,
      x + 46 * dir,
      0,
      [0, 'rgba(0,0,0,0.3)'],
      [0.35, 'rgba(255,255,255,0.12)'],
      [0.6, 'rgba(0,0,0,0.16)'],
      [1, 'rgba(0,0,0,0)'],
    ),
  });
const face = (d: BookDoc, img: Cover) => worn([...front(d, img), hinge(0, 1)], W, H, d, 'f');

export function frontPicture(d: BookDoc, img: Cover): Picture {
  return { width: W, height: H, items: face(d, img) };
}
export function spinePicture(d: BookDoc): Picture {
  return { width: d.thick, height: H, items: worn(spine(d), d.thick, H, d, 's') };
}
export function spreadPicture(d: BookDoc, img: Cover): Picture {
  return {
    width: W * 2 + d.thick,
    height: H,
    items: [
      ...worn([...back(d, img), hinge(W, -1)], W, H, d, 'b'),
      { type: 'group', x: W, items: worn(spine(d), d.thick, H, d, 's') },
      { type: 'group', x: W + d.thick, items: face(d, img) },
    ],
  };
}
/** 立著的書：左邊看得到書脊，上面看得到書頁 */
export function standingPicture(d: BookDoc, img: Cover): Picture {
  const [fa, sa] = [-5, 17];
  const [fk, sk] = [0.86, 0.62];
  const tan = (a: number) => Math.tan((a * Math.PI) / 180);
  const sw = d.thick * sk;
  const fw = W * fk;
  const x0 = 120;
  const y0 = 250;
  const xm = x0 + sw;
  const ym = y0 + sw * tan(sa);
  const top: Pt[] = [
    [x0, y0],
    [xm, ym],
    [xm + fw, ym + fw * tan(fa)],
    [x0 + fw, y0 + fw * tan(fa)],
  ];
  const inset = (p: Pt, q: Pt, t: number): Pt => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
  ];
  const [a, b, c, e] = top as [Pt, Pt, Pt, Pt];
  const left = [inset(a, b, 0.1), inset(b, a, 0.1)] as const;
  const right = [inset(c, e, 0.1), inset(e, c, 0.1)] as const;
  const cover = mix(d.kind === 'journal' ? d.accent : d.color, '#000000', 0.35);
  const n = Math.max(3, Math.round(sw / 7));
  const height = ym + H + 110;
  return {
    width: xm + fw + 150,
    height,
    items: [
      ...[1, 2, 3, 4, 5, 6].map((i) =>
        path(
          polygon([
            [x0 - i * 5, y0 + H + 2],
            [xm, ym + H + i * 6],
            [xm + fw + i * 10, ym + H + fw * tan(fa) + i * 5],
            [xm + fw + i * 2, ym + H + fw * tan(fa) - 14 - i * 3],
            [x0 + 40, y0 + H - 60],
          ]),
          { fill: '#000000', opacity: 0.07 },
        ),
      ),
      path(polygon(top), { fill: cover }),
      path(polygon([left[0], left[1], right[0], right[1]]), {
        fill: linear(a[0], a[1], c[0], c[1], [0, '#d8ccb0'], [1, '#f1e8d2']),
      }),
      ...Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        const [p, q] = [inset(left[0], left[1], t), inset(right[1], right[0], t)];
        return line(p[0], p[1], q[0], q[1], { stroke: '#8f7f60', width: 1.3, opacity: 0.5 });
      }),
      {
        type: 'group',
        x: x0,
        y: y0,
        skew: sa,
        scale: sk,
        stretch: 1 / sk,
        items: [
          ...worn(spine(d), d.thick, H, d, 's'),
          rect(0, 0, d.thick, H, { fill: '#000000', opacity: 0.24 }),
        ],
      },
      {
        type: 'group',
        x: xm,
        y: ym,
        skew: fa,
        scale: fk,
        stretch: 1 / fk,
        items: [
          ...face(d, img),
          rect(0, 0, W, H, {
            fill: linear(
              0,
              0,
              W,
              0,
              [0, 'rgba(255,255,255,0.12)'],
              [0.5, 'rgba(255,255,255,0)'],
              [1, 'rgba(0,0,0,0.12)'],
            ),
          }),
        ],
      },
    ],
  };
}
