/**
 * core/spinner 的畫筆與時間小工具：載入圖示都畫在「高 100、中心 (0, 0)」的座標上，時間是一輪的進度 p（0～1）。
 *
 * 每個圖示只用 p 的週期函數（整數圈、頭尾相同的節點表），所以 p＝0 與 p＝1 的畫面一樣，匯出時首尾無縫。
 */
import { parseColor } from '@/core/color';
import { type GradientStop, sampleGradient } from '@/core/gradient';
import { shapePolygon } from '@/core/shapes';
import type { Ctx2D, EasingFn } from '@/core/timeline';

export const TAU = Math.PI * 2;

/** 取小數部分（負數也落在 0～1） */
export const wrap = (v: number): number => ((v % 1) + 1) % 1;
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 一輪由 0 平滑升到 1 再回 0（p＝0.5 時最大） */
export const swell = (p: number): number => 0.5 - 0.5 * Math.cos(TAU * p);

/** CSS 的 cubic-bezier：由 x 反求參數再取 y（二分法 24 次，誤差小於 1e-6） */
export function bezierEase(x1: number, y1: number, x2: number, y2: number): EasingFn {
  const at = (a: number, b: number, s: number) =>
    3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s;
  return (u) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < u) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

export const linear: EasingFn = (u) => u;
export const easeInOut = bezierEase(0.42, 0, 0.58, 1);
export const easeIn = bezierEase(0.42, 0, 1, 1);
export const easeOut = bezierEase(0, 0, 0.58, 1);

/** 節點：[時間 0～1, 值…] */
export type Step = readonly [at: number, ...values: number[]];

/** 節點表在 p 的值（各段都套用同一條緩動）；第一個節點在 0、最後一個在 1，頭尾的值相同（或相差整數圈）才無縫 */
export function steps(p: number, list: readonly Step[], ease: EasingFn = easeInOut): number[] {
  const u = clamp01(p);
  let i = 1;
  while (i < list.length - 1 && u > list[i][0]) i++;
  const [ta, ...a] = list[i - 1];
  const [tb, ...b] = list[i];
  const k = tb > ta ? ease(clamp01((u - ta) / (tb - ta))) : 1;
  return a.map((v, j) => lerp(v, b[j], k));
}

/** 只有一個值的節點表 */
export const step1 = (p: number, list: readonly Step[], ease?: EasingFn): number =>
  steps(p, list, ease)[0];

export interface Pt {
  x: number;
  y: number;
}

/** 角度以「圈」表示：0＝正上方、順時針為正 */
export const onCircle = (turn: number, r: number): Pt => ({
  x: Math.sin(turn * TAU) * r,
  y: -Math.cos(turn * TAU) * r,
});

/** 兩色混合（t＝0 是 a）；看不懂的顏色當成黑色 */
export function mix(a: string, b: string, t: number): string {
  const p = parseColor(a) ?? { r: 0, g: 0, b: 0, a: 1 };
  const q = parseColor(b) ?? { r: 0, g: 0, b: 0, a: 1 };
  const c = (m: number, n: number) => Math.round(lerp(m, n, clamp01(t)));
  return `rgb(${c(p.r, q.r)},${c(p.g, q.g)},${c(p.b, q.b)})`;
}

export interface SpinnerColors {
  /** 主色 */
  ink: string;
  /** 底色（軌道、背景的部分） */
  track: string;
  /** 多色：各元素依順序沿漸層取色；單一線條用左右漸層。不給時全部是主色 */
  stops?: readonly GradientStop[];
}

export interface GroupOptions {
  x?: number;
  y?: number;
  /** 旋轉（圈，順時針） */
  turn?: number;
  sx?: number;
  sy?: number;
  alpha?: number;
}

/** 畫一個載入圖示用的畫筆；u 是元素在多色漸層上的位置（0～1） */
export class Pen {
  constructor(
    readonly ctx: Ctx2D,
    /** 一輪的進度 0～1 */
    readonly p: number,
    readonly colors: SpinnerColors,
    /** 粗細倍率 */
    readonly w: number,
  ) {}

  /** 主色；多色時依 u 取色（u 不給時是左右漸層） */
  ink(u?: number): string | CanvasGradient {
    const stops = this.colors.stops;
    if (!stops?.length) return this.colors.ink;
    if (u !== undefined) return this.solid(u);
    const g = this.ctx.createLinearGradient(-50, 0, 50, 0);
    for (const s of stops) g.addColorStop(clamp01(s.offset), s.color);
    return g;
  }

  /** 主色的純色字串（要再混亮、混暗時用） */
  solid(u = 0): string {
    const stops = this.colors.stops;
    return stops?.length
      ? sampleGradient({ kind: 'linear', angle: 90, stops: [...stops] }, clamp01(u))
      : this.colors.ink;
  }

  get track(): string {
    return this.colors.track;
  }

  /** 平移 → 旋轉 → 縮放，不透明度相乘 */
  group(o: GroupOptions, draw: () => void): void {
    const { ctx } = this;
    ctx.save();
    if (o.x || o.y) ctx.translate(o.x ?? 0, o.y ?? 0);
    if (o.turn) ctx.rotate(o.turn * TAU);
    if (o.sx !== undefined || o.sy !== undefined) ctx.scale(o.sx ?? 1, o.sy ?? o.sx ?? 1);
    if (o.alpha !== undefined) ctx.globalAlpha *= clamp01(o.alpha);
    draw();
    ctx.restore();
  }

