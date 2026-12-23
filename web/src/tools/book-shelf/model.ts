/** 跑團藏書的資料：書、哪裡買的、系列的總集數。規格：docs/refactor/specs/book-shelf.md */
import { ean13Valid } from '@/core/barcode';
import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'book-shelf';
export const MAX_BOOKS = 2000;
export const MAX_COPIES = 6;
export const MAX_VOLUME = 999;
export const LIMITS = {
  title: 120,
  person: 80,
  system: 40,
  series: 80,
  place: 30,
  lent: 30,
  note: 500,
} as const;

export const KINDS = ['rule', 'supplement', 'scenario', 'setting', 'fiction', 'other'] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABEL: Record<Kind, string> = {
  rule: '規則書',
  supplement: '擴充',
  scenario: '劇本',
  setting: '設定集',
  fiction: '小說、漫畫',
  other: '其他',
};
export const STATUSES = ['unread', 'reading', 'read', 'played', 'dropped'] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = {
  unread: '還沒讀',
  reading: '讀到一半',
  read: '讀完了',
  played: '跑過了',
  dropped: '不讀了',
};
export const FORMS = ['paper', 'digital'] as const;
export type Form = (typeof FORMS)[number];
export const FORM_LABEL: Record<Form, string> = { paper: '紙本', digital: '電子' };
export const PRIORITIES = [3, 2, 1] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_LABEL: Record<Priority, string> = { 3: '很想要', 2: '想要', 1: '有空再說' };

/** 買的地方：建議的按鈕，也可以自己打 */
export const PLACES = [
  '博客來',
  '誠品',
  '實體店',
  '讀墨',
  'Kobo',
  'BOOK☆WALKER',
  'DriveThruRPG',
  'BOOTH',
  'itch.io',
  'D&D Beyond',
  '募資',
  '二手',
] as const;

export interface Copy {
  id: string;
  place: string;
  form: Form;
}
export interface Book {
  id: string;
  title: string;
  author: string;
  publisher: string;
  /** 遊戲系統（CoC、D&D…） */
  system: string;
  kind: Kind;
  series: string;
  volume: number | null;
  /** 13 碼；沒有＝空字串 */
  isbn: string;
  status: Status;
  /** true＝還沒買（想買清單）；copies 是打算在哪裡買 */
  wish: boolean;
  priority: Priority;
  price: number;
  copies: Copy[];
  /** 借給誰（空字串＝在自己手上） */
  lentTo: string;
  /** YYYY-MM-DD 或空字串 */
  lentOn: string;
  note: string;
}
export interface SeriesInfo {
  name: string;
  /** 全部幾集（0＝還沒完結或不知道） */
  total: number;
}
export interface ShelfDoc {
  title: string;
  /** 新的在前面 */
  books: Book[];
  series: SeriesInfo[];
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newCopy = (place = '', form: Form = 'paper'): Copy => ({ id: uid(), place, form });
export const newBook = (patch: Partial<Book> = {}): Book => ({
  id: uid(),
  title: '',
  author: '',
  publisher: '',
  system: '',
  kind: 'rule',
  series: '',
  volume: null,
  isbn: '',
  status: 'unread',
  wish: false,
  priority: 2,
  price: 0,
  copies: [],
  lentTo: '',
  lentOn: '',
  note: '',
  ...patch,
});
export const initialDoc = (): ShelfDoc => ({ title: '我的跑團藏書', books: [], series: [] });

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export function normalize(raw: unknown): ShelfDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const books = asArray(d.books)
    .slice(0, MAX_BOOKS)
    .map((x): Book => {
      const r = asRecord(x);
      let id = asText(r.id, '', 40);
      if (!id || seen.has(id)) id = uid();
      seen.add(id);
      const copies = new Set<string>();
      return {
        id,
        title: asText(r.title, '', LIMITS.title),
        author: asText(r.author, '', LIMITS.person),
        publisher: asText(r.publisher, '', LIMITS.person),
        system: asText(r.system, '', LIMITS.system),
        kind: asOneOf(r.kind, KINDS, 'other'),
        series: asText(r.series, '', LIMITS.series),
        volume: typeof r.volume === 'number' ? asInt(r.volume, 1, 0, MAX_VOLUME) : null,
        isbn: readIsbn(asText(r.isbn, '', 20)) ?? '',
        status: asOneOf(r.status, STATUSES, 'unread'),
        wish: asBool(r.wish, false),
        priority: asOneOf(r.priority, PRIORITIES, 2),
        price: asInt(r.price, 0, 0, 9_999_999),
        copies: asArray(r.copies)
          .slice(0, MAX_COPIES)
          .map((c) => {
            const k = asRecord(c);
            let cid = asText(k.id, '', 40);
            if (!cid || copies.has(cid)) cid = uid();
            copies.add(cid);
            return {
              id: cid,
              place: asText(k.place, '', LIMITS.place),
              form: asOneOf(k.form, FORMS, 'paper'),
            };
          }),
        lentTo: asText(r.lentTo, '', LIMITS.lent),
        lentOn: DAY.test(asText(r.lentOn, '', 10)) ? (r.lentOn as string) : '',
        note: asText(r.note, '', LIMITS.note),
      };
    });
  return {
    title: asText(d.title, f.title, 60),
    books,
    series: asArray(d.series)
      .slice(0, MAX_BOOKS)
      .map((x) => asRecord(x))
      .map((r) => ({
        name: asText(r.name, '', LIMITS.series),
        total: asInt(r.total, 0, 0, MAX_VOLUME),
      }))
      .filter((s) => s.name.trim() && s.total > 0),
  };
}
export const tool = createDocTool<ShelfDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/* ---------- ISBN ---------- */

