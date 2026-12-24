/** 時間表、資訊面板、徽章 */
import { estimateTextWidth, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { charmPath } from '@/core/vector/charms';
import { emblem } from '@/core/vector/emblems';
import { linear, mix, path, polygon, rect, star } from '@/core/vector/kit';
import { crownShape, gemPath } from './badgeParts';
import { backdrop, box, mark, outline, say } from './frame';
import {
  type BadgeShape,
  type Day,
  dayAfter,
  type GoodsDoc,
  type Lang,
  type Panel,
  SIZES,
} from './model';
import { type Theme, themeOf } from './themes';

export type Images = ReadonlyMap<string, ImageBitmap>;
export const themeFor = (d: Pick<GoodsDoc, 'theme' | 'main' | 'sub' | 'charm'>): Theme => {
  const t = themeOf(d.theme, d.main, d.sub);
  return d.charm ? { ...t, charm: d.charm } : t;
};
/** 深色底上面用白字，淺色底上面用深字 */
export function on(color: string, dark = '#2b2430'): string {
  const n = Number.parseInt(color.slice(1), 16);
  const y = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return y > 176 ? dark : '#ffffff';
}
const WEEK: Record<Lang, readonly string[]> = {
  zh: ['週日', '週一', '週二', '週三', '週四', '週五', '週六'],
  en: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
};
interface Slot extends Day {
  week: string;
  date: string;
}
export function slotsOf(d: GoodsDoc): Slot[] {
  return d.sheet.days
    .map((v, i) => {
      const at = dayAfter(d.sheet.start, i);
      return { ...v, week: WEEK[d.sheet.lang][at.week] as string, date: `${at.month}/${at.date}` };
    })
    .filter((v) => !(d.sheet.hideOff && v.off));
}
export function rangeText(d: GoodsDoc): string {
  const [a, b] = [dayAfter(d.sheet.start, 0), dayAfter(d.sheet.start, 6)];
  return `${a.month}/${a.date} – ${b.month}/${b.date}`;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 一天的卡片：橫的（日期在左） */
function dayRow(t: Theme, v: Slot, { x, y, w, h }: Rect, offText: string): Shape[] {
  const chip = Math.min(h * 1.5, w * 0.2);
  const k = h / 100;
  const mid = y + h / 2;
  const fill = v.off ? mix(t.card, t.bg[1], 0.55) : t.card;
  const chipFill = v.off ? mix(t.main, t.card, 0.62) : t.main;
  const ink = on(chipFill);
  const out: Shape[] = [
    ...box(t, x, y, w, h, { fill, plain: true, stroke: v.off ? mix(t.main, t.card, 0.5) : t.main }),
    {
      type: 'group',
      clip: outline(t.corner, x, y, w, h),
      items: [rect(x, y - 20, chip, h + 40, { fill: chipFill })],
    },
    say(t, v.week, x + chip / 2, mid - 15 * k, 34 * k, {
      fill: ink,
      anchor: 'middle',
      role: 'head',
      max: chip * 0.8,
    }),
    say(t, v.date, x + chip / 2, mid + 24 * k, 24 * k, {
      fill: ink,
      anchor: 'middle',
      role: 'num',
      max: chip * 0.8,
    }),
  ];
  const left = x + chip + 26 * k;
  if (v.off) {
    out.push(
      say(t, offText, left, mid, 32 * k, { role: 'head', opacity: 0.6, max: w - chip - 60 * k }),
    );
    out.push({ type: 'group', opacity: 0.5, items: [mark(t, x + w - 48 * k, mid, 34 * k)] });
    return out;
  }
  const time = v.time ? Math.min(w * 0.2, 170 * k) : 0;
  if (v.time)
    out.push(
      say(t, v.time, left, mid, 42 * k, {
        role: 'num',
        fill: t.main === t.card ? t.text : mix(t.main, t.text, 0.25),
        max: time,
      }),
    );
  const from = left + (time ? time + 24 * k : 0);
  const room = x + w - from - 24 * k;
  const title = v.title || '開台';
  out.push(say(t, title, from, v.note ? mid - 15 * k : mid, 37 * k, { role: 'head', max: room }));
  if (v.note) out.push(say(t, v.note, from, mid + 26 * k, 23 * k, { opacity: 0.78, max: room }));
  return out;
}
/** 太長時斷成幾行；每行盡量一樣長，不要最後只剩一個字 */
export function wrap(words: string, size: number, room: number, lines: number): string[] {
  let out = wrapEstimated(words, size, room);
  /* 剛好可以在書名號前面、冒號或空白後面斷成兩行，就在那裡斷 */
  if (out.length === 2)
    for (const m of words.matchAll(/(?=[《「『【（(])|(?<=[：:！？!?\s])/g)) {
      const two = [words.slice(0, m.index).trim(), words.slice(m.index).trim()];
      if (two.every((l) => l && estimateTextWidth(l, size) <= room)) return two;
    }
  if (out.length > lines) {
    out = out.slice(0, lines);
    out[lines - 1] = `${(out[lines - 1] as string).slice(0, -1)}…`;
    return out;
  }
  for (let w = room * 0.95; out.length > 1 && w > room * 0.5; w -= room * 0.05) {
    const next = wrapEstimated(words, size, w);
    if (next.length > out.length) break;
    out = next;
  }
  return out;
}
/** 一天的卡片：直的（日期在上） */
function dayCard(t: Theme, v: Slot, { x, y, w, h }: Rect, offText: string): Shape[] {
  /* 窄長的卡片放得下大一點的字 */
  const k = Math.min(w / (h > w * 1.6 ? 205 : 260), h / 330);
  const head = 74 * k;
  const fill = v.off ? mix(t.card, t.bg[1], 0.55) : t.card;
  const chipFill = v.off ? mix(t.main, t.card, 0.62) : t.main;
  const ink = on(chipFill);
  const mid = x + w / 2;
  const out: Shape[] = [
    ...box(t, x, y, w, h, {
      fill,
      plain: true,
      stroke: v.off ? mix(t.main, t.card, 0.5) : t.main,
      width: 4,
    }),
    {
      type: 'group',
      clip: outline(t.corner, x, y, w, h),
      items: [rect(x - 20, y - 20, w + 40, head + 20, { fill: chipFill })],
    },
    say(t, v.week, x + 22 * k, y + head / 2, 36 * k, { fill: ink, role: 'head', max: w * 0.45 }),
    say(t, v.date, x + w - 22 * k, y + head / 2, 28 * k, {
      fill: ink,
      role: 'num',
      anchor: 'end',
      max: w * 0.4,
    }),
  ];
  const room = w - 36 * k;
  const area = h - head;
  if (v.off) {
    out.push({
      type: 'group',
      opacity: 0.45,
      items: [mark(t, mid, y + head + area * 0.4, Math.min(74 * k, area * 0.4))],
    });
    out.push(
      say(t, offText, mid, y + head + area * 0.76, 32 * k, {
        role: 'head',
        anchor: 'middle',
        opacity: 0.6,
        max: room,
      }),
    );
    return out;
  }
  const size = 33 * k;
  const lines = wrap(v.title || '開台', size, room, h > w * 1.6 ? 4 : 2);
  const rows = lines.length * size * 1.26;
  const total = (v.time ? 62 * k : 0) + rows + (v.note ? 36 * k : 0);
  let at = y + head + Math.max(10 * k, (area - total) / 2);
  if (v.time) {
    out.push(
      say(t, v.time, mid, at + 24 * k, 46 * k, {
        role: 'num',
        anchor: 'middle',
        fill: mix(t.main, t.text, 0.25),
        max: room,
      }),
    );
    at += 62 * k;
  }
  for (const l of lines) {
    out.push(say(t, l, mid, at + size * 0.63, size, { role: 'head', anchor: 'middle', max: room }));
    at += size * 1.26;
  }
  if (v.note)
    out.push(
      say(t, v.note, mid, at + 18 * k, 22 * k, { anchor: 'middle', opacity: 0.78, max: room }),
    );
  return out;
}

/** 角色的圖：放進一塊範圍，腳對齊下緣 */
export function stand(img: ImageBitmap, r: Rect, zoom: number): Shape {
  const s = Math.min(r.w / img.width, r.h / img.height) * zoom;
  const [w, h] = [img.width * s, img.height * s];
  /* 放大時留住上半身 */
  const y = h > r.h ? r.y : r.y + r.h - h;
  return { type: 'image', source: img, x: r.x + (r.w - w) / 2, y, w, h };
}

export function sheetPicture(d: GoodsDoc, images: Images): Picture {
  const t = themeFor(d);
  const s = d.sheet;
  const [W, H] = SIZES[s.size];
  const items: Shape[] = backdrop(t, W, H);
  const pad = W * 0.045;
  const img = s.image ? images.get(s.image.id) : undefined;
  const wide = W > H * 1.2;
  const u = Math.min(W, H) / 1080;
  const headH = 170 * u;
  const footH = s.foot ? 74 * u : pad * 0.7;
  /* 橫的：角色在旁邊；直的：角色在右下角，跟卡片疊一點 */
  const figure: Rect = wide
    ? { x: s.side === 'left' ? pad * 0.4 : W * 0.64, y: H * 0.05, w: W * 0.33, h: H * 0.95 }
    : { x: s.side === 'left' ? 0 : W * 0.6, y: H * 0.5, w: W * 0.4, h: H * 0.5 };
  const main: Rect = {
    x: img && s.side === 'left' ? (wide ? W * 0.35 : W * 0.33) : pad,
    y: headH,
    w: img ? (wide ? W * 0.65 - pad : W * 0.67 - pad) : W - pad * 2,
    h: H - headH - footH,
  };
  const centre = !img || !wide;
  const tx = centre ? W / 2 : main.x;
  const anchor = centre ? 'middle' : 'start';
  const title = s.title || '直播時間表';
  items.push(
    say(t, title, tx, 66 * u, 74 * u, {
      fill: t.ink,
      role: 'head',
      anchor,
      max: (centre ? W - pad * 2 : main.w) * 0.74,
    }),
    say(t, [d.channel, rangeText(d)].filter(Boolean).join('　'), tx, 134 * u, 29 * u, {
      fill: t.ink,
      anchor,
      opacity: 0.85,
      max: main.w,
    }),
  );
  if (centre) {
    const off = Math.min(W * 0.42, (title.length * 76 * u) / 2 + 74 * u);
    items.push(
      mark(t, W / 2 - off, 66 * u, 52 * u, t.main, -12),
      mark(t, W / 2 + off, 66 * u, 52 * u, t.main, 12),
    );
  } else items.push(mark(t, main.x + main.w - 40 * u, 78 * u, 64 * u, t.main, 10));
  if (img && wide) items.push(stand(img, figure, s.zoom / 100));

  const slots = slotsOf(d);
  const n = slots.length;
  const gap = 16 * u;
  if (!n)
    items.push(
      say(t, `這週${s.offText}`, main.x + main.w / 2, main.y + main.h / 2, 64 * u, {
        fill: t.ink,
        role: 'head',
        anchor: 'middle',
      }),
    );
  else if (s.layout === 'rows') {
    const h = Math.min(150 * u, (main.h - gap * (n - 1)) / n);
    const y0 = main.y + (main.h - h * n - gap * (n - 1)) / 2;
    slots.forEach((v, i) => {
      items.push(...dayRow(t, v, { x: main.x, y: y0 + i * (h + gap), w: main.w, h }, s.offText));
    });
  } else {
    /* 格子：一列幾個照形狀決定；直欄：一列排完 */
    const cols =
      s.layout === 'columns' && main.w > main.h * 0.9
        ? n
        : Math.min(n, main.w > main.h * 1.5 ? 4 : main.w > main.h * 0.7 ? 3 : 2);
    const rows = Math.ceil(n / cols);
    const w = (main.w - gap * (cols - 1)) / cols;
    const h = Math.min((main.h - gap * (rows - 1)) / rows, w * (s.layout === 'columns' ? 3 : 1.5));
    const y0 = main.y + (main.h - h * rows - gap * (rows - 1)) / 2;
    slots.forEach((v, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      const x0 = main.x + (main.w - inRow * w - gap * (inRow - 1)) / 2;
      items.push(
        ...dayCard(
          t,
          v,
          { x: x0 + (i % cols) * (w + gap), y: y0 + row * (h + gap), w, h },
          s.offText,
        ),
      );
    });
  }
  if (img && !wide) items.push(stand(img, figure, s.zoom / 100));
  if (s.foot)
    items.push(
      say(
        t,
        s.foot,
        centre && !img ? W / 2 : wide ? main.x : main.x + main.w / 2,
        H - footH / 2,
        25 * u,
        {
          fill: t.ink,
          anchor,
          opacity: 0.8,
          max: main.w,
        },
      ),
    );
  return { width: W, height: H, items };
}

/* ---------- 資訊面板 ---------- */
export const PANEL_W = 320;
/** 兩倍大：Twitch 的面板寬 320 px */
const P2 = 2;
export function panelPicture(d: GoodsDoc, p: Panel): Picture {
  const t = themeFor(d);
  const [W, H] = [PANEL_W * P2, d.panel.height * P2];
  const m = 12;
  const { solid } = d.panel;
  const fill = solid ? t.main : t.card;
  const ink = solid ? on(t.main) : t.text;
  const mid = H / 2;
  const em = Math.min(H * 0.58, 110);
  const items: Shape[] = box(t, m, m, W - m * 2, H - m * 2 - 4, {
    fill,
    stroke: solid ? t.sub : t.main,
    width: 5,
  });
  const x = m + 34 + em / 2;
  if (p.emblem) items.push(emblem(p.emblem, x, mid, em, { fill: solid ? ink : t.main }));
  const from = p.emblem ? x + em / 2 + 24 : W / 2;
  items.push(
    say(t, p.title || '標題', from, mid, Math.min(64, H * 0.42), {
      fill: ink,
      role: 'head',
      anchor: p.emblem ? 'start' : 'middle',
      max: p.emblem ? W - from - 74 : W - 110,
    }),
  );
  if (p.emblem) items.push(mark(t, W - m - 44, mid, Math.min(40, H * 0.3), solid ? t.sub : t.sub));
  return { width: W, height: H, items };
}
/** 全部的面板排在一起看 */
export function panelsPicture(d: GoodsDoc): Picture {
  const list = d.panel.list;
  const cols = list.length > 3 ? 2 : 1;
  const one = d.panel.height * P2;
  const gap = 24;
  const W = PANEL_W * P2 * cols + gap * (cols + 1);
  const H = Math.max(1, Math.ceil(list.length / cols)) * (one + gap) + gap;
  const items = list.map(
    (p, i): Shape => ({
      type: 'group',
      x: gap + (i % cols) * (PANEL_W * P2 + gap),
      y: gap + Math.floor(i / cols) * (one + gap),
      items: panelPicture(d, p).items,
    }),
  );
  return { width: W, height: H, items };
}

/* ---------- 徽章 ---------- */
const METAL = [
  '#b98a5e',
  '#c98b52',
  '#a9b4c0',
  '#c9d4de',
  '#e8b93c',
  '#ffd24d',
  '#5fd6d0',
  '#9a86f0',
  '#ff6f9f',
];
const RAINBOW = [
  '#ff7b8a',
  '#ff9f4a',
  '#ffd23f',
  '#7ccf5a',
  '#43c6b8',
  '#4aa8f0',
  '#7a7cf0',
  '#b974e8',
  '#f06fc0',
];
export function tierColor(d: GoodsDoc, i: number): string {
  const t = themeFor(d);
  const n = d.badge.tiers;
  if (d.badge.ramp === 'metal') return METAL[Math.round((i / Math.max(1, n - 1)) * 8)] as string;
  if (d.badge.ramp === 'rainbow')
    return RAINBOW[Math.round((i / Math.max(1, n - 1)) * 8)] as string;
  /* 從淺的主色走到深的，最後兩級換成副色 */
  const k = n > 1 ? i / (n - 1) : 0.5;
  return k < 0.5
    ? mix(mix(t.main, '#ffffff', 0.5), t.main, k * 2)
    : mix(t.main, t.sub, (k - 0.5) * 1.7);
}
/** 徽章的外形；以 (0, 0) 為中心、大約 ±30 */
export function badgePath(shape: BadgeShape): string {
  switch (shape) {
    case 'circle':
      return 'M0 -29A29 29 0 1 1 0 29A29 29 0 1 1 0 -29Z';
    case 'shield':
      return 'M0 -31Q14 -24 27 -24V-2Q26 20 0 31Q-26 20 -27 -2V-24Q-14 -24 0 -31Z';
    case 'star':
      return polygon(star(0, 3, 34, 5, 0.56));
    case 'heart':
      return 'M0 29C-46 -1 -31 -31 -14 -28C-6 -27 -1 -22 0 -16C1 -22 6 -27 14 -28C31 -31 46 -1 0 29Z';
    case 'gem':
      return gemPath;
    case 'flower':
      return Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const [x, y] = [Math.cos(a) * 16.5, Math.sin(a) * 16.5];
        return `M${x + 15} ${y}A15 15 0 1 1 ${x - 15} ${y}A15 15 0 1 1 ${x + 15} ${y}Z`;
      }).join('');
    case 'ribbon':
      return 'M-15 4L-22 33L-10 27L-2 34L0 16L2 34L10 27L22 33L15 4ZM0 -31A22 22 0 1 0 0 13A22 22 0 1 0 0 -31Z';
  }
}
/** 第 i 級的徽章，畫在 px × px */
export function badgePicture(d: GoodsDoc, i: number, px: number): Picture {
  const t = themeFor(d);
  const c = tierColor(d, i);
  const { shape, tiers } = d.badge;
  const dark = mix(c, '#1a1220', 0.62);
  const p = badgePath(shape);
  const top = tiers > 2 && i === tiers - 1;
  const high = i >= Math.ceil(tiers / 2);
  const cy = shape === 'ribbon' ? -9 : shape === 'heart' ? -3 : shape === 'star' ? 4 : 0;
  const room = shape === 'ribbon' || shape === 'star' ? 27 : 34;
  /* 照風格的顏色走時，每一級的圖案用同一種深淺，不要一下黑一下白 */
  const ink = on(d.badge.ramp === 'theme' ? mix(t.main, '#ffffff', 0.15) : c, dark);
  const items: Shape[] = [
    /* 深的邊：放在淺色、深色的聊天室都看得到 */
    path(p, { fill: dark, stroke: dark, width: 6, join: 'round' }),
    path(p, { fill: linear(0, -30, 0, 30, [0, mix(c, '#ffffff', 0.38)], [1, c]) }),
  ];
  /* 後半的級數多一圈亮邊：用兩層填色疊出來，外形由幾塊拼成的也不會露出接縫 */
  if (high)
    for (const [scale, fill, opacity] of [
      [0.84, '#ffffff', 0.8],
      [0.76, c, 1],
    ] as const)
      items.push({ type: 'group', scale, opacity, items: [path(p, { fill })] });
  items.push(
    d.badge.emblem
      ? emblem(d.badge.emblem, 0, cy, room, { fill: ink })
      : {
          type: 'group',
          x: 0,
          y: cy,
          scale: room / 110,
          items: [path(charmPath(t.charm), { fill: ink })],
        },
  );
  if (top) items.push(...crownShape(dark));
  return {
    width: px,
    height: px,
    items: [
      {
        type: 'group',
        x: px / 2,
        y: px / 2 + (top ? px * 0.05 : 0),
        scale: (px / 72) * (top ? 0.92 : 1),
        items,
      },
    ],
  };
}
export const BADGE_PX = [72, 36, 18] as const;
export const TIER_LABEL = [
  '剛加入',
  '2 個月',
  '3 個月',
  '6 個月',
  '9 個月',
  '1 年',
  '1 年半',
  '2 年',
  '3 年',
] as const;
/** 一整排，深色、淺色的底各一次 */
export function badgesPicture(d: GoodsDoc): Picture {
  const t = themeFor(d);
  const n = d.badge.tiers;
  const col = 150;
  const W = Math.max(760, n * col + 80);
  const x0 = (W - n * col) / 2 + col / 2;
  const items: Shape[] = [];
  const at = (i: number, px: number, x: number, y: number, k = 1) =>
    items.push({
      type: 'group',
      x: x - (px * k) / 2,
      y: y - (px * k) / 2,
      scale: k,
      items: badgePicture(d, i, px).items,
    });
  for (const [k, back] of ['#18181b', '#f7f7f8'].entries()) {
    const y = k * 270;
    items.push(rect(0, y, W, 270, { fill: back }));
    for (let i = 0; i < n; i++) {
      const x = x0 + i * col;
      at(i, 72, x, y + 84, 1.5);
      at(i, 36, x - 24, y + 184);
      at(i, 18, x + 24, y + 184);
      items.push(
        say(t, TIER_LABEL[i] as string, x, y + 234, 22, {
          fill: k ? '#3a3a40' : '#dcdce2',
          anchor: 'middle',
        }),
      );
    }
  }
  return { width: W, height: 540, items };
}
