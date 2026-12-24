/** 五張卡（標題、副標、中場、下回預告、待續）× 三種風格，都是 1920 × 1080 */
import {
  estimateTextWidth,
  num,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { bow, charm, frill, twinkle } from '@/core/vector/charms';
import { heroine } from '@/core/vector/heroine';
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
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import { witchGlyph } from '@/core/vector/witchGlyphs';
import { episodeText, type StyleId, type TitleDoc } from './model';

export const CARD = { width: 1920, height: 1080 };
const { width: W, height: H } = CARD;
export const CARDS = ['title', 'episode', 'eyecatch', 'preview', 'ending'] as const;
export type CardId = (typeof CARDS)[number];
/** 各風格用的字型（Google 字型；載不到就用系統的） */
export const FONTS: Record<StyleId, readonly [string, number]> = {
  magical: ['Huninn', 400],
  dark: ['Noto Serif TC', 900],
  retro: ['Noto Sans TC', 900],
};
const FAMILY: Record<StyleId, string> = {
  magical: `"Huninn", ${PICTURE_FONT}`,
  dark: PICTURE_SERIF,
  retro: PICTURE_FONT,
};
export interface CastImage {
  source: CanvasImageSource;
  width: number;
  height: number;
}
const FULL = `M0 0H${W}V${H}H0Z`;

/** 角色：腳底在 (x, bottom)，高約 tall */
function cast(
  d: TitleDoc,
  image: CastImage | null,
  x: number,
  bottom: number,
  tall: number,
  mirror = false,
): Shape {
  const h = tall * (d.scale / 100);
  if (image) {
    const w = (image.width * h) / image.height;
    return {
      type: 'group',
      x,
      y: bottom,
      mirror,
      items: [{ type: 'image', source: image.source, x: -w / 2, y: -h, w, h }],
    };
  }
  const k = h / 620;
  return {
    type: 'group',
    x,
    y: bottom - 300 * k,
    scale: k,
    mirror,
    items: heroine({
      hair: d.hair,
      hairColor: d.hairColor,
      dress: d.dress,
      main: d.colors[0],
      sub: d.colors[1],
      charm: d.charm,
      weapon: d.weapon,
    }),
  };
}
/** 一個字一個字排的大字：每一層描邊先畫完再畫下一層，字才不會互相切到 */
function lettering(
  t: string,
  cx: number,
  cy: number,
  size: number,
  max: number,
  o: {
    family: string;
    weight?: number;
    /** 由外到內：顏色、粗細（字高的比例）、往右下移（字高的比例） */
    edges: readonly (readonly [color: string, width: number, dx?: number, dy?: number])[];
    fill: (i: number, s: number) => string | ReturnType<typeof linear>;
    /** 高低起伏與歪斜 */
    jump?: number;
    gap?: number;
    arc?: number;
  },
): { items: Shape[]; width: number; size: number } {
  const chars = [...t.trim()];
  const gap = o.gap ?? 0;
  const unit = (c: string) => (c === ' ' ? 0.35 : estimateTextWidth(c, 1)) + gap;
  const total = chars.reduce((a, c) => a + unit(c), 0);
  const s = Math.min(size, max / Math.max(0.5, total));
  const width = total * s;
  let x = cx - width / 2;
  const at = chars.map((c, i) => {
    const w = unit(c) * s;
    const mid = x + w / 2;
    x += w;
    const q = (mid - cx) / Math.max(1, width / 2);
    const j = o.jump ?? 0;
    return {
      c,
      x: mid,
      y: cy + (i % 2 ? 1 : -1) * j * s * 0.09 + (o.arc ?? 0) * s * q * q,
      turn: (i % 2 ? 1 : -1) * j * 4 + (o.arc ?? 0) * q * 14,
      k: j ? (i % 2 ? 0.94 : 1.08) : 1,
    };
  });
  const put = (p: (typeof at)[number], dx: number, dy: number, paint: object): Shape => ({
    type: 'group',
    x: p.x + dx,
    y: p.y + dy,
    rotate: p.turn,
    items: [
      text(p.c, 0, 0, s * p.k, {
        anchor: 'middle',
        family: o.family,
        weight: o.weight ?? 700,
        ...paint,
      }),
    ],
  });
  return {
    width,
    size: s,
    items: [
      ...o.edges.flatMap(([color, w, dx = 0, dy = 0]) =>
        at.map((p) => put(p, dx * s, dy * s, { fill: color, stroke: color, width: w * s })),
      ),
      ...at.map((p, i) => put(p, 0, 0, { fill: o.fill(i, s) })),
    ],
  };
}
const scatter = (
  d: TitleDoc,
  key: string,
  n: number,
  draw: (x: number, y: number, r: ReturnType<typeof createRandom>, i: number) => Shape,
): Shape[] => {
  const r = createRandom(`${key}-${d.seed}`);
  return Array.from({ length: n }, (_, i) => draw(r.range(0, W), r.range(0, H), r, i));
};
const rays = (x: number, y: number, n: number, far: number, turn = 0): string =>
  Array.from({ length: n }, (_, i) => {
    const [a, b] = [((Math.PI * 2) / n) * i + turn, ((Math.PI * 2) / n) * (i + 0.5) + turn];
    return `M${num(x)} ${num(y)}L${num(x + Math.cos(a) * far)} ${num(y + Math.sin(a) * far)}L${num(x + Math.cos(b) * far)} ${num(y + Math.sin(b) * far)}Z`;
  }).join('');
const glow = (x: number, y: number, r: number, color: string, o: number): Shape =>
  circle(x, y, r, {
    fill: radial(
      x,
      y,
      r,
      [0, alpha(color, o)],
      [0.45, alpha(color, o * 0.5)],
      [1, alpha(color, 0)],
    ),
  });
/** 兩端有燕尾的緞帶條 */
const banner = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  back: string,
): Shape[] => {
  const [l, e] = [x - w / 2, x + w / 2];
  const t = h * 1.1;
  return [
    path(
      `M${l + 20} ${y - h * 0.22}L${l - t} ${y - h * 0.22}L${l - t * 0.62} ${y + h * 0.28}L${l - t} ${y + h * 0.78}L${l + 20} ${y + h * 0.78}ZM${e - 20} ${y - h * 0.22}L${e + t} ${y - h * 0.22}L${e + t * 0.62} ${y + h * 0.28}L${e + t} ${y + h * 0.78}L${e - 20} ${y + h * 0.78}Z`,
      { fill: back },
    ),
    rect(l, y - h / 2, w, h, { fill, radius: 6 }),
  ];
};
interface Ctx {
  d: TitleDoc;
  image: CastImage | null;
  a: string;
  b: string;
  c: string;
}
type Cards = Record<CardId, (x: Ctx) => Pick<Picture, 'background' | 'items'>>;
const words = (d: TitleDoc, n = 0) => episodeText(d.episode + n, d.numbering);
const paragraph = (t: string, size: number, max: number, rows: number): string[] =>
  t
    .split('\n')
    .flatMap((l) => (l.trim() ? wrapEstimated(l.trim(), size, max) : []))
    .slice(0, rows);