/** 打的字是不是 ISBN（可以有「-」、空白、「ISBN」）；10 碼換成 13 碼，檢查碼不對時 null */
export function readIsbn(text: string): string | null {
  const s = text
    .normalize('NFKC')
    .replace(/^\s*ISBN(?:-1[03])?\s*[:：]?/i, '')
    .replace(/[\s\-‐-―]/g, '')
    .toUpperCase();
  if (/^97[89]\d{10}$/.test(s)) return ean13Valid(s) ? s : null;
  if (!/^\d{9}[\dX]$/.test(s)) return null;
  const sum = [...s].reduce((a, c, i) => a + (c === 'X' ? 10 : Number(c)) * (10 - i), 0);
  if (sum % 11) return null;
  const body = `978${s.slice(0, 9)}`;
  const check = [...body].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return `${body}${(10 - (check % 10)) % 10}`;
}
/** 看起來想打 ISBN 但數字不對（多半是打錯） */
export const looksLikeIsbn = (text: string): boolean => {
  const s = text.normalize('NFKC').replace(/^\s*ISBN(?:-1[03])?\s*[:：]?/i, '');
  return /^[\d\s\-‐-―]+X?$/i.test(s) && s.replace(/[^\dX]/gi, '').length >= 10;
};

/* ---------- 比對 ---------- */

/** 比對用：全形半形、大小寫、空白、標點都不管 */
export const keyOf = (s: string): string =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '');

export const nameOf = (b: Pick<Book, 'title' | 'isbn' | 'series' | 'volume'>): string =>
  b.title.trim() ||
  (b.series.trim() ? `${b.series.trim()}${b.volume === null ? '' : ` ${b.volume}`}` : '') ||
  (b.isbn ? `ISBN ${b.isbn}` : '（沒有書名）');
const titleKey = (b: Pick<Book, 'title' | 'isbn' | 'series' | 'volume'>) => keyOf(nameOf(b));

/** 同一本書：ISBN 一樣，或書名與集數一樣 */
export function sameBook(
  a: Pick<Book, 'title' | 'isbn' | 'series' | 'volume'>,
  b: Pick<Book, 'title' | 'isbn' | 'series' | 'volume'>,
): boolean {
  if (a.isbn && a.isbn === b.isbn) return true;
  if (a.volume !== null && b.volume !== null && a.volume !== b.volume) return false;
  if (
    a.volume !== null &&
    a.volume === b.volume &&
    a.series.trim() &&
    keyOf(a.series) === keyOf(b.series)
  )
    return true;
  const k = titleKey(a);
  return !!k && k === titleKey(b);
}
export const duplicatesOf = (
  books: readonly Book[],
  b: Pick<Book, 'title' | 'isbn' | 'series' | 'volume'> & { id?: string },
): Book[] => books.filter((x) => x.id !== b.id && sameBook(x, b));

