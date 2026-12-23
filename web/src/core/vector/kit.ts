/**
 * 畫向量圖的小零件（2026-12-23，第三到第五批的工具共用）：常用圖元的簡寫、字縮到放得下、平滑的封閉曲線、
 * 影子與紙的底。純資料，Node 也能用。
 */
import { createRandom, type Random } from '@/core/timeline/random';
import { estimateTextWidth, type Gradient, num, type Paint, type Shape } from './index';

export type Pt = readonly [number, number];
type TextShape = Extract<Shape, { type: 'text' }>;

export const path = (d: string, p: Paint): Shape => ({ type: 'path', d, ...p });
export const line = (x1: number, y1: number, x2: number, y2: number, p: Paint): Shape =>
  path(`M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`, p);
export const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  p: Paint & { radius?: number },
): Shape => ({ type: 'rect', x, y, w, h, ...p });
export const circle = (x: number, y: number, r: number, p: Paint): Shape => ({
  type: 'circle',
  x,
  y,
  r,
  ...p,
});
export const text = (
  t: string,
  x: number,
  y: number,
  size: number,
  p: Partial<Omit<TextShape, 'type' | 'x' | 'y' | 'text' | 'size'>> = {},
): Shape => ({ type: 'text', text: t, x, y, size, ...p });

export const linear = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ...stops: [number, string][]
): Gradient => ({ kind: 'linear', x1, y1, x2, y2, stops });
export const radial = (
  x: number,
  y: number,
  r: number,
  ...stops: [number, string][]
): Gradient => ({
  kind: 'radial',
  x,
  y,
  r,
  stops,
});

/** 字太長時縮小到放得下（估計寬度；不小於 min） */
export const fitSize = (t: string, size: number, maxWidth: number, min = 6): number => {
  const w = estimateTextWidth(t, size);
  return w <= maxWidth ? size : Math.max(min, (size * maxWidth) / w);
};

export const polygon = (pts: readonly Pt[], closed = true): string =>
  pts.length ? `M${pts.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}${closed ? 'Z' : ''}` : '';

/** 正多邊形或星形（inner：內圈的比例，不給＝正多邊形） */
export function star(x: number, y: number, r: number, n: number, inner?: number, turn = -90): Pt[] {
  const k = inner === undefined ? n : n * 2;
  return Array.from({ length: k }, (_, i) => {
    const a = ((turn + (360 * i) / k) * Math.PI) / 180;
    const rr = inner !== undefined && i % 2 ? r * inner : r;
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr] as const;
  });
}

