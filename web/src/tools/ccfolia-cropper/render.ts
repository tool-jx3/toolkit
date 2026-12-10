/**
 * 立繪裁切器的畫布處理（瀏覽器內）：解碼、量角色、取裁切範圍的像素、畫預覽；臉部對齊的原圖範圍與預覽（2026-12-09）。
 * 像素一比一搬移（整數位移、不縮放），結果與 logic.ts 的 cropPixels 相同。
 */
import { imageOpaqueBounds, imageOpaqueSpanInRows, loadImage } from '@/core/image';
import { type LanczosSource, lanczosWindow } from '@/core/image/lanczos';
import type { FacePlan, FaceStageLayout, FaceView } from './face';
import { type CropGeometry, type Figure, measureFigure, type RgbaBuffer } from './logic';

type Ctx2D = CanvasRenderingContext2D;

/** 解碼並量角色範圍與頭部、上半身中心（只讀需要的那幾條像素） */
export async function decodeImage(file: Blob): Promise<{ bitmap: ImageBitmap; figure: Figure }> {
  const bitmap = await loadImage(file);
  try {
    const { width, height } = bitmap;
    if (!width || !height) throw new Error('空的圖片');
    const figure = measureFigure(width, height, imageOpaqueBounds(bitmap, 0), (y0, y1) =>
      imageOpaqueSpanInRows(bitmap, y0, y1, 0),
    );
    return { bitmap, figure };
  } catch (e) {
    bitmap.close();
    throw e;
  }
}

function context(canvas: HTMLCanvasElement): Ctx2D {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('無法建立畫布');
  return ctx;
}

/** 裁切範圍的像素（圖片外的部分透明） */
export function cropRgba(
  image: CanvasImageSource,
  g: Pick<CropGeometry, 'x' | 'y' | 'width' | 'height'>,
): RgbaBuffer {
  const c = document.createElement('canvas');
  c.width = g.width;
  c.height = g.height;
  const ctx = context(c);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, -g.x, -g.y);
  const img = ctx.getImageData(0, 0, g.width, g.height);
  return { data: img.data, width: img.width, height: img.height };
}

/** 像素 → 畫布（預覽疊圖用） */
export function rgbaToCanvas(rgba: RgbaBuffer): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = rgba.width;
  c.height = rgba.height;
  context(c).putImageData(new ImageData(rgba.data, rgba.width, rgba.height), 0, 0);
  return c;
}

export interface EffectLayer {
  /** 這張效果圖對應的裁切範圍（原圖座標） */
  rect: { x: number; y: number; width: number; height: number };
  canvas: HTMLCanvasElement;
}

/**
 * 畫預覽：整張原圖，再把裁切框裡換成加了效果的結果（所見即所得）。
 * 效果圖還沒算到目前的位置時（拖曳中），先用上一次的結果、只畫在兩個範圍重疊的地方。
 */
export function drawPreview(
  canvas: HTMLCanvasElement,
  image: CanvasImageSource | null,
  frame: { x: number; y: number; width: number; height: number } | null,
  fx: EffectLayer | null,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!image) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0);
  if (!frame || !fx) return;
  const r = fx.rect;
  ctx.save();
  ctx.beginPath();
  ctx.rect(frame.x, frame.y, frame.width, frame.height);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.width, r.height);
  ctx.clip();
  /* 先清掉原圖再畫結果：結果裡已經有原本的角色像素，疊上去會讓半透明的邊變濃 */
  ctx.clearRect(r.x, r.y, r.width, r.height);
  ctx.drawImage(fx.canvas, r.x, r.y);
  ctx.restore();
}

/* ---------- 臉部對齊（2026-12-09） ---------- */

/**
 * 臉部對齊的輸出要用到的原圖那一塊（Lanczos 的核心碰得到的範圍；`lanczosWindow`），讀成 RGBA 交給 Worker。
 * 圖完全在框外時 null。
 */
export function faceSource(
  image: CanvasImageSource,
  size: { width: number; height: number },
  plan: FacePlan | null,
): (LanczosSource & { data: Uint8ClampedArray<ArrayBuffer> }) | null {
  if (!plan) return null;
  const win = lanczosWindow(size.width, size.height, plan.dw, plan.dh, plan.box);
  if (win.width < 1 || win.height < 1) return null;
  const px = cropRgba(image, win);
  return {
    data: px.data,
    width: px.width,
    height: px.height,
    x: win.x,
    y: win.y,
    fullWidth: size.width,
    fullHeight: size.height,
  };
}

/** 臉部對齊的預覽要畫的東西 */
export interface FacePaint {
  image: CanvasImageSource | null;
  /** 圖在框裡的位置 */
  view: FaceView | null;
  out: { width: number; height: number };
  layout: FaceStageLayout;
  /** 空白處的顏色（null＝透明） */
  background: string | null;
  /** 算好的輸出（有效果時；尺寸＝輸出尺寸），畫在框裡 */
  result: CanvasImageSource | null;
}

/** 框外變暗的程度（同裁切框） */
const FACE_DIM = 'rgba(0, 0, 0, 0.5)';

/**
 * 臉部對齊的預覽（座標＝輸出 px，畫布再乘上 k）：框裡是輸出的樣子（空白處的顏色＋圖；有效果時是算好的輸出），
 * 框外是同一張圖變暗。
 */
export function drawFacePreview(canvas: HTMLCanvasElement, k: number, paint: FacePaint): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { layout, out } = paint;
  const m = layout.margin;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (paint.background && !paint.result) {
    ctx.fillStyle = paint.background;
    ctx.fillRect(m, m, out.width, out.height);
  }
  if (paint.image && paint.view) {
    const v = paint.view;
    ctx.save();
    ctx.translate(m + out.width / 2 - v.cx * v.scale, m + out.height / 2 - v.cy * v.scale);
    ctx.scale(v.scale, v.scale);
    ctx.drawImage(paint.image, 0, 0);
    ctx.restore();
  }
  if (paint.result) {
    ctx.clearRect(m, m, out.width, out.height);
    ctx.drawImage(paint.result, m, m, out.width, out.height);
  }
  /* 框外變暗：上、下、左、右四塊 */
  ctx.fillStyle = FACE_DIM;
  ctx.fillRect(0, 0, layout.width, m);
  ctx.fillRect(0, m + out.height, layout.width, layout.height - m - out.height);
  ctx.fillRect(0, m, m, out.height);
  ctx.fillRect(m + out.width, m, layout.width - m - out.width, out.height);
}
