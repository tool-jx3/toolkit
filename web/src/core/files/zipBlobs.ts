/**
 * 不壓縮的 ZIP，打包成 Blob：各檔的內容不複製（結果的 Blob 直接接上各檔的 Blob），CRC-32 一段一段讀來算。
 * 打包好幾百 MB 的檔案（pdf-compress 的結果）時，記憶體只多讀進來的一段與檔頭；
 * `zipFiles` 要先把每個檔讀成位元組、再組出整份 ZIP，最多是內容的兩三倍。
 *
 * 輸出和 `zipFiles(entries, { level: 0, mtime })`（fflate 的 zipSync）逐位元組相同：本地檔頭就記 CRC 與大小（不用資料描述）、
 * 沒有額外欄位、檔名以 UTF-8 存（不是純 ASCII 時設 bit 11）、版本 2.0、屬性 0。
 * 有給 `level`（1～9）的項目以 DEFLATE 壓縮（2026-12-12），和 `zipFiles` 給同一個等級的那一項逐位元組相同。
 * 只有一個地方不同：zipSync 的檔名是物件的鍵，純數字的檔名（例如「12」）會排到最前面；這裡照給的順序。
 *
 * 4 GB 以上（32 位元的欄位放不下：某個檔的大小、檔頭的位置、目錄的位置）才用 ZIP64，只有放不下的項目與結尾加 ZIP64 的欄位
 * （寫法同 Go 的 archive/zip）；zipFiles 做不出這麼大的檔，所以 4 GB 以下的輸出不受影響。
 */
import { deflateSync, strToU8 } from 'fflate';

export interface ZipBlobEntry {
  /** ZIP 內的路徑（規則同 `zipFiles`：開頭的「/」拿掉，不可為空、不可重複） */
  name: string;
  data: Blob;
  /**
   * 壓縮等級（選填，2026-12-12 psd-studio 的壓小加的）：不給或 0＝不壓縮（照舊，內容不複製）；1～9＝這個檔讀進記憶體、
   * 以 DEFLATE 壓縮後放進 ZIP（壓縮器與 `zipFiles` 相同，同樣的內容與等級得到同樣的位元組；壓了比較大也照樣用）。
   * 給小的文字檔用（例如房間資料的 JSON），圖片、影片等本身已壓過的照舊不壓縮。
   */
  level?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
}

export interface ZipBlobsOptions {
  /** 檔案時間（預設現在）。固定這個值可以讓輸出逐位元組相同。 */
  mtime?: Date;
  /** 從多大開始用 ZIP64（預設 0xFFFFFFFF＝32 位元放不下時）。只給測試用：調小就能用小檔案檢查 ZIP64 的寫法。 */
  zip64From?: number;
}

/** 不能用 `Blob.stream()` 時，算 CRC 一次讀多少（自訂） */
export const ZIP_READ_CHUNK_BYTES = 4 * 1024 * 1024;

const MAX32 = 0xffffffff;
const MAX16 = 0xffff;
const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_END = 0x06054b50;
const SIG_END64 = 0x06064b50;
const SIG_LOCATOR64 = 0x07064b50;
/** 需要的版本：2.0（一般）、4.5（ZIP64） */
const VERSION = 20;
const VERSION64 = 45;

/** MS-DOS 的日期與時間（當地時間；秒以 2 秒為單位） */
function dosDateTime(d: Date): number {
  const year = d.getFullYear() - 1980;
  if (year < 0 || year > 119) throw new Error('ZIP 的檔案時間要在 1980～2099 年之間');
  return (
    ((year << 25) |
      ((d.getMonth() + 1) << 21) |
      (d.getDate() << 16) |
      (d.getHours() << 11) |
      (d.getMinutes() << 5) |
      (d.getSeconds() >> 1)) >>>
    0
  );
}

function setU64(view: DataView, at: number, value: number): void {
  view.setUint32(at, value % 0x100000000, true);
  view.setUint32(at + 4, Math.floor(value / 0x100000000), true);
}

/**
 * CRC-32 的查表（一次查 8 個位元組的寫法：第 k 張表＝前一張再往後推一個位元組）。
 * 幾 GB 的檔案要算好幾秒，這個寫法在 Chromium 約是一次一個位元組的兩倍快。第一次用到時才建。
 */
