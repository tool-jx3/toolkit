/** 魔女檔案的三種版面，都是 1600 × 1000；沒公開的欄位蓋成魔女文字 */
import {
  estimateTextWidth,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  mix,
  path,
  polygon,
  radial,
  rect,
  shadow,
  star,
  text,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet, raggedEdge } from '@/core/vector/paper';
import { type PropId, propShapes } from '@/core/vector/papercuts';
import { witchGlyph } from '@/core/vector/witchGlyphs';
import { FIGURE_BOX, flat, witchFigure } from './figure';
import type { FieldId, WitchDoc } from './model';
import { FIELD_LABEL, S } from './strings';

export const SHEET = { width: 1600, height: 1000 };
const { width: W, height: H } = SHEET;
const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
export type Side = 'player' | 'keeper';
/** 放進來的圖；shadow 是塗黑的同一張 */
export interface WitchImage {
  source: CanvasImageSource;
  shadow: CanvasImageSource;
  width: number;
  height: number;
}
const ROWS: readonly FieldId[] = ['nature', 'wish', 'habit', 'weak', 'minion', 'lair'];

/** 一行魔女文字；寬度超過 max 就整行縮小 */
export function runeLine(
  t: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  max: number,
  anchor: 'start' | 'middle' = 'start',
): Shape[] {
  const list = [...t.toUpperCase()].map((ch) => (ch === ' ' ? null : witchGlyph('archaic', ch)));
  if (!list.length) return [];
  const pitch = 0.86;
  const s = Math.min(size, max / (list.length * pitch));
  const from = anchor === 'middle' ? x - (list.length * pitch * s) / 2 : x;
  return list.flatMap((g, i): Shape[] =>
    g
      ? [
          {
            type: 'group',
            x: from + (i + 0.5) * pitch * s,
            y,
            scale: (s * 0.92) / 100,
            items: [path(g.d, { fill })],
          },
        ]
      : [],
  );
}
/** 沒公開的內容：跟內容無關的亂碼，不會洩漏答案 */
const noise = (seed: number, f: FieldId): string => {
  const r = createRandom(`hide-${seed}-${f}`);
  return Array.from({ length: r.int(13, 19) }, (_, i) =>
    i % 5 === 3 && r.next() < 0.7 ? ' ' : String.fromCharCode(65 + r.int(0, 25)),
  ).join('');
};
const shown = (d: WitchDoc, side: Side, f: FieldId) => side === 'keeper' || d.open[f];

/** 造型放進 w × h 的範圍，腳底對齊下緣 */
function portrait(
  d: WitchDoc,
  side: Side,
  image: WitchImage | null,
  x: number,
  y: number,
  w: number,
  h: number,
  dark: string,
): Shape {
  const hide = side === 'player' && d.silhouette;
  if (image) {
    const k = Math.min(w / image.width, h / image.height);
    const [iw, ih] = [image.width * k, image.height * k];
    return {
      type: 'image',
      source: hide ? image.shadow : image.source,
      x: x + (w - iw) / 2,
      y: y + h - ih,
      w: iw,
      h: ih,
    };
  }
  const b = FIGURE_BOX;
  const k = Math.min(w / (b.right - b.left), h / (b.bottom - b.top));
  const items = witchFigure(d.figure);
  return {
    type: 'group',
    x: x + w / 2,
    y: y + h - b.bottom * k,
    scale: k,
    items: hide ? flat(items, dark) : items,
  };
}
interface RowStyle {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  ink: string;
  rune: string;
  family: string;
  size: number;
}
function row(d: WitchDoc, side: Side, f: FieldId, s: RowStyle): Shape[] {
  const name = FIELD_LABEL[f];
  const lw = 158;
  const mid = s.y + s.h / 2;
  const open = shown(d, side, f);
  const value = d.text[f].trim();
  /* 主持人版：標出玩家還看不到的 */
  const mark = side === 'keeper' && !d.open[f];
  const lines = wrapEstimated(value || '——', s.size, s.w - lw).slice(0, 2);
  return [
    text(name, s.x, mid - (mark ? 13 : 0), 26, { fill: s.label, weight: 700, family: s.family }),
    ...(mark ? [text('未公開', s.x, mid + 19, 18, { fill: s.rune, family: s.family })] : []),
    ...(open
      ? lines.map((l, i) =>
          text(l, s.x + lw, mid + (i - (lines.length - 1) / 2) * s.size * 1.3, s.size, {
            fill: s.ink,
            family: s.family,
          }),
        )
      : runeLine(noise(d.figure.seed, f), s.x + lw, mid, 38, s.rune, s.w - lw)),
  ];
}
const nameShapes = (
  d: WitchDoc,
  side: Side,
  x: number,
  y: number,
  w: number,
  size: number,
  fill: string,
  rune: string,
  family: string,
): Shape[] => {
  const t = d.text.name.trim();
  if (!shown(d, side, 'name') || !t) return runeLine(d.runes, x, y, size * 1.35, rune, w);
  const s = fitSize(t, size, w * 0.5);
  const used = estimateTextWidth(t, s) + 34;
  return [
    text(t, x, y, s, { fill, family }),
    ...runeLine(d.runes, x + used, y, size * 1.1, rune, w - used),
  ];
};
const titleText = (d: WitchDoc, side: Side) =>
  shown(d, side, 'title') ? d.text.title.trim() || S.unknown : S.unknown;

