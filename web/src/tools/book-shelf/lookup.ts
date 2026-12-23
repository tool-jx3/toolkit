/** 用 ISBN 查書名：Open Library（公開的書目，瀏覽器直接問，只送出 ISBN） */
import { asArray, asRecord, asText } from '@/core/storage';
import { LIMITS } from './model';

export interface FoundBook {
  title: string;
  author: string;
  publisher: string;
}
const names = (v: unknown): string =>
  asArray(v)
    .slice(0, 3)
    .map((x) => asText(asRecord(x).name, '', LIMITS.person).trim())
    .filter(Boolean)
    .join('、')
    .slice(0, LIMITS.person);

export function readOpenLibrary(raw: unknown, isbn: string): FoundBook | null {
  const r = asRecord(asRecord(raw)[`ISBN:${isbn}`]);
  const main = asText(r.title, '', LIMITS.title).trim();
  if (!main) return null;
  const sub = asText(r.subtitle, '', LIMITS.title).trim();
  return {
    title: (sub ? `${main}: ${sub}` : main).slice(0, LIMITS.title),
    author: names(r.authors),
    publisher: names(r.publishers),
  };
}
/** 查不到回傳 null；連不上時丟錯 */
export async function lookupIsbn(isbn: string): Promise<FoundBook | null> {
  const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(10_000),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!res.ok) throw new Error(`Open Library 回應 ${res.status}`);
  return readOpenLibrary(await res.json(), isbn);
}
/** 全國圖書書目資訊網的查詢頁（哪些圖書館有、索書號） */
export function libraryUrl(query: string): string {
  const u = new URL('https://nbinet.primo.exlibrisgroup.com/nde/search');
  u.search = new URLSearchParams({
    query,
    tab: 'LibraryCatalog',
    search_scope: 'MyInstitution',
    lang: 'zh-tw',
    vid: '886NCL_NBINET:NBINET',
  }).toString();
  return u.toString();
}