  fill(color: string | CanvasGradient, alpha = 1): void {
    const { ctx } = this;
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * clamp01(alpha);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = before;
  }

  stroke(color: string | CanvasGradient, width: number, alpha = 1): void {
    const { ctx } = this;
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * clamp01(alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.globalAlpha = before;
  }

  /** 圓點 */
  dot(x: number, y: number, r: number, u?: number, alpha = 1): void {
    if (r <= 0.01 || alpha <= 0) return;
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, TAU);
    this.fill(this.ink(u), alpha);
  }

  /** 以 (x, y) 為中心的圓角矩形 */
  rectPath(x: number, y: number, w: number, h: number, radius = 0): void {
    const { ctx } = this;
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, r);
  }

  rect(x: number, y: number, w: number, h: number, radius = 0, u?: number, alpha = 1): void {
    if (w <= 0.01 || h <= 0.01 || alpha <= 0) return;
    this.rectPath(x, y, w, h, radius);
    this.fill(this.ink(u), alpha);
  }

  /** 底色的整圈 */
  ring(r: number, width: number, alpha = 1): void {
    this.ctx.beginPath();
    this.ctx.arc(0, 0, r, 0, TAU);
    this.stroke(this.track, width, alpha);
  }

  /** 主色的圓弧（從 from 圈到 to 圈，圓頭） */
  arc(r: number, from: number, to: number, width: number, u?: number, alpha = 1): void {
    const { ctx } = this;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r, (from - 0.25) * TAU, (to - 0.25) * TAU);
    this.stroke(this.ink(u), width, alpha);
  }

  line(a: Pt, b: Pt, width: number, u?: number, alpha = 1): void {
    const { ctx } = this;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    this.stroke(this.ink(u), width, alpha);
  }

  polyPath(points: readonly Pt[], close = true): void {
    const { ctx } = this;
    ctx.beginPath();
    points.forEach((q, i) => {
      if (i) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    });
    if (close) ctx.closePath();
  }

  heartPath(x: number, y: number, size: number): void {
    this.polyPath(shapePolygon('heart', x, y, size, { segments: 48 }));
  }
}

/* ---------- 沿著路徑走 ---------- */

export interface Track {
  points: Pt[];
  /** 到各點的累計長度（最後一個是全長） */
  at: number[];
  length: number;
  closed: boolean;
}

/** 折線 → 可以依長度取一段的路徑 */
export function makeTrack(points: readonly Pt[], closed = true): Track {
  const list = closed ? [...points, points[0]] : [...points];
  const at = [0];
  for (let i = 1; i < list.length; i++)
    at.push(at[i - 1] + Math.hypot(list[i].x - list[i - 1].x, list[i].y - list[i - 1].y));
  return { points: list, at, length: at[at.length - 1], closed };
}

/** 路徑上 f（0～1，封閉路徑可以超出）的點 */
export function trackPoint(t: Track, f: number): Pt {
  const d = (t.closed ? wrap(f) : clamp01(f)) * t.length;
  let i = 1;
  while (i < t.at.length - 1 && t.at[i] < d) i++;
  const span = t.at[i] - t.at[i - 1];
  const u = span > 0 ? (d - t.at[i - 1]) / span : 0;
  const a = t.points[i - 1];
  const b = t.points[i];
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
}

/** 路徑的一段（from～to，可以跨過起點） */
export function trackSlice(t: Track, from: number, to: number, samples = 40): Pt[] {
  const n = Math.max(2, Math.ceil(samples * Math.max(0.05, to - from)) + 1);
  return Array.from({ length: n }, (_, i) => trackPoint(t, lerp(from, to, i / (n - 1))));
}

/* ---------- 立體 ---------- */

export type V3 = readonly [number, number, number];

/** 繞 x、y、z 軸旋轉（圈） */
export function rotate3([x, y, z]: V3, rx: number, ry: number, rz = 0): V3 {
  const [cx, sx] = [Math.cos(rx * TAU), Math.sin(rx * TAU)];
  const [cy, sy] = [Math.cos(ry * TAU), Math.sin(ry * TAU)];
  const [cz, sz] = [Math.cos(rz * TAU), Math.sin(rz * TAU)];
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;
  return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
}

/** 一個載入圖示 */
export interface SpinnerDef {
  /** 名稱（繁中） */
  label: string;
  /** 自然速度下一輪幾秒 */
  period: number;
  /** 外框（單位；預設 100 × 100，中心在 (0, 0)） */
  box?: readonly [width: number, height: number];
  /** 粗細倍率沒有作用（面積型的圖示） */
  noWeight?: boolean;
  /** 靜止的縮圖畫哪個時間點（預設 0.3） */
  still?: number;
  draw: (k: Pen) => void;
}

/** 0～n−1 各做一次 */
export const each = (n: number, f: (i: number) => void): void => {
  for (let i = 0; i < n; i++) f(i);
};
/** 第 i 個在 n 個裡的漸層位置 */
export const frac = (i: number, n: number): number => (n > 1 ? i / (n - 1) : 0);
