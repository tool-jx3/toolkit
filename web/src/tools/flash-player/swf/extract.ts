/**
 * 把 SWF 裡的點陣圖與聲音取出來（純函式；PNG 的編碼交給呼叫端）。
 * 向量圖形不在這裡：放大錄成 PNG 或動圖比較實用。
 */
import { unzlibSync } from 'fflate';
import type { PcmAudio } from '@/core/audio';
import { ByteReader } from './bytes';
import { readTags, type SwfInfo, type SwfTag } from './parse';

export type SwfPicture =
  /** 原本就是完整的圖檔：原封不動 */
  | { kind: 'file'; name: string; mime: 'image/jpeg' | 'image/png' | 'image/gif'; data: Uint8Array }
  /** JPEG 另外帶一層透明度（解開後一個像素一個位元組） */
  | { kind: 'jpeg-alpha'; name: string; data: Uint8Array; alpha: Uint8Array }
  /** 解開的像素（RGBA，未預乘） */
  | { kind: 'pixels'; name: string; width: number; height: number; rgba: Uint8ClampedArray };

export type SwfSound =
  | { kind: 'mp3'; name: string; data: Uint8Array; seconds: number }
  | { kind: 'pcm'; name: string; pcm: PcmAudio; seconds: number };

export interface SwfContents {
  pictures: SwfPicture[];
  sounds: SwfSound[];
  /** 認得、但這裡解不開的聲音（Nellymoser、Speex） */
  lockedSounds: number;
}

const TAG = {
  bits: 6,
  jpegTables: 8,
  sound: 14,
  streamHead: 18,
  streamBlock: 19,
  lossless: 20,
  jpeg2: 21,
  jpeg3: 35,
  lossless2: 36,
  sprite: 39,
  streamHead2: 45,
  exports: 56,
  symbols: 76,
  jpeg4: 90,
} as const;

/** 圖檔的種類（SWF 的 JPEG 標籤裡也可能放 PNG、GIF） */
function sniff(d: Uint8Array): 'image/jpeg' | 'image/png' | 'image/gif' {
  if (d[0] === 0x89 && d[1] === 0x50) return 'image/png';
  if (d[0] === 0x47 && d[1] === 0x49) return 'image/gif';
  return 'image/jpeg';
}

/** 舊版 Flash 會在 JPEG 的開頭或中間多寫一組「結尾＋開頭」（FF D9 FF D8），拿掉才是正常的 JPEG */
export function cleanJpeg(d: Uint8Array): Uint8Array {
  let from = 0;
  if (d[0] === 0xff && d[1] === 0xd9 && d[2] === 0xff && d[3] === 0xd8) from = 4;
  const src = d.subarray(from);
  for (let i = 2; i + 3 < src.length; i++) {
    if (src[i] === 0xff && src[i + 1] === 0xda) break;
    if (src[i] === 0xff && src[i + 1] === 0xd9 && src[i + 2] === 0xff && src[i + 3] === 0xd8) {
      const out = new Uint8Array(src.length - 4);
      out.set(src.subarray(0, i));
      out.set(src.subarray(i + 4), i);
      return out;
    }
  }
  return src;
}

/** 早期的 JPEG 把共用的表放在另一個標籤：接起來 */
function joinTables(tables: Uint8Array | null, d: Uint8Array): Uint8Array {
  if (!tables || tables.length < 4) return cleanJpeg(d);
  const t = cleanJpeg(tables);
  const body = cleanJpeg(d);
  const hasEnd = t[t.length - 2] === 0xff && t[t.length - 1] === 0xd9;
  const head = hasEnd ? t.subarray(0, -2) : t;
  const rest = body[0] === 0xff && body[1] === 0xd8 ? body.subarray(2) : body;
  const out = new Uint8Array(head.length + rest.length);
  out.set(head);
  out.set(rest, head.length);
  return out;
}

const MAX_PIXELS = 64_000_000;

