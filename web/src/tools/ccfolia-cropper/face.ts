/**
 * 臉部對齊（裁切方式「臉部對齊」，2026-12-09）的規則：純函式，不依賴 React／DOM。規格 docs/refactor/specs/ccfolia-cropper.md 1.7、3.6。
 *
 * 參考 retzrs-ops/portrait-cutter（`c198848`，MIT，授權全文在同一個資料夾的 UPSTREAM_LICENSE）：
 * 輸出尺寸的預設集與頭頂／下巴的比例、臉部導引（眼睛在頭頂到下巴的 45%）、圖與框的換算（框的中心對到原圖的哪一點、
 * 以框裡的一點為中心縮放）、超出原圖的地方填透明或顏色、放大的判斷、縮放滑桿的對數刻度，照原作的做法與數值改寫。
 *
 * 本站的做法：每張圖記住「臉在原圖的哪裡」（頭頂、下巴的高度與臉的橫向中心，原圖 px），框裡的位置與倍率由它與導引算出。
 * 所以改導引、換輸出尺寸時，對齊過的每一張都跟著重新對準（原作換尺寸時會回到整張放進框）。
 */
import type { ResampleBox } from '@/core/image/lanczos';

/* ---------- 導引與預設集 ---------- */

/** 臉部導引（框的 %，整數）：頭頂、下巴的高度（從框的上緣算）、臉的橫向中心（從左緣算）；臉寬＝臉寬 ÷ 臉高的 % */
export interface FaceGuide {
  top: number;
  chin: number;
  cx: number;
  width: number;
}

/** 眼睛的線在頭頂到下巴之間的位置（0＝頭頂、1＝下巴） */
export const EYE_AT = 0.45;

/** 導引滑桿的範圍（%）與頭頂、下巴之間至少隔多少 */
export const GUIDE_RANGE = {
  top: { min: 0, max: 90 },
  chin: { min: 10, max: 100 },
  cx: { min: 0, max: 100 },
  width: { min: 30, max: 150 },
  gap: 5,
} as const;

export type FacePresetKey =
  | 'icon-256'
  | 'square-512'
  | 'square-1024'
  | 'portrait-3-4'
  | 'portrait-2-3'
  | 'portrait-9-16'
  | 'landscape-4-3'
  | 'custom';

export interface FacePreset {
  key: FacePresetKey;
  width: number;
  height: number;
  /** 這個尺寸的預設導引 */
  guide: FaceGuide;
}

const guide = (top: number, chin: number): FaceGuide => ({ top, chin, cx: 50, width: 78 });

/** 輸出尺寸的預設集（數值照原作；直式預設上半身、正方形預設臉部特寫）。最後一個是自訂尺寸 */
export const FACE_PRESETS: readonly FacePreset[] = [
  { key: 'icon-256', width: 256, height: 256, guide: guide(10, 75) },
  { key: 'square-512', width: 512, height: 512, guide: guide(10, 72) },
  { key: 'square-1024', width: 1024, height: 1024, guide: guide(10, 72) },
  { key: 'portrait-3-4', width: 768, height: 1024, guide: guide(10, 42) },
  { key: 'portrait-2-3', width: 800, height: 1200, guide: guide(10, 38) },
  { key: 'portrait-9-16', width: 720, height: 1280, guide: guide(8, 32) },
  { key: 'landscape-4-3', width: 1024, height: 768, guide: guide(12, 60) },
  { key: 'custom', width: 800, height: 800, guide: guide(12, 55) },
];

export const FACE_PRESET_KEYS: readonly FacePresetKey[] = FACE_PRESETS.map((p) => p.key);

/** 自訂尺寸的範圍（px） */
export const CUSTOM_SIZE = { min: 16, max: 8192, default: 800 } as const;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const int = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(Math.round(v), min, max) : fallback;

export function presetOf(key: FacePresetKey): FacePreset {
  return FACE_PRESETS.find((p) => p.key === key) ?? FACE_PRESETS[0];
}