let crcTables: Int32Array | null = null;
function crcTablesOnce(): Int32Array {
  if (crcTables) return crcTables;
  const t = new Int32Array(256 * 8);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  for (let n = 0; n < 256; n++) {
    let c = t[n];
    for (let k = 1; k < 8; k++) {
      c = t[c & 0xff] ^ (c >>> 8);
      t[k * 256 + n] = c;
    }
  }
  crcTables = t;
  return t;
}

/** 接著前面的 CRC（`crc`，一開始是 0）再算一段 */
function crcUpdate(crc: number, b: Uint8Array): number {
  const t = crcTablesOnce();
  let c = ~crc;
  let i = 0;
  const end = b.length - 8;
  for (; i <= end; i += 8) {
    const x = c ^ (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24));
    c =
      t[1792 + (x & 0xff)] ^
      t[1536 + ((x >>> 8) & 0xff)] ^
      t[1280 + ((x >>> 16) & 0xff)] ^
      t[1024 + (x >>> 24)] ^
      t[768 + b[i + 4]] ^
      t[512 + b[i + 5]] ^
      t[256 + b[i + 6]] ^
      t[b[i + 7]];
  }
  for (; i < b.length; i++) c = t[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

/**
 * 一個 Blob 的 CRC-32：用 `stream()` 一段一段讀（讀完一段就丟；Chromium 裡比 slice 一段一段讀快好幾倍），
 * 沒有 `stream()` 的環境改成 slice。
 */
async function blobCrc(blob: Blob): Promise<number> {
  let crc = 0;
  if (typeof blob.stream === 'function') {
    const reader = blob.stream().getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return crc;
      crc = crcUpdate(crc, value);
    }
  }
  for (let at = 0; at < blob.size; at += ZIP_READ_CHUNK_BYTES) {
    crc = crcUpdate(
      crc,
      new Uint8Array(await blob.slice(at, at + ZIP_READ_CHUNK_BYTES).arrayBuffer()),
    );
  }
  return crc;
}

interface Packed {
  name: Uint8Array;
  utf8: boolean;
  crc: number;
  /** 解開後的大小 */
  size: number;
  /** 放在 ZIP 裡的大小（不壓縮時＝size） */
  csize: number;
  /** 0＝不壓縮、8＝DEFLATE */
  method: 0 | 8;
  offset: number;
}

/** ZIP64 的額外欄位（id 1） */
function zip64Extra(values: readonly number[]): Uint8Array<ArrayBuffer> {
  if (!values.length) return new Uint8Array(0);
  const out = new Uint8Array(4 + values.length * 8);
  const view = new DataView(out.buffer);
  view.setUint16(0, 1, true);
  view.setUint16(2, values.length * 8, true);
  for (const [i, v] of values.entries()) setU64(view, 4 + i * 8, v);
  return out;
}

/**
 * 本地檔頭（central＝false）或目錄的一筆（central＝true）。
 * 要 ZIP64 時，本地檔頭的兩個大小、目錄的兩個大小與位置都寫 0xFFFFFFFF，真正的值放在 ZIP64 的欄位
 * （目錄的一筆和 Go 的 archive/zip 一樣三個都放；只放放不下的也合規格，但有些讀的程式〔例如 fflate〕只認得三個都放的）。
 */
function entryHeader(e: Packed, time: number, central: boolean, from: number) {
  /* 本地檔頭沒有位置的欄位：只是位置放不下時，本地檔頭照一般的寫法（同 Go、Python 的 zipfile） */
  const zip64 = Math.max(e.size, e.csize) >= from || (central && e.offset >= from);
  const extra = zip64Extra(!zip64 ? [] : central ? [e.size, e.csize, e.offset] : [e.size, e.csize]);
  const fixed = central ? 46 : 30;
  const out = new Uint8Array(fixed + e.name.length + extra.length);
  const view = new DataView(out.buffer);
  const version = zip64 ? VERSION64 : VERSION;
  let at = 0;
  view.setUint32(at, central ? SIG_CENTRAL : SIG_LOCAL, true);
  at += 4;
  if (central) {
    view.setUint16(at, version, true); // 建立的版本（高位元組 0＝MS-DOS）
    at += 2;
  }
  view.setUint16(at, version, true);
  view.setUint16(at + 2, e.utf8 ? 0x0800 : 0, true);
  view.setUint16(at + 4, e.method, true); // 0＝不壓縮、8＝DEFLATE
  view.setUint32(at + 6, time, true);
  view.setUint32(at + 10, e.crc, true);
  view.setUint32(at + 14, zip64 ? MAX32 : e.csize, true);
  view.setUint32(at + 18, zip64 ? MAX32 : e.size, true);
  view.setUint16(at + 22, e.name.length, true);
  view.setUint16(at + 24, extra.length, true);
  at += 26;
  if (central) {
    /* 註解長度、磁碟、內部屬性、外部屬性都是 0 */
    view.setUint32(at + 10, zip64 ? MAX32 : e.offset, true);
    at += 14;
  }
  out.set(e.name, at);
  out.set(extra, at + e.name.length);
  return out;
}

