/**
 * 讀 SWF 的檔頭與標籤（純函式）。播放交給 Ruffle；這裡只用來分辨檔案、顯示資訊、找出裡面的圖和聲音。
 * 格式照 Adobe 公開的 SWF File Format Specification 第 19 版。
 */
import { unzlibSync } from 'fflate';
import { ByteReader } from './bytes';

export type SwfPacking = 'none' | 'zlib' | 'lzma';

const SIGNATURES: Record<string, SwfPacking> = { FWS: 'none', CWS: 'zlib', ZWS: 'lzma' };

const signatureAt = (data: Uint8Array, at: number): SwfPacking | null =>
  SIGNATURES[String.fromCharCode(...data.subarray(at, at + 3))] ?? null;

export const isSwf = (data: Uint8Array): boolean => data.length > 8 && !!signatureAt(data, 0);

/** 播放程式（.exe）結尾的記號：0xFA123456，後面 4 個位元組是 SWF 的長度 */
const PROJECTOR_MARK = 0xfa123456;

/**
 * 檔案裡的 SWF：本來就是 SWF 時原樣回傳；包成播放程式（.exe）的，把接在最後面的 SWF 切出來。
 * 只讀資料，不會執行那個程式。都不是時回傳 null。
 */
export function unwrapSwf(data: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> | null {
  if (isSwf(data)) return data;
  if (data.length < 16 || data[0] !== 0x4d || data[1] !== 0x5a) return null;
  const tail = new ByteReader(data, data.length - 8);
  if (tail.u32() !== PROJECTOR_MARK) return null;
  const size = tail.u32();
  const from = data.length - 8 - size;
  if (size <= 8 || from < 0) return null;
  const swf = data.slice(from, from + size);
  return isSwf(swf) ? swf : null;
}

export interface SwfHeader {
  packing: SwfPacking;
  version: number;
  /** 解開之後的位元組數（檔頭寫的） */
  size: number;
}

export interface SwfTag {
  code: number;
  body: Uint8Array;
}

export interface SwfInfo extends SwfHeader {
  /** 舞台大小（px） */
  width: number;
  height: number;
  fps: number;
  frames: number;
  tags: SwfTag[];
}

export function readSwfHeader(data: Uint8Array): SwfHeader | null {
  const packing = signatureAt(data, 0);
  if (!packing || data.length < 9) return null;
  return { packing, version: data[3] as number, size: new ByteReader(data, 4).u32() };
}

/** 標籤一個一個讀；最後一個不完整時讀到哪算到哪 */
export function readTags(data: Uint8Array, from = 0): SwfTag[] {
  const r = new ByteReader(data, from);
  const tags: SwfTag[] = [];
  while (r.left >= 2) {
    const head = r.u16();
    const code = head >> 6;
    let size = head & 63;
    if (size === 63) {
      if (r.left < 4) break;
      size = r.u32();
    }
    if (!code) break;
    tags.push({ code, body: r.bytes(size) });
  }
  return tags;
}

/** 讀整個檔案；LZMA 壓縮的（少見，2011 年以後的檔案）這裡解不開，回傳 null */
export function readSwf(data: Uint8Array): SwfInfo | null {
  const head = readSwfHeader(data);
  if (!head || head.packing === 'lzma') return null;
  try {
    const body = head.packing === 'zlib' ? unzlibSync(data.subarray(8)) : data.subarray(8);
    const r = new ByteReader(body);
    const n = r.bits(5);
    const [x0, x1, y0, y1] = [r.sbits(n), r.sbits(n), r.sbits(n), r.sbits(n)];
    r.align();
    const fps = r.u16() / 256;
    const frames = r.u16();
    return {
      ...head,
      width: (x1 - x0) / 20,
      height: (y1 - y0) / 20,
      fps,
      frames,
      tags: readTags(body, r.pos),
    };
  } catch {
    return null;
  }
}
