/**
 * 造型 QR 碼放進別的圖（2026-12-06：handout-maker 的線索道具、lock-screen 的鎖定畫面）：
 * 內容、外觀（qr-maker 的外觀預設，look.ts）、點的形狀、中間的圖示。依「輸出的像素大小」產生場景、畫在一張自己的小畫布上
 * （工具再把它貼到自己的畫布），畫好之後照每一格的顏色讀一次（checkQrPixels），確認讀得出來。
 *
 * - 錯誤更正等級：沒有圖示時 Q、有圖示時 H（qr-maker 的說明：放圖時建議 H）；版本與模式自動。
 * - 四周留白：2 格（不是方形時以短邊算）；點的大小取整數（邊緣銳利）。
 * - 讀得出來＝照一般的深淺讀出來、內容和寫的相同、三個角的定位圖案都找得到。
 */
import type { AssetImageRef } from '../assets';
import { drawQrScene } from './canvas';
import { checkQrPixels, type QrPixelCheck } from './check';
import { encodeQr, type QrCode } from './encode';
import { QR_DOT_TYPES, type QrDotType } from './figures';
import { type QrLook, qrLookPreset, qrLookStyle } from './look';
import { buildQrScene, type QrScene } from './style';

export interface QrEmbed {
  /** 內容（網址或文字） */
  data: string;
  /** 外觀預設的 id（QR_LOOKS） */
  look: string;
  /** 點的形狀：'look'＝照外觀預設 */
  dots: 'look' | QrDotType;
  /** 中間的圖示（存在工具自己的資產庫） */
  icon: AssetImageRef | null;
  /** 圖示的大小係數（同 qr-maker 的「圖的大小」） */
  iconSize: number;
}

export const QR_EMBED_LIMITS = {
  /** 內容最多幾字（以字元計） */
  data: 1000,
  iconSize: { min: 0.15, max: 0.5 },
} as const;

/** 四周留白的格數 */
export const QR_EMBED_QUIET = 2;

/**
 * 一格小於這麼多 px 時提醒（2026-12-06 驗證後補，同 qr-maker 的每格 < 4 px 警告）：照像素讀得出來，
 * 但手機鏡頭拍螢幕或印出來的圖時，格子太小常常對不到焦、掃不到（qr-maker 規格 D15：兩個解碼器都讀不出來的是 3 px 的格子）。
 */
export const QR_EMBED_SMALL_CELL = 4;

export const qrEmbedDefaults = (): QrEmbed => ({
  data: 'https://example.com/',
  look: 'plain',
  dots: 'look',
  icon: null,
  iconSize: 0.3,
});

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** 存檔、專案檔讀回時整理（缺欄位補預設、超出範圍夾回、看不懂的換預設） */
export function normalizeQrEmbed(raw: unknown): QrEmbed {
  const o = obj(raw);
  const def = qrEmbedDefaults();
  const icon = obj(o.icon);
  const n = (v: unknown, fallback: number, min: number, max: number) =>
    Math.min(max, Math.max(min, typeof v === 'number' && Number.isFinite(v) ? v : fallback));
  return {
    data:
      typeof o.data === 'string'
        ? Array.from(o.data).slice(0, QR_EMBED_LIMITS.data).join('')
        : def.data,
    look: typeof o.look === 'string' && qrLookPreset(o.look).id === o.look ? o.look : def.look,
    dots:
      typeof o.dots === 'string' && (QR_DOT_TYPES as readonly string[]).includes(o.dots)
        ? (o.dots as QrDotType)
        : 'look',
    icon:
      typeof icon.id === 'string' && icon.id
        ? {
            id: icon.id,
            name: typeof icon.name === 'string' ? icon.name.slice(0, 200) : '',
            width: Math.round(n(icon.width, 1, 1, 100_000)),
            height: Math.round(n(icon.height, 1, 1, 100_000)),
          }
        : null,
    iconSize: n(
      o.iconSize,
      def.iconSize,
      QR_EMBED_LIMITS.iconSize.min,
      QR_EMBED_LIMITS.iconSize.max,
    ),
  };
}

/** 有沒有「造型」（不是標準外觀、換了點的形狀、或放了圖示） */
export const qrEmbedStyled = (e: QrEmbed): boolean =>
  e.look !== 'plain' || e.dots !== 'look' || !!e.icon;

/** 外觀預設＋點的形狀 */
export function qrEmbedLook(e: QrEmbed): QrLook {
  const look = qrLookPreset(e.look).look;
  return e.dots === 'look' ? look : { ...look, dots: { ...look.dots, type: e.dots } };
}