/** 導引整理成合法的值：各自夾在範圍內、下巴至少在頭頂下方 5% */
export function clampGuide(
  g: Partial<FaceGuide> | null | undefined,
  fallback: FaceGuide,
): FaceGuide {
  const R = GUIDE_RANGE;
  const top = int(g?.top, R.top.min, R.top.max, fallback.top);
  const chin = int(
    g?.chin,
    Math.max(R.chin.min, top + R.gap),
    R.chin.max,
    Math.max(fallback.chin, top + R.gap),
  );
  return {
    top,
    chin,
    cx: int(g?.cx, R.cx.min, R.cx.max, fallback.cx),
    width: int(g?.width, R.width.min, R.width.max, fallback.width),
  };
}

/**
 * 改導引的一個值：頭頂往下推到下巴 5% 以內時下巴跟著往下（到 100% 為止），下巴往上推到頭頂時頭頂跟著往上。
 */
export function setGuideValue(g: FaceGuide, key: keyof FaceGuide, value: number): FaceGuide {
  const R = GUIDE_RANGE;
  const next = { ...g, [key]: value };
  if (key === 'top') {
    next.top = clamp(Math.round(value), R.top.min, R.top.max);
    if (next.chin < next.top + R.gap) next.chin = Math.min(R.chin.max, next.top + R.gap);
  } else if (key === 'chin') {
    next.chin = clamp(Math.round(value), R.chin.min, R.chin.max);
    if (next.chin < next.top + R.gap) next.top = Math.max(R.top.min, next.chin - R.gap);
  }
  return clampGuide(next, g);
}

/** 眼睛的線（框的 %） */
export function eyeLine(g: FaceGuide): number {
  return g.top + (g.chin - g.top) * EYE_AT;
}

/* ---------- 圖在框裡的位置 ---------- */

export interface Size {
  width: number;
  height: number;
}

/** 圖在框裡的位置：倍率（輸出 1 px ÷ 原圖 1 px）、框的中心對到原圖的哪一點（原圖 px） */
export interface FaceView {
  scale: number;
  cx: number;
  cy: number;
}

/** 臉在原圖的哪裡（原圖 px）：頭頂與下巴的高度、臉的橫向中心 */
export interface FaceMark {
  top: number;
  chin: number;
  cx: number;
}

/** 倍率的範圍（1%～3000%） */
export const SCALE_RANGE = { min: 0.01, max: 30 } as const;

export function clampScale(s: number): number {
  return Number.isFinite(s) ? clamp(s, SCALE_RANGE.min, SCALE_RANGE.max) : 1;
}

/** 整張圖放進框（等比、置中） */
export function wholeImageView(img: Size, out: Size): FaceView {
  return {
    scale: clampScale(Math.min(out.width / img.width, out.height / img.height)),
    cx: img.width / 2,
    cy: img.height / 2,
  };
}

/** 臉的位置 → 圖在框裡的位置：頭頂對到導引的頭頂、臉高對到導引的臉高、臉的中心對到導引的橫向位置 */
export function viewFromFace(mark: FaceMark, g: FaceGuide, out: Size): FaceView {
  const faceH = Math.max(1e-6, mark.chin - mark.top);
  const scale = clampScale((((g.chin - g.top) / 100) * out.height) / faceH);
  return {
    scale,
    cx: mark.cx - ((g.cx / 100 - 0.5) * out.width) / scale,
    cy: mark.top - ((g.top / 100 - 0.5) * out.height) / scale,
  };
}

/** 圖在框裡的位置 → 臉的位置（目前的導引落在原圖的哪裡） */
export function faceFromView(view: FaceView, g: FaceGuide, out: Size): FaceMark {
  const top = view.cy + ((g.top / 100 - 0.5) * out.height) / view.scale;
  return {
    top,
    chin: top + (((g.chin - g.top) / 100) * out.height) / view.scale,
    cx: view.cx + ((g.cx / 100 - 0.5) * out.width) / view.scale,
  };
}

