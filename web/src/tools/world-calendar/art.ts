/** 月曆與年曆的圖；月曆另外回傳每一天的格子位置（給點選用） */
import { contrastRatio, formatHex, parseColor } from '@/core/color';
import { fontFamilyCss } from '@/core/fonts';
import { estimateTextWidth, num, type Picture, type Shape } from '@/core/vector';
import {
  eraYear,
  eventsBetween,
  isLeap,
  monthLength,
  moonAge,
  toDate,
  toNumber,
  weekdayOf,
  type YMD,
  yearLength,
} from './cal';
import type { CalDoc } from './model';

interface Look {
  paper: string;
  ink: string;
  soft: string;
  line: string;
  cell: string;
  dark: string;
}
const LOOKS: Record<CalDoc['look'], Look> = {
  parchment: {
    paper: '#efe2c2',
    ink: '#3a2a1a',
    soft: '#7a6345',
    line: '#b89f74',
    cell: '#f7eed8',
    dark: '#5b4c3a',
  },
  plain: {
    paper: '#ffffff',
    ink: '#22252b',
    soft: '#6a7180',
    line: '#cfd4dc',
    cell: '#f7f8fa',
    dark: '#3c4250',
  },
  night: {
    paper: '#141a2e',
    ink: '#e9ecf6',
    soft: '#9aa6c6',
    line: '#39456a',
    cell: '#1c2440',
    dark: '#0a0e1c',
  },
};

/** 標題的顏色；和紙太接近時往字的顏色調，直到看得清楚 */
export function accentOf(d: Pick<CalDoc, 'accent' | 'look'>): string {
  const { paper, ink } = LOOKS[d.look];
  const [a, b] = [parseColor(d.accent), parseColor(ink)];
  if (!a || !b) return ink;
  for (let k = 0; k < 1; k += 0.1) {
    const mix = (x: number, y: number) => Math.round(x + (y - x) * k);
    const c = formatHex({ r: mix(a.r, b.r), g: mix(a.g, b.g), b: mix(a.b, b.b), a: 1 }, false);
    if (contrastRatio(c, paper) >= 4) return c;
  }
  return ink;
}

/** 「北境聯盟 26 年」 */
export function yearName(d: CalDoc, year: number): string {
  const e = eraYear(d.eras, year);
  if (!e.era) return `${e.year} 年`;
  return e.before ? `${e.era.name}前 ${e.year} 年` : `${e.era.name} ${e.year} 年`;
}
export const monthName = (d: CalDoc, month: number): string =>
  d.months[month - 1]?.name.trim() || `第 ${month} 個月`;
/** 只有一天的節日直接寫名字 */
export const dateName = (d: CalDoc, x: YMD): string =>
  monthLength(d, x.year, x.month) === 1
    ? `${yearName(d, x.year)} ${monthName(d, x.month)}`
    : `${yearName(d, x.year)} ${monthName(d, x.month)} ${x.day} 日`;

/** 一個月亮：age 是月相的進度 */
export function moonShape(
  x: number,
  y: number,
  r: number,
  age: number,
  lit: string,
  look: Look,
): Shape[] {
  const out: Shape[] = [
    { type: 'circle', x, y, r, fill: look.dark, stroke: look.soft, width: Math.max(0.6, r * 0.09) },
  ];
  const k = Math.cos(age * Math.PI * 2);
  if (k > 0.985) return out;
  const wax = age < 0.5;
  /* 亮的那一邊是半圓，另一邊是橢圓的明暗線 */
  const a = `M${num(x)} ${num(y - r)}A${num(r)} ${num(r)} 0 0 ${wax ? 1 : 0} ${num(x)} ${num(y + r)}`;
  const b = `A${num(Math.abs(k) * r)} ${num(r)} 0 0 ${wax === k > 0 ? 0 : 1} ${num(x)} ${num(y - r)}Z`;
  out.push({ type: 'path', d: a + b, fill: lit });
  return out;
}

