/**
 * 效果與輸出（純函式，Worker 與主執行緒共用；不依賴 DOM）。
 *
 * 依主控裁定：預覽與下載跑同一段處理（所見即所得）；效果畫在角色後面、不改變角色本身的像素
 * （含半透明的邊）；線條的透明度就是設定值；陰影是整個剪影的偏移影子；兩種光暈有區別。
 * 這些都由共用的剪影效果（core/image 的 applySilhouetteEffects／outlineLayers）提供。
 *
 * 模糊的強度以舊版**下載的檔案**為準（對等驗證後的追加裁定）：σ ＝ 模糊值，光暈是粗細 N 的那一圈線模糊後的光
 * （outlineLayers 的 blurMode: 'filter'）；強烈與柔和的光暈總量都和舊版下載相近，柔和比強烈淡。
 */
import { encodePng } from '@/core/encode/png';
import { applySilhouetteEffects, outlineLayers, type SilhouetteLayer } from '@/core/image/effects';
import { type LanczosSource, resizeLanczos } from '@/core/image/lanczos';
import { type FacePlan, fillBehind, placePiece } from './face';
import type { EffectStyle, RgbaBuffer, Settings } from './logic';

export interface EffectParams {
  style: EffectStyle;
  /** #rrggbb */
  color: string;
  /** 粗細 px */
  width: number;
  /** 模糊 px（σ ＝ 模糊值；實線不用；光暈至少當 1 px） */
  blur: number;
  /** 陰影往右下的位移 px */
  offset: number;
  /** 0～1 */
  opacity: number;
}

/** 目前設定的效果參數；沒開效果時是 null */
export function effectParams(s: Settings): EffectParams | null {
  if (!s.effectOn) return null;
  return {
    style: s.effectStyle,
    color: s.effectColor,
    width: s.effectWidth,
    blur: s.effectBlur,
    offset: s.effectOffset,
    opacity: s.effectOpacity / 100,
  };
}

/** 參數的比對鍵（只放這個樣式用得到的參數：例如實線不看模糊） */
export function effectKey(p: EffectParams | null): string {
  if (!p) return 'off';
  const parts: (string | number)[] = [p.style, p.color, p.width, p.opacity];
  if (p.style !== 'stroke') parts.push(p.blur);
  if (p.style === 'shadow') parts.push(p.offset);
  return parts.join(',');
}

export function effectLayers(p: EffectParams): SilhouetteLayer[] {
  return outlineLayers(p.style, {
    color: p.color,
    width: p.width,
    blur: p.blur,
    offset: p.offset,
    opacity: p.opacity,
    blurMode: 'filter',
  });
}

/** 在裁切後的像素上加效果（尺寸不變；角色像素原封不動） */
export function applyEffects(rgba: RgbaBuffer, p: EffectParams): RgbaBuffer {
  return applySilhouetteEffects(rgba, effectLayers(p));
}

/** 下載的 PNG（8-bit RGBA）：有效果時先加效果；像素原值照存，不經過畫布 */
export async function encodeOutput(
  rgba: RgbaBuffer,
  p: EffectParams | null,
): Promise<Uint8Array<ArrayBuffer>> {
  const out = p ? applyEffects(rgba, p) : rgba;
  return encodePng(out.data, out.width, out.height);
}

/* ---------- 臉部對齊的輸出（2026-12-09） ---------- */

/** 臉部對齊的一張輸出：原圖用到的那一塊、配置、輸出尺寸、效果與空白處的顏色 */
export interface FaceJob {
  /** 原圖用到的那一塊（`lanczosWindow` 的範圍；x、y 是它在原圖的位置） */
  source: LanczosSource & { data: Uint8ClampedArray<ArrayBuffer> };
  plan: FacePlan | null;
  width: number;
  height: number;
  effects: EffectParams | null;
  /** 空白處的顏色；null＝透明 */
  background: readonly [number, number, number] | null;
}

/** 原圖要讀的那一塊（`lanczosWindow` 的範圍，原圖 px） */
export interface FaceWindow {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 臉部對齊的一張輸出，還沒讀原圖的像素：原圖要讀的那一塊（null＝圖在框外）與原圖的尺寸。
 * 像素在 Worker 裡讀（主執行緒只裁出那一塊的 ImageBitmap 交過去），Worker 不能用時在主執行緒讀。
 */
export interface FaceRequest extends Omit<FaceJob, 'source'> {
  window: FaceWindow | null;
  fullWidth: number;
  fullHeight: number;
}

/** 讀到那一塊的像素（RGBA，寬高＝window）之後組成 FaceJob；沒有像素時輸出只有空白處 */
export function faceJobFrom(
  req: FaceRequest,
  pixels: Uint8ClampedArray<ArrayBuffer> | null,
): FaceJob {
  const { window: win, fullWidth, fullHeight, ...rest } = req;
  if (!win || !pixels)
    return { ...rest, plan: null, source: { data: new Uint8ClampedArray(0), width: 0, height: 0 } };
  return {
    ...rest,
    source: {
      data: pixels,
      width: win.width,
      height: win.height,
      x: win.x,
      y: win.y,
      fullWidth,
      fullHeight,
    },
  };
}

/**
 * 臉部對齊的輸出：Lanczos-3 縮放（透明處預乘）→ 貼到框裡（其他地方透明）→ 效果（畫在角色後面）→ 空白處的顏色。
 */
export function renderFaceOutput(job: FaceJob): RgbaBuffer {
  const { plan } = job;
  const piece = plan
    ? resizeLanczos(job.source, plan.dw, plan.dh, plan.box)
    : new Uint8ClampedArray(0);
  let out: RgbaBuffer = placePiece(piece, plan, { width: job.width, height: job.height });
  if (job.effects) out = applyEffects(out, job.effects);
  if (job.background) out = fillBehind(out, job.background);
  return out;
}

/** 臉部對齊的 PNG（8-bit RGBA） */
export async function encodeFaceOutput(job: FaceJob): Promise<Uint8Array<ArrayBuffer>> {
  const out = renderFaceOutput(job);
  return encodePng(out.data, out.width, out.height);
}