export type QrEmbedError = 'empty' | 'too-long' | 'too-small';

export type QrEmbedBuild =
  | { ok: true; code: QrCode; scene: QrScene }
  | { ok: false; error: QrEmbedError };

/**
 * 依輸出的像素大小（正方形，邊長 px）產生場景。icon：圖示的原始大小（沒有圖示或讀不到時 null）。
 */
export function buildQrEmbed(
  e: QrEmbed,
  px: number,
  icon: { width: number; height: number } | null,
): QrEmbedBuild {
  if (!e.data) return { ok: false, error: 'empty' };
  const withIcon = !!(e.icon && icon);
  const r = encodeQr(e.data, { ecl: withIcon ? 'H' : 'Q' });
  if (!r.ok) return { ok: false, error: r.error.kind === 'empty' ? 'empty' : 'too-long' };
  const size = Math.max(1, Math.round(px));
  const margin = (size * QR_EMBED_QUIET) / (r.code.size + QR_EMBED_QUIET * 2);
  const style = qrLookStyle(
    qrEmbedLook(e),
    { width: size, height: size, margin },
    withIcon && icon
      ? {
          width: icon.width,
          height: icon.height,
          size: e.iconSize,
          margin: 0,
          hideBackgroundDots: true,
        }
      : null,
  );
  const s = buildQrScene(r.code, r.code.ecl, style);
  return s.ok ? { ok: true, code: r.code, scene: s.scene } : { ok: false, error: 'too-small' };
}

/** 小畫布（有 DOM 時 <canvas>，Worker 裡 OffscreenCanvas）；core/qr 只用相對路徑 import，e2e 在 Node 也能用排版的部分 */
function smallCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  const w = Math.max(1, Math.ceil(width));
  const h = Math.max(1, Math.ceil(height));
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export interface QrEmbedRender {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  build: Extract<QrEmbedBuild, { ok: true }>;
}

/** 畫成邊長 px 的小畫布（失敗時 null）；image：圖示的點陣（沒有時不畫圖示，但照樣空出位置） */
export function renderQrEmbed(
  e: QrEmbed,
  px: number,
  image: (CanvasImageSource & { width: number; height: number }) | null,
): QrEmbedRender | null {
  const build = buildQrEmbed(e, px, e.icon ? (image ?? e.icon) : null);
  if (!build.ok) return null;
  const canvas = smallCanvas(build.scene.width, build.scene.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) return null;
  drawQrScene(ctx as CanvasRenderingContext2D, build.scene, { image: image ?? undefined });
  return { canvas, build };
}

export interface QrEmbedVerdict {
  /** 讀得出來（內容相同、三個角都找得到） */
  readable: boolean;
  /** 讀不出來的原因：讀不出來、讀到的內容不同、找不到定位方框 */
  reason: 'fail' | 'mismatch' | 'finder' | null;
  version: number;
  /** 一格幾個像素（檢查時的大小） */
  cell: number;
  /** 靠錯誤更正修了幾個碼字、最糟的區塊用掉的比例（0～1） */
  corrected: number;
  worst: number;
}

/** 畫好的小畫布讀一次 */
export function checkQrEmbed(r: QrEmbedRender, data: string): QrEmbedVerdict {
  const { canvas, build } = r;
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D;
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const hidden = build.scene.hidden;
  const check: QrPixelCheck = checkQrPixels({
    pixels,
    width: canvas.width,
    height: canvas.height,
    grid: build.scene.grid,
    expected: build.code,
    skip: hidden
      ? (row, col) => row >= hidden.r0 && row < hidden.r1 && col >= hidden.c0 && col < hidden.c1
      : undefined,
  });
  return qrEmbedVerdict(check, build.code.version, build.scene.grid.cell, data);
}

/** checkQrPixels 的結果 → 讀得出來嗎 */
export function qrEmbedVerdict(
  check: QrPixelCheck,
  version: number,
  cell: number,
  data: string,
): QrEmbedVerdict {
  const d = check.decoded;
  const base = { version, cell, corrected: d.ok ? d.corrected : 0, worst: d.ok ? d.worst : 0 };
  if (!d.ok) return { ...base, readable: false, reason: 'fail' };
  if (d.text !== data) return { ...base, readable: false, reason: 'mismatch' };
  if (check.finders.some((f) => !f)) return { ...base, readable: false, reason: 'finder' };
  return { ...base, readable: true, reason: null };
}