/** 一次比很多本時用：先照 ISBN、書名、系列分好，不用每一本都比 */
export function bookIndex(books: readonly Book[] = []): {
  add: (b: Book) => void;
  has: (b: Book) => boolean;
} {
  const map = new Map<string, Book[]>();
  const keys = (b: Book) =>
    [
      b.isbn && `i${b.isbn}`,
      `t${titleKey(b)}`,
      b.volume !== null && b.series.trim() && `s${keyOf(b.series)}/${b.volume}`,
    ].filter((k): k is string => !!k);
  const add = (b: Book) => {
    for (const k of keys(b)) {
      const list = map.get(k);
      if (list) list.push(b);
      else map.set(k, [b]);
    }
  };
  for (const b of books) add(b);
  return { add, has: (b) => keys(b).some((k) => map.get(k)?.some((x) => sameBook(x, b))) };
}

/** 每一個字詞都要出現（書名、作者、系列、系統、出版社、ISBN、買的地方、借給誰、備註） */
export function matches(b: Book, query: string): boolean {
  const isbn = readIsbn(query);
  if (isbn) return b.isbn === isbn;
  const words = query.trim().split(/\s+/).map(keyOf).filter(Boolean);
  if (!words.length) return true;
  const text = [
    b.title,
    b.author,
    b.series,
    b.volume === null ? '' : `第${b.volume}集`,
    b.system,
    b.publisher,
    b.isbn,
    b.lentTo,
    b.note,
    ...b.copies.map((c) => c.place),
  ]
    .map(keyOf)
    .join('\n');
  return words.every((w) => text.includes(w));
}

const HAN: Record<string, number> = {
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};
function hanNumber(s: string): number | null {
  if (/^\d+$/.test(s)) return Number(s);
  const m = /^([一二三四五六七八九])?(十)?([一二三四五六七八九])?$/.exec(s);
  if (!m || !s) return null;
  if (!m[2]) return m[1] && !m[3] ? HAN[m[1]]! : null;
  return (m[1] ? HAN[m[1]]! : 1) * 10 + (m[3] ? HAN[m[3]]! : 0);
}
/** 書名裡寫了第幾集時拆開（「○○ 第 3 集」「○○ Vol.3」「○○（3）」）；光有數字的不猜（可能是版本） */
export function splitVolume(title: string): { series: string; volume: number } | null {
  const t = title.normalize('NFKC').trim();
  for (const re of [
    /^(.+?)\s*第\s*(\d{1,3}|[一二三四五六七八九十]{1,3})\s*[集卷冊]/,
    /^(.+?)[\s,:]*\bvol(?:ume)?\.?\s*(\d{1,3})\b/i,
    /^(.+?)\s*\((\d{1,3})\)$/,
  ]) {
    const m = re.exec(t);
    const volume = m ? hanNumber(m[2]!) : null;
    if (m && volume !== null) return { series: m[1]!.trim().slice(0, LIMITS.series), volume };
  }
  return null;
}
/** 只有書名時做一本書（書名裡有集數就順便填系列） */
export const bookFromTitle = (title: string, patch: Partial<Book> = {}): Book => {
  const t = title.trim().slice(0, LIMITS.title);
  return newBook({ title: t, ...splitVolume(t), ...patch });
};

/* ---------- 系列 ---------- */