/** DefineBitsLossless（1：不透明、2：有透明度，顏色是預乘的）→ RGBA */
export function losslessPixels(
  body: Uint8Array,
  withAlpha: boolean,
): { width: number; height: number; rgba: Uint8ClampedArray } | null {
  const r = new ByteReader(body);
  const format = r.u8();
  const width = r.u16();
  const height = r.u16();
  if (!width || !height || width * height > MAX_PIXELS) return null;
  const colors = format === 3 ? r.u8() + 1 : 0;
  const d = unzlibSync(body.subarray(r.pos));
  const rgba = new Uint8ClampedArray(width * height * 4);
  const put = (p: number, red: number, green: number, blue: number, a: number) => {
    const k = withAlpha && a && a < 255 ? 255 / a : 1;
    rgba[p] = red * k;
    rgba[p + 1] = green * k;
    rgba[p + 2] = blue * k;
    rgba[p + 3] = withAlpha ? a : 255;
  };
  if (format === 3) {
    const size = withAlpha ? 4 : 3;
    const from = colors * size;
    const stride = (width + 3) & ~3;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const c = (d[from + y * stride + x] ?? 0) * size;
        if (c >= from) continue;
        put(
          (y * width + x) * 4,
          d[c] as number,
          d[c + 1] as number,
          d[c + 2] as number,
          withAlpha ? (d[c + 3] as number) : 255,
        );
      }
  } else if (format === 4) {
    const stride = (width * 2 + 3) & ~3;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = y * stride + x * 2;
        const v = ((d[i] ?? 0) << 8) | (d[i + 1] ?? 0);
        const five = (n: number) => Math.round(((n & 31) * 255) / 31);
        put((y * width + x) * 4, five(v >> 10), five(v >> 5), five(v), 255);
      }
  } else if (format === 5) {
    for (let i = 0; i < width * height; i++) {
      const p = i * 4;
      put(p, d[p + 1] ?? 0, d[p + 2] ?? 0, d[p + 3] ?? 0, d[p] ?? 0);
    }
  } else return null;
  return { width, height, rgba };
}

/* ---------- 聲音 ---------- */

const RATES = [5512.5, 11025, 22050, 44100] as const;
const ADPCM_INDEX: Record<number, readonly number[]> = {
  2: [-1, 2],
  3: [-1, -1, 2, 4],
  4: [-1, -1, -1, -1, 2, 4, 6, 8],
  5: [-1, -1, -1, -1, -1, -1, -1, -1, 1, 2, 4, 6, 8, 10, 13, 16],
};
/** IMA ADPCM 的 89 階：7 開始每階約乘 1.1 */
const ADPCM_STEP = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73,
  80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494,
  544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499,
  2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487,
  12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767,
] as const;
const ADPCM_BLOCK = 4096;

export function decodeAdpcm(data: Uint8Array, stereo: boolean, samples: number): Float32Array[] {
  const n = stereo ? 2 : 1;
  const out = Array.from({ length: n }, () => new Float32Array(samples));
  const r = new ByteReader(data);
  const size = r.bits(2) + 2;
  const table = ADPCM_INDEX[size] as readonly number[];
  const sign = 1 << (size - 1);
  let at = 0;
  try {
    while (at < samples) {
      const state = out.map(() => ({ v: r.sbits(16), i: r.bits(6) }));
      for (let c = 0; c < n; c++) (out[c] as Float32Array)[at] = (state[c]?.v ?? 0) / 32768;
      at++;
      for (let k = 1; k < ADPCM_BLOCK && at < samples; k++, at++)
        for (let c = 0; c < n; c++) {
          const s = state[c] as { v: number; i: number };
          const code = r.bits(size);
          const mag = code & (sign - 1);
          const step = ADPCM_STEP[s.i] as number;
          let diff = step >> (size - 1);
          for (let b = 0; b < size - 1; b++) if (mag & (1 << (size - 2 - b))) diff += step >> b;
          s.v = Math.max(-32768, Math.min(32767, code & sign ? s.v - diff : s.v + diff));
          s.i = Math.max(0, Math.min(88, s.i + (table[mag] as number)));
          (out[c] as Float32Array)[at] = s.v / 32768;
        }
    }
  } catch {
    /* 資料提早結束：後面是靜音 */
  }
  return out;
}

function decodePcm(data: Uint8Array, wide: boolean, stereo: boolean): Float32Array[] {
  const n = stereo ? 2 : 1;
  const step = wide ? 2 : 1;
  const count = Math.floor(data.length / step / n);
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return Array.from({ length: n }, (_, c) => {
    const ch = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const p = (i * n + c) * step;
      ch[i] = wide ? view.getInt16(p, true) / 32768 : ((data[p] as number) - 128) / 128;
    }
    return ch;
  });
}

interface SoundFormat {
  codec: number;
  rate: number;
  wide: boolean;
  stereo: boolean;
}
const soundFormat = (b: number): SoundFormat => ({
  codec: b >> 4,
  rate: RATES[(b >> 2) & 3] as number,
  wide: !!(b & 2),
  stereo: !!(b & 1),
});

