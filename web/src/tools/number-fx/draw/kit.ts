/** 畫一格要用的筆：字、滾動的數字、牌子。座標的原點在畫面中間，數字的字高以 100 為準 */
import { FALLBACK_STACK, type FontValue } from '@/core/fonts';
import { type EasingFn, hashUnit } from '@/core/timeline';
import { alpha, mix } from '@/core/vector/kit';
import type { IconId, TallyId } from '../model';
import type { Moment, Plan } from '../timeline';
import { type Cell, digitOf, pairCells, parseValue, risesTo } from '../values';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** p 走過 a～b 這一段時的 0～1 */
export const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const out3 = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const inOut = (u: number) => {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
};
export const overshoot = (u: number) => {
  const v = clamp01(u) - 1;
  return 1 + 2.7 * v ** 3 + 1.7 * v ** 2;
};
export const mod = (a: number, n: number) => ((a % n) + n) % n;

export interface Look {
  /** 數字 */
  ink: string;
  /** 重點色 */
  accent: string;
  /** 牌子、面板 */
  plate: string;
  /** 直接畫在背景上的字的外框；null＝不要 */
  line: string | null;
  /** 外框的粗細，字高 100 時的 px */
  lineWidth: number;
  font: FontValue;
}
export interface Setup {
  look: Look;
  plan: Plan;
  ease: EasingFn;
  /** 儀表的滿格 */
  max: number;
  icon: IconId;
  tally: TallyId;
  /** 標題（日曆、比分板把它畫在自己的牌子上） */
  caption: string;
  seed: number;
  /** 滾動的方向：1 往上、-1 往下、0 照變大變小 */
  trend: 1 | -1 | 0;
}
export interface TextStyle {
  color?: string;
  /** 直接畫在背景上，要外框（一般的樣式才用；`open` 的樣式自動分兩次畫） */
  outline?: boolean;
  align?: 'left' | 'center' | 'right';
  weight?: number;
}

const fontOf = (f: FontValue, size: number, weight = f.weight) =>
  `${weight} ${size}px "${f.family.replace(/["\\]/g, '')}", ${FALLBACK_STACK}`;

export class Kit {
  readonly look: Look;
  readonly values: readonly string[];
  /** 看得懂的數；看不懂的是 null */
  readonly nums: readonly (number | null)[];
  /** 現在的數字顏色（變色效果會改它） */
  ink: string;
  /** 分兩次畫：先畫全部的外框、再畫全部的字，隔壁的外框才不會蓋到字 */
  pass: 'both' | 'line' | 'fill' = 'both';
  /** 這個數字最寬的一格（字高 100） */
  readonly digit: number;
  private readonly base: number;
  private readonly widths = new Map<string, number>();
  /** 各樣式自己記的東西（粒子的位置…） */
  readonly memo: Map<string, unknown>;