/** 1,2,3,5 → 1–3、5 */
export function ranges(list: readonly number[]): string {
  const s = [...new Set(list)].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < s.length; ) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j]! + 1) j++;
    out.push(j === i ? `${s[i]}` : j === i + 1 ? `${s[i]}、${s[j]}` : `${s[i]}–${s[j]}`);
    i = j + 1;
  }
  return out.join('、');
}
export interface SeriesGroup {
  key: string;
  name: string;
  books: Book[];
  /** 有的集數 */
  owned: number[];
  /** 在想買清單的集數 */
  wished: number[];
  /** 缺的集數（1 到最後一集；不含第 0 集） */
  missing: number[];
  /** 自己填的總集數（0＝沒填） */
  total: number;
}
export function seriesGroups(d: Pick<ShelfDoc, 'books' | 'series'>): SeriesGroup[] {
  const map = new Map<string, SeriesGroup>();
  for (const b of d.books) {
    const key = keyOf(b.series);
    if (!key) continue;
    let g = map.get(key);
    if (!g) {
      g = { key, name: b.series.trim(), books: [], owned: [], wished: [], missing: [], total: 0 };
      map.set(key, g);
    }
    g.books.push(b);
    if (b.volume !== null) (b.wish ? g.wished : g.owned).push(b.volume);
  }
  const totals = new Map(d.series.map((s) => [keyOf(s.name), s.total]));
  for (const g of map.values()) {
    g.total = totals.get(g.key) ?? 0;
    g.books.sort((a, b) => (a.volume ?? 1e6) - (b.volume ?? 1e6));
    const have = new Set(g.owned);
    g.owned = [...have].sort((a, b) => a - b);
    g.wished = [...new Set(g.wished)].filter((v) => !have.has(v)).sort((a, b) => a - b);
    const last = Math.max(g.total, g.owned.at(-1) ?? 0, g.wished.at(-1) ?? 0);
    /* 只有一本、又沒填總集數：不知道有沒有缺 */
    if (g.owned.length + g.wished.length > 1 || g.total)
      for (let v = 1; v <= last; v++) if (!have.has(v)) g.missing.push(v);
  }
  return [...map.values()].sort((a, b) => collator.compare(a.name, b.name));
}
/** 一次加一整套：已經有的（或已經在想買裡的）集數跳過；新的在前面、照集數排 */
export function seriesBooks(
  books: readonly Book[],
  name: string,
  from: number,
  to: number,
  patch: Partial<Book>,
): Book[] {
  const key = keyOf(name);
  const have = new Set(books.filter((b) => keyOf(b.series) === key).map((b) => b.volume));
  const out: Book[] = [];
  for (let v = Math.min(from, to); v <= Math.max(from, to); v++)
    if (!have.has(v))
      out.push(newBook({ ...patch, title: `${name.trim()} ${v}`, series: name.trim(), volume: v }));
  return out;
}

/* ---------- 篩選與排序 ---------- */

export const collator = new Intl.Collator('zh-Hant-TW', { numeric: true, sensitivity: 'base' });
export const SCOPES = ['owned', 'wish', 'lent', 'twice', 'all'] as const;
export type Scope = (typeof SCOPES)[number];
export const SORTS = ['added', 'title', 'system', 'status', 'priority'] as const;
export type Sort = (typeof SORTS)[number];
export interface Filter {
  query: string;
  scope: Scope;
  kind: Kind | 'any';
  status: Status | 'any';
  form: Form | 'any';
  /** 空字串＝全部 */
  system: string;
  place: string;
}
export const NO_FILTER: Filter = {
  query: '',
  scope: 'owned',
  kind: 'any',
  status: 'any',
  form: 'any',
  system: '',
  place: '',
};
/** 同一本買了兩份以上（一筆裡寫了兩個地方，或重複記成兩筆） */
export function boughtTwice(books: readonly Book[]): Set<string> {
  const out = new Set<string>();
  const seen = new Map<string, string>();
  for (const b of books) {
    if (b.wish) continue;
    if (b.copies.length > 1) out.add(b.id);
    const keys = [
      b.isbn && `i${b.isbn}`,
      b.title.trim() && `t${keyOf(b.title)}/${b.volume ?? ''}`,
      b.series.trim() && b.volume !== null && `s${keyOf(b.series)}/${b.volume}`,
    ];
    for (const k of keys) {
      if (!k) continue;
      const other = seen.get(k);
      if (other) out.add(b.id).add(other);
      else seen.set(k, b.id);
    }
  }
  return out;
}
export function filterBooks(books: readonly Book[], f: Filter): Book[] {
  const twice = f.scope === 'twice' ? boughtTwice(books) : null;
  return books.filter(
    (b) =>
      (f.scope === 'all' || (f.scope === 'wish' ? b.wish : !b.wish)) &&
      (f.scope !== 'lent' || !!b.lentTo.trim()) &&
      (!twice || twice.has(b.id)) &&
      (f.kind === 'any' || b.kind === f.kind) &&
      (f.status === 'any' || b.status === f.status) &&
      (f.form === 'any' || b.copies.some((c) => c.form === f.form)) &&
      (!f.system || b.system.trim() === f.system) &&
      (!f.place || b.copies.some((c) => c.place.trim() === f.place)) &&
      matches(b, f.query),
  );
}
export function sortBooks(books: readonly Book[], sort: Sort): Book[] {
  if (sort === 'added') return [...books];
  const title = (a: Book, b: Book) =>
    collator.compare(a.series.trim() || nameOf(a), b.series.trim() || nameOf(b)) ||
    (a.volume ?? -1) - (b.volume ?? -1) ||
    collator.compare(nameOf(a), nameOf(b));
  return [...books].sort((a, b) => {
    if (sort === 'system') {
      const [x, y] = [a.system.trim(), b.system.trim()];
      /* 沒寫系統的放最後 */
      if (!x !== !y) return x ? -1 : 1;
      return collator.compare(x, y) || title(a, b);
    }
    if (sort === 'status')
      return STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || title(a, b);
    if (sort === 'priority') return b.priority - a.priority || title(a, b);
    return title(a, b);
  });
}
/** 用過的字（系統、買的地方…），用得多的在前面 */
export function used(list: readonly string[]): string[] {
  const n = new Map<string, number>();
  for (const s of list) if (s.trim()) n.set(s.trim(), (n.get(s.trim()) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0])).map(([s]) => s);
}
export const placeText = (b: Pick<Book, 'copies'>): string =>
  b.copies.map((c) => `${c.place.trim() || '沒寫地方'}（${FORM_LABEL[c.form]}）`).join('、');