const join = (parts: readonly Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

const toPcm = (rate: number, channels: Float32Array[]): PcmAudio => ({
  sampleRate: Math.round(rate),
  channels,
});

/* ---------- 整個檔案 ---------- */

/** 時間軸上的串流聲音：一條時間軸（主時間軸或一個影片片段）一段 */
function streamSound(tags: readonly SwfTag[], name: string): SwfSound | 'locked' | null {
  const head = tags.find((t) => t.code === TAG.streamHead || t.code === TAG.streamHead2);
  const blocks = tags.filter((t) => t.code === TAG.streamBlock && t.body.length > 0);
  if (!head || !blocks.length || head.body.length < 4) return null;
  const f = soundFormat(head.body[1] as number);
  if (f.codec === 2) {
    let samples = 0;
    const parts = blocks.map((b) => {
      samples += new ByteReader(b.body).u16();
      return b.body.subarray(4);
    });
    const data = join(parts);
    return data.length ? { kind: 'mp3', name, data, seconds: samples / f.rate } : null;
  }
  if (f.codec === 0 || f.codec === 3) {
    const channels = decodePcm(join(blocks.map((b) => b.body)), f.wide, f.stereo);
    const n = channels[0]?.length ?? 0;
    return n ? { kind: 'pcm', name, pcm: toPcm(f.rate, channels), seconds: n / f.rate } : null;
  }
  if (f.codec === 1) {
    const per = new ByteReader(head.body, 2).u16();
    const pieces = blocks.map((b) => decodeAdpcm(b.body, f.stereo, per));
    const channels = Array.from({ length: f.stereo ? 2 : 1 }, (_, c) => {
      const ch = new Float32Array(per * pieces.length);
      pieces.forEach((p, i) => {
        ch.set(p[c] as Float32Array, i * per);
      });
      return ch;
    });
    return {
      kind: 'pcm',
      name,
      pcm: toPcm(f.rate, channels),
      seconds: (per * pieces.length) / f.rate,
    };
  }
  return 'locked';
}

export function extractSwf(swf: Pick<SwfInfo, 'tags'>): SwfContents {
  const pictures: SwfPicture[] = [];
  const sounds: SwfSound[] = [];
  let lockedSounds = 0;
  /* 作者取的名字（ActionScript 用的連結名稱） */
  const names = new Map<number, string>();
  for (const t of swf.tags)
    if (t.code === TAG.exports || t.code === TAG.symbols)
      try {
        const r = new ByteReader(t.body);
        for (let n = r.u16(); n > 0; n--) {
          const id = r.u16();
          const s = r.string();
          if (id && s) names.set(id, s.split(/[.:]/).pop() || s);
        }
      } catch {
        /* 名字讀不到就用編號 */
      }
  const nameOf = (id: number, fallback: string) => names.get(id) ?? `${fallback}${id}`;
  const tables = swf.tags.find((t) => t.code === TAG.jpegTables)?.body ?? null;
  const addStream = (tags: readonly SwfTag[], name: string) => {
    const s = streamSound(tags, name);
    if (s === 'locked') lockedSounds++;
    else if (s) sounds.push(s);
  };

  for (const { code, body } of swf.tags)
    try {
      const r = new ByteReader(body);
      if (code === TAG.bits || code === TAG.jpeg2) {
        const name = nameOf(r.u16(), '圖');
        const raw = body.subarray(2);
        const mime = sniff(raw);
        const data =
          code === TAG.bits
            ? joinTables(tables, raw)
            : mime === 'image/jpeg'
              ? cleanJpeg(raw)
              : raw;
        if (data.length > 4) pictures.push({ kind: 'file', name, mime, data });
      } else if (code === TAG.jpeg3 || code === TAG.jpeg4) {
        const name = nameOf(r.u16(), '圖');
        const size = r.u32();
        if (code === TAG.jpeg4) r.u16();
        const raw = r.bytes(size);
        const rest = r.bytes(r.left);
        const mime = sniff(raw);
        if (mime !== 'image/jpeg') pictures.push({ kind: 'file', name, mime, data: raw });
        else if (rest.length > 2)
          pictures.push({
            kind: 'jpeg-alpha',
            name,
            data: cleanJpeg(raw),
            alpha: unzlibSync(rest),
          });
        else pictures.push({ kind: 'file', name, mime, data: cleanJpeg(raw) });
      } else if (code === TAG.lossless || code === TAG.lossless2) {
        const name = nameOf(r.u16(), '圖');
        const p = losslessPixels(body.subarray(2), code === TAG.lossless2);
        if (p) pictures.push({ kind: 'pixels', name, ...p });
      } else if (code === TAG.sound) {
        const name = nameOf(r.u16(), '聲音');
        const f = soundFormat(r.u8());
        const samples = r.u32();
        const seconds = samples / f.rate;
        const data = r.bytes(r.left);
        if (f.codec === 2) sounds.push({ kind: 'mp3', name, data: data.subarray(2), seconds });
        else if (f.codec === 0 || f.codec === 3)
          sounds.push({
            kind: 'pcm',
            name,
            pcm: toPcm(f.rate, decodePcm(data, f.wide, f.stereo)),
            seconds,
          });
        else if (f.codec === 1)
          sounds.push({
            kind: 'pcm',
            name,
            pcm: toPcm(f.rate, decodeAdpcm(data, f.stereo, Math.min(samples, data.length * 4))),
            seconds,
          });
        else lockedSounds++;
      } else if (code === TAG.sprite) addStream(readTags(body, 4), `片段${r.u16()}的聲音`);
    } catch {
      /* 壞掉的那一個略過，其他照樣取出 */
    }
  addStream(swf.tags, '配樂');
  return { pictures, sounds, lockedSounds };
}