/* ---------- 閃亮 ---------- */
const inkOf = (x: Ctx) => mix(x.b, '#2a0f45', 0.55);
const sky = (x: Ctx): Shape =>
  rect(0, 0, W, H, {
    fill: linear(
      0,
      0,
      W * 0.4,
      H,
      [0, mix(x.b, '#ffffff', 0.38)],
      [0.55, mix(x.a, '#ffffff', 0.5)],
      [1, mix(x.c, '#ffffff', 0.55)],
    ),
  });
const floaty = (x: Ctx, key: string, n: number, o = 0.7): Shape[] => [
  ...scatter(x.d, key, n, (u, v, r) =>
    charm(
      x.d.charm,
      u,
      v,
      r.range(24, 86),
      { fill: '#ffffff', opacity: r.range(0.2, o) },
      r.range(-30, 30),
    ),
  ),
  ...scatter(x.d, `${key}-s`, n, (u, v, r) =>
    twinkle(u, v, r.range(10, 40), '#ffffff', r.range(0.5, 1)),
  ),
];
/** 作品的標題字；回傳寬度給旁邊的裝飾用 */
function logo(x: Ctx, cx: number, cy: number, size: number, max: number): Shape[] {
  const { d, a, b, c } = x;
  const style = d.style;
  if (style === 'magical') {
    const deep = inkOf(x);
    const l = lettering(d.title, cx, cy, size, max, {
      family: FAMILY.magical,
      jump: 1,
      gap: 0.03,
      arc: 0.1,
      edges: [
        [deep, 0.36, 0, 0.03],
        ['#ffffff', 0.24],
        [mix(a, deep, 0.3), 0.07],
      ],
      fill: (i, s) => {
        const k = i % 2 ? b : a;
        return linear(
          0,
          -s / 2,
          0,
          s / 2,
          [0, mix(k, '#ffffff', 0.55)],
          [0.48, mix(k, '#ffffff', 0.12)],
          [0.5, k],
          [1, mix(k, deep, 0.12)],
        );
      },
    });
    const s = l.size;
    const w = d.english.trim()
      ? Math.min(max, estimateTextWidth(d.english, s * 0.26) * 1.12 + s * 0.5)
      : 0;
    const y = cy + s * 0.86;
    return [
      charm(
        d.charm,
        cx - l.width / 2 - s * 0.12,
        cy - s * 0.42,
        s * 0.8,
        { fill: c, stroke: '#ffffff', width: 12 },
        -16,
      ),
      charm(
        d.charm,
        cx + l.width / 2 + s * 0.14,
        cy + s * 0.3,
        s * 0.62,
        { fill: c, stroke: '#ffffff', width: 12 },
        14,
      ),
      ...l.items,
      ...(w
        ? [
            ...banner(cx, y, w, s * 0.4, '#ffffff', mix(a, '#ffffff', 0.55)),
            text(d.english, cx, y + 2, fitSize(d.english, s * 0.26, w - s * 0.3), {
              anchor: 'middle',
              fill: deep,
              weight: 700,
              family: FAMILY.magical,
            }),
          ]
        : []),
      twinkle(cx - l.width * 0.3, cy - s * 0.62, s * 0.24, '#ffffff'),
      twinkle(cx + l.width * 0.38, cy - s * 0.5, s * 0.34, '#ffffff'),
    ];
  }
  if (style === 'dark') {
    const l = lettering(d.title, cx, cy, size * 0.94, max, {
      family: FAMILY.dark,
      weight: 900,
      gap: 0.12,
      edges: [[alpha('#000000', 0.55), 0.12]],
      fill: (_, s) =>
        linear(0, -s / 2, 0, s / 2, [0, '#ffffff'], [0.5, mix(c, '#ffffff', 0.6)], [1, c]),
    });
    const s = l.size;
    return [
      ...l.items,
      path(
        `M${cx - l.width / 2 - s * 0.3} ${cy + s * 0.6}L${cx + l.width / 2 + s * 0.3} ${cy + s * 0.55}L${cx + l.width / 2 + s * 0.3} ${cy + s * 0.575}Z`,
        { fill: a },
      ),
      ...(d.english.trim()
        ? [
            text(
              [...d.english].join(' '),
              cx,
              cy + s * 0.84,
              fitSize([...d.english].join(' '), s * 0.2, max),
              { anchor: 'middle', fill: c, family: PICTURE_SERIF },
            ),
          ]
        : []),
      charm(d.charm, cx, cy - s * 0.94, s * 0.34, { fill: a }),
      line(cx - l.width * 0.42, cy - s * 0.94, cx - s * 0.34, cy - s * 0.94, {
        stroke: c,
        width: 2,
      }),
      line(cx + s * 0.34, cy - s * 0.94, cx + l.width * 0.42, cy - s * 0.94, {
        stroke: c,
        width: 2,
      }),
    ];
  }
  const deep = mix(b, '#0a1230', 0.5);
  const l = lettering(d.title, 0, 0, size, max, {
    family: FAMILY.retro,
    weight: 900,
    gap: 0.02,
    edges: [
      ...[0.16, 0.13, 0.1, 0.07, 0.04].map((q) => [deep, 0.2, q * 0.6, q] as const),
      [deep, 0.2],
      ['#ffffff', 0.11],
    ],
    fill: (_, s) => linear(0, -s / 2, 0, s / 2, [0, c], [0.52, mix(c, a, 0.55)], [1, a]),
  });
  const s = l.size;
  return [
    {
      type: 'group',
      x: cx,
      y: cy,
      rotate: -5,
      items: [
        path(
          polygon([
            [-l.width / 2 - s * 0.5, s * 0.5],
            [l.width / 2 + s * 0.6, s * 0.5],
            [l.width / 2 + s * 0.4, s * 1.2],
            [-l.width / 2 - s * 0.3, s * 1.2],
          ]),
          { fill: b },
        ),
        ...(d.english.trim()
          ? [
              text(d.english, s * 0.1, s * 1, fitSize(d.english, s * 0.28, l.width * 0.98), {
                anchor: 'middle',
                fill: '#ffffff',
                weight: 900,
                family: FAMILY.retro,
              }),
            ]
          : []),
        path(polygon(star(-l.width / 2 - s * 0.1, -s * 0.46, s * 0.46, 5, 0.46, -100)), {
          fill: a,
          stroke: '#ffffff',
          width: s * 0.05,
          join: 'round',
        }),
        ...l.items,
      ],
    },
  ];
}
const magical: Cards = {
  title: (x) => ({
    background: mix(x.a, '#ffffff', 0.5),
    items: [
      sky(x),
      path(rays(W / 2, 430, 22, 1500, 0.1), { fill: '#ffffff', opacity: 0.2 }),
      glow(W / 2, 430, 760, '#ffffff', 0.95),
      charm(x.d.charm, W / 2, 420, 900, { fill: '#ffffff', opacity: 0.5 }),
      ...floaty(x, 'mt', 26),
      { type: 'group', clip: FULL, items: [cast(x.d, x.image, W / 2, 1010, 860)] },
      rect(0, H - 420, W, 420, {
        fill: linear(
          0,
          H - 420,
          0,
          H,
          [0, alpha(mix(x.a, '#ffffff', 0.3), 0)],
          [1, alpha(mix(x.b, x.a, 0.4), 0.75)],
        ),
      }),
      ...logo(x, W / 2, 810, 250, 1560),
    ],
  }),
  episode: (x) => {
    const { d, a, b, c } = x;
    const deep = inkOf(x);
    const n = words(d);
    const paper = mix(a, '#ffffff', 0.9);
    let dots = '';
    for (let y = 0; y < 14; y++)
      for (let k = 0; k < 24; k++)
        dots += `M${k * 84 + (y % 2) * 42 - 9} ${y * 84 + 20}a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z`;
    const lines = d.subtitle.trim() ? wrapEstimated(d.subtitle.trim(), 128, 1360).slice(0, 2) : [];
    return {
      background: mix(a, '#ffffff', 0.45),
      items: [
        path(dots, { fill: '#ffffff', opacity: 0.5 }),
        path(
          `${frill(
            [
              [110, 930],
              [W - 110, 930],
            ],
            24,
            34,
          )}`,
          { fill: '#ffffff' },
        ),
        {
          type: 'group',
          x: W,
          y: 0,
          rotate: 180,
          items: [
            path(
              frill(
                [
                  [110, -150],
                  [W - 110, -150],
                ],
                24,
                34,
              ),
              { fill: '#ffffff' },
            ),
          ],
        },
        rect(110, 148, W - 220, 784, { fill: '#ffffff' }),
        rect(140, 178, W - 280, 724, { fill: paper }),
        rect(158, 196, W - 316, 688, {
          stroke: mix(a, '#ffffff', 0.35),
          width: 4,
          dash: [2, 16],
          cap: 'round',
        }),
        charm(d.charm, W / 2, 560, 600, { fill: mix(a, '#ffffff', 0.76) }),
        ...banner(W / 2, 372, estimateTextWidth(n, 74) + 170, 118, a, mix(a, deep, 0.35)),
        text(n, W / 2, 374, 74, {
          anchor: 'middle',
          fill: '#ffffff',
          weight: 700,
          family: FAMILY.magical,
        }),
        ...lines.flatMap(
          (l, i) =>
            lettering(l, W / 2, 628 + (i - (lines.length - 1) / 2) * 170, 136, 1420, {
              family: FAMILY.magical,
              edges: [['#ffffff', 0.2]],
              fill: () => deep,
              gap: 0.04,
            }).items,
        ),
        bow(190, 220, 250, b, { rotate: -24 }),
        bow(W - 190, 220, 250, b, { rotate: 24 }),
        charm(d.charm, 210, 850, 120, { fill: c, stroke: '#ffffff', width: 10 }, -14),
        charm(d.charm, W - 210, 850, 120, { fill: c, stroke: '#ffffff', width: 10 }, 14),
        ...[
          [420, 300, 34],
          [1500, 330, 44],
          [340, 640, 26],
          [1590, 640, 30],
          [700, 830, 24],
          [1240, 820, 34],
        ].map(([u, v, s]) => twinkle(u!, v!, s!, c)),
      ],
    };
  },
  eyecatch: (x) => {
    const { d, a, b, c } = x;
    const t = d.eyecatch.trim();
    return {
      background: a,
      items: [
        rect(0, 0, W, H, {
          fill: radial(620, 540, 1500, [0, mix(a, '#ffffff', 0.55)], [1, mix(a, b, 0.3)]),
        }),
        path(rays(620, 540, 16, 2000, 0.06), { fill: '#ffffff', opacity: 0.32 }),
        charm(d.charm, 620, 540, 1040, { fill: c, stroke: '#ffffff', width: 5 }, -8),
        charm(d.charm, 620, 540, 800, { fill: mix(c, '#ffffff', 0.45) }, -8),
        ...floaty(x, 'me', 18, 0.9),
        { type: 'group', clip: FULL, items: [cast(d, x.image, 640, 1050, 860)] },
        ...logo(x, 1370, 420, 170, 900),
        ...(t
          ? [
              path(
                `M1010 690H1740A70 70 0 0 1 1740 830H1010A70 70 0 0 1 990 830L920 868L948 800A70 70 0 0 1 1010 690Z`,
                { fill: '#ffffff' },
              ),
              text(t, 1375, 762, fitSize(t, 64, 720), {
                anchor: 'middle',
                fill: inkOf(x),
                weight: 700,
                family: FAMILY.magical,
              }),
            ]
          : []),
      ],
    };
  },
  preview: (x) =>
    previewCard(x, {
      back: [sky(x), ...floaty(x, 'mp', 24)],
      frame: ['#ffffff', mix(x.a, '#ffffff', 0.35)],
      label: ['下回預告', x.a, '#ffffff'],
      ink: inkOf(x),
      soft: mix(inkOf(x), x.a, 0.4),
      panel: alpha('#ffffff', 0.86),
      radius: 36,
      extra: [
        bow(112, 122, 210, x.b, { rotate: -28 }),
        charm(x.d.charm, 1010, 900, 130, { fill: x.c, stroke: '#ffffff', width: 10 }, 16),
      ],
    }),
  ending: (x) => {
    const deep = inkOf(x);
    return {
      background: deep,
      items: [
        rect(0, 0, W, H, {
          fill: linear(
            0,
            0,
            0,
            H,
            [0, mix(deep, '#0c0824', 0.5)],
            [0.6, mix(x.b, deep, 0.3)],
            [1, mix(x.a, x.b, 0.3)],
          ),
        }),
        ...scatter(x.d, 'mz', 80, (u, v, r) =>
          circle(u, v * 0.8, r.range(1, 4), { fill: '#ffffff', opacity: r.range(0.3, 1) }),
        ),
        glow(560, 420, 520, x.c, 0.6),
        circle(560, 420, 270, { fill: mix(x.c, '#ffffff', 0.55) }),
        circle(490, 360, 40, { fill: mix(x.c, '#ffffff', 0.35) }),
        circle(640, 500, 60, { fill: mix(x.c, '#ffffff', 0.38) }),
        path(
          `${smooth([
            [-40, 990],
            [240, 930],
            [560, 960],
            [900, 920],
            [1300, 970],
            [1660, 930],
            [1960, 980],
          ])}L1960 1120L-40 1120Z`,
          { fill: mix(deep, '#000000', 0.35) },
        ),
        { type: 'group', clip: FULL, items: [cast(x.d, x.image, 560, 985, 620)] },
        ...scatter(x.d, 'mc', 14, (u, v, r) =>
          charm(
            x.d.charm,
            900 + u * 0.5,
            v,
            r.range(20, 60),
            { fill: mix(x.a, '#ffffff', 0.5), opacity: 0.45 },
            r.range(-30, 30),
          ),
        ),
        ...endWords(x, 1330, 500, '#ffffff', {
          edges: [
            [x.a, 0.2],
            [deep, 0.09],
          ],
          arc: 0,
          jump: 1,
        }),
      ],
    };
  },
};
/** 「待續」的字，三種風格共用 */
function endWords(
  x: Ctx,
  cx: number,
  cy: number,
  fill: string,
  o: {
    edges: readonly (readonly [string, number, number?, number?])[];
    jump?: number;
    arc?: number;
  },
): Shape[] {
  const { d } = x;
  const l = lettering(d.ending, cx, cy, 250, 960, {
    family: FAMILY[d.style],
    weight: 900,
    gap: 0.14,
    fill: () => fill,
    ...o,
  });
  return [
    ...l.items,
    ...(d.endText.trim()
      ? [
          text(d.endText, cx, cy + l.size * 0.92, fitSize(d.endText, 54, 860), {
            anchor: 'middle',
            fill,
            weight: 700,
            family: FAMILY[d.style],
          }),
        ]
      : []),
  ];
}
interface PreviewLook {
  back: readonly Shape[];
  frame: readonly [string, string];
  label: readonly [string, string, string];
  ink: string;
  soft: string;
  panel: string;
  radius: number;
  extra?: readonly Shape[];
}
/** 下回預告：左邊一格畫面、右邊文字 */
function previewCard(x: Ctx, s: PreviewLook): Pick<Picture, 'background' | 'items'> {
  const { d } = x;
  const family = FAMILY[d.style];
  const P = { x: 90, y: 130, w: 900, h: 820 };
  const t = d.nextTitle.trim() || '？？？';
  const lines = wrapEstimated(t, 82, 740).slice(0, 2);
  const body = paragraph(d.nextText, 40, 740, 8);
  const y0 = 440 + lines.length * 104;
  const hole = `M${P.x} ${P.y}h${P.w}v${P.h}h${-P.w}Z`;
  return {
    background: x.a,
    items: [
      ...s.back,
      rect(P.x - 16, P.y - 16, P.w + 32, P.h + 32, { fill: s.frame[0], radius: s.radius }),
      {
        type: 'group',
        clip: hole,
        items: [
          rect(P.x, P.y, P.w, P.h, {
            fill: linear(
              P.x,
              P.y,
              P.x,
              P.y + P.h,
              [0, s.frame[1]],
              [1, mix(s.frame[1], x.b, 0.45)],
            ),
          }),
          path(rays(P.x + P.w * 0.5, P.y + P.h * 0.45, 18, 1000), {
            fill: '#ffffff',
            opacity: 0.16,
          }),
          charm(d.charm, P.x + P.w * 0.5, P.y + P.h * 0.45, 700, { fill: '#ffffff', opacity: 0.2 }),
          cast(d, x.image, P.x + P.w * 0.5, P.y + P.h + 250, 1120, true),
        ],
      },
      rect(1040, 114, 830, 852, { fill: s.panel, radius: s.radius }),
      rect(1084, 168, estimateTextWidth(s.label[0], 50) + 84, 92, {
        fill: s.label[1],
        radius: s.radius && 46,
      }),
      text(s.label[0], 1126, 215, 50, { fill: s.label[2], weight: 700, family }),
      text(words(d, 1), 1086, 334, 56, { fill: s.soft, weight: 700, family }),
      ...lines.map((l, i) =>
        text(l, 1084, 436 + i * 104, fitSize(l, 82, 740), { fill: s.ink, weight: 900, family }),
      ),
      line(1086, y0 - 26, 1820, y0 - 26, { stroke: s.soft, width: 3, opacity: 0.5 }),
      ...body.map((l, i) => text(l, 1086, y0 + 34 + i * 60, 40, { fill: s.ink, family })),
      ...(s.extra ?? []),
    ],
  };
}