/* ---------- 範例 ---------- */

/** 範例的書（書名都是編的） */
export function exampleDoc(): ShelfDoc {
  const paper = (place: string) => [newCopy(place, 'paper')];
  const pdf = (place: string) => [newCopy(place, 'digital')];
  const b = (id: string, p: Partial<Book>) => newBook({ ...p, id });
  const saga = (v: number, p: Partial<Book> = {}) =>
    b(`e-saga${v}`, {
      title: `渡鴉旅團 第 ${v} 集`,
      author: '林霧',
      publisher: '夜航出版',
      system: '',
      kind: 'fiction',
      series: '渡鴉旅團',
      volume: v,
      status: v < 4 ? 'read' : 'unread',
      copies: paper('博客來'),
      ...p,
    });
  return {
    title: '我的跑團藏書',
    books: [
      b('e1', {
        title: '霧港調查員手冊',
        author: '沈默然',
        publisher: '燈塔工房',
        system: '霧港怪談',
        kind: 'rule',
        status: 'played',
        copies: [...paper('實體店'), ...pdf('DriveThruRPG')],
        note: '第 112 頁有理智檢定的速查表',
      }),
      b('e2', {
        title: '霧港怪談 守密人參考書',
        author: '沈默然',
        publisher: '燈塔工房',
        system: '霧港怪談',
        kind: 'supplement',
        status: 'read',
        copies: paper('實體店'),
        lentTo: '阿哲',
        lentOn: '2026-11-08',
      }),
      b('e3', {
        title: '第十三號月台',
        author: '周以晴',
        system: '霧港怪談',
        kind: 'scenario',
        status: 'played',
        copies: pdf('BOOTH'),
      }),
      b('e4', {
        title: '鹽之燈塔',
        author: '周以晴',
        system: '霧港怪談',
        kind: 'scenario',
        copies: pdf('BOOTH'),
      }),
      b('e5', {
        title: '龍脊大陸 核心規則',
        author: '灰塔設計組',
        publisher: '灰塔',
        system: '龍脊大陸',
        kind: 'rule',
        status: 'reading',
        copies: paper('博客來'),
      }),
      b('e6', {
        title: '龍脊大陸 怪物圖鑑',
        author: '灰塔設計組',
        publisher: '灰塔',
        system: '龍脊大陸',
        kind: 'supplement',
        copies: paper('博客來'),
      }),
      b('e7', {
        title: '北境諸城',
        author: '灰塔設計組',
        publisher: '灰塔',
        system: '龍脊大陸',
        kind: 'setting',
        wish: true,
        priority: 3,
        price: 980,
        copies: paper('募資'),
      }),
      b('e8', {
        title: '星塵貨運公司',
        author: 'M. 艾許',
        system: '星塵貨運',
        kind: 'rule',
        status: 'unread',
        copies: pdf('itch.io'),
      }),
      saga(1),
      saga(2),
      saga(3),
      saga(5),
      saga(6, { wish: true, copies: paper('博客來'), price: 320, status: 'unread', priority: 2 }),
    ],
    series: [{ name: '渡鴉旅團', total: 7 }],
  };
}
