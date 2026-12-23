import {
  han,
  lunar,
  lunarCell,
  lunarDay,
  MONTH_EN,
  monthGrid,
  WEEK,
  WEEK_EN,
  weekday,
  yearText,
} from '@/core/civilDate';
import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  type Pt,
  path,
  polygon,
  rect,
  smooth,
  star,
  text,
  vertical,
} from '@/core/vector/kit';
import { HAND_FONT, mistyPhoto, paperSheet } from '@/core/vector/paper';
import type { CalendarDoc, Look, Mark } from './model';

const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
const mid = { anchor: 'middle' } as const;
const SKIN: Record<Look, { paper: string; ink: string; soft: string; line: string }> = {
  plain: { paper: '#ffffff', ink: '#22252b', soft: '#7a808a', line: '#d5d9df' },
  shop: { paper: '#f7efdb', ink: '#2a221a', soft: '#8b7757', line: '#cdb98f' },
  dark: { paper: '#22252c', ink: '#eceae3', soft: '#9a9fab', line: '#454a55' },
};
const PAD = 40;
const [W, H] = [1080, 1360];
/** 一格的位置（整張圖的座標） */
export function layout(d: CalendarDoc) {
  const rows = monthGrid(d.year, d.month, d.monday ? 1 : 0);
  const top = d.top === 'none' ? 230 : 660;
  const bottom = H - 96;
  const cw = (W - 100) / 7;
  const ch = (bottom - top) / rows.length;
  return {
    rows,
    top,
    cw,
    ch,
    cell: (day: number): { x: number; y: number; w: number; h: number } | null => {
      for (const [r, row] of rows.entries()) {
        const c = row.indexOf(day);
        if (day > 0 && c >= 0) return { x: 50 + c * cw, y: top + r * ch, w: cw, h: ch };
      }
      return null;
    },
  };
}
export const PAGE = PAD;
/** 手畫的記號 */
function mark(
  kind: Mark,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string,
  seed: string,
): Shape[] {
  const r = createRandom(`mark-${seed}`);
  const p = { stroke: color, width: 5.5, cap: 'round', join: 'round' } as const;
  if (kind === 'ring') {
    const pts: Pt[] = [];
    const a0 = r.range(-2.4, -1.6);
    for (let i = 0; i <= 15; i++) {
      const a = a0 + (i / 13) * Math.PI * 2;
      const k = 1 + (i / 15) * 0.1 + r.signed() * 0.025;
      pts.push([cx + Math.cos(a) * w * 0.4 * k, cy + Math.sin(a) * h * 0.36 * k]);
    }
    return [path(smooth(pts), p)];
  }
  if (kind === 'cross') {
    const [x, y] = [w * 0.33, h * 0.32];
    const j = () => r.signed() * 5;
    return [
      path(
        `M${cx - x + j()} ${cy - y + j()}Q${cx + j()} ${cy + j()} ${cx + x + j()} ${cy + y + j()}M${cx + x + j()} ${cy - y + j()}Q${cx + j()} ${cy + j()} ${cx - x + j()} ${cy + y + j()}`,
        p,
      ),
    ];
  }
  if (kind === 'star') {
    const s = star(
      cx + w * 0.27,
      cy - h * 0.27,
      Math.min(w, h) * 0.17,
      5,
      undefined,
      -90 + r.signed() * 9,
    );
    return [path(polygon([0, 2, 4, 1, 3].map((i) => s[i]!)), { ...p, width: 4 })];
  }
  const y = cy + h * 0.12;
  return [
    path(
      `M${cx - w * 0.33} ${y}Q${cx} ${y + 7 + r.signed() * 5} ${cx + w * 0.35} ${y - 3}M${cx - w * 0.26} ${y + 10}Q${cx} ${y + 16} ${cx + w * 0.3} ${y + 7}`,
      p,
    ),
  ];
}
const stroke = (x: number, y: number, w: number, h: number, color: string, seed: string): Shape => {
  const r = createRandom(`strike-${seed}`);
  return path(
    `M${x + w * 0.16} ${y + h * r.range(0.68, 0.8)}Q${x + w * 0.5} ${y + h * r.range(0.4, 0.55)} ${x + w * 0.86} ${y + h * r.range(0.16, 0.28)}`,
    { stroke: color, width: 4.5, cap: 'round', opacity: 0.85 },
  );
};
const red = (d: CalendarDoc, w: number) => w === 0 || (w === 6 && d.look === 'plain');
function month(d: CalendarDoc): Shape[] {
  const k = SKIN[d.look];
  const L = layout(d);
  const year = yearText(d.year, d.era);
  const head = d.top === 'none' ? 40 : 480;
  const shop = d.shop.trim();
  const order = d.monday ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  const names = d.look === 'plain' ? WEEK_EN : WEEK;
  const l0 = d.lunar ? lunar(d.year, d.month, 1) : null;
  return [
    ...(d.top === 'photo'
      ? [...mistyPhoto(0, 0, W, 440, d.seed, d.accent)]
      : d.top === 'emblem'
        ? [
            rect(0, 0, W, 440, {
              fill: linear(
                0,
                0,
                0,
                440,
                [0, mix(d.accent, '#000000', 0.1)],
                [1, mix(d.accent, '#000000', 0.45)],
              ),
            }),
            circle(W / 2, 214, 168, { stroke: '#ffffff', width: 3, opacity: 0.35 }),
            emblem(d.emblem, W / 2, 214, 262, { fill: '#ffffff' }),
          ]
        : []),
    ...(shop && d.top !== 'none'
      ? [
          rect(0, 380, W, 60, {
            fill: d.look === 'shop' ? d.accent : '#000000',
            opacity: d.look === 'shop' ? 0.92 : 0.45,
          }),
          text(shop, W / 2, 411, fitSize(shop, 33, W - 120), {
            ...mid,
            weight: 700,
            fill: '#ffffff',
            family: PICTURE_SERIF,
          }),
        ]
      : []),
    ...(d.look === 'plain'
      ? [
          text(String(d.month), 54, head + 66, 124, { weight: 700, fill: d.accent }),
          text(MONTH_EN[d.month - 1]!, 54 + (d.month > 9 ? 168 : 96), head + 42, 46, {
            weight: 700,
            fill: k.ink,
          }),
          text(
            [year, l0 ? `農曆${l0.month}` : ''].filter(Boolean).join('　'),
            54 + (d.month > 9 ? 168 : 96),
            head + 92,
            27,
            { fill: k.soft },
          ),
        ]
      : [
          text(`${han(d.month)}月`, W / 2, head + 58, 104, {
            ...mid,
            weight: 700,
            fill: d.accent,
            family: PICTURE_SERIF,
          }),
          text(year, 54, head + 74, 38, { weight: 700, fill: k.ink, family: PICTURE_SERIF }),
          ...(l0
            ? [
                text(`農曆${l0.month}`, W - 54, head + 74, 34, {
                  anchor: 'end',
                  fill: k.soft,
                  family: PICTURE_SERIF,
                }),
              ]
            : []),
        ]),
    ...(shop && d.top === 'none'
      ? [text(shop, W - 54, 60, 24, { anchor: 'end', fill: k.soft })]
      : []),
    ...order.map((w, i) =>
      text(names[w]!, 50 + (i + 0.5) * L.cw, L.top - 30, d.look === 'plain' ? 24 : 32, {
        ...mid,
        weight: 700,
        fill: red(d, w) ? d.accent : k.ink,
      }),
    ),
    line(50, L.top - 4, W - 50, L.top - 4, { stroke: k.ink, width: 3 }),
    ...L.rows.flatMap((row, r) =>
      row.flatMap((day, c): Shape[] => {
        const [x, y] = [50 + c * L.cw, L.top + r * L.ch];
        const w = order[c]!;
        const box = rect(x, y, L.cw, L.ch, { stroke: k.line, width: 1.6 });
        if (!day) return [box];
        const big = Math.min(58, L.ch * 0.52);
        return [
          box,
          text(String(day), x + L.cw / 2, y + L.ch * (d.lunar ? 0.4 : 0.48), big, {
            ...mid,
            weight: 700,
            fill: red(d, w) ? d.accent : k.ink,
            family: d.look === 'shop' ? PICTURE_SERIF : undefined,
          }),
          ...(d.lunar
            ? [
                text(
                  lunarCell(d.year, d.month, day),
                  x + L.cw / 2,
                  y + L.ch * 0.8,
                  Math.min(21, L.ch * 0.2),
                  { ...mid, fill: k.soft },
                ),
              ]
            : []),
        ];
      }),
    ),
    ...(d.memo.trim()
      ? [
          text(d.memo.trim(), W / 2, H - 50, fitSize(d.memo.trim(), 27, W - 110), {
            ...mid,
            fill: k.soft,
            family: d.look === 'shop' ? PICTURE_SERIF : undefined,
          }),
        ]
      : []),
    ...Array.from({ length: d.crossed }, (_, i) => i + 1).flatMap((day) => {
      const c = L.cell(day);
      return c ? [stroke(c.x, c.y, c.w, c.h, d.pen, `${d.seed}-${day}`)] : [];
    }),
    ...d.marks.flatMap((m): Shape[] => {
      const c = L.cell(m.day);
      if (!c) return [];
      const n = m.note.trim();
      return [
        ...(m.kind
          ? mark(m.kind, c.x + c.w / 2, c.y + c.h * 0.44, c.w, c.h, d.pen, `${d.seed}-${m.day}`)
          : []),
        ...(n
          ? [
              {
                type: 'group',
                x: c.x + c.w / 2,
                y: c.y + c.h * 0.82,
                rotate: -5,
                items: [
                  text(n, 0, 0, fitSize(n, 31, c.w * 1.14), {
                    ...mid,
                    fill: d.pen,
                    family: HAND,
                    stroke: k.paper,
                    width: 7,
                  }),
                ],
              } as Shape,
            ]
          : []),
      ];
    }),
  ];
}
function page(d: CalendarDoc): Shape[] {
  const k = SKIN[d.look];
  const w = weekday(d.year, d.month, d.day);
  const main = red(d, w) || d.look === 'shop' ? d.accent : k.ink;
  const l = d.lunar ? lunar(d.year, d.month, d.day) : null;
  const year = yearText(d.year, d.era);
  const m = d.marks.find((v) => v.day === d.day);
  const col = (label: string, body: string, x: number, color: string): Shape[] => [
    circle(x, 1052, 44, { fill: color }),
    text(label, x, 1054, 52, { ...mid, weight: 700, fill: k.paper, family: PICTURE_SERIF }),
    ...body
      .split(/[、,，\s]+/)
      .filter(Boolean)
      .slice(0, 4)
      .flatMap((t, i) =>
        text(t, x + 74, 1024 + i * 44, 34, { fill: k.ink, family: PICTURE_SERIF }),
      ),
  ];
  return [
    rect(0, 0, W, 84, { fill: mix(d.accent, '#000000', 0.25) }),
    ...[W * 0.3, W * 0.7].map((x) => circle(x, 42, 14, { fill: '#1a1a1a' })),
    text(year, 60, 146, 42, { weight: 700, fill: k.ink, family: PICTURE_SERIF }),
    text(`${d.month} 月`, W / 2, 158, 80, {
      ...mid,
      weight: 700,
      fill: main,
      family: PICTURE_SERIF,
    }),
    text(MONTH_EN[d.month - 1]!, W - 60, 146, 38, {
      anchor: 'end',
      fill: k.ink,
      family: PICTURE_SERIF,
    }),
    line(50, 226, W - 50, 226, { stroke: main, width: 5 }),
    text(String(d.day), W / 2, 540, 560, {
      ...mid,
      weight: 700,
      fill: main,
      family: PICTURE_SERIF,
    }),
    ...vertical(`星期${WEEK[w]}`, W - 100, 330, 72, {
      weight: 700,
      fill: main,
      family: PICTURE_SERIF,
      pitch: 82,
    }),
    ...(l
      ? vertical(`農曆${l.month}${lunarDay(l.day)}`, 100, 330, 48, {
          fill: k.ink,
          family: PICTURE_SERIF,
          pitch: 56,
        })
      : []),
    line(50, 890, W - 50, 890, { stroke: main, width: 5 }),
    ...(d.shop.trim()
      ? [
          text(d.shop.trim(), W / 2, 936, fitSize(d.shop.trim(), 34, W - 200), {
            ...mid,
            fill: k.soft,
            family: PICTURE_SERIF,
          }),
        ]
      : []),
    ...col('宜', d.good, 130, d.accent),
    ...col('忌', d.bad, W / 2 + 90, k.ink),
    line(W / 2, 985, W / 2, 1210, { stroke: k.line, width: 2 }),
    line(50, 1240, W - 50, 1240, { stroke: k.line, width: 2 }),
    ...(d.memo.trim()
      ? [
          text(d.memo.trim(), W / 2, 1290, fitSize(d.memo.trim(), 32, W - 140), {
            ...mid,
            fill: k.ink,
            family: PICTURE_SERIF,
          }),
        ]
      : []),
    ...(m?.kind
      ? mark(
          m.kind,
          W / 2,
          560,
          m.kind === 'star' ? 900 : 820,
          m.kind === 'line' ? 1000 : 780,
          d.pen,
          `${d.seed}`,
        ).map((s) => ({ ...s, width: 15 }) as Shape)
      : []),
    ...(m?.note.trim()
      ? [
          {
            type: 'group',
            x: W / 2,
            y: 800,
            rotate: -7,
            items: [
              text(m.note.trim(), 0, 0, fitSize(m.note.trim(), 128, W * 0.76), {
                ...mid,
                fill: d.pen,
                family: HAND,
                stroke: k.paper,
                width: 18,
              }),
            ],
          } as Shape,
        ]
      : []),
  ];
}
/** 深色的紙上，太暗的紅字與筆跡調亮才看得到 */
const onDark = (d: CalendarDoc): CalendarDoc =>
  d.look === 'dark'
    ? { ...d, accent: mix(d.accent, '#ffffff', 0.28), pen: mix(d.pen, '#ffffff', 0.35) }
    : d;
export function calendarPicture(doc: CalendarDoc): Picture {
  const d = onDark(doc);
  const k = SKIN[d.look];
  return {
    width: W + PAD * 2,
    height: H + PAD * 2,
    items: [
      ...[5, 4, 3, 2, 1].map((i) =>
        rect(PAD - i * 2, PAD + 6 - i, W + i * 4, H + i * 4, {
          fill: '#000000',
          opacity: 0.035,
          radius: 8,
        }),
      ),
      /* 後面還有幾張 */
      ...[3, 2, 1].map((i) =>
        rect(PAD + i * 2, PAD + i * 5, W - i * 4, H, { fill: mix(k.paper, '#000000', 0.06 * i) }),
      ),
      {
        type: 'group',
        x: PAD,
        y: PAD,
        items: paperSheet(
          W,
          H,
          { color: k.paper, wear: d.wear, seed: `cal${d.seed}` },
          d.mode === 'month' ? month(d) : page(d),
        ),
      },
    ],
  };
}