/** 經過每一點的平滑曲線（Catmull-Rom → 三次貝茲） */
export function smooth(pts: readonly Pt[], closed = false): string {
  const n = pts.length;
  if (n < 3) return polygon(pts, closed);
  const at = (i: number): Pt =>
    closed ? pts[(i + n) % n]! : pts[Math.min(n - 1, Math.max(0, i))]!;
  let d = `M${num(at(0)[0])} ${num(at(0)[1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${num(b[0] + (c[0] - a[0]) / 6)} ${num(b[1] + (c[1] - a[1]) / 6)} ${num(
      c[0] - (e[0] - b[0]) / 6,
    )} ${num(c[1] - (e[1] - b[1]) / 6)} ${num(c[0])} ${num(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** 沿著圓排字（上面的弧由左到右、下面的弧字也朝上） */
export function arcText(
  t: string,
  cx: number,
  cy: number,
  r: number,
  size: number,
  p: Partial<Omit<TextShape, 'type' | 'x' | 'y' | 'text' | 'size'>> & {
    /** 中央的角度：-90 是正上方、90 是正下方 */
    at?: number;
    /** 最多佔幾度（太長會縮小間距與字） */
    span?: number;
    gap?: number;
  } = {},
): Shape[] {
  const { at = -90, span = 200, gap = 1.12, ...paint } = p;
  const chars = [...t];
  if (!chars.length) return [];
  const flip = at > 0 && at < 180;
  const widths = chars.map(
    (c) => (estimateTextWidth(c, size) + (c === ' ' ? 0 : size * 0.06)) * gap,
  );
  const total = widths.reduce((a, b) => a + b, 0);
  const full = (total / r) * (180 / Math.PI);
  const k = Math.min(1, span / full);
  let a = at + ((flip ? 1 : -1) * full * k) / 2;
  return chars.map((c, i) => {
    const step = ((widths[i]! * k) / r) * (180 / Math.PI);
    const mid = a + ((flip ? -1 : 1) * step) / 2;
    a += (flip ? -1 : 1) * step;
    const rad = (mid * Math.PI) / 180;
    return text(c, cx + Math.cos(rad) * r, cy + Math.sin(rad) * r, size * Math.min(1, k * 1.02), {
      anchor: 'middle',
      rotate: mid + (flip ? -90 : 90),
      ...paint,
    });
  });
}

/** 直書一行：由上往下（標點靠右上） */
export function vertical(
  t: string,
  x: number,
  y: number,
  size: number,
  p: Partial<Omit<TextShape, 'type' | 'x' | 'y' | 'text' | 'size'>> & { pitch?: number } = {},
): Shape[] {
  const { pitch = size * 1.12, ...paint } = p;
  return [...t].map((c, i) => {
    const dot = '，。、．'.includes(c);
    return text(
      VERTICAL[c] ?? c,
      x + (dot ? size * 0.55 : 0),
      y + i * pitch - (dot ? size * 0.5 : 0),
      size,
      {
        anchor: 'middle',
        ...paint,
        ...('（）「」『』—…～ー'.includes(c) && !VERTICAL[c] ? { rotate: 90 } : {}),
      },
    );
  });
}
const VERTICAL: Readonly<Record<string, string>> = {
  '「': '﹁',
  '」': '﹂',
  '『': '﹃',
  '』': '﹄',
  '（': '︵',
  '）': '︶',
};

/** 淡淡的影子（疊幾層半透明的圓角框，SVG 也有） */
export const shadow = (
  x: number,
  y: number,
  w: number,
  h: number,
  { size = 14, opacity = 0.22, dy = 6, radius = 4 } = {},
): Shape[] =>
  Array.from({ length: 5 }, (_, i) => {
    const g = (size * (i + 1)) / 5;
    return rect(x - g / 2, y - g / 2 + dy, w + g, h + g, {
      fill: '#000000',
      opacity: opacity / 5,
      radius: radius + g / 2,
    });
  });

/** 紙上的小斑點與纖維（決定性亂數） */
export function paperGrain(
  w: number,
  h: number,
  seed: number | string,
  { color = '#6b4f2a', amount = 1 } = {},
): Shape[] {
  const r = createRandom(`grain-${seed}`);
  let dots = '';
  let hairs = '';
  const n = Math.round(((w * h) / 5200) * amount);
  for (let i = 0; i < n; i++) {
    const x = r.range(0, w);
    const y = r.range(0, h);
    const s = r.range(0.4, 1.7);
    dots += `M${num(x)} ${num(y)}h${num(s)}v${num(s)}h${num(-s)}z`;
    if (i % 4 === 0)
      hairs += `M${num(x)} ${num(y)}q${num(r.signed() * 9)} ${num(r.signed() * 9)} ${num(
        r.signed() * 16,
      )} ${num(r.signed() * 16)}`;
  }
  return [
    path(dots, { fill: color, opacity: 0.28 }),
    path(hairs, { stroke: color, width: 0.6, opacity: 0.16 }),
  ];
}

export const shuffled = <T>(list: readonly T[], r: Random): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};
export { createRandom, num, type Random };

/** #rrggbb 混色：t＝0 是 a、1 是 b */
export function mix(a: string, b: string, t: number): string {
  const p = (c: string, i: number) => Number.parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
/** 亮度 0～1（決定上面的字用深色或淺色） */
export const lightness = (c: string): number =>
  (Number.parseInt(c.slice(1, 3), 16) * 0.299 +
    Number.parseInt(c.slice(3, 5), 16) * 0.587 +
    Number.parseInt(c.slice(5, 7), 16) * 0.114) /
  255;
/** #rrggbb＋透明度 → rgba() */
export const alpha = (c: string, a: number): string =>
  `rgba(${Number.parseInt(c.slice(1, 3), 16)},${Number.parseInt(c.slice(3, 5), 16)},${Number.parseInt(c.slice(5, 7), 16)},${num(a)})`;
export interface Bitmap {
  source: CanvasImageSource;
  width: number;
  height: number;
}
/** 圖片填滿一塊範圍（超出的從中間裁掉） */
export function coverImage(img: Bitmap, x: number, y: number, w: number, h: number): Shape {
  const k = Math.max(w / img.width, h / img.height);
  const [cw, ch] = [w / k, h / k];
  return {
    type: 'image',
    source: img.source,
    x,
    y,
    w,
    h,
    crop: { x: (img.width - cw) / 2, y: (img.height - ch) / 2, w: cw, h: ch },
  };
}
