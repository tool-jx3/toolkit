/**
 * Lottie 檔（After Effects 等軟體存出來的 JSON 動畫；也收 .lottie）：檢查、整理，用 lottie-web 畫成一格一格的圖。
 * 用沒有「運算式」的版本：檔案裡夾帶的程式不會執行；也不連到外面抓圖或字型。
 */
import type { AnimationItem } from 'lottie-web';
import { makeCanvas } from '@/core/image';

export interface LottieInfo {
  width: number;
  height: number;
  /** 秒 */
  seconds: number;
}
type Json = Record<string, unknown>;
const rec = (v: unknown): Json | null =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Json) : null;
const size = (v: unknown) => (typeof v === 'number' && v >= 1 && v <= 8192 ? Math.round(v) : 0);

export const MAX_LOTTIE_BYTES = 8_000_000;
export class LottieError extends Error {}

/** 看起來是不是 Lottie；是的話回傳大小與長度 */
export function lottieInfo(data: unknown): LottieInfo {
  const d = rec(data);
  const width = size(d?.w);
  const height = size(d?.h);
  const fr = Number(d?.fr);
  const seconds = (Number(d?.op) - Number(d?.ip)) / fr;
  if (!d || !width || !height || !Array.isArray(d.layers) || !(fr > 0) || !(seconds > 0))
    throw new LottieError('這個檔案不是 Lottie 動畫。');
  return { width, height, seconds: Math.min(600, seconds) };
}
/** 拿掉會連到外面的東西：沒有內嵌的圖、網路字型 */
export function tidyLottie(data: Json): { data: Json; missing: number } {
  let missing = 0;
  const assets = Array.isArray(data.assets) ? data.assets : [];
  const kept = assets.map((v) => {
    const a = rec(v);
    if (!a || typeof a.p !== 'string') return v;
    if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(a.p)) return { ...a, u: '', e: 1 };
    missing++;
    /* 換成 1 × 1 的透明圖 */
    return { ...a, u: '', e: 1, p: BLANK };
  });
  const fonts = rec(data.fonts);
  const list = Array.isArray(fonts?.list)
    ? fonts.list.map((f) => ({ ...rec(f), fPath: '', origin: 0 }))
    : null;
  return {
    data: { ...data, assets: kept, ...(list ? { fonts: { ...fonts, list } } : {}) },
    missing,
  };
}
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** 讀檔：.json 直接讀，.lottie 是 ZIP，取裡面的第一個動畫 */
export async function readLottieFile(
  file: Blob,
): Promise<{ text: string; info: LottieInfo; missing: number }> {
  if (file.size > MAX_LOTTIE_BYTES) throw new LottieError('檔案超過 8 MB，請換小一點的。');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text: string;
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const { unzipSync, strFromU8 } = await import('fflate');
    let total = 0;
    const files = unzipSync(bytes, {
      filter: (f) => {
        if (!/^(animations|a)\/[^/]+\.json$/.test(f.name)) return false;
        total += f.originalSize;
        return total <= MAX_LOTTIE_BYTES * 4;
      },
    });
    const first = Object.values(files)[0];
    if (!first) throw new LottieError('這個 .lottie 檔裡找不到動畫。');
    text = strFromU8(first);
  } else text = new TextDecoder().decode(bytes);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new LottieError('這個檔案不是 Lottie 動畫。');
  }
  const info = lottieInfo(raw);
  const { data, missing } = tidyLottie(raw as Json);
  return { text: JSON.stringify(data), info, missing };
}

export interface LottieFilm extends LottieInfo {
  /** 畫好的那一格（同一張畫布重複用） */
  at: (seconds: number, side: number) => CanvasImageSource;
  close: () => void;
}
/** 開一個可以一格一格取的播放器 */
export async function openLottie(text: string): Promise<LottieFilm> {
  const data = JSON.parse(text) as Json;
  const info = lottieInfo(data);
  const { default: player } = await import('lottie-web/build/player/lottie_light_canvas');
  const canvas = makeCanvas(info.width, info.height);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  if (!ctx) throw new LottieError('這個瀏覽器沒辦法建立畫布。');
  const item: AnimationItem = player.loadAnimation({
    renderer: 'canvas',
    loop: false,
    autoplay: false,
    animationData: tidyLottie(data).data,
    rendererSettings: {
      context: ctx,
      clearCanvas: true,
      dpr: 1,
      preserveAspectRatio: 'xMidYMid meet',
    },
  } as never);
  item.setSubframe(true);
  if (!item.isLoaded)
    await new Promise<void>((ok) => {
      item.addEventListener('DOMLoaded', () => ok());
      setTimeout(ok, 4000);
    });
  const last = Math.max(0, item.totalFrames - 0.01);
  return {
    ...info,
    at: (seconds, side) => {
      const k = Math.min(1, Math.max(0.05, side / Math.max(info.width, info.height)));
      const w = Math.max(1, Math.round(info.width * k));
      const h = Math.max(1, Math.round(info.height * k));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        item.resize(w, h);
      }
      item.goToAndStop(
        Math.min(last, Math.max(0, (seconds / info.seconds) * item.totalFrames)),
        true,
      );
      return canvas;
    },
    close: () => item.destroy(),
  };
}
