/** 印面：黑色是有印泥的地方、白色是挖掉的地方；顏色與痕跡之後才加（ink.ts、wax.ts） */
import { fontFamilyCss } from '@/core/fonts';
import type { Picture, Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import type { SealDoc } from './model';

const INK = '#000000';
const CUT = '#ffffff';

/** 估計字寬（em）：全形 1、大寫與數字寬一點 */
const em = (ch: string): number =>
  (ch.codePointAt(0) ?? 0) > 0x2e7f
    ? 1
    : /[MW@%]/.test(ch)
      ? 0.92
      : /[A-Z0-9]/.test(ch)
        ? 0.68
        : /[\s.,:'il]/.test(ch)
          ? 0.34
          : 0.56;
const widthOf = (s: string, size: number) => [...s].reduce((n, c) => n + em(c), 0) * size;

interface Face {
  w: number;
  h: number;
  items: Shape[];
}

export const maskFamily = (d: SealDoc) => fontFamilyCss(d.font.family);

function text(
  d: SealDoc,
  t: string,
  x: number,
  y: number,
  size: number,
  extra: Partial<Shape> = {},
): Shape {
  return {
    type: 'text',
    text: t,
    x,
    y,
    size,
    weight: d.font.weight,
    family: maskFamily(d),
    anchor: 'middle',
    fill: INK,
    ...extra,
  } as Shape;
}

/** 沿著圓弧的字；at 是弧的中央（度，-90 在上面），inside 是字腳朝外（下弧） */
function arc(
  d: SealDoc,
  t: string,
  r: number,
  at: number,
  size0: number,
  maxAngle: number,
): Shape[] {
  const chars = [...t.trim()];
  if (!chars.length) return [];
  let size = size0;
  let gap = chars.length > 1 ? 0.32 * (d.spacing / 100) : 0;
  const total = () =>
    (((widthOf(t.trim(), size) + gap * size * (chars.length - 1)) / r) * 180) / Math.PI;
  /* 太長：先縮間距，再縮字 */
  if (total() > maxAngle) gap = 0.04;
  if (total() > maxAngle) size *= maxAngle / total();
  const down = at > 0;
  let a = down ? at + total() / 2 : at - total() / 2;
  const deg = (len: number) => ((len / r) * 180) / Math.PI;
  return chars.map((ch) => {
    const step = deg(em(ch) * size);
    const mid = down ? a - step / 2 : a + step / 2;
    a = down ? a - step - deg(gap * size) : a + step + deg(gap * size);
    const k = (mid * Math.PI) / 180;
    return text(d, ch, Math.cos(k) * r, Math.sin(k) * r, size, {
      rotate: down ? mid - 90 : mid + 90,
    } as Partial<Shape>);
  });
}

function rings(d: SealDoc, R: number): Shape[] {
  const w = d.borderWidth;
  const ring = (r: number, width: number): Shape => ({
    type: 'circle',
    x: 0,
    y: 0,
    r,
    stroke: INK,
    width,
  });
  if (d.border === 'none') return [];
  if (d.border === 'single') return [ring(R - w / 2, w)];
  if (d.border === 'double') return [ring(R - w / 4, w / 2), ring(R - w * 1.5, w / 2)];
  return [ring(R - w / 2, w), ring(R - w * 1.7, Math.max(1.5, w / 5))];
}
const inset = (d: SealDoc) =>
  d.border === 'none'
    ? 0
    : d.border === 'single'
      ? d.borderWidth
      : d.border === 'double'
        ? d.borderWidth * 1.75
        : d.borderWidth * 1.8;

/** 中間的幾行字：塞進寬 w、高 h 的框 */
function lines(d: SealDoc, value: string, w: number, h: number, y0 = 0): Shape[] {
  const rows = value.split('\n').map((x) => x.trim());
  if (!rows.some(Boolean)) return [];
  const widest = Math.max(...rows.map((r) => widthOf(r, 1)), 1);
  const size = Math.min(w / widest, h / (rows.length * 1.15)) * (d.textSize / 100);
  return rows.map((r, i) => text(d, r, 0, y0 + (i - (rows.length - 1) / 2) * size * 1.15, size));
}

function round(d: SealDoc): Face {
  const R = 260;
  const size = 62 * (d.textSize / 100);
  const r = R - inset(d) - 12 - size / 2;
  const items = rings(d, R);
  const both = !!d.top.trim() && !!d.bottom.trim();
  items.push(...arc(d, d.top, r, -90, size, both ? 215 : 300));
  items.push(...arc(d, d.bottom, r, 90, size * 0.8, both ? 110 : 300));
  const inner = r - size / 2 - 10;
  if (d.emblem)
    items.push(
      emblem(d.emblem, 0, d.main.trim() ? -inner * 0.3 : 0, inner * (d.main.trim() ? 0.8 : 1.15), {
        fill: INK,
        line: CUT,
      }),
    );
  items.push(
    ...lines(d, d.main, inner * 1.5, inner * (d.emblem ? 0.45 : 1), d.emblem ? inner * 0.42 : 0),
  );
  return { w: R * 2, h: R * 2, items };
}

/** 方印：字由上往下、由右往左，撐滿格子；最後一行字比較少時拉長 */
function square(d: SealDoc): Face {
  const S = 500;
  const w = d.border === 'none' && !d.white ? 0 : d.borderWidth;
  const typed = d.main
    .split('\n')
    .map((x) => x.replace(/\s/g, ''))
    .filter(Boolean);
  const all = [...typed.join('')];
  let cols: string[][];
  if (typed.length > 1 && d.columns === 0) cols = typed.map((x) => [...x]);
  else {
    const n = d.columns || Math.max(1, Math.round(Math.sqrt(all.length)));
    const per = Math.max(1, Math.ceil(all.length / n));
    cols = [];
    for (let i = 0; i < all.length; i += per) cols.push(all.slice(i, i + per));
  }
  const items: Shape[] = [];
  if (d.white)
    items.push({ type: 'rect', x: -S / 2, y: -S / 2, w: S, h: S, fill: INK, radius: 10 });
  else if (d.border !== 'none') {
    const box = (o: number, width: number): Shape => ({
      type: 'rect',
      x: -S / 2 + o,
      y: -S / 2 + o,
      w: S - o * 2,
      h: S - o * 2,
      stroke: INK,
      width,
      radius: 8,
    });
    if (d.border === 'double') items.push(box(w / 4, w / 2), box(w * 1.5, w / 2));
    else {
      items.push(box(w / 2, w));
      if (d.border === 'thickThin') items.push(box(w * 1.7, Math.max(1.5, w / 5)));
    }
  }
  const pad = (d.white ? w : inset(d)) + 14;
  const area = S - pad * 2;
  const cw = area / Math.max(1, cols.length);
  cols.forEach((col, i) => {
    const ch = area / col.length;
    const size = cw * 0.98 * (d.textSize / 100);
    col.forEach((c, j) => {
      items.push({
        type: 'group',
        x: area / 2 - cw * (i + 0.5),
        y: -area / 2 + ch * (j + 0.5),
        stretch: Math.min(2.4, Math.max(0.5, ch / cw)),
        items: [text(d, c, 0, 0, size, { fill: d.white ? CUT : INK } as Partial<Shape>)],
      });
    });
  });
  return { w: S, h: S, items };
}

/** 長條章：外框跟著字走 */
function rect(d: SealDoc): Face {
  const rows = d.main
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  const size = 120 * (d.textSize / 100);
  const gap = size * 0.12 * (d.spacing / 100);
  const pad = inset(d) + size * 0.28;
  const len = (r: string) => widthOf(r, size) + gap * ([...r].length - 1);
  const longest = Math.max(size, ...rows.map(len));
  const thick = Math.max(1, rows.length) * size * 1.1;
  const w = (d.vertical ? thick : longest) + pad * 2;
  const h = (d.vertical ? longest : thick) + pad * 2;
  const items: Shape[] = [];
  const box = (o: number, width: number): Shape => ({
    type: 'rect',
    x: -w / 2 + o,
    y: -h / 2 + o,
    w: w - o * 2,
    h: h - o * 2,
    stroke: INK,
    width,
    radius: 6,
  });
  const b = d.borderWidth;
  if (d.white) items.push({ type: 'rect', x: -w / 2, y: -h / 2, w, h, fill: INK, radius: 6 });
  else if (d.border === 'single') items.push(box(b / 2, b));
  else if (d.border === 'double') items.push(box(b / 4, b / 2), box(b * 1.5, b / 2));
  else if (d.border === 'thickThin') items.push(box(b / 2, b), box(b * 1.7, Math.max(1.5, b / 5)));
  const fill = d.white ? CUT : INK;
  rows.forEach((r, i) => {
    const cross = (i - (rows.length - 1) / 2) * size * 1.1;
    let at = -len(r) / 2;
    for (const ch of r) {
      const cw = em(ch) * size;
      const mid = at + cw / 2;
      /* 直排由右往左 */
      items.push(
        d.vertical
          ? text(d, ch, -cross, mid, size, { fill } as Partial<Shape>)
          : text(d, ch, mid, cross, size, { fill } as Partial<Shape>),
      );
      at += cw + gap;
    }
  });
  return { w, h, items };
}

function dated(d: SealDoc): Face {
  const R = 230;
  const inner = R - inset(d);
  const items = rings(d, R);
  const band = inner * 0.3;
  const half = Math.sqrt(inner * inner - band * band);
  const w = Math.max(2, d.borderWidth * 0.6);
  for (const y of [-band, band])
    items.push({ type: 'path', d: `M${-half} ${y}H${half}`, stroke: INK, width: w });
  items.push(...lines(d, d.date, half * 1.8, band * 1.5));
  const y = (band + inner) / 2 - 8;
  items.push(...lines(d, d.top, inner * 1.15, inner * 0.38, -y));
  items.push(...lines(d, d.bottom, inner * 1.15, inner * 0.38, y));
  return { w: R * 2, h: R * 2, items };
}

function post(d: SealDoc): Face {
  const R = 200;
  const size = 42 * (d.textSize / 100);
  const r = R - inset(d) - 10 - size / 2;
  const tail = d.lines === 'none' ? 0 : 520;
  const cx = -tail / 2;
  const inner = r - size / 2 - 8;
  const items: Shape[] = [
    {
      type: 'group',
      x: cx,
      items: [
        ...rings(d, R),
        ...arc(d, d.top, r, -90, size, 200),
        ...arc(d, d.bottom, r, 90, size, 130),
        ...lines(d, d.date, inner * 1.45, inner * 1.25),
      ],
    },
  ];
  if (tail) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const y = (i - (n - 1) / 2) * 52;
      const x0 = cx + Math.sqrt(Math.max(0, (R + 14) ** 2 - y * y));
      const x1 = cx + R + tail;
      let p = `M${x0.toFixed(1)} ${y}`;
      if (d.lines === 'straight') p += `H${x1}`;
      else {
        /* 波浪的相位固定，每一條才會平行 */
        for (let x = x0; x <= x1; x += 6)
          p += `L${x.toFixed(1)} ${(y + Math.sin((x - cx) / 21) * 11).toFixed(1)}`;
      }
      items.push({
        type: 'path',
        d: p,
        stroke: INK,
        width: d.borderWidth,
        cap: 'round',
        join: 'round',
      });
    }
  }
  return { w: R * 2 + tail, h: R * 2, items };
}

/** 火漆壓印的圖案（只有印面那一塊；形狀與光影在 wax.ts） */
function wax(d: SealDoc): Face {
  const items: Shape[] = [];
  const has = !!d.main.trim();
  if (d.emblem)
    items.push(
      emblem(d.emblem, 0, has ? -46 : 0, has ? 190 : 270, { fill: INK, line: CUT, lineWidth: 3 }),
    );
  items.push(...lines(d, d.main, d.emblem ? 220 : 270, d.emblem ? 90 : 240, d.emblem ? 105 : 0));
  return { w: 560, h: 560, items };
}

const FACES = { round, square, rect, date: dated, post, wax } as const;
const MARGIN = 40;

export function sealPicture(d: SealDoc): Picture {
  const f = FACES[d.kind](d);
  const a = (d.angle * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  const circle = d.kind === 'round' || d.kind === 'date' || d.kind === 'wax';
  const width = Math.round((circle ? f.w : f.w * c + f.h * s) + MARGIN * 2);
  const height = Math.round((circle ? f.h : f.w * s + f.h * c) + MARGIN * 2);
  return {
    width,
    height,
    items: [{ type: 'group', x: width / 2, y: height / 2, rotate: d.angle, items: f.items }],
  };
}