/* ---------- 暗黑 ---------- */
const runes = (
  t: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  n: number,
  o = 1,
): Shape => {
  const list = [...(t.replace(/[^A-Za-z0-9]/g, '') || 'MAGIC').toUpperCase()];
  return {
    type: 'group',
    opacity: o,
    items: Array.from(
      { length: n },
      (_, i): Shape => ({
        type: 'group',
        x: x + (i + 0.5) * size,
        y,
        scale: size / 112,
        items: [path(witchGlyph('archaic', list[i % list.length]!)?.d ?? '', { fill })],
      }),
    ),
  };
};
const night = (x: Ctx): Shape =>
  rect(0, 0, W, H, {
    fill: linear(
      0,
      0,
      0,
      H,
      [0, '#07060c'],
      [0.7, mix(x.b, '#07060c', 0.62)],
      [1, mix(x.a, '#07060c', 0.55)],
    ),
  });
/** 掉下來的線與碎片 */
const threads = (x: Ctx, key: string, n: number): Shape[] => {
  const r = createRandom(`${key}-${x.d.seed}`);
  return Array.from({ length: n }, (): Shape => {
    const [u, h, s] = [r.range(0, W), r.range(80, 620), r.range(22, 60)];
    return {
      type: 'group',
      items: [
        line(u, 0, u, h, { stroke: x.c, width: 1.5, opacity: 0.45 }),
        charm(
          x.d.charm,
          u,
          h + s * 0.45,
          s,
          { fill: r.next() < 0.3 ? x.a : x.c, opacity: 0.75 },
          r.range(-12, 12),
        ),
      ],
    };
  });
};
const shards = (x: Ctx, key: string, n: number): Shape[] =>
  scatter(x.d, key, n, (u, v, r) => {
    const s = r.range(10, 46);
    const p = (): Pt => [u + r.signed() * s, v + r.signed() * s];
    return path(polygon([p(), p(), p()]), {
      fill: r.next() < 0.25 ? x.a : '#ffffff',
      opacity: r.range(0.08, 0.4),
    });
  });
