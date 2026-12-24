import type { Lettering } from '@/core/lettering';
import {
  estimateTextWidth,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  path,
  polygon,
  rect,
  shadow,
  star,
  text,
  vertical,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet } from '@/core/vector/paper';
import { type Look, MAX_ITEMS, type MenuDoc } from './model';
import { type Group, type Item, parseMenu, S } from './strings';

const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
const PAD = 44;
interface Skin {
  col: number;
  size: number;
  title: number;
  family?: string;
  head: number;
}
const SKIN: Record<Exclude<Look, 'strips'>, Skin> = {
  tavern: { col: 500, size: 35, title: 92, family: PICTURE_SERIF, head: 42 },
  bistro: { col: 620, size: 31, title: 82, family: PICTURE_SERIF, head: 32 },
  cafe: { col: 470, size: 39, title: 92, family: HAND, head: 46 },
  kissa: { col: 480, size: 34, title: 132, head: 36 },
  shop: { col: 500, size: 33, title: 78, head: 34 },
};
/** 紙的顏色（舊了會偏黃，和 paperSheet 的底一樣）：挖空的細線透出來的顏色 */
const paperTone = (d: MenuDoc): string => mix(d.paper, '#b98f4f', (d.wear / 100) * 0.3);
/** 店名：照設定的寫法；沒有字型可以寫時回傳 null，改用一般的字 */
const written = (
  d: MenuDoc,
  pen: Lettering | null,
  t: string,
  [x, y, size, max]: readonly [number, number, number, number],
  fill: string,
  hole: string,
): Shape[] | null =>
  d.lettering === 'font'
    ? null
    : (pen?.line(t, x, y, size, {
        fill,
        max,
        bold: 0.17,
        ...(d.lettering === 'inline' ? { cut: hole } : {}),
      })?.shapes ?? null);
const groupsOf = (d: MenuDoc): Group[] => parseMenu(d.items, d.money, MAX_ITEMS);