/** 這張圖目前的位置：對齊過的照臉的位置算，還沒對齊的整張放進框 */
export function viewOf(mark: FaceMark | null, img: Size, g: FaceGuide, out: Size): FaceView {
  return mark ? viewFromFace(mark, g, out) : wholeImageView(img, out);
}

/** 預覽的版面：框（輸出尺寸）四周各留框的長邊 × 30%，露出框外的圖（變暗）；座標以輸出 px 計 */
export interface FaceStageLayout {
  width: number;
  height: number;
  margin: number;
}

export const STAGE_MARGIN = 0.3;

export function faceStageLayout(out: Size): FaceStageLayout {
  const margin = Math.round(Math.max(out.width, out.height) * STAGE_MARGIN);
  return { width: out.width + 2 * margin, height: out.height + 2 * margin, margin };
}

/** 換倍率，框裡的一點（輸出 px）對到的原圖位置不動 */
export function zoomViewAt(
  view: FaceView,
  scale: number,
  out: Size,
  px: number,
  py: number,
): FaceView {
  const next = clampScale(scale);
  const sx = view.cx + (px - out.width / 2) / view.scale;
  const sy = view.cy + (py - out.height / 2) / view.scale;
  return {
    scale: next,
    cx: sx - (px - out.width / 2) / next,
    cy: sy - (py - out.height / 2) / next,
  };
}

/** 平移（輸出 px）：圖往右下移 dx、dy */
export function panView(view: FaceView, dx: number, dy: number): FaceView {
  return { ...view, cx: view.cx - dx / view.scale, cy: view.cy - dy / view.scale };
}

/** 放大超過原圖（輸出的 1 px 小於原圖的 1 px）時提醒 */
export function enlarges(view: FaceView): boolean {
  return view.scale > 1 + 1e-9;
}

/** 在圖上點頭頂與下巴（原圖 px）→ 臉的位置；兩點太近（高度差不到 1 px）時 null */
export function markFromPoints(
  a: { x: number; y: number },
  b: { x: number; y: number },
): FaceMark | null {
  if (Math.abs(a.y - b.y) < 1) return null;
  const [hi, lo] = a.y < b.y ? [a, b] : [b, a];
  return { top: hi.y, chin: lo.y, cx: (hi.x + lo.x) / 2 };
}

/* ---------- 倍率的滑桿（對數刻度） ---------- */

/** 滑桿 0～1000 ↔ 倍率 1%～3000% */
export const ZOOM_SLIDER = { min: 0, max: 1000 } as const;

export function sliderToScale(v: number): number {
  return clampScale(SCALE_RANGE.min * (SCALE_RANGE.max / SCALE_RANGE.min) ** (v / ZOOM_SLIDER.max));
}

export function scaleToSlider(s: number): number {
  const r = Math.log(clampScale(s) / SCALE_RANGE.min) / Math.log(SCALE_RANGE.max / SCALE_RANGE.min);
  return clamp(Math.round(r * ZOOM_SLIDER.max), ZOOM_SLIDER.min, ZOOM_SLIDER.max);
}

/** 滾輪：每 100 px 的捲動量（約一格）×1.1，往上放大；一次最多算 3 格 */
export function wheelFactor(deltaY: number, deltaMode = 0): number {
  const px = deltaY * (deltaMode === 1 ? 33 : deltaMode === 2 ? 800 : 1);
  const steps = clamp(-px / 100, -3, 3);
  return 1.1 ** steps;
}

/* ---------- 輸出 ---------- */