/** 結尾：（需要時）ZIP64 的結尾與定位，加上一般的結尾（要 ZIP64 時數量、大小、位置都寫成放不下的記號） */
function endRecords(count: number, dirSize: number, dirOffset: number, from: number) {
  const zip64 = count >= MAX16 || dirSize >= from || dirOffset >= from;
  const out = new Uint8Array((zip64 ? 56 + 20 : 0) + 22);
  const view = new DataView(out.buffer);
  let at = 0;
  if (zip64) {
    view.setUint32(0, SIG_END64, true);
    setU64(view, 4, 44); // 這一段後面的長度
    view.setUint16(12, VERSION64, true);
    view.setUint16(14, VERSION64, true);
    setU64(view, 24, count);
    setU64(view, 32, count);
    setU64(view, 40, dirSize);
    setU64(view, 48, dirOffset);
    view.setUint32(56, SIG_LOCATOR64, true);
    setU64(view, 64, dirOffset + dirSize); // ZIP64 結尾的位置
    view.setUint32(72, 1, true); // 磁碟總數
    at = 76;
  }
  view.setUint32(at, SIG_END, true);
  view.setUint16(at + 8, zip64 ? MAX16 : count, true);
  view.setUint16(at + 10, zip64 ? MAX16 : count, true);
  view.setUint32(at + 12, zip64 ? MAX32 : dirSize, true);
  view.setUint32(at + 16, zip64 ? MAX32 : dirOffset, true);
  return out;
}

/**
 * 打包成不壓縮的 ZIP（檔名以 UTF-8 存放）。內容不複製：回傳的 Blob 引用各檔的 Blob，
 * 下載時瀏覽器直接從那些 Blob 讀（所以下載完成之前，各檔的 Blob 要一直讀得到）。
 */
export async function zipBlobs(
  entries: readonly ZipBlobEntry[],
  { mtime = new Date(), zip64From = MAX32 }: ZipBlobsOptions = {},
): Promise<Blob> {
  const time = dosDateTime(mtime);
  const seen = new Set<string>();
  const named = entries.map((e) => {
    const name = e.name.replace(/^\/+/, '');
    if (!name) throw new Error('ZIP 內的檔名不可為空');
    if (seen.has(name)) throw new Error(`ZIP 內有重複的檔名：${name}`);
    seen.add(name);
    const bytes = strToU8(name);
    if (bytes.length > MAX16) throw new Error(`ZIP 內的檔名太長：${name}`);
    return { bytes, utf8: bytes.length !== name.length, data: e.data, level: e.level ?? 0 };
  });
  const parts: BlobPart[] = [];
  const packed: Packed[] = [];
  let offset = 0;
  for (const n of named) {
    let body: Blob | Uint8Array<ArrayBuffer> = n.data;
    let e: Packed;
    if (n.level > 0) {
      const raw = new Uint8Array(await n.data.arrayBuffer());
      const deflated = deflateSync(raw, { level: n.level }) as Uint8Array<ArrayBuffer>;
      body = deflated;
      e = {
        name: n.bytes,
        utf8: n.utf8,
        crc: crcUpdate(0, raw),
        size: raw.length,
        csize: deflated.length,
        method: 8,
        offset,
      };
    } else {
      e = {
        name: n.bytes,
        utf8: n.utf8,
        crc: await blobCrc(n.data),
        size: n.data.size,
        csize: n.data.size,
        method: 0,
        offset,
      };
    }
    const local = entryHeader(e, time, false, zip64From);
    parts.push(local, body);
    packed.push(e);
    offset += local.length + e.csize;
  }
  let dirSize = 0;
  for (const e of packed) {
    const header = entryHeader(e, time, true, zip64From);
    parts.push(header);
    dirSize += header.length;
  }
  parts.push(endRecords(packed.length, dirSize, offset, zip64From));
  return new Blob(parts, { type: 'application/zip' });
}
