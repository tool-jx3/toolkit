/** 試算表：匯出 CSV，讀回 CSV／貼上的表格／一行一本的書名 */
import { parseDelimited, toCsv, unguardFormula } from '@/core/csv';
import {
  type Book,
  bookFromTitle,
  bookIndex,
  type Copy,
  FORM_LABEL,
  type Form,
  KIND_LABEL,
  KINDS,
  LIMITS,
  MAX_COPIES,
  MAX_VOLUME,
  newBook,
  newCopy,
  PRIORITIES,
  PRIORITY_LABEL,
  readIsbn,
  STATUS_LABEL,
  STATUSES,
  splitVolume,
} from './model';

const COLUMNS = [
  ['title', '書名', ['書名', '標題', '品名', '名稱', 'title', 'name']],
  ['author', '作者', ['作者', 'author', 'authors']],
  ['publisher', '出版社', ['出版社', '出版', 'publisher']],
  ['system', '系統', ['系統', '規則', '遊戲系統', 'system']],
  ['kind', '類型', ['類型', '分類', '種類', 'type', 'kind', 'category']],
  ['series', '系列', ['系列', 'series']],
  ['volume', '集數', ['集數', '集', '卷', '冊', 'volume', 'vol']],
  ['isbn', 'ISBN', ['isbn', 'isbn13', 'isbn10']],
  ['copies', '在哪裡', ['在哪裡', '平台', '書店', '通路', '購買平台', 'store', 'platform']],
  ['status', '讀了沒', ['讀了沒', '狀態', '閱讀狀態', 'status']],
  ['wish', '想買', ['想買', '待購', 'wish', 'wishlist']],
  ['priority', '多想要', ['多想要', '優先度', '優先', 'priority']],
  ['price', '價格', ['價格', '預期價格', '定價', 'price']],
  ['lentTo', '借給誰', ['借給誰', '借給', '借出']],
  ['lentOn', '借出日期', ['借出日期', '借出日']],
  ['note', '備註', ['備註', '筆記', 'note', 'notes']],
] as const;
type Column = (typeof COLUMNS)[number][0];

const copiesCell = (list: readonly Copy[]): string =>
  list.map((c) => `${c.place.trim()}（${FORM_LABEL[c.form]}）`).join('；');
export function booksCsv(books: readonly Book[]): string {
  const rows = books.map((b) => [
    b.title,
    b.author,
    b.publisher,
    b.system,
    KIND_LABEL[b.kind],
    b.series,
    b.volume ?? '',
    b.isbn,
    copiesCell(b.copies),
    STATUS_LABEL[b.status],
    b.wish ? '是' : '',
    b.wish ? PRIORITY_LABEL[b.priority] : '',
    b.price || '',
    b.lentTo,
    b.lentOn,
    b.note,
  ]);
  return toCsv([COLUMNS.map((c) => c[1]), ...rows], { bom: true, guard: true });
}

const clean = (s: string) => s.normalize('NFKC').trim().toLowerCase().replace(/[\s_]/g, '');
const pick = <K extends string | number>(
  keys: readonly K[],
  label: Record<K, string>,
  text: string,
): K | undefined => keys.find((k) => clean(label[k]) === clean(text) || String(k) === clean(text));
const isDigital = (s: string) => /電子|數位|pdf|epub|ebook|digital/i.test(s);
function readCopies(text: string): Copy[] {
  return text
    .split(/[；;\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_COPIES)
    .map((s) => {
      const m = /^(.*?)\s*[（(](紙本|電子)[）)]$/.exec(s);
      const form: Form = (m ? m[2] === '電子' : isDigital(s)) ? 'digital' : 'paper';
      return newCopy((m ? m[1]! : s).slice(0, LIMITS.place), form);
    });
}
const yes = (s: string) => /^(是|y|yes|true|1|v|✓|✔|○|想買|待購)$/i.test(s.trim());

export interface ReadResult {
  books: Book[];
  /** 有欄名的表格，或一行一本的清單 */
  table: boolean;
  /** 沒有書名、系列與 ISBN 而略過的行數 */
  skipped: number;
}
/** 有「書名」或「ISBN」欄名的是表格，其他當成一行一本 */
export function readBooks(text: string, wish = false): ReadResult {
  const src = text.replace(/^\uFEFF/, '');
  const rows = parseDelimited(src, { quotes: true });
  const head = (rows[0] ?? []).map(clean);
  const at = new Map<Column, number>();
  for (const [key, , names] of COLUMNS) {
    const i = head.findIndex((h) => (names as readonly string[]).includes(h));
    if (i >= 0) at.set(key, i);
  }
  if (!at.has('title') && !at.has('isbn')) {
    const lines = src
      .split(/\r\n?|\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      books: lines.map((s) => {
        const isbn = readIsbn(s);
        return isbn ? newBook({ isbn, wish }) : bookFromTitle(s, { wish });
      }),
      table: false,
      skipped: 0,
    };
  }
  const books: Book[] = [];
  let skipped = 0;
  for (const row of rows.slice(1)) {
    if (!row.some((c) => c.trim())) continue;
    const get = (k: Column) => {
      const i = at.get(k);
      return i === undefined ? '' : unguardFormula(row[i] ?? '').trim();
    };
    const title = get('title').slice(0, LIMITS.title);
    const isbn = readIsbn(get('isbn')) ?? '';
    const series = get('series').slice(0, LIMITS.series);
    if (!title && !isbn && !series) {
      skipped++;
      continue;
    }
    const vol = /\d{1,3}/.exec(get('volume').normalize('NFKC'));
    const guess = series || vol ? null : splitVolume(title);
    const price = Number(
      get('price')
        .normalize('NFKC')
        .replace(/[^\d.]/g, ''),
    );
    const day = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(get('lentOn'));
    books.push(
      newBook({
        title,
        author: get('author').slice(0, LIMITS.person),
        publisher: get('publisher').slice(0, LIMITS.person),
        system: get('system').slice(0, LIMITS.system),
        kind: pick(KINDS, KIND_LABEL, get('kind')) ?? (at.has('kind') ? 'other' : 'rule'),
        series: guess?.series ?? series,
        volume: vol ? Math.min(MAX_VOLUME, Number(vol[0])) : (guess?.volume ?? null),
        isbn,
        copies: readCopies(get('copies')),
        status: pick(STATUSES, STATUS_LABEL, get('status')) ?? 'unread',
        wish: at.has('wish') ? yes(get('wish')) : wish,
        priority: pick(PRIORITIES, PRIORITY_LABEL, get('priority')) ?? 2,
        price: Number.isFinite(price) ? Math.min(9_999_999, Math.round(price)) : 0,
        lentTo: get('lentTo').slice(0, LIMITS.lent),
        lentOn: day ? `${day[1]}-${day[2]!.padStart(2, '0')}-${day[3]!.padStart(2, '0')}` : '',
        note: get('note').slice(0, LIMITS.note),
      }),
    );
  }
  return { books, table: true, skipped };
}
/** 併進書架：已經有的跳過（這批裡面重複的也只留第一本） */
export function newOnes(have: readonly Book[], add: readonly Book[]): Book[] {
  const index = bookIndex(have);
  return add.filter((b) => {
    if (index.has(b)) return false;
    index.add(b);
    return true;
  });
}
