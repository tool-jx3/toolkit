/**
 * PNG 直接放進 PDF（不解碼）：8 位元、不交錯的 RGB 或灰階 PNG，IDAT 的內容就是 PDF 的 FlateDecode 加上 PNG 預測
 * （/Predictor 15）的格式，整段搬過去就好。pdf-lib 的 embedPng 會先把整張圖解開再壓回去，
 * 一張 2048 px 的卡要半秒以上；有透明的 PNG 由呼叫的人先鋪在白底上（印在白紙上看起來一樣）。
 */

export interface PngPassthrough {
  width: number;
  height: number;
  /** 1＝灰階、3＝RGB */
  colors: 1 | 3;
  /** 接起來的 IDAT（zlib） */
  data: Uint8Array;
}

const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** 能直接搬的 PNG 的資料；不能（有透明、調色盤、16 位元、交錯、壞掉）時 null */
export function pngPassthrough(bytes: Uint8Array): PngPassthrough | null {
  if (bytes.length < 33 || SIG.some((b, i) => bytes[i] !== b)) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 8;
  let width = 0;
  let height = 0;
  let colors: 1 | 3 | null = null;
  const parts: Uint8Array[] = [];
  let total = 0;
  while (at + 8 <= bytes.length) {
    const len = dv.getUint32(at);
    const type = String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
    const start = at + 8;
    if (start + len > bytes.length) return null;
    if (type === 'IHDR') {
      width = dv.getUint32(start);
      height = dv.getUint32(start + 4);
      const depth = bytes[start + 8];
      const colorType = bytes[start + 9];
      const interlace = bytes[start + 12];
      if (depth !== 8 || interlace !== 0) return null;
      if (colorType === 2) colors = 3;
      else if (colorType === 0) colors = 1;
      else return null;
    } else if (type === 'tRNS') {
      /* 指定一個透明色：要另外做遮罩 */
      return null;
    } else if (type === 'IDAT') {
      parts.push(bytes.subarray(start, start + len));
      total += len;
    } else if (type === 'IEND') break;
    at = start + len + 4;
  }
  if (!colors || !width || !height || !parts.length) return null;
  const data = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    data.set(p, o);
    o += p.length;
  }
  return { width, height, colors, data };
}

/**
 * JPEG 的 EXIF 方向（1＝正常；沒有時 1）。不是 1 的 JPEG 要轉正之後重新存（PDF 不看 EXIF）。
 */
export function jpegOrientation(bytes: Uint8Array): number {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  let at = 2;
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    const len = (bytes[at + 2] << 8) | bytes[at + 3];
    if (marker === 0xda || len < 2) break;
    /* APP1「Exif\0\0」 */
    if (
      marker === 0xe1 &&
      bytes[at + 4] === 0x45 &&
      bytes[at + 5] === 0x78 &&
      bytes[at + 6] === 0x69 &&
      bytes[at + 7] === 0x66
    ) {
      const tiff = at + 10;
      if (tiff + 8 > bytes.length) return 1;
      const le = bytes[tiff] === 0x49;
      const u16 = (o: number) =>
        le ? bytes[o] | (bytes[o + 1] << 8) : (bytes[o] << 8) | bytes[o + 1];
      const u32 = (o: number) => (le ? u16(o) + u16(o + 2) * 65536 : u16(o) * 65536 + u16(o + 2));
      const ifd = tiff + u32(tiff + 4);
      if (ifd + 2 > bytes.length) return 1;
      const n = u16(ifd);
      for (let i = 0; i < n; i++) {
        const e = ifd + 2 + i * 12;
        if (e + 12 > bytes.length) break;
        if (u16(e) === 0x0112) return u16(e + 8) || 1;
      }
      return 1;
    }
    at += 2 + len;
  }
  return 1;
}
