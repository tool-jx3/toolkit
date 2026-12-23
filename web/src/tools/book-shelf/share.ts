/**
 * 分享書單：內容壓縮後放在網址 # 後面（`#b=`），不經過伺服器。
 * 只放書名、系列與集數、系統、類型、紙本或電子、是不是想買的；不放價格、備註、借給誰、買的地方。
 */
import { encodeShareHash, readShareHash } from '@/core/share';
import { asArray, asText } from '@/core/storage';
import { type Book, FORMS, KINDS, LIMITS, MAX_VOLUME, newBook, newCopy } from './model';

const KEY = 'b';
const VERSION = 1;
export const SHARE_MAX = 8000;
const MAX_BYTES = 256 * 1024;
const MAX_SHARED = 1000;

export interface SharedList {
  title: string;
  books: Book[];
}
export function encodeList(title: string, books: readonly Book[]): string {
  const rows = books.map((b) => {
    const forms = FORMS.reduce(
      (a, f, i) => a | (b.copies.some((c) => c.form === f) ? 1 << i : 0),
      0,
    );
    const row: (string | number)[] = [
      b.title.trim(),
      KINDS.indexOf(b.kind),
      forms | (b.wish ? 4 : 0),
      b.system.trim(),
      b.series.trim(),
      b.volume ?? -1,
    ];
    /* 後面空的不寫，連結短一點 */
    while (row.length > 3 && (row.at(-1) === '' || row.at(-1) === -1)) row.pop();
    return row;
  });
  return encodeShareHash({ t: title.trim(), b: rows }, { version: VERSION, key: KEY });
}
export type ShareRead = 'none' | 'broken' | SharedList;
export function readList(hash: string): ShareRead {
  if (!new URLSearchParams(hash.replace(/^#/, '')).has(KEY)) return 'none';
  const raw = readShareHash(hash, {
    version: VERSION,
    key: KEY,
    maxLength: SHARE_MAX,
    maxBytes: MAX_BYTES,
  }) as { t?: unknown; b?: unknown } | null;
  if (!raw || !Array.isArray(raw.b)) return 'broken';
  const books = asArray(raw.b)
    .slice(0, MAX_SHARED)
    .flatMap((x, i): Book[] => {
      if (!Array.isArray(x)) return [];
      const bits = typeof x[2] === 'number' ? x[2] : 0;
      const vol = x[5];
      const book = newBook({
        id: `s${i}`,
        title: asText(x[0], '', LIMITS.title),
        kind: KINDS[x[1] as number] ?? 'other',
        wish: !!(bits & 4),
        copies: FORMS.filter((_, k) => bits & (1 << k)).map((f) => newCopy('', f)),
        system: asText(x[3], '', LIMITS.system),
        series: asText(x[4], '', LIMITS.series),
        volume: Number.isInteger(vol) && vol >= 0 && vol <= MAX_VOLUME ? vol : null,
      });
      return book.title || book.series ? [book] : [];
    });
  if (!books.length) return 'broken';
  return { title: asText(raw.t, '', 60), books };
}
