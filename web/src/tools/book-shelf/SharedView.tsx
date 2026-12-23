/** 打開別人分享的書單（網址有 #b=）：只能看，不動自己的書架 */
import { ArrowLeft, Heart } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, Notice, TextInput, useToast } from '@/ui';
import { addNew } from './actions';
import { type Book, matches, newBook, newCopy, sameBook, tool } from './model';
import { BookRow } from './Shelf';
import type { SharedList } from './share';

export function SharedView({ list, onExit }: { list: SharedList; onExit: () => void }) {
  const mine = tool.use((d) => d.books);
  const toast = useToast();
  const [query, setQuery] = useState('');
  const shown = useMemo(() => list.books.filter((b) => matches(b, query)), [list, query]);
  /** 自己有沒有 */
  const have = useMemo(
    () => new Map(list.books.map((b) => [b.id, mine.filter((x) => sameBook(x, b))])),
    [list, mine],
  );
  const want = (b: Book) => {
    const n = addNew([
      newBook({
        title: b.title,
        series: b.series,
        volume: b.volume,
        system: b.system,
        kind: b.kind,
        wish: true,
        copies: b.copies.map((c) => newCopy('', c.form)),
      }),
    ]);
    toast(
      n
        ? { title: '放進你的想買清單了', tone: 'success' }
        : { title: '書架放滿了', tone: 'danger' },
    );
  };
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4" data-testid="shared-list">
      <Notice
        tone="info"
        action={
          <Button size="sm" icon={<ArrowLeft />} onClick={onExit}>
            看我的書架
          </Button>
        }
      >
        這是別人分享給你的書單，你自己的書架不會被改到。
      </Notice>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 font-bold text-xl [overflow-wrap:anywhere]">
          {list.title.trim() || '書單'}
        </h2>
        <span className="text-muted text-sm">{list.books.length} 本</span>
      </div>
      <TextInput
        type="search"
        aria-label="找書"
        placeholder="找書名、系統"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul aria-label="書" className="m-0 flex list-none flex-col gap-1.5 p-0">
        {shown.map((b) => {
          const same = have.get(b.id) ?? [];
          const own = same.some((x) => !x.wish);
          return (
            <li key={b.id} className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 flex-1">
                <BookRow
                  book={b}
                  extra={
                    same.length ? (
                      <span className="text-success text-xs">
                        {own ? '你也有' : '在你的想買清單'}
                      </span>
                    ) : null
                  }
                />
              </div>
              {same.length ? null : (
                <Button size="sm" icon={<Heart />} onClick={() => want(b)}>
                  我也想買
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {shown.length ? null : <p className="m-0 text-muted text-sm">沒有找到。</p>}
    </div>
  );
}
