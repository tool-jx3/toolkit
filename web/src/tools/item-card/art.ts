import {
  estimateTextWidth,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  type Bitmap,
  circle,
  coverImage,
  fitSize,
  line,
  linear,
  mix,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { Card, CardDoc, Frame } from './model';
import { plateShapes } from './plate';
import { KIND_LABEL, statRows } from './strings';

/** 6.3 × 8.8 公分，1 公釐 = 10 */
export const [CW, CH] = [630, 880];
const mid = { anchor: 'middle' } as const;
const outline = (w: number, h: number, r: number) =>
  `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
const PAPER: Record<Frame, { face: string; ink: string; soft: string }> = {
  plain: { face: '#ffffff', ink: '#24262c', soft: '#6b7078' },
  ornate: { face: '#f6ecd2', ink: '#2b2118', soft: '#7a6548' },
  dark: { face: '#20222b', ink: '#eceae2', soft: '#a7a9b4' },
};
/** 說明縮到放得下的字級與換行 */
function fitBody(
  body: string,
  inner: number,
  room: number,
): { s: number; rows: { t: string; gap: boolean }[] } {
  const wrap = (n: number) => {
    const rows: { t: string; gap: boolean }[] = [];
    for (const p of body.split('\n')) {
      /* 句尾的「。」」會掛在行外：掛太多就換窄一點，不要碰到框 */
      const hung = wrapEstimated(p, n, inner);
      const list = hung.some((t) => estimateTextWidth(t, n) > inner + 12)
        ? wrapEstimated(p, n, inner - n * 1.2)
        : hung;
      for (const [i, t] of list.entries()) rows.push({ t, gap: i === list.length - 1 });
    }
    return rows;
  };
  const tall = (rows: { gap: boolean }[], n: number) =>
    rows.reduce((a, r) => a + n * (r.gap ? 1.78 : 1.42), 0);
  let s = 33;
  let rows = wrap(s);
  while (tall(rows, s) > room && s > 11) {
    s -= 0.8;
    rows = wrap(s);
  }
  return { s, rows };
}
/** 插圖可以用的高度，大的先試 */
const PLATES = [420, 380, 340, 300, 260, 220, 180] as const;
/** 一張卡，左上角在 (0, 0) */
export function cardShapes(d: CardDoc, c: Card, img: Bitmap | null): Shape[] {
  const P = PAPER[d.frame];
  const m = 26;
  const inner = CW - m * 2 - 36;
  const x0 = m + 18;
  const dark = mix(c.color, '#000000', 0.3);
  const tint = d.frame === 'dark' ? mix(c.color, '#ffffff', 0.4) : c.color;
  const items: Shape[] = [
    rect(0, 0, CW, CH, { fill: c.color }),
    rect(0, 0, CW, CH, { fill: linear(0, 0, CW, CH, [0, '#ffffff22'], [1, '#00000033']) }),
    rect(m, m, CW - m * 2, CH - m * 2, { fill: P.face, radius: 16 }),
  ];
  /* 標題列 */
  const name = c.name.trim() || '（沒有名字）';
  items.push(
    path(
      `M${m} ${m + 16}Q${m} ${m} ${m + 16} ${m}H${CW - m - 16}Q${CW - m} ${m} ${CW - m} ${m + 16}V126H${m}Z`,
      {
        fill: linear(0, m, 0, 126, [0, mix(c.color, '#ffffff', 0.1)], [1, dark]),
      },
    ),
    circle(CW - m - 54, 76, 37, { fill: P.face, stroke: dark, width: 4 }),
    emblem(c.icon, CW - m - 54, 76, 48, { fill: dark }),
    text(name, x0, c.type.trim() ? 64 : 76, fitSize(name, 44, inner - 92), {
      weight: 700,
      fill: '#ffffff',
      family: PICTURE_SERIF,
    }),
    text(c.type.trim(), x0, 102, fitSize(c.type.trim(), 21, inner - 92), {
      fill: '#ffffff',
      opacity: 0.86,
    }),
  );
  const flavor = c.flavor.trim();
  const flavorRows = flavor ? wrapEstimated(flavor, 23, inner) : [];
  const bottom =
    CH - m - 44 - (c.boxes ? 62 : 0) - (flavorRows.length ? flavorRows.length * 32 + 16 : 0);
  const stats = statRows(c.stats);
  const statH = (y: number): number => Math.min(42, ((bottom - y) * 0.5) / stats.length);
  const body = c.body.trim();
  /** 從 y 開始排：說明能用多大的字 */
  const fitAt = (y: number): number =>
    body
      ? fitBody(body, inner, bottom - y - (stats.length ? stats.length * statH(y) + 32 : 0)).s
      : 33;
  let y = 142;
  if (img || d.plate) {
    const w = CW - m * 2;
    /* 插圖：字不會因此變小太多的最大高度；太多字就不畫 */
    const h = img
      ? 214
      : (PLATES.find((p) => fitAt(142 + p) >= Math.min(27, fitAt(142)) && statH(142 + p) >= 30) ??
        0);
    if (h) {
      items.push(
        img
          ? coverImage(img, m, 126, w, h)
          : { type: 'group', x: m, y: 126, items: plateShapes(c.kind, c.icon, c.color, w, h) },
        line(m, 126 + h, CW - m, 126 + h, { stroke: dark, width: 4 }),
      );
      y = 126 + h + 16;
    }
  }
  const pictured = y > 142;
  if (stats.length) {
    /* 兩欄排得下就排兩欄 */
    const h = statH(y);
    stats.forEach(([a, b], i) => {
      const cy = y + (i + 0.5) * h;
      if (i % 2 === 0)
        items.push(
          rect(m + 8, cy - h / 2, CW - m * 2 - 16, h, { fill: tint, opacity: 0.12, radius: 5 }),
        );
      items.push(
        text(a, x0, cy, fitSize(a, h * 0.6, inner * 0.32), { weight: 700, fill: tint }),
        text(b, x0 + inner * 0.35, cy, fitSize(b, h * 0.62, inner * 0.65), { fill: P.ink }),
      );
    });
    y += stats.length * h + 12;
    items.push(
      path(
        polygon([
          [m + 8, y],
          [CW - m - 8, y + 3],
          [m + 8, y + 6],
        ]),
        { fill: tint },
      ),
    );
    y += 20;
  }
  /* 說明：縮到放得下 */
  if (body) {
    const { s, rows } = fitBody(body, inner, bottom - y);
    for (const r of rows) {
      const head = /^([^：:]{1,9})([：:])(.*)$/.exec(r.t);
      const first = rows.indexOf(r) === 0 || rows[rows.indexOf(r) - 1]!.gap;
      if (head && first && c.kind !== 'clue') {
        /* 「群體戰術：…」前面的名稱加粗 */
        const w = [...head[1]!].reduce(
          (a, ch) => a + ((ch.codePointAt(0) ?? 0) > 0x2e7f ? s : s * 0.58),
          0,
        );
        items.push(
          text(head[1]!, x0, y + s * 0.7, s, { weight: 700, fill: tint }),
          text(`${head[2]}${head[3]}`, x0 + w, y + s * 0.7, s, { fill: P.ink }),
        );
      } else items.push(text(r.t, x0, y + s * 0.7, s, { fill: P.ink }));
      y += s * (r.gap ? 1.78 : 1.42);
    }
  } else if (!stats.length && !pictured)
    items.push({
      type: 'group',
      opacity: 0.16,
      items: [emblem(c.icon, CW / 2, (y + bottom) / 2, 240, { fill: tint })],
    });
  flavorRows.forEach((l, i) => {
    items.push(
      text(l, CW / 2, bottom + 14 + i * 32 + 12, 23, {
        ...mid,
        fill: P.soft,
        family: PICTURE_SERIF,
      }),
    );
  });
  if (c.boxes) {
    const by = CH - m - 44 - 32;
    const label = c.boxLabel.trim();
    const lw = label ? Math.min(150, [...label].length * 23 + 14) : 0;
    const s = Math.min(34, (inner - lw) / c.boxes - 9);
    items.push(
      line(x0, by - 28, CW - x0, by - 28, { stroke: P.soft, width: 1.4, opacity: 0.5 }),
      text(label, x0, by, fitSize(label, 22, lw), { weight: 700, fill: tint }),
      ...Array.from({ length: c.boxes }, (_, i) =>
        rect(x0 + lw + i * (s + 9), by - s / 2, s, s, { stroke: P.ink, width: 2.4, radius: 4 }),
      ),
    );
  }
  items.push(
    text(KIND_LABEL[c.kind], CW / 2, CH - m - 21, 19, { ...mid, weight: 700, fill: tint }),
    line(x0, CH - m - 21, CW / 2 - 64, CH - m - 21, { stroke: tint, width: 1.6, opacity: 0.6 }),
    line(CW / 2 + 64, CH - m - 21, CW - x0, CH - m - 21, {
      stroke: tint,
      width: 1.6,
      opacity: 0.6,
    }),
  );
  if (d.frame === 'ornate')
    items.push(
      rect(m + 7, m + 7, CW - m * 2 - 14, CH - m * 2 - 14, {
        stroke: '#e6c878',
        width: 2.2,
        radius: 11,
        opacity: 0.9,
      }),
      ...[
        [m, m],
        [CW - m, m],
        [m, CH - m],
        [CW - m, CH - m],
      ].flatMap(([x, yy]) => [
        circle(x!, yy!, 15, { fill: dark, stroke: '#e6c878', width: 3 }),
        path(polygon(star(x!, yy!, 9, 4)), { fill: '#e6c878' }),
      ]),
    );
  return [
    { type: 'group', clip: outline(CW, CH, 30), items },
    path(outline(CW, CH, 30), { stroke: '#00000040', width: 2 }),
  ];
}
export function backShapes(d: CardDoc): Shape[] {
  const c = d.backColor;
  const gold = '#e0c585';
  const back = d.back.trim();
  const rays = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return `M${CW / 2 + Math.cos(a) * 150} ${CH / 2 + Math.sin(a) * 150}L${CW / 2 + Math.cos(a) * (i % 2 ? 560 : 330)} ${CH / 2 + Math.sin(a) * (i % 2 ? 560 : 330)}`;
  }).join('');
  return [
    {
      type: 'group',
      clip: outline(CW, CH, 30),
      items: [
        rect(0, 0, CW, CH, { fill: c }),
        rect(0, 0, CW, CH, {
          fill: radial(CW / 2, CH / 2, 560, [0, '#ffffff2e'], [1, '#00000055']),
        }),
        path(rays, { stroke: gold, width: 2, opacity: 0.35 }),
        rect(28, 28, CW - 56, CH - 56, { stroke: gold, width: 5, radius: 16 }),
        rect(42, 42, CW - 84, CH - 84, { stroke: gold, width: 1.8, radius: 10 }),
        circle(CW / 2, CH / 2, 148, { fill: c, stroke: gold, width: 5 }),
        circle(CW / 2, CH / 2, 132, { stroke: gold, width: 1.8 }),
        emblem(d.backIcon, CW / 2, CH / 2, 170, { fill: gold }),
        ...(back
          ? [116, CH - 116].map((y) =>
              text(back, CW / 2, y, fitSize(back, 40, CW - 150), {
                ...mid,
                weight: 700,
                fill: gold,
                family: PICTURE_SERIF,
              }),
            )
          : []),
      ],
    },
    path(outline(CW, CH, 30), { stroke: '#00000040', width: 2 }),
  ];
}
export type Images = (c: Card) => Bitmap | null;
export const cardPicture = (d: CardDoc, c: Card, img: Images): Picture => ({
  width: CW,
  height: CH,
  items: cardShapes(d, c, img(c)),
});
export const backPicture = (d: CardDoc): Picture => ({
  width: CW,
  height: CH,
  items: backShapes(d),
});
/** 整疊攤開 */
export function overviewPicture(d: CardDoc, img: Images): Picture {
  const n = d.cards.length;
  const cols = Math.min(n, n <= 4 ? n : n <= 10 ? 5 : 8);
  const k = 0.62;
  const [w, h] = [CW * k + 26, CH * k + 26];
  return {
    width: Math.round(cols * w + 26),
    height: Math.round(Math.ceil(n / cols) * h + 26),
    items: d.cards.map(
      (c, i): Shape => ({
        type: 'group',
        x: 26 + (i % cols) * w,
        y: 26 + Math.floor(i / cols) * h,
        scale: k,
        items: cardShapes(d, c, img(c)),
      }),
    ),
  };
}
/** A4 一頁九張，正面一頁、卡背一頁（1 公釐 = 10） */
export function printPages(d: CardDoc, img: Images): Picture[] {
  const all = d.cards.flatMap((c) => Array.from({ length: c.copies }, () => c));
  const [pw, ph] = [2100, 2970];
  const [x0, y0] = [(pw - CW * 3) / 2, (ph - CH * 3) / 2];
  const page = (list: Shape[][], flip: boolean): Picture => ({
    width: pw,
    height: ph,
    background: '#ffffff',
    items: list.map(
      (items, i): Shape => ({
        type: 'group',
        x: x0 + (flip ? 2 - (i % 3) : i % 3) * CW,
        y: y0 + Math.floor(i / 3) * CH,
        items,
      }),
    ),
  });
  const out: Picture[] = [];
  for (let i = 0; i < all.length; i += 9) {
    const list = all.slice(i, i + 9);
    out.push(
      page(
        list.map((c) => cardShapes(d, c, img(c))),
        false,
      ),
      page(
        list.map(() => backShapes(d)),
        true,
      ),
    );
  }
  return out;
}
