/** 文件 → 會動的圖（預覽與匯出共用） */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { PictureClip } from '@/ui/PictureMotion';
import { stagingOf } from './catalog';
import { type FxModule, Performance } from './fx';
import { cutOf, type VfxDoc } from './model';
import { lengthOf, type Plan, turnOf } from './plan';
import { seamAt } from './rules';
import type { Staging } from './staging';
import { type Fit, type Frame, Theatre } from './view';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const NO_FRAME = { width: 1, height: 1, items: [] };
const MAX_DRAWN = 5_000_000;

let theatre: Theatre | null | undefined;
/** 全部共用一個 WebGL；瀏覽器不支援時是 null */
export function stage(): Theatre | null {
  if (theatre === undefined) {
    try {
      theatre = new Theatre();
    } catch {
      theatre = null;
    }
  }
  return theatre;
}
/** 事先把著色程式編好，換特效時頁面才不會卡住太久；做不到就等畫的時候再編 */
export async function warmUp(d: VfxDoc, module: FxModule): Promise<void> {
  const gl = stage();
  if (!gl) return;
  const { plan } = cutOf(d);
  const show = new Performance(module.default, stagingOf(d.effect), d.options, plan, gl.renderer);
  try {
    await Promise.race([gl.warm(show), new Promise((ok) => setTimeout(ok, 6000))]);
  } catch {
    /* 畫的時候再編 */
  }
  showIn(
    'preview',
    keyOf(d.effect, d.options, plan),
    () => show,
    () => undefined,
  );
}
const keyOf = (...parts: [string, VfxDoc['options'], Plan]) => JSON.stringify(parts);
/** 飛行、光束的長度改了，框也跟著變；鏡頭跟著飛時只框住它自己 */
export function fitOf(s: Staging, plan: Plan): Fit {
  const { wide, tall, side, focus } = s;
  if (s.act === 'fly' && plan.follow) return { wide: tall * 1.5, tall, side: -tall * 0.45, focus };
  if (s.act !== 'fly' && s.act !== 'beam') return { wide, tall, side, focus };
  const more = (plan.reach - (s.reach ?? plan.reach)) / 2;
  return { wide: Math.max(tall, wide + more), tall, side, focus };
}

/**
 * 正在演的特效：預覽和匯出各留兩份（循環的接縫要同時看兩個時間）。
 * 設定改了才重建；先畫好新的再丟舊的，著色程式才不用重新編譯。
 */
const SLOTS = new Map<string, { key: string; show: Performance }>();
function showIn(
  slot: string,
  key: string,
  make: () => Performance,
  use: (show: Performance) => void,
): void {
  const old = SLOTS.get(slot);
  if (old?.key === key) {
    use(old.show);
    return;
  }
  const show = make();
  SLOTS.set(slot, { key, show });
  try {
    use(show);
  } finally {
    old?.show.dispose();
  }
}

let covered: { bitmap: ImageBitmap; w: number; h: number; texture: CanvasTexture } | null = null;
/** 背景圖鋪滿畫面 */
function cover(bitmap: ImageBitmap, w: number, h: number): CanvasTexture {
  if (covered?.bitmap === bitmap && covered.w === w && covered.h === h) return covered.texture;
  covered?.texture.dispose();
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d')!;
  const k = Math.max(w / bitmap.width, h / bitmap.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    bitmap,
    (w - bitmap.width * k) / 2,
    (h - bitmap.height * k) / 2,
    bitmap.width * k,
    bitmap.height * k,
  );
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  covered = { bitmap, w, h, texture };
  return texture;
}

export interface ClipParts {
  /** 還沒下載好時是 null，先不畫 */
  module: FxModule | null;
  picture?: ImageBitmap | null;
  /** 匯出：畫大一點再縮小，和預覽分開演 */
  fine?: boolean;
}
export function clipOf(
  d: VfxDoc,
  { module, picture = null, fine = false }: ClipParts,
): PictureClip {
  const s = stagingOf(d.effect);
  const cut = cutOf(d);
  const key = keyOf(d.effect, d.options, cut.plan);
  const duration = Math.max(0.05, cut.length / d.speed);
  const fit = fitOf(s, cut.plan);
  const slot = fine ? 'export' : 'preview';
  const paint = (ctx: Ctx, at: number, u: number, second = false) => {
    const gl = stage();
    if (!gl || !module) return;
    const scale = ctx.getTransform().a;
    let w = Math.max(1, d.width * scale);
    let h = Math.max(1, d.height * scale);
    const k = fine ? Math.max(1, Math.min(2, Math.sqrt(MAX_DRAWN / (w * h)))) : 1;
    w = Math.round(w * k);
    h = Math.round(h * k);
    const back =
      d.back === 'color'
        ? d.backColor
        : d.back === 'picture' && picture
          ? cover(picture, w, h)
          : null;
    const frame: Frame = {
      width: w,
      height: h,
      view: { ...d.camera, yaw: d.camera.yaw + d.camera.spin * Math.PI * 2 * u },
      fit,
      back,
      tone: d.tone,
      fade: d.fade,
    };
    showIn(
      second ? `${slot}-2` : slot,
      key,
      () => new Performance(module.default, s, d.options, cut.plan, gl.renderer),
      (show) => {
        const canvas = gl.draw(show, at, frame);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(canvas, 0, 0, d.width, d.height);
      },
    );
  };
  return {
    width: d.width,
    height: d.height,
    duration,
    loop: d.loop,
    heavy: true,
    frame: () => NO_FRAME,
    render: (ctx, t) => {
      const u = Math.min(1, Math.max(0, t / duration));
      if (!d.loop) {
        paint(ctx, cut.from + u * cut.length, u);
        return;
      }
      const { at, under } = seamAt(cut, u * cut.length);
      if (!under) {
        paint(ctx, at, u);
        return;
      }
      /* 接縫：兩個時間各占幾成相加，先在旁邊加好再放上去，才不會變透明 */
      const scale = ctx.getTransform().a;
      const mix = seamCanvas(Math.round(d.width * scale), Math.round(d.height * scale));
      mix.setTransform(scale, 0, 0, scale, 0, 0);
      mix.globalAlpha = 1 - under.part;
      paint(mix, at, u);
      mix.globalAlpha = under.part;
      mix.globalCompositeOperation = 'lighter';
      paint(mix, under.at, u, true);
      ctx.drawImage(mix.canvas, 0, 0, d.width, d.height);
    },
  };
}
let seamCtx: CanvasRenderingContext2D | null = null;
function seamCanvas(w: number, h: number): CanvasRenderingContext2D {
  seamCtx ??= document.createElement('canvas').getContext('2d')!;
  /* 設尺寸順便清空、把設定都還原 */
  seamCtx.canvas.width = Math.max(1, w);
  seamCtx.canvas.height = Math.max(1, h);
  return seamCtx;
}
/** 首尾要接得起來時，繞圈要是整數圈 */
export const seams = (d: VfxDoc) => d.loop && !Number.isInteger(d.camera.spin);
/** 整段的幾分之幾看得最清楚（縮圖、停住時換特效） */
export function posterOf(d: VfxDoc): number {
  if (d.loop) return 0.3;
  const s = stagingOf(d.effect);
  if (s.at) return s.at;
  const turn = turnOf(s, d.plan);
  return (s.act === 'fly' ? turn * 0.75 : turn * 0.8) / lengthOf(s, d.plan);
}
