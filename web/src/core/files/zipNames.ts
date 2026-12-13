/**
 * ZIP 的檔名（只讀中央目錄，不解壓縮）：沒有 UTF-8 旗標（一般用途旗標的第 11 位元）的檔名照本身的位元組重新解讀——
 * 先當 UTF-8（不合法就不算），不是時當 Shift_JIS（日本的 Windows 內建壓縮、BOOTH 配布的 ZIP 常見）。
 *
 * fflate（`unzipFiles`）把沒有旗標的檔名逐位元組當 Latin-1，日文檔名會變成亂碼；這裡的 `raw` 就是那個字串，
 * 可以拿來對照 `unzipFiles` 的 `name`。有旗標、或全部是 ASCII 的檔名 `name`＝`raw`。
 *
 * ```ts
 * const names = readZipNames(bytes);            // 依中央目錄的順序
 * const real = new Map(names.map((n) => [n.raw, n.name]));
 * for (const e of unzipFiles(bytes)) show(real.get(e.name) ?? e.name);
 * ```
 */

export interface ZipNameInfo {
  /** fflate 讀到的名字（`unzipFiles` 的 name）：有 UTF-8 旗標時照 UTF-8，沒有時每個位元組當一個 Latin-1 字 */
  raw: string;
  /** 重新解讀後的名字 */
  name: string;
  /** 有沒有 UTF-8 旗標 */
  utf8: boolean;
  /** 解開後的大小（位元組） */
  size: number;
  /** 以「/」結尾（資料夾項目） */
  directory: boolean;
}

const SIG_END = 0x06054b50;
const SIG_END64 = 0x06064b50;
const SIG_LOCATOR64 = 0x07064b50;
const SIG_CENTRAL = 0x02014b50;

let strictUtf8: TextDecoder | null = null;
let looseUtf8: TextDecoder | null = null;
let sjis: TextDecoder | null | undefined;

/** 每個位元組當一個字（fflate 對沒有旗標的檔名的讀法） */
const asLatin1 = (b: Uint8Array): string => Array.from(b, (c) => String.fromCharCode(c)).join('');

/**
 * 一個檔名的位元組 → 字串。utf8（有旗標）時照 UTF-8；沒有旗標時：全部 ASCII 照原樣，
 * 合法的 UTF-8 照 UTF-8，其餘當 Shift_JIS（環境沒有 Shift_JIS 解碼器時退回 Latin-1）。
 */
export function decodeZipFileName(bytes: Uint8Array, utf8: boolean): string {
  if (utf8) {
    looseUtf8 ??= new TextDecoder();
    return looseUtf8.decode(bytes);
  }
  if (!bytes.some((b) => b >= 0x80)) return asLatin1(bytes);
  try {
    strictUtf8 ??= new TextDecoder('utf-8', { fatal: true });
    return strictUtf8.decode(bytes);
  } catch {
    /* 不是 UTF-8：往下當 Shift_JIS */
  }
  if (sjis === undefined) {
    try {
      sjis = new TextDecoder('shift_jis');
    } catch {
      sjis = null;
    }
  }
  return sjis?.decode(bytes) ?? asLatin1(bytes);
}

/* 小端的整數（ZIP 的欄位都是小端） */
const le16 = (b: Uint8Array, i: number): number => b[i] | (b[i + 1] << 8);
const le32 = (b: Uint8Array, i: number): number =>
  (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
/** 64 位元（ZIP64 的欄位；在 2⁵³ 以內） */
const le64 = (b: Uint8Array, i: number): number => le32(b, i) + le32(b, i + 4) * 2 ** 32;

/** 中央目錄一筆的固定長度與各欄位的位置（APPNOTE 4.3.12） */
const CD = { fixed: 46, flags: 8, size: 24, nameLen: 28, extraLen: 30, noteLen: 32 } as const;

/** 結尾（End of central directory）的位置：從檔尾往前找簽名（後面最多 65535 位元組的註解） */
function endRecordAt(b: Uint8Array): number {
  const stop = Math.max(0, b.length - 22 - 0xffff);
  for (let at = b.length - 22; at >= stop; at--) if (le32(b, at) === SIG_END) return at;
  throw new Error('不是 ZIP 檔，或檔案不完整');
}

/** 中央目錄的筆數與開頭位置（需要時看 ZIP64 的結尾） */
function directoryOf(b: Uint8Array): { entries: number; start: number } {
  const end = endRecordAt(b);
  const dir = { entries: le16(b, end + 10), start: le32(b, end + 16) };
  const big = dir.entries === 0xffff || dir.start === 0xffffffff;
  if (big && end >= 20 && le32(b, end - 20) === SIG_LOCATOR64) {
    const z = le64(b, end - 12);
    if (z + 56 <= b.length && le32(b, z) === SIG_END64) {
      dir.entries = le64(b, z + 32);
      dir.start = le64(b, z + 48);
    }
  }
  return dir;
}

/** ZIP64 額外欄位（id 1）裡解開後的大小；沒有時 fallback */
function zip64Size(extra: Uint8Array, fallback: number): number {
  for (let p = 0; p + 4 <= extra.length; p += 4 + le16(extra, p + 2)) {
    if (le16(extra, p) === 1 && le16(extra, p + 2) >= 8) return le64(extra, p + 4);
  }
  return fallback;
}

/**
 * 中央目錄裡每個項目的名字與大小（依目錄的順序；含資料夾項目）。不是 ZIP 或目錄壞掉時丟錯。
 * ZIP64（4 GB 以上、或 65535 個以上的項目）也讀得懂。
 */
export function readZipNames(bytes: Uint8Array): ZipNameInfo[] {
  const { entries, start } = directoryOf(bytes);
  const list: ZipNameInfo[] = [];
  let p = start;
  for (let n = 0; n < entries; n++) {
    if (p + CD.fixed > bytes.length || le32(bytes, p) !== SIG_CENTRAL) {
      throw new Error('ZIP 的目錄已經損壞');
    }
    const nameEnd = p + CD.fixed + le16(bytes, p + CD.nameLen);
    const extraEnd = nameEnd + le16(bytes, p + CD.extraLen);
    const raw = bytes.subarray(p + CD.fixed, nameEnd);
    const flagged = (le16(bytes, p + CD.flags) & 0x0800) !== 0;
    const stated = le32(bytes, p + CD.size);
    const name = decodeZipFileName(raw, flagged);
    list.push({
      raw: flagged ? name : asLatin1(raw),
      name,
      utf8: flagged,
      size: stated === 0xffffffff ? zip64Size(bytes.subarray(nameEnd, extraEnd), stated) : stated,
      directory: name.endsWith('/'),
    });
    p = extraEnd + le16(bytes, p + CD.noteLen);
  }
  return list;
}

/**
 * `unzipFiles` 的名字 → 重新解讀後的名字（只放兩者不同的）。ZIP 壞掉時回傳空的對照（照舊用 fflate 的名字）。
 */
export function zipNameFixes(bytes: Uint8Array): Map<string, string> {
  const map = new Map<string, string>();
  try {
    for (const n of readZipNames(bytes)) if (n.raw !== n.name) map.set(n.raw, n.name);
  } catch {
    /* 讀不懂目錄：不改名 */
  }
  return map;
}
