/** 海報共用的排字、圖案與「主圖」：每種風格都用這些組起來。純資料，Node 也能用。 */
import type { Paint, Shape } from '@/core/vector';
import { estimateTextWidth, num } from '@/core/vector';
import { type EmblemId, type EmblemPaint, emblem } from '@/core/vector/emblems';
import {
  type Bitmap,
  circle,
  createRandom,
  lightness,
  type Pt,
  path,
  polygon,
  type Random,
  smooth,
  text,
} from '@/core/vector/kit';

export const W = 1080;
export const SANS = '"Noto Sans TC"';
export const SERIF = '"Noto Serif TC"';

export interface Words {
  title: string;
  english: string;
  tagline: string;
  info: readonly string[];
  credit: string;
}
/** 底色、字、主色、配色、點綴 */
export type Colors = readonly [string, string, string, string, string];
export interface Board {
  w: number;
  h: number;
  c: Colors;
  words: Words;
  emblem: EmblemId;
  /** 處理成這種風格的圖；沒放圖時是 null */
  image: Bitmap | null;
  /** 圖要露出哪裡：x、y 是 0～100，zoom 是放大的倍率 */
  focus: { x: number; y: number; zoom: number };
  r: Random;
  seed: number;
}

/* ---------- 字 ---------- */

type TextPaint = Omit<Extract<Shape, { type: 'text' }>, 'type' | 'x' | 'y' | 'text' | 'size'>;
const NO_HEAD = /^[，。、；：！？」』）】〉》…～—・]$/;
const BREAK = /[的之與和在，。、；：！？」』）…—・\s]$/;
/** 切成 n 行，盡量一樣長；自己換行或打空白的地方優先，再來是「的、之、與」後面 */
export function splitTitle(t: string, n: number): string[] {
  const own = t.trim().split(/\n+/).filter(Boolean);
  if (own.length > 1) return own;
  if (n <= 1) return [t.trim()];
  const words = t.trim().split(/\s+/);
  if (words.length === n) return words;
  const parts = t.trim().match(/[\u2e80-\u{10ffff}]|[^\s\u2e80-\u{10ffff}]+|\s+/gu) ?? [];
  const wide = parts.map((p) => estimateTextWidth(p, 1));
  const total = wide.reduce((a, b) => a + b, 0);
  const out: string[] = [];
  let from = 0;
  let used = 0;
  for (let line = 1; line < n; line++) {
    let best = { at: -1, cost: 1e9, used: 0 };
    let run = used;
    for (let i = from + 1; i < parts.length; i++) {
      run += wide[i - 1]!;
      if (NO_HEAD.test(parts[i]!)) continue;
      const cost = Math.abs(run - (total * line) / n) - (BREAK.test(parts[i - 1]!) ? 1.6 : 0);
      if (cost < best.cost) best = { at: i, cost, used: run };
    }
    if (best.at < 0) break;
    out.push(parts.slice(from, best.at).join(''));
    from = best.at;
    used = best.used;
  }
  out.push(parts.slice(from).join(''));
  return out.map((x) => x.trim()).filter(Boolean);
}
export interface BlockOptions extends TextPaint {
  /** 最多幾行（預設 2） */
  lines?: number;
  /** 行高（預設 1.12） */
  leading?: number;
  /** 直的方向最多拉長幾倍（預設 1） */
  tall?: number;
  /** 直的方向靠哪裡（預設置中） */
  align?: 'top' | 'middle' | 'bottom';
  /** 最大的字級 */
  max?: number;
}
export interface Block {
  shapes: Shape[];
  top: number;
  bottom: number;
  size: number;
  lines: string[];
}
/** 把標題放大到剛好填滿 w × h（x 照 anchor 解讀） */
export function block(
  t: string,
  x: number,
  y: number,
  w: number,
  h: number,
  o: BlockOptions = {},
): Block {
  const { lines: most = 2, leading = 1.12, tall = 1, align = 'middle', max = 999, ...paint } = o;
  let best = { size: 0, lines: [''] };
  for (let n = 1; n <= most; n++) {
    const lines = splitTitle(t, n);
    const wide = Math.max(...lines.map((l) => estimateTextWidth(l, 1)), 0.5);
    const size = Math.min(w / wide, h / (lines.length * leading), max);
    if (size > best.size * 1.02) best = { size, lines };
  }
  const { size, lines } = best;
  const k = Math.min(tall, h / (lines.length * size * leading));
  const pitch = size * leading * k;
  const high = pitch * lines.length;
  const top = align === 'top' ? y : align === 'bottom' ? y + h - high : y + (h - high) / 2;
  return {
    top,
    bottom: top + high,
    size,
    lines,
    shapes: lines.map((l, i) => {
      const at = top + pitch * (i + 0.5);
      return k > 1.01
        ? { type: 'group', x, y: at, stretch: k, items: [text(l, 0, 0, size, paint)] }
        : text(l, x, at, size, paint);
    }),
  };
}
/** 一行字縮到放得下 */
export const fitted = (
  t: string,
  x: number,
  y: number,
  size: number,
  w: number,
  p: Partial<TextPaint> = {},
): Shape => text(t, x, y, Math.min(size, (size * w) / Math.max(1, estimateTextWidth(t, size))), p);
/** 字距拉開的一行（英文小標） */
export function tracked(
  t: string,
  x: number,
  y: number,
  size: number,
  gap: number,
  p: Partial<TextPaint> & { fit?: number } = {},
): Shape[] {
  const { anchor = 'start', fit = 1e9, ...paint } = p;
  const chars = [...t];
  const natural = chars.reduce((a, c) => a + estimateTextWidth(c, size) + gap, -gap);
  const k = Math.min(1, fit / natural);
  let at = x - (anchor === 'middle' ? natural * k : anchor === 'end' ? natural * k * 2 : 0) / 2;
  return chars.map((c) => {
    const w = estimateTextWidth(c, size) * k;
    const s = text(c, at + w / 2, y, size * k, { ...paint, anchor: 'middle' });
    at += w + gap * k;
    return s;
  });
}
export const rows = (
  list: readonly string[],
  x: number,
  y: number,
  size: number,
  pitch: number,
  w: number,
  p: Partial<TextPaint> = {},
): Shape[] => {
  /* 超過 4 行就縮小，整塊的高度不變 */
  const k = Math.min(1, 4 / list.length);
  return list.map((t, i) => fitted(t, x, y + i * pitch * k, size * Math.max(k, 0.82), w, p));
};
/** 團務資訊最後加上主持人 */
export const everything = (words: Words): string[] => [...words.info, words.credit].filter(Boolean);

