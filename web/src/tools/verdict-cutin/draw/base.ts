/** 畫圖共用：畫布、顏色、一個判定在這一刻的狀態 */
import { hexRgba, oklabToRgb, parseColor, rgbToOklab } from '@/core/color';
import { type DrawableImage, makeCanvas } from '@/core/image';
import type { Colors, CutinDoc, ToneId, Verdict } from '../model';
import type { Acts } from '../timeline';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Layer = ReturnType<typeof makeCanvas>;
export type Bitmaps = ReadonlyMap<string, DrawableImage>;
export const TAU = Math.PI * 2;

export const mix = (a: string, b: string, k: number): string => {
  const p = rgbToOklab(parseColor(a)!);
  const q = rgbToOklab(parseColor(b)!);
  const m = (x: number, y: number) => x + (y - x) * k;
  const c = oklabToRgb({ L: m(p.L, q.L), a: m(p.a, q.a), b: m(p.b, q.b) });
  const h = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0');
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
};
/** 太暗的顏色提亮到讀得到（小字用） */
export const legible = (hex: string, least = 0.76): string => {
  const { L } = rgbToOklab(parseColor(hex)!);
  return L >= least ? hex : mix(hex, '#ffffff', (least - L) / (1 - L));
};
export const alpha = (hex: string, a: number): string => hexRgba(hex, Math.min(1, Math.max(0, a)));

/** 一種結果用到的顏色 */
export interface Tint {
  /** 主要的、搭配的、最亮的、最暗的 */
  a: string;
  b: string;
  hi: string;
  lo: string;
  ink: string;
  /** 花紋由暗到亮：[位置, 顏色] */
  ramp: readonly (readonly [number, string])[];
}
export function tint(tone: ToneId, c: Colors): Tint {
  const black = '#050507';
  const white = '#ffffff';
  if (tone === 'fail' || tone === 'dark') {
    const a = tone === 'fail' ? c.fail : c.dark;
    const up = tone === 'fail' ? 0.22 : 0.2;
    return {
      a: tone === 'fail' ? a : mix(a, white, 0.28),
      b: mix(a, black, 0.35),
      hi: mix(a, white, 0.52),
      lo: mix(a, black, 0.7),
      ink: tone === 'fail' ? mix(c.ink, a, 0.12) : mix(c.ink, a, 0.3),
      ramp: [
        [0, mix(a, black, 0.68)],
        [0.3, mix(a, black, 0.42)],
        [0.55, mix(a, black, 0.14)],
        [0.8, a],
        [1, mix(a, white, up)],
      ],
    };
  }
  const [a, b] = tone === 'sub' ? [c.sub, c.main] : [c.main, c.sub];
  /* 主色佔多少：一般的結果幾乎都是主色，混合的一半一半 */
  const cut = tone === 'blend' ? 0.56 : 0.33;
  return {
    a,
    b,
    hi: mix(a, white, 0.55),
    lo: mix(b, black, 0.55),
    ink: c.ink,
    ramp: [
      [0, mix(b, black, 0.4)],
      [cut * 0.6, b],
      [cut, mix(a, b, 0.55)],
      [cut + 0.13, mix(a, black, 0.18)],
      [0.86, a],
      [1, mix(a, white, 0.35)],
    ],
  };
}

/** 畫一個判定時的狀態；座標的原點是形狀的中心 */
export interface Scene {
  d: CutinDoc;
  v: Verdict;
  tint: Tint;
  bitmaps: Bitmaps;
  /** 秒、時間表 */
  t: number;
  a: Acts;
  /** 形狀的半徑 */
  R: number;
  /** 一單位等於幾個像素 */
  k: number;
  /** 0～1：變成整個形狀、字到位 */
  turn: number;
  land: number;
  /** 轉動的角度（弧度） */
  spin: number;
  seed: number;
}

const pool = new Map<string, Layer>();
/** 借一張清空的畫布（同一個名字、大小重複用） */
export function layer(name: string, w: number, h: number): { canvas: Layer; ctx: Ctx } {
  const W = Math.max(1, Math.ceil(w));
  const H = Math.max(1, Math.ceil(h));
  let canvas = pool.get(name);
  if (!canvas) {
    canvas = makeCanvas(W, H);
    pool.set(name, canvas);
  }
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.clearRect(0, 0, W, H);
  return { canvas, ctx };
}
/** 有發光的線條、形狀：先畫一層模糊的影子 */
export function glow(ctx: Ctx, color: string, blur: number, draw: () => void): void {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  draw();
  ctx.restore();
}
export const polar = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];
export function polyPath(points: readonly (readonly [number, number])[]): Path2D {
  const p = new Path2D();
  for (const [i, [x, y]] of points.entries()) i ? p.lineTo(x, y) : p.moveTo(x, y);
  p.closePath();
  return p;
}
export const disc = (r: number, x = 0, y = 0): Path2D => {
  const p = new Path2D();
  p.arc(x, y, Math.max(0, r), 0, TAU);
  return p;
};
