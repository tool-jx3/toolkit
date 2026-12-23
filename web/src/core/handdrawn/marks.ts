/**
 * 手繪圖案的筆畫（2026-12-23，手繪素材組）：一個圖案是一串「塊」（封閉的形狀）與「筆」（有粗細的線），
 * 只寫形狀與用哪個顏色；水彩、墨線、炭筆等筆觸由 `paint.ts` 決定。純資料，Node 也能產生與檢查。
 *
 * 座標：y 往下，大小約 200 × 200，中心在 (0, 0) 附近就好，畫的時候會自己量範圍。
 */
import type { Pt } from '@/core/vector/kit';

/**
 * main 主色、deep 主色的暗部、pale 主色的亮部、accent 點綴（花心、金屬）、leaf 葉與莖、ink 墨色、gray 淡墨、
 * paper 留白
 */
export type Tone = 'main' | 'deep' | 'pale' | 'accent' | 'leaf' | 'ink' | 'gray' | 'paper';

export interface Mark {
  /** 封閉的外框 */
  pts: readonly Pt[];
  tone: Tone;
  /** 不透明度（預設 1） */
  a?: number;
  /** 筆：外框是由中線與粗細算出來的 */
  line?: { mid: readonly Pt[]; w: number };
  /** 第幾個主色（花束裡不同的花；0～2） */
  hue?: number;
  /** 疊在上面的陰影或花紋：不蓋掉下面的顏色，只畫墨線時不描邊 */
  veil?: boolean;
}

const rad = (d: number) => (d * Math.PI) / 180;
export const polar = (r: number, deg: number, cx = 0, cy = 0): Pt => [
  cx + Math.cos(rad(deg)) * r,
  cy + Math.sin(rad(deg)) * r,
];

/* ---------- 形狀 ---------- */

/** 經過每一點的平滑曲線（Catmull-Rom），每段切成 n 小段 */
export function curve(pts: readonly Pt[], closed = false, n = 9): Pt[] {
  const m = pts.length;
  if (m < 3) return [...pts];
  const at = (i: number): Pt =>
    closed ? pts[(i + m) % m]! : pts[Math.min(m - 1, Math.max(0, i))]!;
  const out: Pt[] = [];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * q[k] +
          (r[k] - p[k]) * t +
          (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t +
          (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[m - 1]!);
  return out;
}
/** 平滑的封閉形狀 */
export const loop = (...pts: Pt[]): Pt[] => curve(pts, true);
/** 左右對稱的封閉形狀：給右半邊由上到下的點（x 是離中線多遠），頭尾在中線上時寫 0 */
export function mirrored(...half: Pt[]): Pt[] {
  const left = half
    .filter(([x]) => Math.abs(x) > 0.01)
    .map(([x, y]): Pt => [-x, y])
    .reverse();
  return curve([...half, ...left], true);
}
export function oval(cx: number, cy: number, rx: number, ry = rx, turn = 0): Pt[] {
  const c = Math.cos(rad(turn));
  const s = Math.sin(rad(turn));
  const n = Math.max(14, Math.min(64, Math.round((rx + ry) * 0.9)));
  return Array.from({ length: n }, (_, i): Pt => {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
}
/** 直邊的多邊形（邊上補點，手抖才看得出來） */
export function poly(...pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[(i + 1) % pts.length]!];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    for (let j = 0; j < n; j++)
      out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  return out;
}
export const box = (x: number, y: number, w: number, h: number): Pt[] =>
  poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
/** 圓角方框 */
export function round(x: number, y: number, w: number, h: number, r: number): Pt[] {
  const corner = (cx: number, cy: number, from: number) =>
    Array.from({ length: 7 }, (_, i) => polar(r, from + i * 15, cx, cy));
  return poly(
    ...corner(x + w - r, y + r, -90),
    ...corner(x + w - r, y + h - r, 0),
    ...corner(x + r, y + h - r, 90),
    ...corner(x + r, y + r, 180),
  );
}
/** 弧線上的點 */
export const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number) => {
  const n = Math.max(4, Math.ceil(Math.abs(to - from) / 8));
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = rad(from + ((to - from) * i) / n);
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
};
/** 花瓣：根在 (0, 0) 往上長；wide 是最寬的地方（0 根部～1 尖端），notch 是尖端的缺口 */
export function petal(len: number, w: number, wide = 0.62, notch = 0): Pt[] {
  const h = w / 2;
  return notch
    ? mirrored(
        [0, 0],
        [h * 0.5, -len * wide * 0.42],
        [h, -len * wide],
        [h * 0.72, -len * 0.96],
        [h * 0.3, -len],
        [0, -len * (1 - notch)],
      )
    : mirrored(
        [0, 0],
        [h * 0.5, -len * wide * 0.42],
        [h, -len * wide],
        [h * 0.6, -len * 0.93],
        [0, -len],
      );
}
/** 尖的葉形，根在 (0, 0) 往上長；bend 是往右彎多少 */
export function blade(len: number, w: number, bend = 0, wide = 0.42): Pt[] {
  const n = 12;
  const side = (s: number) =>
    Array.from({ length: n + 1 }, (_, i): Pt => {
      const t = i / n;
      const e = Math.log(0.5) / Math.log(wide);
      const half = (Math.sin(Math.PI * t ** e) ** 0.9 * w) / 2;
      return [bend * t * t + s * half, -len * t];
    });
  return [...side(1), ...side(-1).reverse().slice(1, -1)];
}

/* ---------- 筆畫 ---------- */

export const blob = (pts: readonly Pt[], tone: Tone, o: Partial<Mark> = {}): Mark => ({
  pts,
  tone,
  ...o,
});
/** 疊上去的暗部、花紋 */
export const veil = (pts: readonly Pt[], tone: Tone, a = 0.5): Mark => ({
  pts,
  tone,
  a,
  veil: true,
});
/**
 * 一筆：照順序經過每一點；w 是最粗的寬度，taper 是頭尾變細的程度（[頭, 尾]，1＝不變細、0＝收成尖的）。
 */
export function brush(
  pts: readonly Pt[],
  w: number,
  tone: Tone = 'ink',
  taper: readonly [number, number] = [0.5, 0.35],
  o: Partial<Mark> & { straight?: boolean } = {},
): Mark {
  const { straight, ...more } = o;
  const mid = straight ? openPoly(pts) : curve(pts, false, 10);
  const n = mid.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = mid[Math.max(0, i - 1)]!;
    const b = mid[Math.min(n - 1, i + 1)]!;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = n > 1 ? i / (n - 1) : 0.5;
    const k = Math.min(
      1,
      taper[0] + (1 - taper[0]) * Math.min(1, t / 0.3),
      taper[1] + (1 - taper[1]) * Math.min(1, (1 - t) / 0.4),
    );
    const h = (w / 2) * k;
    const [x, y] = mid[i]!;
    const nx = (-(b[1] - a[1]) / L) * h;
    const ny = ((b[0] - a[0]) / L) * h;
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  }
  /* 頭尾是圓的 */
  const cap = (at: number, from: Pt): Pt[] => {
    const [cx, cy] = mid[at]!;
    const r = Math.hypot(from[0] - cx, from[1] - cy);
    const a0 = Math.atan2(from[1] - cy, from[0] - cx);
    return [1, 2, 3].map((i): Pt => {
      const a = a0 - (i * Math.PI) / 4;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
  };
  return {
    pts: [...left, ...cap(n - 1, left[n - 1]!), ...right.reverse(), ...cap(0, right[n - 1]!)],
    tone,
    line: { mid, w },
    ...more,
  };
}
function openPoly(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5));
    for (let j = 0; j < n; j++)
      out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  out.push(pts[pts.length - 1]!);
  return out;
}
/** 直的一筆 */
export const stick = (
  a: Pt,
  b: Pt,
  w: number,
  tone: Tone = 'ink',
  taper: readonly [number, number] = [0.8, 0.7],
): Mark => brush([a, b], w, tone, taper, { straight: true });
/** 照著形狀描一圈線 */
export const ring = (pts: readonly Pt[], w: number, tone: Tone = 'ink'): Mark =>
  brush([...pts, pts[0]!, pts[1]!], w, tone, [0.75, 0.75], { straight: true });