/** 用間隔號把幾件事接成一行；字會小於 size 的七成時換成兩行。y 是整塊的中間 */
export function flow(
  list: readonly string[],
  x: number,
  y: number,
  size: number,
  w: number,
  p: Partial<TextPaint> & { sep?: string } = {},
): Shape[] {
  const { sep = '　・　', ...paint } = p;
  const one = list.join(sep);
  if (list.length < 2 || estimateTextWidth(one, size * 0.86) <= w)
    return [fitted(one, x, y, size, w, paint)];
  /* 切在兩行最接近一樣長的地方，兩行用同一個字級 */
  const wide = (l: readonly string[]) => estimateTextWidth(l.join(sep), size);
  let best = { cut: 1, w: 1e9 };
  for (let cut = 1; cut < list.length; cut++) {
    const most = Math.max(wide(list.slice(0, cut)), wide(list.slice(cut)));
    if (most < best.w) best = { cut, w: most };
  }
  const s = Math.min(size, (size * w) / best.w);
  return [list.slice(0, best.cut), list.slice(best.cut)].map((l, i) =>
    text(l.join(sep), x, y + (i - 0.5) * size * 1.5, s, paint),
  );
}

/* ---------- 主圖 ---------- */

export const circleClip = (x: number, y: number, r: number): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0Z`;
export const boxClip = (x: number, y: number, w: number, h: number): string =>
  `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`;
export const archClip = (x: number, y: number, w: number, h: number): string =>
  `M${num(x)} ${num(y + h)}V${num(y + w / 2)}a${num(w / 2)} ${num(w / 2)} 0 0 1 ${num(w)} 0V${num(y + h)}Z`;
function placed(
  img: Bitmap,
  box: { x: number; y: number; w: number; h: number },
  focus: Board['focus'],
): Shape {
  const k = Math.max(box.w / img.width, box.h / img.height) * focus.zoom;
  const [w, h] = [box.w / k, box.h / k];
  return {
    type: 'image',
    source: img.source,
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    crop: {
      x: ((img.width - w) * focus.x) / 100,
      y: ((img.height - h) * focus.y) / 100,
      w,
      h,
    },
  };
}
/** 放在 back 上比較看得清楚的那個顏色 */
export const readable = (back: string, a: string, b: string): string =>
  Math.abs(lightness(a) - lightness(back)) >= Math.abs(lightness(b) - lightness(back)) ? a : b;
/** 放了圖就用圖填滿 clip 的範圍，沒有就放圖案 */
export function hero(
  b: Board,
  box: { x: number; y: number; w: number; h: number; clip?: string },
  mark: { x: number; y: number; size: number } & EmblemPaint,
): Shape[] {
  if (b.image)
    return [
      {
        type: 'group',
        clip: box.clip ?? boxClip(box.x, box.y, box.w, box.h),
        items: [placed(b.image, box, b.focus)],
      },
    ];
  const { x, y, size, ...paint } = mark;
  return [emblem(b.emblem, x, y, size, paint)];
}

/* ---------- 圖案 ---------- */

const rad = (deg: number) => (deg * Math.PI) / 180;
export const polar = (x: number, y: number, r: number, deg: number): Pt => [
  x + Math.cos(rad(deg)) * r,
  y + Math.sin(rad(deg)) * r,
];
/** 放射的光芒：n 道，每道佔一半 */
export function burst(x: number, y: number, r: number, n: number, turn = 0, fat = 0.5): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = turn + (360 * i) / n;
    d += polygon([[x, y], polar(x, y, r, a), polar(x, y, r, a + (360 / n) * fat)]);
  }
  return d;
}
/** 四角的閃光 */
export const sparkle = (x: number, y: number, s: number, slim = 0.12): string => {
  const k = s * slim;
  return `M${num(x)} ${num(y - s)}Q${num(x + k)} ${num(y - k)} ${num(x + s)} ${num(y)}Q${num(x + k)} ${num(y + k)} ${num(x)} ${num(y + s)}Q${num(x - k)} ${num(y + k)} ${num(x - s)} ${num(y)}Q${num(x - k)} ${num(y - k)} ${num(x)} ${num(y - s)}Z`;
};
export const dot = (x: number, y: number, r: number): string =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0Z`;
/** 星空：大多是點，少數是閃光 */
export function starry(r: Random, x: number, y: number, w: number, h: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const [px, py] = [r.range(x, x + w), r.range(y, y + h)];
    d += i % 6 ? dot(px, py, r.range(0.8, 2.6)) : sparkle(px, py, r.range(6, 16));
  }
  return d;
}
/** 網點：power(u, v) 是 0～1 的大小 */
export function halftone(
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  power: (u: number, v: number) => number,
): string {
  let d = '';
  let odd = 0;
  for (let py = y; py <= y + h; py += step / 2, odd ^= 1)
    for (let px = x + (odd ? step / 2 : 0); px <= x + w; px += step) {
      const p = power((px - x) / w, (py - y) / h);
      if (p > 0.05) d += dot(px, py, Math.min(1, p) * step * 0.52);
    }
  return d;
}
/** 起伏的一層（山、沙丘、海浪），從這條線往下填滿 */
export function ridge(
  r: Random,
  w: number,
  y: number,
  amp: number,
  n: number,
  floor: number,
): string {
  const pts: Pt[] = Array.from({ length: n + 1 }, (_, i) => [
    (w * i) / n,
    y + r.signed() * amp * (i % 2 ? 1 : 0.5) - (i % 2 ? amp * 0.4 : 0),
  ]);
  pts[0] = [-20, pts[0]![1]];
  pts[n] = [w + 20, pts[n]![1]];
  return `${smooth(pts)}L${w + 20} ${num(floor)}L-20 ${num(floor)}Z`;
}
export function peaks(
  r: Random,
  w: number,
  y: number,
  amp: number,
  n: number,
  floor: number,
): string {
  const pts: Pt[] = [[-10, floor]];
  for (let i = 0; i <= n; i++)
    pts.push([(w * i) / n, y - (i % 2 ? r.range(0.5, 1) : r.range(0, 0.35)) * amp]);
  pts.push([w + 10, floor]);
  return polygon(pts);
}
export const crescent = (x: number, y: number, r: number, open = 0.42): string => {
  const o = r * open * 1.4;
  return `M${num(x + r * 0.3)} ${num(y - r * 0.954)}A${num(r)} ${num(r)} 0 1 0 ${num(x + r * 0.3)} ${num(y + r * 0.954)}A${num(r * 0.98 - o * 0.1)} ${num(r * 0.98)} 0 0 1 ${num(x + r * 0.3)} ${num(y - r * 0.954)}Z`;
};
export function gear(x: number, y: number, r: number, n: number, turn = 0): string {
  const pts: Pt[] = [];
  const step = 360 / n;
  for (let i = 0; i < n; i++) {
    const a = turn + i * step;
    pts.push(
      polar(x, y, r * 0.84, a),
      polar(x, y, r, a + step * 0.14),
      polar(x, y, r, a + step * 0.46),
      polar(x, y, r * 0.84, a + step * 0.6),
    );
  }
  return polygon(pts);
}
export const leaf = (x: number, y: number, len: number, deg: number, fat = 0.32): string => {
  const [tx, ty] = polar(x, y, len, deg);
  const [ax, ay] = polar(x, y, len * 0.5, deg - fat * 90);
  const [bx, by] = polar(x, y, len * 0.5, deg + fat * 90);
  return `M${num(x)} ${num(y)}Q${num(ax)} ${num(ay)} ${num(tx)} ${num(ty)}Q${num(bx)} ${num(by)} ${num(x)} ${num(y)}Z`;
};
/** 沿著一串點的藤蔓：左右輪流長葉子；回傳 [莖, 葉] */
export function vine(pts: readonly Pt[], size: number, every = 1, fat = 0.32): [string, string] {
  let leaves = '';
  for (let i = every; i < pts.length - 1; i += every) {
    const [a, b] = [pts[i - 1]!, pts[i + 1]!];
    const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    for (const s of [-1, 1])
      leaves += leaf(pts[i]![0], pts[i]![1], size * (s > 0 ? 1 : 0.8), deg + s * 52, fat);
  }
  const [y, z] = [pts.at(-2)!, pts.at(-1)!];
  leaves += leaf(z[0], z[1], size, (Math.atan2(z[1] - y[1], z[0] - y[0]) * 180) / Math.PI, fat);
  return [smooth(pts), leaves];
}
/** 捲起來的線（裝飾的角）：從外往內 */
export function curl(
  x: number,
  y: number,
  r: number,
  turns: number,
  from: number,
  dir: 1 | -1 = 1,
): Pt[] {
  const n = Math.max(8, Math.round(turns * 14));
  return Array.from({ length: n + 1 }, (_, i) =>
    polar(x, y, r * (1 - (i / n) * 0.86), from + dir * turns * 360 * (i / n)),
  );
}
/** 玫瑰：一圈圈往內的花瓣 */
export function rose(
  x: number,
  y: number,
  s: number,
  dark: string,
  light: string,
  edge: string,
): Shape[] {
  const out: Shape[] = [];
  for (const [ring, n] of [
    [1, 6],
    [0.74, 5],
    [0.48, 4],
    [0.26, 3],
  ] as const)
    for (let i = 0; i < n; i++) {
      const [px, py] = polar(x, y, s * ring * 0.46, (360 * i) / n + ring * 130);
      out.push(
        circle(px, py, s * (0.3 + ring * 0.24), {
          fill: i % 2 ? dark : light,
          stroke: edge,
          width: Math.max(1, s * 0.03),
        }),
      );
    }
  out.push(
    path(smooth(curl(x, y, s * 0.24, 1.5, 40)), {
      stroke: edge,
      width: Math.max(1, s * 0.05),
      cap: 'round',
    }),
  );
  return out;
}
/** 緞帶橫幅：中間一條、兩端折到後面 */
export function banner(
  x: number,
  y: number,
  w: number,
  h: number,
  p: { fill: string; back: string; stroke?: string },
): Shape[] {
  const [l, t, k] = [x - w / 2, y - h / 2, h * 0.75];
  const o = { stroke: p.stroke, width: 3, join: 'round' as const };
  const tail = (s: 1 | -1, e: number) =>
    path(
      polygon([
        [e - s * k * 0.4, t + h * 0.26],
        [e + s * k * 1.25, t + h * 0.26],
        [e + s * k * 0.85, t + h * 0.76],
        [e + s * k * 1.25, t + h * 1.26],
        [e - s * k * 0.4, t + h * 1.26],
      ]),
      { fill: p.back, ...o },
    );
  return [tail(-1, l), tail(1, l + w), path(boxClip(l, t, w, h), { fill: p.fill, ...o })];
}
/** 撕過的紙：四邊不齊 */
export function torn(r: Random, x: number, y: number, w: number, h: number, rough = 6): string {
  const pts: Pt[] = [];
  const run = (n: number, at: (t: number) => Pt) => {
    for (let i = 0; i < n; i++) {
      const [px, py] = at(i / n);
      pts.push([px + r.signed() * rough, py + r.signed() * rough]);
    }
  };
  const [nx, ny] = [Math.max(4, Math.round(w / 18)), Math.max(4, Math.round(h / 18))];
  run(nx, (t) => [x + w * t, y]);
  run(ny, (t) => [x + w, y + h * t]);
  run(nx, (t) => [x + w * (1 - t), y + h]);
  run(ny, (t) => [x, y + h * (1 - t)]);
  return polygon(pts);
}
/** 往消失點退的棋盤地板；回傳深色的格子 */
export function floor(w: number, y0: number, h: number, cols = 14, lines = 9): string {
  let d = '';
  const at = (i: number) => y0 + h * (i / lines) ** 1.9;
  const x = (c: number, y: number) => w / 2 + (c - cols / 2) * w * 0.16 * (0.28 + (y - y0) / h);
  for (let i = 0; i < lines; i++)
    for (let c = -6; c < cols + 6; c++)
      if ((i + c) % 2 === 0)
        d += polygon([
          [x(c, at(i)), at(i)],
          [x(c + 1, at(i)), at(i)],
          [x(c + 1, at(i + 1)), at(i + 1)],
          [x(c, at(i + 1)), at(i + 1)],
        ]);
  return d;
}
/** 一團平塗的雲 */
export function cloud(x: number, y: number, w: number): string {
  const s = w / 10;
  return `M${num(x - 5 * s)} ${num(y)}a${num(1.6 * s)} ${num(1.6 * s)} 0 0 1 ${num(1.4 * s)} ${num(-1.9 * s)}a${num(2.2 * s)} ${num(2.2 * s)} 0 0 1 ${num(4 * s)} ${num(-1.1 * s)}a${num(1.7 * s)} ${num(1.7 * s)} 0 0 1 ${num(3 * s)} ${num(1.1 * s)}a${num(1.4 * s)} ${num(1.4 * s)} 0 0 1 ${num(1.6 * s)} ${num(1.9 * s)}Z`;
}
/** 灰塵與刮痕（平塗的風格最後疊一層） */
export function wear(b: Board, color: string, amount = 1): Shape[] {
  const r = createRandom(`wear-${b.seed}`);
  let d = '';
  for (let i = 0; i < 900 * amount; i++)
    d += dot(r.range(0, b.w), r.range(0, b.h), r.next() ** 3 * 3.4 + 0.5);
  let s = '';
  for (let i = 0; i < 26 * amount; i++) {
    const [x, y] = [r.range(0, b.w), r.range(0, b.h)];
    s += `M${num(x)} ${num(y)}l${num(r.signed() * 26)} ${num(r.range(20, 120))}`;
  }
  return [
    path(d, { fill: color, opacity: 0.5 }),
    path(s, { stroke: color, width: 1.1, opacity: 0.35 }),
  ];
}
export const full = (b: Board, fill: Paint['fill']): Shape => ({
  type: 'rect',
  x: 0,
  y: 0,
  w: b.w,
  h: b.h,
  fill,
});
