/**
 * 只讀 ZIP 的目錄，要用到哪個檔案才解開哪個（幾百 MB、幾 GB 的包也不會整包讀進記憶體）。
 * 支援不壓縮與 deflate、ZIP64；有密碼的檔案不列。Worker 裡也能用。
 */
import { inflateSync } from 'fflate';
import { decodeZipFileName } from './zipNames';

export interface ZipIndexItem {
  /** ZIP 裡的路徑（照原本的大小寫） */
  path: string;
  /** 解開後的大小（位元組） */
  size: number;
  read(): Promise<Uint8Array<ArrayBuffer>>;
}
const END = 0x06054b50;
const END64 = 0x06064b50;
const LOCATOR64 = 0x07064b50;
const ENTRY = 0x02014b50;
const LOCAL = 0x04034b50;
const FULL = 0xffffffff;

const view = async (blob: Blob, from: number, to: number): Promise<DataView> =>
  new DataView(await blob.slice(Math.max(0, from), to).arrayBuffer());
const big = (d: DataView, at: number): number => Number(d.getBigUint64(at, true));

async function directory(blob: Blob): Promise<{ at: number; size: number } | null> {
  const from = Math.max(0, blob.size - 65557);
  const tail = await view(blob, from, blob.size);
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) !== END) continue;
    const size = tail.getUint32(i + 12, true);
    const at = tail.getUint32(i + 16, true);
    if (at !== FULL && size !== FULL) return { at, size };
    if (i < 20 || tail.getUint32(i - 20, true) !== LOCATOR64) return null;
    const record = big(tail, i - 20 + 8);
    const d = await view(blob, record, record + 56);
    if (d.byteLength < 56 || d.getUint32(0, true) !== END64) return null;
    return { size: big(d, 40), at: big(d, 48) };
  }
  return null;
}

/** 讀出 ZIP 的目錄；不是 ZIP（或目錄壞了）時丟出 Error */
export async function indexZip(blob: Blob): Promise<ZipIndexItem[]> {
  const where = await directory(blob);
  if (!where) throw new Error('這個檔案不是 ZIP，或是沒有下載完整。');
  const d = await view(blob, where.at, where.at + where.size);
  const out: ZipIndexItem[] = [];
  let i = 0;
  while (i + 46 <= d.byteLength && d.getUint32(i, true) === ENTRY) {
    const flags = d.getUint16(i + 8, true);
    const method = d.getUint16(i + 10, true);
    let packed = d.getUint32(i + 20, true);
    let size = d.getUint32(i + 24, true);
    const nameLength = d.getUint16(i + 28, true);
    const extraLength = d.getUint16(i + 30, true);
    const commentLength = d.getUint16(i + 32, true);
    let at = d.getUint32(i + 42, true);
    const path = decodeZipFileName(
      new Uint8Array(d.buffer, d.byteOffset + i + 46, nameLength),
      !!(flags & 0x800),
    );
    /* 超過 4 GB 時真正的數字放在附加欄，只列放不下的那幾個 */
    for (let e = i + 46 + nameLength, end = e + extraLength; e + 4 <= end; ) {
      const id = d.getUint16(e, true);
      const length = d.getUint16(e + 2, true);
      if (id === 1) {
        let p = e + 4;
        const next = (v: number) => {
          if (v !== FULL || p + 8 > e + 4 + length) return v;
          p += 8;
          return big(d, p - 8);
        };
        size = next(size);
        packed = next(packed);
        at = next(at);
      }
      e += 4 + length;
    }
    i += 46 + nameLength + extraLength + commentLength;
    if (path.endsWith('/') || flags & 1 || (method !== 0 && method !== 8)) continue;
    out.push({
      path,
      size,
      async read() {
        const head = await view(blob, at, at + 30);
        if (head.byteLength < 30 || head.getUint32(0, true) !== LOCAL)
          throw new Error(`ZIP 裡的 ${path} 壞了，請重新下載。`);
        const from = at + 30 + head.getUint16(26, true) + head.getUint16(28, true);
        const bytes = new Uint8Array(await blob.slice(from, from + packed).arrayBuffer());
        return method === 0
          ? bytes
          : (inflateSync(bytes, { out: new Uint8Array(size) }) as Uint8Array<ArrayBuffer>);
      },
    });
  }
  return out;
}