/** 圖鑑：羊皮紙、雙線框 */
function atlas(d: WitchDoc, side: Side, image: WitchImage | null): Picture {
  const [a, , c, k] = d.figure.colors;
  const ink = mix(k, '#2b1c0e', 0.5);
  const tone = mix(a, ink, 0.35);
  const P = { x: 92, y: 96, w: 610, h: 808 };
  const X = 772;
  const wide = W - X - 104;
  const top = 304;
  const step = (H - 112 - top) / ROWS.length;
  const corner = (x: number, y: number, r: number): Shape => ({
    type: 'group',
    x,
    y,
    rotate: r,
    items: [
      path(
        'M0 0C46 6 60 20 66 66C40 60 22 44 0 0ZM8 34C14 58 34 70 40 96C16 84 6 64 8 34ZM34 8C58 14 70 34 96 40C84 16 64 6 34 8Z',
        { fill: tone },
      ),
    ],
  });
  return {
    width: W,
    height: H,
    background: mix(k, '#1a120b', 0.5),
    items: [
      {
        type: 'group',
        x: 22,
        y: 22,
        items: paperSheet(W - 44, H - 44, { color: '#ecdfc0', wear: 42, seed: d.figure.seed }, [
          {
            type: 'group',
            x: -22,
            y: -22,
            items: [
              rect(54, 54, W - 108, H - 108, { stroke: tone, width: 5 }),
              rect(66, 66, W - 132, H - 132, { stroke: tone, width: 1.6 }),
              rect(P.x, P.y, P.w, P.h, { fill: '#f6edd6' }),
              circle(P.x + P.w / 2, P.y + 370, 300, {
                fill: radial(P.x + P.w / 2, P.y + 370, 300, [0, alpha(c, 0.32)], [1, alpha(c, 0)]),
              }),
              {
                type: 'group',
                clip: `M${P.x} ${P.y}h${P.w}v${P.h}h${-P.w}Z`,
                items: [
                  path(
                    Array.from({ length: 40 }, (_, i) => {
                      const q = (Math.PI * 2 * i) / 40;
                      const [cx, cy] = [P.x + P.w / 2, P.y + 370];
                      return `M${cx + Math.cos(q) * 300} ${cy + Math.sin(q) * 300}L${cx + Math.cos(q) * (i % 2 ? 330 : 350)} ${cy + Math.sin(q) * (i % 2 ? 330 : 350)}`;
                    }).join(''),
                    { stroke: alpha(tone, 0.5), width: 2.4 },
                  ),
                ],
              },
              {
                type: 'group',
                clip: `M${P.x} ${P.y}h${P.w}v${P.h}h${-P.w}Z`,
                items: [portrait(d, side, image, P.x + 14, P.y + 40, P.w - 28, 650, ink)],
              },
              path(`M${P.x} ${P.y + 706}H${P.x + P.w}`, { stroke: tone, width: 2.4 }),
              ...runeLine(
                d.runes || 'WITCH',
                P.x + P.w / 2,
                P.y + 757,
                74,
                tone,
                P.w - 60,
                'middle',
              ),
              rect(P.x, P.y, P.w, P.h, { stroke: tone, width: 4 }),
              corner(P.x + 6, P.y + 6, 0),
              corner(P.x + P.w - 6, P.y + 6, 90),
              ...(d.number.trim()
                ? [
                    text(`No. ${d.number.trim()}`, W - 104, 106, 28, {
                      anchor: 'end',
                      fill: tone,
                      family: HAND,
                    }),
                  ]
                : []),
              text(titleText(d, side), X, 166, fitSize(titleText(d, side), 82, wide), {
                fill: ink,
                family: HAND,
                weight: 700,
              }),
              ...nameShapes(d, side, X + 4, 244, wide, 40, tone, tone, HAND),
              path(`M${X} 288H${W - 104}M${X} 294H${W - 104}`, { stroke: tone, width: 1.8 }),
              ...ROWS.flatMap((f, i) => [
                ...(i
                  ? [
                      line(X, top + i * step, W - 104, top + i * step, {
                        stroke: tone,
                        width: 1.6,
                        dash: [2, 8],
                        cap: 'round',
                      }),
                    ]
                  : []),
                ...row(d, side, f, {
                  x: X,
                  y: top + i * step,
                  w: wide,
                  h: step,
                  label: tone,
                  ink,
                  rune: mix(tone, '#ecdfc0', 0.25),
                  family: HAND,
                  size: 29,
                }),
              ]),
            ],
          },
        ]),
      },
    ],
  };
}
/** 黑頁：聚光燈、直的魔女文字 */
function black(d: WitchDoc, side: Side, image: WitchImage | null): Picture {
  const [a, b, c] = d.figure.colors;
  const bright = lightness(a) > 0.45 ? a : mix(a, '#ffffff', 0.38);
  const accent = lightness(c) > 0.45 ? c : mix(c, '#ffffff', 0.45);
  const X = 812;
  const wide = W - X - 72;
  const top = 316;
  const step = (H - 56 - top) / ROWS.length;
  return {
    width: W,
    height: H,
    background: '#0b090f',
    items: [
      circle(392, 486, 340, {
        fill: radial(
          404,
          470,
          372,
          [0, mix(b, '#ffffff', 0.5)],
          [0.86, mix(b, a, 0.35)],
          [1, mix(a, '#000000', 0.2)],
        ),
      }),
      path(polygon(star(392, 486, 378, 60, 0.975)), { stroke: accent, width: 2 }),
      circle(392, 486, 354, { stroke: bright, width: 3 }),
      portrait(d, side, image, 72, 96, 640, 742, '#0b090f'),
      ...runeLine(
        Array.from({ length: 6 }, () => d.runes || 'WITCH')
          .join(' ')
          .slice(0, 40),
        40,
        954,
        40,
        accent,
        700,
      ),
      ...(d.number.trim()
        ? [
            text(d.number.trim(), W - 70, 120, 150, {
              anchor: 'end',
              fill: alpha(bright, 0.24),
              family: PICTURE_SERIF,
              weight: 900,
            }),
          ]
        : []),
      text(titleText(d, side), X, 158, fitSize(titleText(d, side), 88, wide), {
        fill: '#ffffff',
        family: PICTURE_SERIF,
        weight: 900,
      }),
      ...nameShapes(d, side, X + 4, 244, wide, 42, bright, accent, PICTURE_SERIF),
      rect(X, 294, 120, 6, { fill: accent }),
      ...ROWS.flatMap((f, i) => [
        ...(i
          ? [
              line(X, top + i * step, W - 72, top + i * step, {
                stroke: '#ffffff',
                width: 1.4,
                opacity: 0.2,
              }),
            ]
          : []),
        ...row(d, side, f, {
          x: X,
          y: top + i * step,
          w: wide,
          h: step,
          label: accent,
          ink: '#f4f0f8',
          rune: mix(bright, '#0b090f', 0.25),
          family: PICTURE_SERIF,
          size: 28,
        }),
      ]),
    ],
  };
}
/** 剪貼：花紋紙上貼滿撕下來的紙條 */
function scrap(d: WitchDoc, side: Side, image: WitchImage | null): Picture {
  const [a, b, c, k] = d.figure.colors;
  const r = createRandom(`scrap-${d.figure.seed}`);
  const p = mix(b, '#ffffff', 0.86);
  const ink = { a, b, c, p, k };
  const deep = lightness(a) > 0.5 ? mix(a, k, 0.5) : a;
  const slip = (
    x: number,
    y: number,
    w: number,
    h: number,
    turn: number,
    fill: string,
    seed: string,
    items: readonly Shape[],
    rough = 7,
  ): Shape => ({
    type: 'group',
    x: x + w / 2,
    y: y + h / 2,
    rotate: turn,
    items: [
      {
        type: 'group',
        x: -w / 2,
        y: -h / 2,
        items: [
          ...shadow(4, 6, w - 8, h - 8, { size: 12, opacity: 0.3 }),
          path(raggedEdge(w, h, rough, seed), { fill }),
          ...items,
        ],
      },
    ],
  });
  const tape = (x: number, y: number, turn: number, fill: string): Shape => ({
    type: 'group',
    x,
    y,
    rotate: turn,
    items: [
      path('M-52 -15L-46 -8L-52 0L-46 8L-52 15L52 15L46 8L52 0L46 -8L52 -15Z', {
        fill,
        opacity: 0.82,
      }),
    ],
  });
  const n = 64;
  let checks = '';
  for (let y = 0; y < H; y += n)
    for (let x = (y / n) % 2 ? n : 0; x < W; x += n * 2) checks += `M${x} ${y}h${n}v${n}h${-n}Z`;
  const X = 790;
  const wide = 742;
  const top = 296;
  const step = (H - 44 - top) / ROWS.length;
  const bits: readonly PropId[] = ['scissors', 'button', 'eye', 'key', 'moth', 'rose'];
  return {
    width: W,
    height: H,
    background: mix(a, k, 0.25),
    items: [
      path(checks, { fill: mix(a, k, 0.42) }),
      slip(
        48,
        60,
        664,
        868,
        -1.6,
        p,
        'photo',
        [
          rect(30, 30, 604, 720, { fill: mix(b, '#ffffff', 0.35) }),
          {
            type: 'group',
            clip: 'M30 30H634V750H30Z',
            items: [
              path(polygon(star(332, 372, 420, 14, 0.62)), {
                fill: mix(c, '#ffffff', 0.55),
                opacity: 0.7,
              }),
              path(
                Array.from(
                  { length: 30 },
                  (_, i) =>
                    `M${30 + (i % 6) * 118 + (Math.floor(i / 6) % 2) * 59} ${62 + Math.floor(i / 6) * 160}h16v16h-16Z`,
                ).join(''),
                { fill: a, opacity: 0.35 },
              ),
              portrait(d, side, image, 44, 48, 576, 690, k),
            ],
          },
          ...runeLine(d.runes || 'WITCH', 332, 806, 80, deep, 580, 'middle'),
        ],
        4,
      ),
      tape(122, 74, -38, c),
      tape(650, 60, 34, c),
      slip(X - 26, 40, wide + 30, 138, 0.8, k, 'title', [
        text(titleText(d, side), 40, 70, fitSize(titleText(d, side), 78, wide - 70), {
          fill: p,
          family: HAND,
          weight: 700,
        }),
      ]),
      slip(
        X + 6,
        188,
        wide - 40,
        88,
        -0.7,
        c,
        'name',
        nameShapes(d, side, 30, 45, wide - 100, 40, k, k, HAND),
      ),
      ...ROWS.map((f, i) =>
        slip(
          X - 10 + r.signed() * 9,
          top + i * step,
          wide + 16,
          step - 10,
          r.signed() * 0.9,
          i % 2 ? mix(b, '#ffffff', 0.62) : p,
          `row-${i}`,
          row(d, side, f, {
            x: 34,
            y: 0,
            w: wide - 44,
            h: step - 10,
            label: deep,
            ink: k,
            rune: mix(deep, k, 0.35),
            family: HAND,
            size: 28,
          }),
          6,
        ),
      ),
      ...(d.number.trim()
        ? [
            {
              type: 'group' as const,
              x: 664,
              y: 716,
              rotate: 9,
              items: [
                path(polygon(star(0, 0, 84, 18, 0.88)), { fill: c }),
                text(d.number.trim(), 0, 2, fitSize(d.number.trim(), 58, 110), {
                  anchor: 'middle',
                  fill: k,
                  family: HAND,
                  weight: 700,
                }),
              ],
            },
          ]
        : []),
      ...bits.map((id, i): Shape => {
        const at = [
          [742, 960],
          [1560, 40],
          [742, 26],
          [40, 960],
          [1566, 972],
          [28, 34],
        ][i]!;
        return {
          type: 'group',
          x: at[0]!,
          y: at[1]!,
          rotate: r.signed() * 40,
          scale: 0.9,
          items: propShapes(id, ink),
        };
      }),
    ],
  };
}
export const witchPicture = (d: WitchDoc, side: Side, image: WitchImage | null): Picture =>
  ({ atlas, black, scrap })[d.style](d, side, image);
/** 只有造型，透明底（拿去當立繪或棋子） */
export function figurePicture(d: WitchDoc): Picture {
  const b = FIGURE_BOX;
  return {
    width: b.right - b.left,
    height: b.bottom - b.top,
    items: [{ type: 'group', x: -b.left, y: -b.top, items: witchFigure(d.figure) }],
  };
}
