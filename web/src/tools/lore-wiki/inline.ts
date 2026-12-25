/** 行內的寫法：[[頁面]]、[[頁面|顯示的字]]、||遮字||。資料表、首頁介紹、註腳與內文都用同一份規則 */
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import { type Doc, type Page, titleKey, type WikiDoc } from './model';

export const INLINE =
  /\[\[([^[\]|\n]{1,80})(?:\|([^[\]|\n]{1,80}))?\]\]|\|\|([^|\n]+(?:\|[^|\n]+)*)\|\|/g;
const LINK = /\[\[([^[\]|\n]{1,80})(\|[^[\]|\n]{1,80})?\]\]/g;

export interface LinkTarget {
  id: string;
  title: string;
}
export interface InlineContext {
  /** 標題（titleKey）→ 頁面 */
  link: (title: string) => LinkTarget | null;
  /** 連到還沒有的頁：站內按了可以建立；匯出的網頁變成一般的字 */
  missing: boolean;
}

export const pageHref = (id: string): string => `#p=${encodeURIComponent(id)}`;

export function linkHtml(title: string, shown: string, c: InlineContext): string {
  const to = c.link(title);
  if (to)
    return `<a href="${pageHref(to.id)}" data-go="p:${escapeHtmlAttr(to.id)}">${escapeHtml(shown)}</a>`;
  return c.missing
    ? `<a href="#" class="new" data-new="${escapeHtmlAttr(title)}" title="還沒有這一頁，按了就建立">${escapeHtml(shown)}</a>`
    : escapeHtml(shown);
}
export const maskHtml = (inner: string): string =>
  `<span class="mask" role="button" tabindex="0" aria-expanded="false" title="遮住的字，按一下看">${inner}</span>`;

/** 一段純文字（不含換行）→ HTML */
export function inlineHtml(text: string, c: InlineContext): string {
  let out = '';
  let at = 0;
  for (const m of text.matchAll(INLINE)) {
    out += escapeHtml(text.slice(at, m.index));
    at = m.index + m[0].length;
    out +=
      m[3] === undefined
        ? linkHtml(m[1] ?? '', m[2] ?? m[1] ?? '', c)
        : maskHtml(inlineHtml(m[3], c));
  }
  return out + escapeHtml(text.slice(at));
}
/** 好幾行 → 用 <br> 接起來 */
export const linesHtml = (text: string, c: InlineContext): string =>
  text
    .split('\n')
    .map((l) => inlineHtml(l, c))
    .join('<br>');

/** 文字裡連到哪些標題 */
export function linksIn(text: string): string[] {
  return [...text.matchAll(LINK)].map((m) => m[1] ?? '');
}

/** 內文裡會解析行內寫法的每一段字：文字、註腳、年表、圖片的說明 */
function eachIn(n: Doc, on: (t: string) => string): void {
  const a = n.attrs;
  const change = (o: object, key: string, old: unknown) => {
    if (typeof old !== 'string' || !old) return;
    const next = on(old);
    if (next !== old) Object.assign(o, { [key]: next });
  };
  if (n.type === 'text') change(n, 'text', n.text);
  if (n.type === 'note' && a) change(a, 'text', a.text);
  if (n.type === 'picture' && a) change(a, 'alt', a.alt);
  if (n.type === 'timeline' && Array.isArray(a?.rows))
    for (const r of a.rows) if (r) change(r, 'what', r.what);
  for (const c of n.content ?? []) eachIn(c, on);
}
/**
 * 一頁裡每一段會變成連結的字（render 用 inlineHtml、linesHtml 畫的地方）。改標題、「提到這一頁的」、
 * 還沒有的頁都用這一份。on 傳回不一樣的字才會改，只是要讀的時候原樣傳回。
 */
export function eachText(pg: Page, on: (t: string) => string): void {
  for (const r of pg.info.rows)
    for (const k of ['label', 'value'] as const) {
      const next = on(r[k]);
      if (next !== r[k]) r[k] = next;
    }
  const caption = on(pg.info.caption);
  if (caption !== pg.info.caption) pg.info.caption = caption;
  eachIn(pg.body, on);
}
/** 這一頁連到哪些標題 */
export function linksOf(pg: Page): string[] {
  const out: string[] = [];
  eachText(pg, (t) => {
    out.push(...linksIn(t));
    return t;
  });
  return out;
}

/** 換掉全部的 [[舊標題]]（沒有另外寫顯示的字時，跟著顯示新的標題）；傳回換了幾個 */
export function renameLinks(d: WikiDoc, from: string, to: string): number {
  const k = titleKey(from);
  let count = 0;
  const swap = (t: string) =>
    t.replace(LINK, (all, title: string, shown?: string) => {
      if (titleKey(title) !== k) return all;
      count++;
      return `[[${to}${shown ?? ''}]]`;
    });
  d.about = swap(d.about);
  for (const pg of d.pages) eachText(pg, swap);
  return count;
}