const dark: Cards = {
  title: (x) => ({
    background: '#07060c',
    items: [
      night(x),
      glow(W / 2, 420, 620, x.a, 0.5),
      circle(W / 2, 400, 330, { fill: mix(x.c, '#ffffff', 0.35) }),
      circle(W / 2, 400, 352, { stroke: x.c, width: 2 }),
      circle(W / 2, 400, 372, { stroke: x.c, width: 1.5, dash: [3, 14], cap: 'round' }),
      ...threads(x, 'dt', 15),
      { type: 'group', clip: FULL, items: [cast(x.d, x.image, W / 2, 1000, 850)] },
      ...shards(x, 'dts', 60),
      rect(0, 560, W, 520, {
        fill: linear(
          0,
          560,
          0,
          H,
          [0, alpha('#07060c', 0)],
          [0.45, alpha('#07060c', 0.86)],
          [1, '#07060c'],
        ),
      }),
      runes(x.d.english, 0, 1040, 64, x.a, 30, 0.5),
      ...logo(x, W / 2, 800, 230, 1500),
    ],
  }),
  episode: (x) => {
    const lines = x.d.subtitle.trim()
      ? wrapEstimated(x.d.subtitle.trim(), 120, 1300).slice(0, 2)
      : [];
    return {
      background: '#07060c',
      items: [
        runes(x.d.english, 0, 540, 480, mix(x.b, '#07060c', 0.62), 4),
        ...shards(x, 'de', 40),
        rect(220, 470 - lines.length * 40, 10, 190 + lines.length * 130, { fill: x.a }),
        text(words(x.d), 276, 510 - lines.length * 40, 60, {
          fill: x.c,
          weight: 700,
          family: PICTURE_SERIF,
        }),
        ...lines.map((l, i) =>
          text(l, 270, 640 - lines.length * 40 + i * 150, fitSize(l, 120, 1380), {
            fill: '#ffffff',
            weight: 900,
            family: PICTURE_SERIF,
          }),
        ),
        runes(x.d.english, 270, 960, 44, x.a, 20, 0.85),
        charm(x.d.charm, 1690, 190, 130, { fill: x.a }),
        line(1690, 0, 1690, 126, { stroke: x.c, width: 2 }),
      ],
    };
  },
  eyecatch: (x) => {
    const t = x.d.eyecatch.trim();
    return {
      background: '#07060c',
      items: [
        path(
          polygon([
            [0, 0],
            [1060, 0],
            [820, H],
            [0, H],
          ]),
          { fill: x.a },
        ),
        {
          type: 'group',
          clip: polygon([
            [0, 0],
            [1060, 0],
            [820, H],
            [0, H],
          ]),
          items: [
            path(rays(500, 520, 26, 1400), { fill: '#07060c', opacity: 0.25 }),
            circle(500, 500, 400, { fill: '#07060c' }),
            circle(500, 500, 372, { fill: mix(x.c, '#ffffff', 0.4) }),
            cast(x.d, x.image, 510, 1050, 860),
          ],
        },
        path(
          polygon([
            [1060, 0],
            [1084, 0],
            [844, H],
            [820, H],
          ]),
          { fill: x.c },
        ),
        ...shards(x, 'dc', 40),
        ...logo(x, 1430, 460, 150, 760),
        ...(t
          ? [
              text(t, 1430, 780, fitSize(t, 52, 780), {
                anchor: 'middle',
                fill: x.c,
                family: PICTURE_SERIF,
                weight: 700,
              }),
            ]
          : []),
        runes(x.d.english, 1090, 1010, 50, x.a, 16, 0.8),
      ],
    };
  },
  preview: (x) =>
    previewCard(x, {
      back: [night(x), ...threads(x, 'dp', 9), ...shards(x, 'dps', 36)],
      frame: [x.c, mix(x.a, '#07060c', 0.35)],
      label: ['下回預告', x.a, '#ffffff'],
      ink: '#ffffff',
      soft: x.c,
      panel: alpha('#07060c', 0.78),
      radius: 0,
      extra: [runes(x.d.english, 90, 1020, 44, x.a, 21, 0.85)],
    }),
  ending: (x) => ({
    background: '#07060c',
    items: [
      night(x),
      glow(1460, 520, 640, x.a, 0.5),
      circle(1460, 500, 380, { fill: x.a }),
      circle(1460, 500, 404, { stroke: x.a, width: 3 }),
      { type: 'group', clip: FULL, items: [cast(x.d, x.image, 1470, 1040, 860)] },
      rect(0, 860, W, 220, {
        fill: linear(0, 860, 0, H, [0, alpha('#07060c', 0)], [1, '#07060c']),
      }),
      ...shards(x, 'dz', 70),
      ...endWords(x, 560, 500, '#ffffff', {
        edges: [[mix(x.a, '#07060c', 0.3), 0.06, 0.03, 0.03]],
      }),
      runes(x.d.english, 0, 70, 60, x.c, 32, 0.35),
      runes(x.d.english, 0, 1010, 60, x.c, 32, 0.35),
    ],
  }),
};