  constructor(
    public ctx: Ctx,
    readonly setup: Setup,
    memo: Map<string, unknown>,
  ) {
    this.look = setup.look;
    this.ink = setup.look.ink;
    this.values = setup.plan.values;
    this.nums = this.values.map((v) => parseValue(v)?.value ?? null);
    this.memo = memo;
    ctx.font = fontOf(this.look.font, 100);
    const zero = ctx.measureText('0');
    this.base = ((zero.actualBoundingBoxAscent || 72) - (zero.actualBoundingBoxDescent || 0)) / 200;
    this.digit = Math.max(...[...'0123456789'].map((c) => ctx.measureText(c).width));
  }
  /** 一個字的寬（字高 100）；數字一律一樣寬 */
  charWidth(c: string): number {
    if (!c) return 0;
    if (digitOf(c) !== null) return this.digit;
    let w = this.widths.get(c);
    if (w === undefined) {
      this.ctx.font = fontOf(this.look.font, 100);
      w = this.ctx.measureText(c).width;
      this.widths.set(c, w);
    }
    return w;
  }
  width(s: string, size = 100): number {
    let w = 0;
    for (const c of s) w += this.charWidth(c);
    return (w * size) / 100;
  }
  /** 整串最寬的那個數字 */
  widest(size = 100): number {
    return Math.max(size * 0.4, ...this.values.map((v) => this.width(v, size)));
  }
  /** 一個字，中心在 (x, y) */
  char(c: string, x: number, y: number, size: number, style: TextStyle = {}): void {
    if (!c || !size) return;
    const { ctx, look } = this;
    const outlined = !!look.line && (this.pass !== 'both' || !!style.outline);
    ctx.font = fontOf(look.font, size, style.weight);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const at = y + this.base * size;
    if (outlined && this.pass !== 'fill') {
      ctx.strokeStyle = look.line!;
      ctx.lineWidth = (look.lineWidth * 2 * size) / 100;
      ctx.lineJoin = 'round';
      ctx.strokeText(c, x, at);
    }
    if (this.pass !== 'line') {
      ctx.fillStyle = style.color ?? this.ink;
      ctx.fillText(c, x, at);
    }
  }
  /** 一串字；數字等寬。中文整串直接寫也可以 */
  text(s: string, x: number, y: number, size: number, style: TextStyle = {}): void {
    const w = this.width(s, size);
    const left = style.align === 'left' ? x : style.align === 'right' ? x - w : x - w / 2;
    const paint = () => {
      let at = left;
      for (const c of s) {
        const cw = (this.charWidth(c) * size) / 100;
        this.char(c, at + cw / 2, y, size, style);
        at += cw;
      }
    };
    if (this.pass === 'both' && style.outline && this.look.line) {
      this.pass = 'line';
      paint();
      this.pass = 'fill';
      paint();
      this.pass = 'both';
    } else paint();
  }
  /** 縮到放得下的字 */
  fitText(s: string, x: number, y: number, size: number, max: number, style?: TextStyle): void {
    const w = this.width(s, size);
    this.text(s, x, y, w > max ? (size * max) / w : size, style);
  }
  /** 外框那一次不畫的東西（光圈、游標） */
  once(paint: () => void): void {
    if (this.pass !== 'line') paint();
  }
  /** 墊在字底下的東西 */
  under(paint: () => void): void {
    if (this.pass !== (this.look.line ? 'fill' : 'line')) paint();
  }
  save(paint: () => void): void {
    this.ctx.save();
    paint();
    this.ctx.restore();
  }
  fade(a: number, paint: () => void): void {
    if (a <= 0.002) return;
    const before = this.ctx.globalAlpha;
    this.ctx.globalAlpha = before * Math.min(1, a);
    paint();
    this.ctx.globalAlpha = before;
  }
  at(x: number, y: number, sx: number, sy: number, rotate: number, paint: () => void): void {
    this.save(() => {
      this.ctx.translate(x, y);
      if (rotate) this.ctx.rotate(rotate);
      this.ctx.scale(sx, sy);
      paint();
    });
  }
  clip(x: number, y: number, w: number, h: number, paint: () => void): void {
    this.save(() => {
      this.ctx.beginPath();
      this.ctx.rect(x, y, w, h);
      this.ctx.clip();
      paint();
    });
  }
  box(x: number, y: number, w: number, h: number, r: number, fill: string): void {
    const { ctx } = this;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
    ctx.fill();
  }
  dot(x: number, y: number, r: number, fill: string): void {
    const { ctx } = this;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, TAU);
    ctx.fill();
  }
  arc(x: number, y: number, r: number, a: number, b: number, w: number, color: string): void {
    if (b - a < 1e-4) return;
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), a, b);
    ctx.stroke();
  }
  line(pts: readonly (readonly [number, number])[], w: number, color: string): void {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.stroke();
  }
  /** 牌子上比較淡的線與沒亮的格子 */
  faint(a = 0.16): string {
    return alpha(this.look.ink, a);
  }
  /** 牌子亮一點／暗一點的顏色 */
  shade(t: number): string {
    return mix(this.look.plate, t < 0 ? '#000000' : '#ffffff', Math.abs(t));
  }
  random(a: number, b = 0, c = 0): number {
    return hashUnit(a + this.setup.seed * 131, b, c);
  }

  /* ---------- 數值 ---------- */
  num(i: number): number {
    return this.nums[Math.min(i, this.nums.length - 1)] ?? 0;
  }
  /** 現在的數值（照曲線） */
  value(m: Moment, e = this.setup.ease(m.p)): number {
    return m.p >= 1 ? this.num(m.index + 1) : lerp(this.num(m.index), this.num(m.index + 1), e);
  }
  frac(v: number): number {
    return clamp01(v / Math.max(1e-9, this.setup.max));
  }
  /** 1＝往上滾（數字變大） */
  dir(m: Moment): 1 | -1 {
    if (this.setup.trend) return this.setup.trend;
    return risesTo(m.from, m.to) ? 1 : -1;
  }

  /* ---------- 一格一格的數字 ---------- */
  cells(m: Moment): Cell[] {
    return pairCells(m.from, m.to);
  }
  /** 每一次變化要的寬度裡最寬的（一格一格加起來；少掉的那一格也要留位置） */
  span(width: (c: string) => number): number {
    let most = 0;
    for (let i = 1; i < this.values.length; i++) {
      const w = pairCells(this.values[i - 1]!, this.values[i]!).reduce(
        (s, c) => s + width(c.b || c.a),
        0,
      );
      most = Math.max(most, w);
    }
    return most;
  }
  /** 每一格的位置：寬度跟著變化慢慢改，整串置中 */
  layout(cells: readonly Cell[], e: number, size = 100, gap = 0): { x: number; w: number }[] {
    const k = clamp01(e);
    const w = cells.map(
      (c) =>
        (lerp(this.charWidth(c.a), this.charWidth(c.b), k) * size) / 100 +
        gap * lerp(c.a ? 1 : 0, c.b ? 1 : 0, k),
    );
    let x = -w.reduce((s, v) => s + v, 0) / 2;
    return w.map((cw) => {
      const at = { x: x + cw / 2, w: cw };
      x += cw;
      return at;
    });
  }
  /** 一格滾動的數字：pos 是滾了幾個數；窗口高 h，靠近邊緣變淡 */
  reel(
    from: number,
    pos: number,
    dir: 1 | -1,
    x: number,
    y: number,
    size: number,
    h: number,
    style: TextStyle & { step?: number; soft?: boolean } = {},
  ): void {
    const step = style.step ?? size * 1.05;
    const i0 = Math.floor(pos);
    for (let i = i0 - 1; i <= i0 + 2; i++) {
      const dy = (i - pos) * step * dir;
      const far = Math.abs(dy) / (h / 2 + size * 0.14);
      if (far >= 1) continue;
      this.fade(style.soft === false ? 1 : 1 - far ** 1.6, () =>
        this.char(String(mod(from + dir * i, 10)), x, y + dy, size, style),
      );
    }
  }
}
/** 一格一格依序開始：第 i 格自己的進度 */
export const stagger = (p: number, i: number, n: number, overlap = 0.5): number =>
  n < 2 || p >= 1 ? p : clamp01(p * (1 + overlap * (n - 1)) - overlap * i);
/** 從 a 滾到 b 要滾幾格 */
export const reelSteps = (a: number, b: number, dir: 1 | -1): number => mod((b - a) * dir, 10);

export interface Style {
  /** 直接把字畫在背景上：外框與字分兩次畫 */
  open?: boolean;
  /** 標題畫在自己的牌子上 */
  ownCaption?: boolean;
  /** 需要的大小（字高 100） */
  size: (k: Kit) => readonly [w: number, h: number];
  paint: (k: Kit, m: Moment) => void;
}