/** 一個分類（標題＋品項）畫在 (0, 0)，寬 w；回傳用掉的高 */
function block(
  d: MenuDoc,
  K: Skin,
  g: Group,
  w: number,
  pen: Lettering | null,
  /** 全部分類的標題：每一條寫得一樣粗 */
  heads: string,
): { items: Shape[]; h: number } {
  const out: Shape[] = [];
  const soft = mix(d.ink, d.paper, 0.35);
  let y = 0;
  if (g.title) {
    const s = fitSize(g.title, K.head, w - 80);
    if (d.look === 'kissa') {
      /* 磚紅的圓角條，字用同一套平頭粗線 */
      const paper = paperTone(d);
      const line = pen?.line(g.title, w / 2, y + 30, K.head * 1.06, {
        fill: paper,
        max: w - 60,
        bold: 0.14,
        even: heads,
      });
      out.push(
        rect(0, y, w, 60, { fill: d.accent, radius: 30 }),
        rect(6, y + 6, w - 12, 48, { stroke: paper, width: 2, radius: 24 }),
        ...(line?.shapes ?? [
          text(g.title, w / 2, y + 30, s, { anchor: 'middle', weight: 700, fill: paper }),
        ]),
      );
      y += 84;
    } else if (d.look === 'shop') {
      out.push(
        rect(0, y, w, s * 1.6, { fill: d.accent, radius: 4 }),
        text(g.title, 18, y + s * 0.8, s, { weight: 700, fill: '#ffffff' }),
      );
      y += s * 1.6 + 20;
    } else {
      const tw = estimateTextWidth(g.title, s) / 2 + 22;
      const cy = y + s * 0.6;
      out.push(
        text(g.title, w / 2, cy, s, {
          anchor: 'middle',
          weight: d.look === 'cafe' ? 400 : 700,
          fill: d.accent,
          family: K.family,
        }),
        ...(d.look === 'cafe'
          ? [
              path(`M${w / 2 - tw} ${cy + s * 0.68}q${tw * 0.5} 9 ${tw} 2t${tw} -3`, {
                stroke: d.accent,
                width: 3,
                cap: 'round',
              }),
            ]
          : [
              line(w * 0.06, cy, w / 2 - tw, cy, { stroke: d.accent, width: 2, opacity: 0.7 }),
              line(w / 2 + tw, cy, w * 0.94, cy, { stroke: d.accent, width: 2, opacity: 0.7 }),
            ]),
      );
      y += s * 1.75;
    }
  }
  for (const it of g.items) {
    const pw = estimateTextWidth(it.price, K.size);
    const left = it.star ? K.size * 0.95 : 0;
    const s = fitSize(it.name, K.size, w - pw - left - 46);
    const cy = y + K.size * 0.7;
    const nw = estimateTextWidth(it.name, s);
    const ink = it.gone ? soft : d.ink;
    out.push(
      ...(it.star
        ? [
            path(polygon(star(K.size * 0.4, cy, K.size * 0.36, 5, 0.42)), {
              fill: d.look === 'cafe' || d.look === 'kissa' ? d.accent : '#c98a1b',
            }),
          ]
        : []),
      text(it.name, left, cy, s, {
        fill: ink,
        family: K.family,
        weight: d.look === 'tavern' || d.look === 'shop' ? 700 : d.look === 'kissa' ? 500 : 400,
      }),
      text(it.price, w, cy, K.size, { anchor: 'end', fill: ink, family: K.family }),
    );
    const [a, b] = [left + nw + 16, w - pw - 16];
    if (it.price && b - a > 24)
      out.push(
        line(a, cy + K.size * 0.3, b, cy + K.size * 0.3, {
          stroke: soft,
          width: 2.6,
          dash: [0.1, 9],
          cap: 'round',
          opacity: 0.75,
        }),
      );
    if (it.gone)
      out.push(
        path(`M${left - 6} ${cy + 2}Q${w / 2} ${cy - 5} ${w + 4} ${cy + 1}`, {
          stroke: d.look === 'cafe' ? d.ink : '#b3272d',
          width: 3.4,
          cap: 'round',
          opacity: 0.85,
        }),
      );
    y += K.size * 1.48;
    if (it.about) {
      const as = K.size * 0.72;
      for (const l of wrapEstimated(it.about, as, w - left - 40)) {
        out.push(text(l, left + 4, y + as * 0.35, as, { fill: soft, family: K.family }));
        y += as * 1.4;
      }
      y += 4;
    }
  }
  return { items: out, h: y + 30 };
}
/** 分類依序放進每一欄，讓最高的那一欄最矮（分類不拆開） */
export function layoutColumns(heights: readonly number[], columns: number): number[][] {
  const n = Math.min(columns, Math.max(1, heights.length));
  let lo = Math.max(0, ...heights);
  let hi = heights.reduce((a, b) => a + b, 0);
  const pack = (limit: number): number[][] => {
    const out: number[][] = [[]];
    let sum = 0;
    heights.forEach((h, i) => {
      if (sum + h > limit + 0.01 && out.at(-1)!.length) {
        out.push([]);
        sum = 0;
      }
      out.at(-1)!.push(i);
      sum += h;
    });
    return out;
  };
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (pack(m).length <= n) hi = m;
    else lo = m;
  }
  return pack(hi);
}
function sheet(d: MenuDoc, look: Exclude<Look, 'strips'>, pen: Lettering | null): Picture {
  const K = SKIN[look];
  const M = look === 'bistro' ? 120 : look === 'kissa' ? 112 : 84;
  const gap = 76;
  const groups = groupsOf(d);
  const heads = groups.map((g) => g.title).join('');
  const blocks = groups.map((g) => block(d, K, g, K.col, pen, heads));
  const cols = layoutColumns(
    blocks.map((b) => b.h),
    d.columns,
  );
  const W = M * 2 + cols.length * K.col + (cols.length - 1) * gap;
  const items: Shape[] = [];
  let y = look === 'bistro' || look === 'kissa' ? 110 : 80;
  if (d.emblem) {
    const s = look === 'shop' ? 96 : 118;
    items.push(emblem(d.emblem, W / 2, y + s / 2, s, { fill: d.accent }));
    y += s + 14;
  }
  const title = d.title.trim() || S.name;
  const ts = fitSize(title, K.title, W - M * 2);
  const own = look === 'kissa' ? d.accent : d.ink;
  const hole = look === 'cafe' ? d.paper : paperTone(d);
  const art = written(d, pen, title, [W / 2, y + ts * 0.6, K.title, W - M * 2], own, hole);
  items.push(
    ...(art ?? [
      text(title, W / 2, y + ts * 0.6, ts, {
        anchor: 'middle',
        weight: look === 'cafe' ? 400 : 700,
        family: K.family,
        fill: own,
      }),
    ]),
  );
  y += ts * (look === 'kissa' ? 1.36 : 1.28);
  if (d.sub.trim()) {
    items.push(
      text(d.sub.trim(), W / 2, y + 20, fitSize(d.sub.trim(), 30, W - M * 2), {
        anchor: 'middle',
        fill: look === 'cafe' ? d.accent : mix(d.ink, d.paper, 0.3),
        family: K.family,
      }),
    );
    y += 54;
  }
  y += 34;
  cols.forEach((list, c) => {
    let cy = y;
    for (const i of list) {
      items.push({
        type: 'group',
        x: M + c * (K.col + gap),
        y: cy,
        items: blocks[i]!.items,
      });
      cy += blocks[i]!.h;
    }
  });
  const tall = Math.max(K.size * 3, ...cols.map((l) => l.reduce((a, i) => a + blocks[i]!.h, 0)));
  if (look === 'tavern' || look === 'shop')
    for (let c = 1; c < cols.length; c++)
      items.push(
        line(M + c * (K.col + gap) - gap / 2, y, M + c * (K.col + gap) - gap / 2, y + tall - 40, {
          stroke: d.accent,
          width: 1.6,
          opacity: 0.45,
        }),
      );
  y += tall;
  if (d.footer.trim()) {
    items.push(
      line(M, y, W - M, y, { stroke: d.accent, width: 2, opacity: 0.6 }),
      text(d.footer.trim(), W / 2, y + 40, fitSize(d.footer.trim(), 26, W - M * 2), {
        anchor: 'middle',
        fill: mix(d.ink, d.paper, 0.2),
        family: K.family,
      }),
    );
    y += 76;
  }
  if (d.note.trim()) {
    const s = fitSize(d.note.trim(), 56, W * 0.6);
    items.push({
      type: 'group',
      x: W - M,
      y: y + 24,
      rotate: -4,
      items: [
        text(d.note.trim(), 0, 0, s, {
          anchor: 'end',
          family: HAND,
          fill: look === 'cafe' ? '#f2a6a0' : '#b3272d',
        }),
      ],
    });
    y += 64;
  }
  const H = Math.round(y + (look === 'bistro' ? 90 : look === 'kissa' ? 138 : 56));
  if (look === 'kissa') items.push(...kissaFrame(d, W, H));
  if (look === 'bistro')
    items.push(
      ...[44, 58].map((m, i) =>
        rect(m, m, W - m * 2, H - m * 2, { stroke: d.accent, width: i ? 1.4 : 3.4 }),
      ),
      ...[
        [58, 58],
        [W - 58, 58],
        [58, H - 58],
        [W - 58, H - 58],
      ].map(([x, yy]) => path(polygon(star(x!, yy!, 15, 4)), { fill: d.accent })),
    );
  if (look === 'cafe')
    return {
      width: W + PAD * 2,
      height: H + PAD * 2,
      items: [...shadow(PAD - 20, PAD - 20, W + 40, H + 40), ...chalkboard(W, H, d, items)],
    };
  return {
    width: W + PAD * 2,
    height: H + PAD * 2,
    items: [
      ...shadow(PAD + 4, PAD + 6, W - 8, H - 10),
      {
        type: 'group',
        x: PAD,
        y: PAD,
        items: paperSheet(
          W,
          H,
          { color: d.paper, wear: d.wear, seed: `menu${d.seed}`, folds: look === 'tavern' },
          items,
        ),
      },
    ],
  };
}
/** 昭和喫茶店：粗的圓角外框、裡面一條細線，最下面一排棋盤格 */
function kissaFrame(d: MenuDoc, W: number, H: number): Shape[] {
  const n = Math.round((W - 144) / 24 / 2) * 2 + 1;
  const s = (W - 144) / n;
  return [
    rect(34, 34, W - 68, H - 68, { stroke: d.accent, width: 13, radius: 40 }),
    rect(51, 51, W - 102, H - 102, { stroke: d.accent, width: 3, radius: 26 }),
    ...[0, 1].map((row) =>
      path(
        Array.from({ length: n }, (_, i) =>
          i % 2 === row ? `M${72 + i * s} ${H - 72 - (2 - row) * s}h${s}v${s}h${-s}z` : '',
        ).join(''),
        { fill: d.accent },
      ),
    ),
  ];
}
/** 木框的黑板：粉筆擦過的痕跡 */
function chalkboard(W: number, H: number, d: MenuDoc, content: readonly Shape[]): Shape[] {
  const r = createRandom(`board-${d.seed}`);
  const wood = '#8a5a33';
  const f = 26;
  return [
    rect(PAD - f, PAD - f, W + f * 2, H + f * 2, {
      fill: linear(0, 0, W, H, [0, mix(wood, '#ffffff', 0.12)], [1, mix(wood, '#000000', 0.22)]),
      radius: 8,
    }),
    rect(PAD - f + 5, PAD - f + 5, W + f * 2 - 10, H + f * 2 - 10, {
      stroke: '#000000',
      width: 2,
      opacity: 0.22,
      radius: 6,
    }),
    {
      type: 'group',
      x: PAD,
      y: PAD,
      clip: `M0 0H${W}V${H}H0Z`,
      items: [
        rect(0, 0, W, H, { fill: d.paper }),
        ...Array.from({ length: Math.round(d.wear / 4) }, () => {
          const [x, y] = [r.range(-100, W), r.range(0, H)];
          return path(
            `M${x} ${y}q${r.range(80, 240)} ${r.signed() * 90} ${r.range(200, 460)} ${r.signed() * 60}`,
            { stroke: '#ffffff', width: r.range(30, 90), opacity: 0.022, cap: 'round' },
          );
        }),
        rect(0, 0, W, 10, { fill: '#000000', opacity: 0.3 }),
        ...content,
      ],
    },
  ];
}
/** 居酒屋牆上的一排短冊；推薦的用紅紙 */
function strips(d: MenuDoc, pen: Lettering | null): Picture {
  const all = groupsOf(d).flatMap((g) => g.items);
  const r = createRandom(`strips-${d.seed}`);
  const [w, h, gap] = [136, 640, 30];
  const per = Math.max(1, Math.ceil(all.length / d.columns));
  const rows = Array.from({ length: Math.ceil(all.length / per) }, (_, i) =>
    all.slice(i * per, (i + 1) * per),
  );
  const W = Math.max(700, per * (w + gap) + 110);
  const top = 150;
  const H = top + Math.max(1, rows.length) * (h + 60) + 40;
  const wall = '#6b4a30';
  const strip = (it: Item, x: number, y: number): Shape => {
    const paper = it.star ? d.accent : d.paper;
    const ink = it.star ? '#fdf3dc' : d.ink;
    const name = [...it.name.replace(/\s+/g, '')];
    const s = Math.min(74, (h * 0.62) / Math.max(1, name.length) / 1.08);
    const price = [...it.price.replace(/\s+/g, '')];
    const num = it.price.replace(/\s+/g, '');
    const latin = /^[\d.,]+\D{0,2}$/.test(num);
    return {
      type: 'group',
      x,
      y,
      rotate: r.signed() * 1.6,
      items: [
        rect(-w / 2 + 5, 8, w, h, { fill: '#000000', opacity: 0.22 }),
        {
          type: 'group',
          x: -w / 2,
          items: paperSheet(
            w,
            h,
            { color: paper, wear: d.wear * 0.7, seed: `s${d.seed}-${it.name}` },
            [
              ...vertical(name.join(''), w / 2, 62 + s * 0.4, s, {
                pitch: s * 1.08,
                fill: ink,
                family: HAND,
              }),
              ...(latin
                ? [
                    text(num, w / 2, h - 66, fitSize(num, 42, w - 22), {
                      anchor: 'middle',
                      fill: it.star ? ink : d.accent,
                      family: HAND,
                    }),
                  ]
                : vertical(price.join(''), w / 2, h - 40 - price.length * 40, 38, {
                    pitch: 40,
                    fill: it.star ? ink : d.accent,
                    family: HAND,
                  })),
              ...(it.gone
                ? [
                    path(
                      `M14 ${h * 0.2}L${w - 14} ${h * 0.72}M${w - 14} ${h * 0.2}L14 ${h * 0.72}`,
                      {
                        stroke: '#b3272d',
                        width: 7,
                        cap: 'round',
                        opacity: 0.8,
                      },
                    ),
                  ]
                : []),
            ],
          ),
        },
        circle(0, 20, 9, { fill: '#c9a24a', stroke: '#6b4a18', width: 1.5 }),
      ],
    };
  };
  const title = d.title.trim() || S.name;
  return {
    width: W,
    height: H,
    background: wall,
    items: [
      ...Array.from({ length: Math.ceil(H / 92) }, (_, i): Shape[] => [
        rect(0, i * 92, W, 90, {
          fill: linear(
            0,
            i * 92,
            0,
            i * 92 + 90,
            [0, mix(wall, '#ffffff', 0.03 + r.next() * 0.07)],
            [1, mix(wall, '#000000', 0.12)],
          ),
        }),
        path(
          `M0 ${i * 92 + r.range(20, 70)}q${W / 4} ${r.signed() * 16} ${W / 2} 0t${W / 2} ${r.signed() * 14}`,
          { stroke: '#000000', width: 2, opacity: 0.13 },
        ),
        rect(0, i * 92 + 89, W, 3, { fill: '#000000', opacity: 0.35 }),
      ]).flat(),
      ...(written(d, pen, title, [W / 2, 80, 88, W - 100], '#f7e6bf', '#2a1a0c') ?? [
        text(title, W / 2, 80, fitSize(title, 76, W - 100), {
          anchor: 'middle',
          fill: '#f7e6bf',
          family: HAND,
          stroke: '#2a1a0c',
          width: 8,
        }),
      ]),
      ...rows.flatMap((list, n) =>
        list.map((it, i) =>
          strip(
            it,
            /* 日式由右往左讀 */
            W / 2 + ((list.length - 1) / 2 - i) * (w + gap),
            top + n * (h + 60) + r.signed() * 9,
          ),
        ),
      ),
    ],
  };
}
export const menuPicture = (d: MenuDoc, pen: Lettering | null = null): Picture =>
  d.look === 'strips' ? strips(d, pen) : sheet(d, d.look, pen);
export const menuText = (d: MenuDoc): string =>
  [
    d.title.trim() || S.name,
    ...groupsOf(d).flatMap((g) => [
      ...(g.title ? [`【${g.title}】`] : []),
      ...g.items.map(
        (i) =>
          `${i.star ? '★ ' : ''}${i.name}${i.price ? `　${i.price}` : ''}${i.gone ? '（賣完）' : ''}${i.about ? `（${i.about}）` : ''}`,
      ),
    ]),
    d.footer.trim(),
  ]
    .filter(Boolean)
    .join('\n');