const shorten = (text: string, size: number, width: number): string => {
  if (estimateTextWidth(text, size) <= width) return text;
  let out = text;
  while (out && estimateTextWidth(`${out}…`, size) > width) out = [...out].slice(0, -1).join('');
  return `${out}…`;
};

export interface Cell {
  day: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const seen = (d: CalDoc) => (d.showSecret ? d.events : d.events.filter((e) => !e.secret));

export function monthPicture(
  d: CalDoc,
  year: number,
  month: number,
): { picture: Picture; cells: Cell[] } {
  const L = LOOKS[d.look];
  const family = fontFamilyCss(d.font.family);
  const bold = Math.min(900, d.font.weight + 200);
  const t = (text: string, x: number, y: number, size: number, extra: Partial<Shape> = {}): Shape =>
    ({
      type: 'text',
      text,
      x,
      y,
      size,
      weight: d.font.weight,
      family,
      fill: L.ink,
      ...extra,
    }) as Shape;
  const m = d.months[month - 1];
  const long = monthLength(d, year, month);
  const week = !!m?.inWeek;
  const cols = week ? d.weekdays.length : Math.min(7, Math.max(1, long));
  const lead = week ? (weekdayOf(d, { year, month, day: 1 }) ?? 0) : 0;
  const rows = Math.max(1, Math.ceil((lead + long) / cols));
  const W = 1120;
  const pad = 40;
  const cw = (W - pad * 2) / cols;
  const ch = Math.max(92, Math.min(124, cw * 0.92));
  const top = 138 + (week ? 38 : 0);
  const H = Math.round(top + rows * ch + pad + (d.showMoons && d.moons.length ? 34 : 0));
  const items: Shape[] = [
    { type: 'rect', x: 14, y: 14, w: W - 28, h: H - 28, stroke: L.line, width: 2, radius: 6 },
    { type: 'rect', x: 20, y: 20, w: W - 40, h: H - 40, stroke: L.line, width: 1, radius: 4 },
    t(monthName(d, month), pad, 78, 50, { weight: bold, fill: accentOf(d) } as Partial<Shape>),
    t(d.title.trim(), W - pad, 60, 22, { anchor: 'end', fill: L.soft } as Partial<Shape>),
    t(`${yearName(d, year)}${isLeap(d, year) ? '（閏年）' : ''}`, W - pad, 96, 26, {
      anchor: 'end',
    } as Partial<Shape>),
  ];
  if (week)
    d.weekdays.forEach((w, i) => {
      items.push(
        t(shorten(w, 19, cw - 6), pad + cw * (i + 0.5), 150, 19, {
          anchor: 'middle',
          fill: L.soft,
        } as Partial<Shape>),
      );
    });
  const first = toNumber(d, { year, month, day: 1 });
  const hits = eventsBetween(d, seen(d), first, first + long - 1);
  const cells: Cell[] = [];
  for (let day = 1; day <= long; day++) {
    const i = lead + day - 1;
    const x = pad + (i % cols) * cw;
    const y = top + Math.floor(i / cols) * ch;
    const n = first + day - 1;
    const now =
      d.showToday && d.today.year === year && d.today.month === month && d.today.day === day;
    cells.push({ day, x, y, w: cw, h: ch });
    items.push({
      type: 'rect',
      x: x + 3,
      y: y + 3,
      w: cw - 6,
      h: ch - 6,
      radius: 5,
      fill: L.cell,
      stroke: now ? accentOf(d) : L.line,
      width: now ? 4 : 1,
    });
    items.push(
      t(String(day), x + 13, y + 25, 25, {
        weight: bold,
        fill: now ? accentOf(d) : L.ink,
      } as Partial<Shape>),
    );
    if (d.showMoons)
      d.moons.forEach((o, k) => {
        items.push(
          ...moonShape(
            x + cw - 21 - (d.moons.length - 1 - k) * 25,
            y + 23,
            8.5,
            moonAge(o, n),
            o.color,
            L,
          ),
        );
      });
    const own = hits.filter((h) => h.n === n);
    const room = Math.floor((ch - 44) / 26);
    own.slice(0, own.length > room ? room - 1 : room).forEach((h, k) => {
      const ey = y + 42 + k * 26;
      items.push(
        { type: 'rect', x: x + 8, y: ey, w: cw - 16, h: 23, radius: 3, fill: h.event.color },
        t(shorten(h.event.name, 17, cw - 24), x + 12, ey + 12, 17, {
          fill: '#ffffff',
          weight: 600,
        } as Partial<Shape>),
      );
    });
    if (own.length > room)
      items.push(
        t(`還有 ${own.length - room + 1} 件`, x + 13, y + 42 + (room - 1) * 26 + 12, 14, {
          fill: L.soft,
        } as Partial<Shape>),
      );
  }
  if (d.showMoons && d.moons.length) {
    let x = pad;
    for (const o of d.moons) {
      items.push(
        ...moonShape(x + 9, H - 44, 8.5, 0.5, o.color, L),
        t(o.name, x + 26, H - 44, 17, { fill: L.soft } as Partial<Shape>),
      );
      x += 50 + estimateTextWidth(o.name, 17);
    }
  }
  return { picture: { width: W, height: H, background: L.paper, items }, cells };
}

export function yearPicture(d: CalDoc, year: number): Picture {
  const L = LOOKS[d.look];
  const family = fontFamilyCss(d.font.family);
  const bold = Math.min(900, d.font.weight + 200);
  const t = (text: string, x: number, y: number, size: number, extra: Partial<Shape> = {}): Shape =>
    ({
      type: 'text',
      text,
      x,
      y,
      size,
      weight: d.font.weight,
      family,
      fill: L.ink,
      ...extra,
    }) as Shape;
  const cols = d.months.length <= 6 ? 3 : 4;
  const pad = 46;
  const gap = 26;
  const W = 1500;
  const bw = (W - pad * 2 - gap * (cols - 1)) / cols;
  const w = d.weekdays.length;
  const cw = bw / Math.max(w, 7);
  const rh = Math.min(30, Math.max(22, cw * 0.86));
  const list = d.months
    .map((m, i) => ({ m, month: i + 1, long: monthLength(d, year, i + 1) }))
    .filter((x) => x.long > 0);
  const height = (x: (typeof list)[number]) =>
    x.m.inWeek
      ? 62 + Math.ceil(((weekdayOf(d, { year, month: x.month, day: 1 }) ?? 0) + x.long) / w) * rh
      : 44 + Math.ceil(x.long / 7) * rh;
  const items: Shape[] = [];
  const events = seen(d);
  /* 一欄一欄往下排：放進目前最短的那一欄會亂掉順序，所以一列一列排，插入的節日跟在前一個月下面 */
  const groups: (typeof list)[] = [];
  for (const x of list) {
    const last = groups[groups.length - 1];
    if (!x.m.inWeek && x.long <= 7 && last) last.push(x);
    else groups.push([x]);
  }
  let y = 150;
  for (let r = 0; r < groups.length; r += cols) {
    const row = groups.slice(r, r + cols);
    let tall = 0;
    row.forEach((group, c) => {
      const x0 = pad + c * (bw + gap);
      let y0 = y;
      for (const x of group) {
        const first = toNumber(d, { year, month: x.month, day: 1 });
        const hits = eventsBetween(d, events, first, first + x.long - 1);
        const lead = x.m.inWeek ? (weekdayOf(d, { year, month: x.month, day: 1 }) ?? 0) : 0;
        items.push(
          t(monthName(d, x.month), x0, y0 + 14, 25, {
            weight: bold,
            fill: accentOf(d),
          } as Partial<Shape>),
        );
        const span = x.m.inWeek ? w : 7;
        const wide = bw / span;
        const base = y0 + (x.m.inWeek ? 58 : 36);
        if (x.m.inWeek)
          d.weekdays.forEach((k, i) => {
            items.push(
              t([...k][0] ?? '', x0 + wide * (i + 0.5), y0 + 44, 13, {
                anchor: 'middle',
                fill: L.soft,
              } as Partial<Shape>),
            );
          });
        for (let day = 1; day <= x.long; day++) {
          const i = lead + day - 1;
          const cx = x0 + wide * ((i % span) + 0.5);
          const cy = base + Math.floor(i / span) * rh + rh / 2;
          const hit = hits.find((h) => h.n === first + day - 1);
          const now =
            d.showToday &&
            d.today.year === year &&
            d.today.month === x.month &&
            d.today.day === day;
          if (hit)
            items.push({
              type: 'rect',
              x: cx - wide / 2 + 2,
              y: cy - rh / 2 + 2,
              w: wide - 4,
              h: rh - 4,
              radius: 5,
              fill: hit.event.color,
            });
          if (now)
            items.push({
              type: 'rect',
              x: cx - wide / 2 + 1,
              y: cy - rh / 2 + 1,
              w: wide - 2,
              h: rh - 2,
              radius: 6,
              stroke: accentOf(d),
              width: 3,
            });
          items.push(
            t(String(day), cx, cy + 1, 16, {
              anchor: 'middle',
              fill: hit ? '#ffffff' : L.ink,
            } as Partial<Shape>),
          );
        }
        y0 += height(x) + 14;
      }
      tall = Math.max(tall, y0 - y);
    });
    y += tall + 16;
  }
  /* 事件一覽 */
  const lines = d.events
    .filter((e) => (d.showSecret || !e.secret) && (e.repeat !== 'once' || e.year === year))
    .sort((a, b) => a.month - b.month || a.day - b.day);
  if (lines.length) {
    const each = (W - pad * 2) / 3;
    lines.slice(0, 30).forEach((e, i) => {
      const x = pad + (i % 3) * each;
      const ly = y + 12 + Math.floor(i / 3) * 30;
      const when =
        e.repeat === 'month' ? `每月 ${e.day} 日` : `${monthName(d, e.month)} ${e.day} 日`;
      items.push(
        { type: 'rect', x, y: ly - 7, w: 14, h: 14, radius: 3, fill: e.color },
        t(shorten(`${when}　${e.name}`, 18, each - 40), x + 24, ly + 1, 18),
      );
    });
    y += 24 + Math.ceil(Math.min(30, lines.length) / 3) * 30;
  }
  const H = Math.round(y + pad - 10);
  return {
    width: W,
    height: H,
    background: L.paper,
    items: [
      { type: 'rect', x: 14, y: 14, w: W - 28, h: H - 28, stroke: L.line, width: 2, radius: 6 },
      { type: 'rect', x: 20, y: 20, w: W - 40, h: H - 40, stroke: L.line, width: 1, radius: 4 },
      t(d.title.trim() || '曆法', pad, 82, 52, {
        weight: bold,
        fill: accentOf(d),
      } as Partial<Shape>),
      t(`${yearName(d, year)}${isLeap(d, year) ? '（閏年）' : ''}`, W - pad, 86, 32, {
        anchor: 'end',
      } as Partial<Shape>),
      ...items,
    ],
  };
}

/** 一年的節日與事件寫成文字 */
export function yearText(d: CalDoc, year: number): string {
  const first = toNumber(d, { year, month: 1, day: 1 });
  const end = first + yearLength(d, year);
  const out = [`${d.title.trim() || '曆法'}　${yearName(d, year)}`, ''];
  const done = new Set<string>();
  for (const h of eventsBetween(d, seen(d), first, end - 1)) {
    if (h.part !== 1) continue;
    const key = `${h.event.id}-${h.n}`;
    if (done.has(key)) continue;
    done.add(key);
    const x = toDate(d, h.n);
    out.push(
      `${monthName(d, x.month)} ${x.day} 日${h.event.span > 1 ? `（${h.event.span} 天）` : ''}　${h.event.name}${h.event.note.trim() ? `：${h.event.note.trim()}` : ''}`,
    );
  }
  if (out.length === 2) out.push('（這一年沒有事件）');
  return out.join('\n');
}
