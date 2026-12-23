/** 加書的動作與畫面狀態 */
import { createPreviewStore } from '@/core/storage';
import { newOnes } from './csv';
import { type FoundBook, lookupIsbn } from './lookup';
import {
  type Book,
  bookFromTitle,
  duplicatesOf,
  type Form,
  type Kind,
  keyOf,
  MAX_BOOKS,
  MAX_COPIES,
  newBook,
  newCopy,
  readIsbn,
  type SeriesGroup,
  SORTS,
  type Sort,
  TOOL_ID,
  tool,
  uid,
} from './model';

export const VIEWS = ['list', 'series', 'picture'] as const;
export type View = (typeof VIEWS)[number];
interface ViewState {
  view: View;
  sort: Sort;
  /** 同系列收成一列 */
  fold: boolean;
  /** 新加的書先填好的 */
  system: string;
  kind: Kind;
  place: string;
  form: Form;
}
export const useView = createPreviewStore<ViewState>(TOOL_ID, {
  view: 'list',
  sort: 'added',
  fold: true,
  system: '',
  kind: 'rule',
  place: '',
  form: 'paper',
});
{
  const v = useView.getState().data;
  if (!SORTS.includes(v.sort) || !VIEWS.includes(v.view)) useView.getState().reset();
}

export const presets = (wish = false): Partial<Book> => {
  const v = useView.getState().data;
  const place = v.place.trim();
  return {
    system: v.system.trim(),
    kind: v.kind,
    wish,
    copies: place || v.form === 'digital' ? [newCopy(place, v.form)] : [],
  };
};

/** 放進書架（最前面）；回傳真的放了幾本 */
export function addBooks(list: readonly Book[]): number {
  const room = MAX_BOOKS - tool.now().books.length;
  const add = list.slice(0, Math.max(0, room));
  if (add.length)
    tool.edit((d) => {
      d.books.unshift(...add.map((b) => ({ ...b, copies: b.copies.map((c) => ({ ...c })) })));
    });
  return add.length;
}
export const addNew = (list: readonly Book[]): number => addBooks(newOnes(tool.now().books, list));

export type AddResult =
  | { kind: 'have'; book: Book }
  | { kind: 'added'; book: Book; how: 'title' | 'found' | 'unknown' | 'offline' }
  | { kind: 'full' };

/** 打的字或掃到的條碼 → 加一本。已經有的不加（force 時照加） */
export async function addOne(text: string, wish: boolean, force = false): Promise<AddResult> {
  const isbn = readIsbn(text);
  const draft = isbn ? newBook({ ...presets(wish), isbn }) : bookFromTitle(text, presets(wish));
  const same = () => (force ? undefined : duplicatesOf(tool.now().books, draft)[0]);
  const before = same();
  if (before) return { kind: 'have', book: before };
  let how: 'title' | 'found' | 'unknown' | 'offline' = 'title';
  if (isbn) {
    let found: FoundBook | null = null;
    try {
      found = await lookupIsbn(isbn);
      how = found ? 'found' : 'unknown';
    } catch {
      how = 'offline';
    }
    if (found) {
      const { series, volume } = bookFromTitle(found.title);
      Object.assign(draft, found, { series, volume });
    }
    /* 查的時候可能已經加了同一本 */
    const after = same();
    if (after) return { kind: 'have', book: after };
  }
  return addBooks([draft]) ? { kind: 'added', book: draft, how } : { kind: 'full' };
}

/** 想買的買到了 */
export const bought = (id: string): void =>
  tool.edit((d) => {
    const b = d.books.find((x) => x.id === id);
    if (b) b.wish = false;
  });

/** 缺的集數放進想買（已經在想買的跳過） */
export function wishMissing(g: SeriesGroup): number {
  const have = new Set(g.wished);
  const like = g.books.find((b) => !b.wish) ?? g.books[0];
  if (!like) return 0;
  return addBooks(
    g.missing
      .filter((v) => !have.has(v))
      .map((v) =>
        newBook({
          title: `${g.name} ${v}`,
          author: like.author,
          publisher: like.publisher,
          system: like.system,
          kind: like.kind,
          series: g.name,
          volume: v,
          wish: true,
          copies: like.copies.slice(0, Math.min(1, MAX_COPIES)).map((c) => ({ ...c, id: uid() })),
        }),
      ),
  );
}
export const setTotal = (name: string, total: number): void =>
  tool.edit((d) => {
    const key = keyOf(name);
    const rest = d.series.filter((s) => keyOf(s.name) !== key);
    d.series = total > 0 ? [...rest, { name: name.trim(), total }] : rest;
  });
