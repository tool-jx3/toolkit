/**
 * 編一塊（規格 3.5）：PNG／APNG 用本站的編碼器（逐像素無損，≤ 256 色自動用調色盤）；JPG、WebP 交給瀏覽器的畫布。
 * Worker 與主執行緒都用這個檔（split.worker.ts、pool.ts）。PNG／APNG 不需要畫布，單元測試直接在 Node 跑。
 *
 * 上限 limit：檔案大小不小於 limit 就算超過。PNG／APNG 壓到一半超過時提早停下，依進度估計整塊的大小（只用來挑下一輪的格子）。
 */
import {
  ApngEncoder,
  assembleAnimatedWebp,
  canvasWebpEncoder,
  copyRect,
  crc32,
  diffRect,
  EncodeLimitError,
  encodePng,
  encodePngColors,
  frameBitstream,
  MAX_PLAYS,
  toU32,
} from '@/core/encode';
import type { TileFormat } from './model';

export type Rgba = Uint8ClampedArray<ArrayBuffer>;

export interface TileJob {
  width: number;
  height: number;
  /** 每一格的 RGBA（寬 × 高 × 4；靜態圖一格） */
  frames: Rgba[];
  /** 每格的毫秒數（靜態圖不用） */
  delays: number[];
  /** 播放次數（0＝無限） */
  loops: number;
  /** 原圖是 APNG 時每格 fcTL 的延遲分數（沒有共同的時間單位時照這個寫回） */
  fractions?: readonly ApngFraction[];
  format: TileFormat;
  /** 0～1（JPG、WebP；WebP 的 1＝無損） */
  quality: number;
  /** JPG 的底色 */
  background: [number, number, number];
  /** 位元組上限（不小於就算超過；Infinity＝不限） */
  limit: number;
}

export type TileResult =
  | { ok: true; bytes: Uint8Array<ArrayBuffer> }
  /** 超過上限：實際大小（編完時）或依進度估計的大小 */
  | { ok: false; size: number };

/** 單張影像的編碼器（測試可以換掉） */
export type ImageEncoder = (
  rgba: Rgba,
  w: number,
  h: number,
  quality: number,
) => Promise<Uint8Array>;

export interface EncodeDeps {
  webp?: ImageEncoder;
  jpeg?: (
    rgba: Rgba,
    w: number,
    h: number,
    quality: number,
    bg: [number, number, number],
  ) => Promise<Uint8Array>;
}

/** 所有格用到的顏色數（數到 cap 就停） */
export function countColorsUpTo(frames: readonly Rgba[], cap: number): number {
  const seen = new Set<number>();
  for (const f of frames) {
    const u32 = toU32(f);
    let last = -1;
    for (let i = 0; i < u32.length; i++) {
      const v = u32[i];
      if (v === last) continue;
      last = v;
      seen.add(v);
      if (seen.size >= cap) return seen.size;
    }
  }
  return seen.size;
}

/** APNG 一格的延遲：delay_num ÷ delay_den 秒（den 0 照 APNG 規範當成 100） */
export interface ApngFraction {
  num: number;
  den: number;
}

/**
 * APNG 的時間單位：1～1,000 分之一秒裡最小的、能讓每格的延遲（毫秒，可以有小數）都是整數個單位的（exact）；
 * 找不到時千分之一秒（四捨五入，exact false）。每格的單位數不超過 65535。
 */
export function apngTimebase(delays: readonly number[]): {
  fps: number;
  ticks: number[];
  exact: boolean;
} {
  for (let fps = 1; fps <= 1000; fps++) {
    const ticks: number[] = [];
    let ok = true;
    for (const d of delays) {
      const t = (d * fps) / 1000;
      const r = Math.round(t);
      if (Math.abs(t - r) > 1e-6 || r > 65535) {
        ok = false;
        break;
      }
      ticks.push(r);
    }
    if (ok) return { fps, ticks, exact: true };
  }
  return {
    fps: 1000,
    ticks: delays.map((d) => Math.min(65535, Math.max(0, Math.round(d)))),
    exact: false,
  };
}

