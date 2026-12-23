import {
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  alpha,
  circle,
  fitSize,
  line,
  mix,
  paperGrain,
  path,
  polygon,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { BingoDoc } from './model';

/** 一張卡的大小（A5 的比例，兩張剛好一頁 A4） */
export const CARD = { w: 1050, h: 1480 };
const LOOK = {
  fresh: {
    back: '#ffffff',
    cell: '#ffffff',
    ink: '#22262e',
    soft: '#666b76',
    line: '#c9cdd6',
    family: PICTURE_FONT,
  },
  horror: {
    back: '#15161a',
    cell: '#202227',
    ink: '#ece7dc',
    soft: '#a49d90',
    line: '#4a4d55',
    family: PICTURE_SERIF,
  },
  parchment: {
    back: '#ecd9ad',
    cell: '#f8edcf',
    ink: '#3a2818',
    soft: '#7a6040',
    line: '#9b7a4c',
    family: PICTURE_SERIF,
  },
  mono: {
    back: '#ffffff',
    cell: '#ffffff',
    ink: '#000000',
    soft: '#333333',
    line: '#000000',
    family: PICTURE_FONT,
  },
} as const;
export const lookOf = (d: BingoDoc) => {
  const l = LOOK[d.style];
  return { ...l, accent: d.style === 'mono' ? '#000000' : d.accent };
};

/** 把字排進格子：從大字開始，放不下就縮小 */
export function fitText(
  t: string,
  w: number,
  h: number,
  max: number,
): { size: number; rows: string[] } {
  for (let size = max; size > 12; size -= 1) {
    const rows = wrapEstimated(t, size, w);
    /* 標點會掛在行尾，比量的寬一點；超出格子就再縮小 */
    if (rows.length * size * 1.3 > h || rows.some((v) => estimateTextWidth(v, size) > w + 16))
      continue;
    /* 行數不變時收窄一點，免得最後一行只剩一個字 */
    let even = rows;
    for (let k = w * 0.95; k > w * 0.4; k -= w * 0.05) {
      const next = wrapEstimated(t, size, k);
      if (next.length > rows.length) break;
      even = next;
    }
    return { size, rows: even };
  }
  return { size: 12, rows: wrapEstimated(t, 12, w).slice(0, Math.floor(h / 15)) };
}

export function cardPicture(d: BingoDoc, card: readonly (string | null)[], no: number): Picture {
  const { w, h } = CARD;
  const l = lookOf(d);
  const items: Shape[] = [rect(0, 0, w, h, { fill: l.back })];
  if (d.style === 'parchment')
    items.push(
      ...paperGrain(w, h, 'bingo'),
      rect(26, 26, w - 52, h - 52, { stroke: l.line, width: 4 }),
      rect(36, 36, w - 72, h - 72, { stroke: l.line, width: 1.5 }),
    );
  if (d.style === 'fresh') items.push(rect(0, 0, w, 24, { fill: l.accent }));
  if (d.style === 'horror')
    items.push(rect(24, 24, w - 48, h - 48, { stroke: alpha(l.accent, 0.7), width: 3 }));
  const m = 75;
  const W = w - m * 2;
  const title = d.title.trim() || 'BINGO';
  items.push(
    text(title, w / 2, 128, fitSize(title, 74, W), {
      anchor: 'middle',
      fill: d.style === 'horror' ? l.ink : l.accent,
      weight: 900,
      family: l.family,
    }),
  );
  const sub = d.subtitle.trim();
  if (sub)
    items.push(
      text(sub, w / 2, 204, fitSize(sub, 30, W), {
        anchor: 'middle',
        fill: l.soft,
        family: l.family,
      }),
    );
  /* BINGO 五個字母只有 5 × 5 有 */
  const cell = W / d.size;
  let top = 260;
  if (d.size === 5) {
    [...'BINGO'].forEach((c, i) => {
      items.push(
        circle(m + cell * (i + 0.5), top + 44, 40, { fill: l.accent }),
        text(c, m + cell * (i + 0.5), top + 46, 46, {
          anchor: 'middle',
          fill: l.back,
          weight: 900,
        }),
      );
    });
    top += 106;
  } else top += 40;
  card.forEach((t, i) => {
    const x = m + (i % d.size) * cell;
    const y = top + Math.floor(i / d.size) * cell;
    if (t === null) {
      items.push(
        rect(x, y, cell, cell, {
          fill: mix(l.cell, l.accent, d.style === 'mono' ? 0 : 0.16),
          stroke: l.line,
          width: 2.5,
        }),
        path(polygon(star(x + cell / 2, y + cell * 0.4, cell * 0.27, 5, 0.44)), {
          fill: l.accent,
        }),
      );
      const f = d.freeText.trim();
      if (f)
        items.push(
          text(f, x + cell / 2, y + cell * 0.8, fitSize(f, cell * 0.15, cell - 20), {
            anchor: 'middle',
            fill: l.ink,
            weight: 700,
            family: l.family,
          }),
        );
      return;
    }
    items.push(rect(x, y, cell, cell, { fill: l.cell, stroke: l.line, width: 2.5 }));
    const { size, rows } = fitText(
      t,
      cell - 22,
      cell - 22,
      d.size === 3 ? 46 : d.size === 4 ? 37 : 30,
    );
    rows.forEach((v, k) => {
      items.push(
        text(v, x + cell / 2, y + cell / 2 + (k - (rows.length - 1) / 2) * size * 1.32, size, {
          anchor: 'middle',
          fill: l.ink,
          weight: 500,
          family: l.family,
        }),
      );
    });
  });
  items.push(rect(m, top, W, W, { stroke: d.style === 'fresh' ? l.accent : l.line, width: 6 }));
  const y = h - 78;
  items.push(
    text('名字', m, y, 28, { fill: l.soft, family: l.family }),
    line(m + 72, y + 18, m + 460, y + 18, { stroke: l.soft, width: 2 }),
  );
  if (d.numbered)
    items.push(
      text(`No. ${String(no).padStart(2, '0')}`, w - m, y, 28, {
        anchor: 'end',
        fill: l.soft,
        weight: 700,
      }),
    );
  return { width: w, height: h, items };
}

/** PDF 的一頁：A4 直的一張，或 A4 橫的兩張（中間有裁切線） */
export const PAGE = { 1: { width: 210, height: 297 }, 2: { width: 297, height: 210 } } as const;
export function pages(d: BingoDoc, cards: readonly (readonly (string | null)[])[]): Picture[] {
  const all = cards.map((c, i) => cardPicture(d, c, i + 1));
  const l = lookOf(d);
  const out: Picture[] = [];
  const { w, h } = CARD;
  if (d.perPage === 1) {
    /* A4 比 A5 的比例幾乎一樣，四周留一圈白邊 */
    for (const p of all) {
      const W = w * 1.08;
      const H = (W * 297) / 210;
      out.push({
        width: W,
        height: H,
        items: [
          rect(0, 0, W, H, {
            fill: d.style === 'horror' || d.style === 'parchment' ? l.back : '#ffffff',
          }),
          { type: 'group', x: (W - w) / 2, y: (H - h) / 2, items: p.items },
        ],
      });
    }
    return out;
  }
  for (let i = 0; i < all.length; i += 2) {
    const k = 0.94;
    const W = w * 2;
    const H = (W * 210) / 297;
    const items: Shape[] = [rect(0, 0, W, H, { fill: '#ffffff' })];
    for (const [j, p] of all.slice(i, i + 2).entries())
      items.push({
        type: 'group',
        x: j * w + (w * (1 - k)) / 2,
        y: (H - h * k) / 2,
        scale: k,
        items: p.items,
      });
    items.push(line(w, 0, w, H, { stroke: '#999999', width: 1.5, dash: [8, 8] }));
    out.push({ width: W, height: H, items });
  }
  return out;
}