/** Python 的 round：剛好 .5 時取偶數 */
export function roundHalfEven(x: number): number {
  const f = Math.floor(x);
  const d = x - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

/** 輸出時原圖貼在框的哪裡（輸出 px）、從原圖的哪個範圍縮放（原圖 px，可以是小數） */
export interface FacePlan {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  box: ResampleBox;
}

/**
 * 輸出的配置：框對到原圖的範圍和原圖的交集，換算成框裡的整數範圍（取整照原作：剛好 .5 取偶數），
 * 再換回原圖的範圍（縮放時以它為準，所以貼上去剛好對齊）。圖完全在框外時 null（輸出只有空白處的顏色）。
 */
export function facePlan(img: Size, out: Size, view: FaceView): FacePlan | null {
  const s = view.scale;
  const x0 = view.cx - out.width / (2 * s);
  const y0 = view.cy - out.height / (2 * s);
  const x1 = view.cx + out.width / (2 * s);
  const y1 = view.cy + out.height / (2 * s);
  const ix0 = Math.max(x0, 0);
  const iy0 = Math.max(y0, 0);
  const ix1 = Math.min(x1, img.width);
  const iy1 = Math.min(y1, img.height);
  if (ix1 <= ix0 || iy1 <= iy0) return null;
  const dx0 = Math.max(0, roundHalfEven((ix0 - x0) * s));
  const dy0 = Math.max(0, roundHalfEven((iy0 - y0) * s));
  const dx1 = Math.min(out.width, roundHalfEven((ix1 - x0) * s));
  const dy1 = Math.min(out.height, roundHalfEven((iy1 - y0) * s));
  if (dx1 <= dx0 || dy1 <= dy0) return null;
  return {
    dx: dx0,
    dy: dy0,
    dw: dx1 - dx0,
    dh: dy1 - dy0,
    box: {
      x0: Math.max(x0 + dx0 / s, 0),
      y0: Math.max(y0 + dy0 / s, 0),
      x1: Math.min(x0 + dx1 / s, img.width),
      y1: Math.min(y0 + dy1 / s, img.height),
    },
  };
}

export interface Rgba8 {
  data: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
}

/** 把縮好的那一塊放到 width × height 的透明畫布上（完全透明的像素一律是 0,0,0,0） */
export function placePiece(piece: ArrayLike<number>, plan: FacePlan | null, out: Size): Rgba8 {
  const data = new Uint8ClampedArray(out.width * out.height * 4);
  if (plan) {
    for (let y = 0; y < plan.dh; y++) {
      const ty = plan.dy + y;
      if (ty < 0 || ty >= out.height) continue;
      for (let x = 0; x < plan.dw; x++) {
        const tx = plan.dx + x;
        if (tx < 0 || tx >= out.width) continue;
        const s = (y * plan.dw + x) * 4;
        if (!piece[s + 3]) continue;
        const d = (ty * out.width + tx) * 4;
        data[d] = piece[s];
        data[d + 1] = piece[s + 1];
        data[d + 2] = piece[s + 2];
        data[d + 3] = piece[s + 3];
      }
    }
  }
  return { data, width: out.width, height: out.height };
}

/**
 * 空白處填顏色：圖疊在不透明的顏色上（和 Pillow 的 alpha_composite 相同的整數算法，結果全部不透明）。
 */
export function fillBehind(img: Rgba8, rgb: readonly [number, number, number]): Rgba8 {
  const src = img.data;
  const out = new Uint8ClampedArray(src.length);
  const [br, bg, bb] = rgb;
  const div255 = (v: number) => ((v >> 8) + v) >> 8;
  for (let i = 0; i < src.length; i += 4) {
    const a = src[i + 3];
    if (a === 0) {
      out[i] = br;
      out[i + 1] = bg;
      out[i + 2] = bb;
      out[i + 3] = 255;
      continue;
    }
    /* 背景不透明：混合後的透明度 × 255 ＝ 255 × 255；係數用 7 位元的小數 */
    const outA255 = a * 255 + 255 * (255 - a);
    const c1 = Math.floor((a * 255 * 255 * 128) / outA255);
    const c2 = 255 * 128 - c1;
    out[i] = div255(src[i] * c1 + br * c2 + (0x80 << 7)) >> 7;
    out[i + 1] = div255(src[i + 1] * c1 + bg * c2 + (0x80 << 7)) >> 7;
    out[i + 2] = div255(src[i + 2] * c1 + bb * c2 + (0x80 << 7)) >> 7;
    out[i + 3] = div255(outA255 + 0x80);
  }
  return { data: out, width: img.width, height: img.height };
}

/** #rrggbb → [r, g, b] */
export function hexRgb(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  const n = m ? Number.parseInt(m[1], 16) : 0xffffff;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/* ---------- 記住的設定（另一個鍵，不動原本的設定） ---------- */

export type CropMode = 'frame' | 'face';
export const CROP_MODES: readonly CropMode[] = ['frame', 'face'];

export interface FaceSettings {
  /** 裁切方式：依角色高度（原本的做法）／臉部對齊 */
  mode: CropMode;
  preset: FacePresetKey;
  customWidth: number;
  customHeight: number;
  /** 改過的導引（依輸出尺寸記住；沒改過的用預設集的值） */
  guides: Partial<Record<FacePresetKey, FaceGuide>>;
  /** 空白處透明；關掉時填 background */
  transparent: boolean;
  background: string;
  /** 滾輪以游標為中心縮放（關掉時以框的中心） */
  wheelAtCursor: boolean;
}

export const DEFAULT_FACE_SETTINGS: FaceSettings = {
  mode: 'frame',
  preset: 'icon-256',
  customWidth: CUSTOM_SIZE.default,
  customHeight: CUSTOM_SIZE.default,
  guides: {},
  transparent: true,
  background: '#ffffff',
  wheelAtCursor: true,
};

/** 整理讀回的設定（被改壞的值換成預設、數值夾在範圍內） */
export function sanitizeFaceSettings(d: Partial<FaceSettings> | null | undefined): FaceSettings {
  const D = DEFAULT_FACE_SETTINGS;
  const preset = FACE_PRESET_KEYS.includes(d?.preset as FacePresetKey)
    ? (d?.preset as FacePresetKey)
    : D.preset;
  const guides: Partial<Record<FacePresetKey, FaceGuide>> = {};
  const stored = d?.guides && typeof d.guides === 'object' ? d.guides : {};
  for (const p of FACE_PRESETS) {
    const g = (stored as Record<string, unknown>)[p.key];
    if (g && typeof g === 'object') guides[p.key] = clampGuide(g as Partial<FaceGuide>, p.guide);
  }
  return {
    mode: CROP_MODES.includes(d?.mode as CropMode) ? (d?.mode as CropMode) : D.mode,
    preset,
    customWidth: int(d?.customWidth, CUSTOM_SIZE.min, CUSTOM_SIZE.max, D.customWidth),
    customHeight: int(d?.customHeight, CUSTOM_SIZE.min, CUSTOM_SIZE.max, D.customHeight),
    guides,
    transparent: typeof d?.transparent === 'boolean' ? d.transparent : D.transparent,
    background:
      typeof d?.background === 'string' && /^#[0-9a-f]{6}$/i.test(d.background)
        ? d.background.toLowerCase()
        : D.background,
    wheelAtCursor: typeof d?.wheelAtCursor === 'boolean' ? d.wheelAtCursor : D.wheelAtCursor,
  };
}

/** 目前的輸出尺寸 */
export function outputSize(s: Pick<FaceSettings, 'preset' | 'customWidth' | 'customHeight'>): Size {
  if (s.preset === 'custom') return { width: s.customWidth, height: s.customHeight };
  const p = presetOf(s.preset);
  return { width: p.width, height: p.height };
}

/** 目前的導引（這個輸出尺寸改過的，沒改過時是預設集的） */
export function guideOf(s: Pick<FaceSettings, 'preset' | 'guides'>): FaceGuide {
  const p = presetOf(s.preset);
  return s.guides[s.preset] ?? p.guide;
}

/** 導引和預設集的一樣嗎（「回到預設」停用） */
export function isDefaultGuide(s: Pick<FaceSettings, 'preset' | 'guides'>): boolean {
  const a = guideOf(s);
  const b = presetOf(s.preset).guide;
  return a.top === b.top && a.chin === b.chin && a.cx === b.cx && a.width === b.width;
}