/** 從 PNG 檔讀每個 fcTL 的延遲分數（依出現的順序；不是 APNG 時空陣列） */
export function readApngFractions(png: Uint8Array): ApngFraction[] {
  const out: ApngFraction[] = [];
  const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let o = 8;
  while (o + 12 <= png.length) {
    const len = dv.getUint32(o);
    const type = String.fromCharCode(png[o + 4], png[o + 5], png[o + 6], png[o + 7]);
    if (type === 'fcTL' && len >= 26 && o + 8 + 26 <= png.length)
      out.push({ num: dv.getUint16(o + 8 + 20), den: dv.getUint16(o + 8 + 22) });
    if (type === 'IEND') break;
    o += 12 + len;
  }
  return out;
}

/**
 * 把 APNG 每個 fcTL 的延遲換成 fractions（依順序；CRC 重算）。fcTL 的數量和 fractions 不同時原樣回傳。
 * 只改延遲的 4 個位元組，其他 chunk 與影像資料原封不動。
 */
export function setApngFractions(
  png: Uint8Array<ArrayBuffer>,
  fractions: readonly ApngFraction[],
): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(png);
  const dv = new DataView(out.buffer);
  const spots: number[] = [];
  let o = 8;
  while (o + 12 <= out.length) {
    const len = dv.getUint32(o);
    const type = String.fromCharCode(out[o + 4], out[o + 5], out[o + 6], out[o + 7]);
    if (type === 'fcTL' && len >= 26) spots.push(o);
    if (type === 'IEND') break;
    o += 12 + len;
  }
  if (spots.length !== fractions.length) return png;
  spots.forEach((at, i) => {
    dv.setUint16(at + 8 + 20, fractions[i].num);
    dv.setUint16(at + 8 + 22, fractions[i].den);
    dv.setUint32(at + 8 + 26, crc32(out, at + 4, at + 8 + 26));
  });
  return out;
}

const plays = (n: number) => Math.max(0, Math.min(MAX_PLAYS, Math.round(n) || 0));

/** 壓到一半超過時的估計大小 */
const estimate = (bytes: number, progress: number | null) =>
  Math.ceil(bytes / Math.max(0.01, Math.min(1, progress ?? 1)));

async function encodeStillPng(job: TileJob): Promise<TileResult> {
  const { width: w, height: h, limit } = job;
  const rgba = job.frames[0];
  try {
    const bytes =
      countColorsUpTo([rgba], 257) <= 256
        ? (await encodePngColors(rgba, w, h, 256, 'auto', 'median-cut', limit)).bytes
        : await encodePng(rgba, w, h, null, 'auto', limit);
    return bytes.length < limit ? { ok: true, bytes } : { ok: false, size: bytes.length };
  } catch (e) {
    if (e instanceof EncodeLimitError) return { ok: false, size: estimate(e.bytes, e.progress) };
    throw e;
  }
}

async function encodeApng(job: TileJob): Promise<TileResult> {
  const { width, height, frames, limit } = job;
  const quantize = countColorsUpTo(frames, 257) <= 256;
  /* 沒有共同的時間單位時先以千分之一秒編，編好之後每格照原檔的分數寫回（原圖是 APNG 時） */
  const { fps, ticks, exact } = apngTimebase(job.delays);
  const restore =
    !exact && job.fractions && job.fractions.length === frames.length ? job.fractions : null;
  const enc = new ApngEncoder({
    width,
    height,
    fps,
    plays: plays(job.loops),
    quantize,
    maxColors: 256,
    mergeIdentical: false,
    minTicks: 0,
    transparentUnchanged: !quantize,
    maxBytes: limit,
  });
  let i = 0;
  try {
    for (; i < frames.length; i++) await enc.addFrame(frames[i], ticks[i] ?? 0);
    const encoded = (await enc.finish()).bytes;
    const bytes = restore ? setApngFractions(encoded, restore) : encoded;
    return bytes.length < limit ? { ok: true, bytes } : { ok: false, size: bytes.length };
  } catch (e) {
    if (e instanceof EncodeLimitError) {
      const p = i < frames.length ? (i + 1) / frames.length : e.progress;
      return { ok: false, size: estimate(e.bytes, p) };
    }
    throw e;
  }
}

type WebpFrame = Parameters<typeof assembleAnimatedWebp>[0]['frames'][number];