export const dot = (x: number, y: number, r: number, tone: Tone = 'ink'): Mark =>
  blob(oval(x, y, r), tone);

/* ---------- 擺放 ---------- */

export interface Placing {
  x?: number;
  y?: number;
  /** 度，順時針 */
  turn?: number;
  scale?: number;
  flip?: boolean;
}
export function mover({ x = 0, y = 0, turn = 0, scale = 1, flip }: Placing) {
  const c = Math.cos(rad(turn)) * scale;
  const s = Math.sin(rad(turn)) * scale;
  return ([px, py]: Pt): Pt => {
    const q = flip ? -px : px;
    return [x + q * c - py * s, y + q * s + py * c];
  };
}
export function place(marks: readonly Mark[], p: Placing): Mark[] {
  const f = mover(p);
  const k = p.scale ?? 1;
  return marks.map((m) => ({
    ...m,
    pts: m.pts.map(f),
    ...(m.line ? { line: { mid: m.line.mid.map(f), w: m.line.w * k } } : {}),
  }));
}
/** 繞著中心轉 n 個 */
export const spin = (n: number, draw: (i: number) => readonly Mark[], from = 0): Mark[] =>
  Array.from({ length: n }, (_, i) => place(draw(i), { turn: from + (360 * i) / n })).flat();
/** 換成第幾個主色 */
export const hued = (marks: readonly Mark[], hue: number): Mark[] =>
  hue ? marks.map((m) => ({ ...m, hue })) : [...marks];

/** 沿著曲線的位置與方向（t：0～1；turn：和「往上」差幾度） */
export function along(mid: readonly Pt[], t: number): { x: number; y: number; turn: number } {
  const f = Math.min(1, Math.max(0, t)) * (mid.length - 1);
  const i = Math.min(mid.length - 2, Math.floor(f));
  const [a, b] = [mid[i]!, mid[i + 1]!];
  const u = f - i;
  return {
    x: a[0] + (b[0] - a[0]) * u,
    y: a[1] + (b[1] - a[1]) * u,
    turn: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 90,
  };
}

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}
export function boundsOf(marks: readonly Mark[]): Bounds {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const m of marks)
    for (const [x, y] of m.pts) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  return x0 <= x1 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: 1, h: 1 };
}