/* ---------- 復古 ---------- */
const halftone = (
  x0: number,
  y0: number,
  cols: number,
  rows: number,
  step: number,
  fill: string,
  up = true,
): Shape => {
  let p = '';
  for (let j = 0; j < rows; j++) {
    const r = (step * 0.62 * (up ? j + 1 : rows - j)) / rows;
    for (let i = 0; i < cols; i++) {
      const [u, v] = [x0 + (i + (j % 2) / 2) * step, y0 + j * step * 0.8];
      p += `M${num(u - r)} ${num(v)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0Z`;
    }
  }
  return path(p, { fill });
};
const cream = '#fff4dc';
const wavy = (y: number, h: number, fill: string, shift: number): Shape =>
  path(
    `${smooth(Array.from({ length: 9 }, (_, i): Pt => [i * 250 - 40, y + Math.sin(i * 1.1 + shift) * h]))}L${W + 80} ${H + 40}L-40 ${H + 40}Z`,
    { fill },
  );
const retro: Cards = {
  title: (x) => ({
    background: cream,
    items: [
      rect(0, 0, W, H, { fill: mix(x.c, '#ffffff', 0.35) }),
      path(rays(W / 2, 470, 18, 1600, 0.09), { fill: mix(x.a, x.c, 0.45) }),
      circle(W / 2, 440, 400, { fill: cream }),
      circle(W / 2, 440, 440, { stroke: cream, width: 14 }),
      halftone(0, 780, 42, 10, 48, alpha(x.a, 0.8)),
      { type: 'group', clip: FULL, items: [cast(x.d, x.image, W / 2, 1000, 850)] },
      wavy(900, 26, x.b, 0),
      wavy(950, 22, mix(x.b, '#ffffff', 0.3), 1.6),
      ...logo(x, W / 2, 800, 260, 1560),
      ...[
        [180, 170, 90],
        [1730, 210, 120],
        [300, 420, 50],
        [1620, 480, 60],
      ].map(([u, v, s]) =>
        path(polygon(star(u!, v!, s!, 5, 0.46)), {
          fill: x.b,
          stroke: '#ffffff',
          width: 8,
          join: 'round',
        }),
      ),
    ],
  }),
  episode: (x) => {
    const deep = mix(x.b, '#0a1230', 0.5);
    const lines = x.d.subtitle.trim()
      ? wrapEstimated(x.d.subtitle.trim(), 140, 1500).slice(0, 2)
      : [];
    return {
      background: x.b,
      items: [
        path(rays(W / 2, H / 2, 24, 1300), { fill: mix(x.b, '#ffffff', 0.12) }),
        halftone(0, 0, 42, 7, 48, mix(x.b, deep, 0.5), false),
        halftone(0, 860, 42, 7, 48, mix(x.b, deep, 0.5)),
        path(polygon(star(W / 2, 330, 250, 18, 0.84)), {
          fill: x.a,
          stroke: cream,
          width: 12,
          join: 'round',
        }),
        text(words(x.d), W / 2, 332, fitSize(words(x.d), 100, 340), {
          anchor: 'middle',
          fill: cream,
          weight: 900,
          family: FAMILY.retro,
        }),
        ...lines.flatMap(
          (l, i) =>
            lettering(l, W / 2, 712 + (i - (lines.length - 1) / 2) * 170, 150, 1580, {
              family: FAMILY.retro,
              weight: 900,
              edges: [
                [deep, 0.16, 0.05, 0.06],
                [deep, 0.16],
              ],
              fill: () => (i ? cream : x.c),
            }).items,
        ),
        charm(x.d.charm, 220, 300, 200, { fill: x.c, stroke: deep, width: 6 }, -12),
        charm(x.d.charm, W - 220, 300, 200, { fill: x.c, stroke: deep, width: 6 }, 12),
        rect(30, 30, W - 60, H - 60, { stroke: cream, width: 10, radius: 40 }),
      ],
    };
  },
  eyecatch: (x) => {
    const deep = mix(x.b, '#0a1230', 0.5);
    const t = x.d.eyecatch.trim();
    return {
      background: x.c,
      items: [
        ...[1500, 1240, 980, 740, 500].map((r, i) =>
          circle(640, 600, r, { fill: [x.a, x.c, x.b, cream, mix(x.c, '#ffffff', 0.3)][i]! }),
        ),
        halftone(960, 800, 22, 8, 48, alpha(deep, 0.35)),
        { type: 'group', clip: FULL, items: [cast(x.d, x.image, 640, 1050, 860)] },
        ...logo(x, 1380, 380, 160, 880),
        ...(t
          ? [
              path(
                polygon(
                  star(1390, 790, 420, 22, 0.86).map(([u, v]): Pt => [u, 790 + (v - 790) * 0.42]),
                ),
                { fill: '#ffffff', stroke: deep, width: 8, join: 'round' },
              ),
              text(t, 1390, 792, fitSize(t, 60, 620), {
                anchor: 'middle',
                fill: deep,
                weight: 900,
                family: FAMILY.retro,
              }),
            ]
          : []),
      ],
    };
  },
  preview: (x) =>
    previewCard(x, {
      back: [
        rect(0, 0, W, H, { fill: x.a }),
        path(rays(540, 540, 20, 1800), { fill: mix(x.a, x.c, 0.35) }),
        halftone(0, 860, 42, 7, 48, alpha(mix(x.a, '#200010', 0.5), 0.5)),
      ],
      frame: [cream, mix(x.b, '#ffffff', 0.25)],
      label: ['下回預告', x.b, '#ffffff'],
      ink: mix(x.b, '#0a1230', 0.6),
      soft: x.a,
      panel: cream,
      radius: 24,
      extra: [
        path(polygon(star(1000, 920, 96, 5, 0.46, -80)), {
          fill: x.c,
          stroke: '#ffffff',
          width: 8,
          join: 'round',
        }),
      ],
    }),
  ending: (x) => {
    const deep = mix(x.b, '#0a1230', 0.5);
    /* 收成一個圓的黑幕 */
    return {
      background: deep,
      items: [
        circle(1330, 520, 400, { fill: x.c }),
        {
          type: 'group',
          clip: 'M930 520a400 400 0 1 0 800 0a400 400 0 1 0 -800 0Z',
          items: [
            path(rays(1330, 520, 18, 500), { fill: mix(x.a, x.c, 0.45) }),
            cast(x.d, x.image, 1330, 1240, 1180),
          ],
        },
        circle(1330, 520, 400, { stroke: cream, width: 16 }),
        halftone(0, 860, 42, 7, 48, alpha(x.a, 0.55)),
        ...endWords(x, 480, 480, x.c, {
          edges: [
            [x.a, 0.14, 0.05, 0.06],
            [x.a, 0.14],
          ],
        }),
      ],
    };
  },
};
/** 線條、描邊要看得清楚：太淺的主色壓深一點 */
const firm = (c: string, most: number) =>
  lightness(c) > most ? mix(c, '#2a0f30', Math.min(0.5, (lightness(c) - most) * 1.2)) : c;
export function cardPicture(d: TitleDoc, id: CardId, image: CastImage | null): Picture {
  const [a, b, c] = d.colors;
  const x: Ctx = { d, image, a: firm(a, 0.72), b: firm(b, 0.72), c };
  return { width: W, height: H, ...{ magical, dark, retro }[d.style][id](x) };
}