/**
 * 動態 WebP：每格存和前一格不同的範圍（位置對齊偶數、不混合、不處置）；沒變的格存 1 × 1 的範圍（格數照原檔）；
 * 每格的毫秒數照原檔。
 */
async function encodeWebpAnim(job: TileJob, encodeImage: ImageEncoder): Promise<TileResult> {
  const { width: W, height: H, frames, limit } = job;
  const out: WebpFrame[] = [];
  let prev: Uint32Array | null = null;
  let hasAlpha = false;
  let total = 0;
  for (let i = 0; i < frames.length; i++) {
    const u32 = toU32(frames[i]);
    const d = prev ? diffRect(prev, u32, W, H) : { x: 0, y: 0, w: W, h: H };
    prev = u32;
    const x = d ? d.x & ~1 : 0;
    const y = d ? d.y & ~1 : 0;
    const r = d ? { x, y, w: d.x + d.w - x, h: d.y + d.h - y } : { x: 0, y: 0, w: 1, h: 1 };
    const px = copyRect(u32, W, r);
    if (!hasAlpha) for (let k = 0; k < px.length && !hasAlpha; k++) hasAlpha = px[k] >>> 24 !== 255;
    const bitstream = frameBitstream(
      await encodeImage(new Uint8ClampedArray(px.buffer), r.w, r.h, job.quality),
    );
    total += bitstream.length;
    if (total >= limit) return { ok: false, size: estimate(total, (i + 1) / frames.length) };
    out.push({ ...r, durationMs: Math.max(0, job.delays[i] ?? 0), bitstream });
  }
  const bytes = assembleAnimatedWebp({
    width: W,
    height: H,
    loops: plays(job.loops),
    hasAlpha,
    frames: out,
  });
  return bytes.length < limit ? { ok: true, bytes } : { ok: false, size: bytes.length };
}

/* ---------- 畫布（JPG、WebP） ---------- */

function canvas2d(w: number, h: number) {
  if (typeof OffscreenCanvas !== 'undefined') {
    const c = new OffscreenCanvas(w, h);
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('無法建立畫布');
    return {
      ctx,
      toBytes: async (type: string, quality: number) =>
        new Uint8Array(await (await c.convertToBlob({ type, quality })).arrayBuffer()),
    };
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('無法建立畫布');
  return {
    ctx,
    toBytes: async (type: string, quality: number) => {
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, type, quality));
      if (!blob) throw new Error('無法編碼這一塊');
      return new Uint8Array(await blob.arrayBuffer());
    },
  };
}

/** JPG：透明處鋪底色（依透明度疊上去），瀏覽器編碼 */
export async function canvasJpegEncoder(
  rgba: Rgba,
  w: number,
  h: number,
  quality: number,
  bg: [number, number, number],
): Promise<Uint8Array> {
  const { ctx, toBytes } = canvas2d(w, h);
  ctx.fillStyle = `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`;
  ctx.fillRect(0, 0, w, h);
  const bmp = await createImageBitmap(new ImageData(rgba, w, h));
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const bytes = await toBytes('image/jpeg', quality);
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8)) throw new Error('這個瀏覽器不能編碼 JPG');
  return bytes;
}

/** 編一塊 */
export async function encodeTile(job: TileJob, deps: EncodeDeps = {}): Promise<TileResult> {
  const webp = deps.webp ?? canvasWebpEncoder;
  switch (job.format) {
    case 'png':
      return encodeStillPng(job);
    case 'apng':
      return encodeApng(job);
    case 'webp-anim':
      return encodeWebpAnim(job, webp);
    case 'webp': {
      const bytes = new Uint8Array(
        await webp(job.frames[0], job.width, job.height, job.quality),
      ) as Uint8Array<ArrayBuffer>;
      return bytes.length < job.limit ? { ok: true, bytes } : { ok: false, size: bytes.length };
    }
    case 'jpeg': {
      const enc = deps.jpeg ?? canvasJpegEncoder;
      const bytes = new Uint8Array(
        await enc(job.frames[0], job.width, job.height, job.quality, job.background),
      ) as Uint8Array<ArrayBuffer>;
      return bytes.length < job.limit ? { ok: true, bytes } : { ok: false, size: bytes.length };
    }
    default:
      throw new Error('不支援的格式');
  }
}
