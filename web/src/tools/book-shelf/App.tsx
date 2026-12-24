/** 跑團藏書：規則書、擴充、劇本的書架。規格：docs/refactor/specs/book-shelf.md */
import { BookPlus, Heart, Plus } from 'lucide-react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { clearShareHash } from '@/core/share';
import { useShareHash } from '@/core/share/react';
import { Button, Segmented, StatGrid, Tabs, ToolShell, useMediaQuery, useToast } from '@/ui';
import { DocToolShell, PictureStage } from '@/ui/DocToolShell';
import { SamplePicture } from '@/ui/SampleCover';
import { AddTab } from './AddTab';
import { addOne, useView, type View } from './actions';
import { shelfPicture } from './art';
import { BookTab } from './BookTab';
import {
  exampleDoc,
  type Filter,
  filterBooks,
  keyOf,
  looksLikeIsbn,
  matches,
  NO_FILTER,
  nameOf,
  readIsbn,
  seriesGroups,
  sortBooks,
  tool,
} from './model';
import { OutputTab } from './OutputTab';
import { SharedView } from './SharedView';
import { BookList, Filters, SeriesList } from './Shelf';
import samplePicture from './sample.webp';
import { readList } from './share';
import { S } from './strings';

type TabId = 'add' | 'book' | 'output';

/** 讀不出來的書單連結：說一次、清掉網址的 # */
function BrokenLink({ broken }: { broken: boolean }) {
  const toast = useToast();
  useEffect(() => {
    if (!broken) return;
    toast({
      title: '這個書單連結讀不出來',
      description: '可能沒有複製完整，請對方再貼一次。',
      tone: 'warning',
    });
    clearShareHash();
  }, [broken, toast]);
  return null;
}

/** 搜尋沒找到：直接加（手機在書店裡查完就能記） */
function AddFound({ query, onAdded }: { query: string; onAdded: () => void }) {
  const books = tool.use((d) => d.books);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const t = query.trim();
  /* 有這本，只是被篩選擋住了 */
  const hidden = books.some((b) => matches(b, t));
  if (looksLikeIsbn(t) && !readIsbn(t))
    return <p className="m-0 text-sm">這組 ISBN 的數字不對，檢查有沒有打錯。</p>;
  if (hidden) return <p className="m-0 text-sm">書架上有這本，換成「全部」或清掉篩選就看得到。</p>;
  const add = async (wish: boolean) => {
    setBusy(true);
    try {
      const r = await addOne(t, wish);
      if (r.kind === 'full') toast({ title: '書架放滿了', tone: 'danger' });
      else {
        toast({ title: `加了《${nameOf(r.book)}》`, tone: 'success' });
        onAdded();
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button icon={<BookPlus />} disabled={busy} onClick={() => void add(false)}>
        加到書架
      </Button>
      <Button icon={<Heart />} disabled={busy} onClick={() => void add(true)}>
        加到想買
      </Button>
    </div>
  );
}

function Shelf({ broken }: { broken: boolean }) {
  const doc = tool.use((d) => d);
  const { view, sort } = useView((s) => s.data);
  const patch = useView((s) => s.patch);
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const [tab, setTab] = useState<TabId>('add');
  const [id, setId] = useState<string | null>(null);
  const settings = useRef<HTMLDivElement>(null);
  const narrow = useMediaQuery('(max-width: 1023px)');
  const later = useDeferredValue(filter);
  const books = useMemo(
    () => sortBooks(filterBooks(doc.books, later), sort),
    [doc.books, later, sort],
  );
  const groups = useMemo(() => seriesGroups(doc), [doc]);
  const slow = useDeferredValue(books);
  const picture = useMemo(() => shelfPicture(doc.title, slow), [doc.title, slow]);
  const pick = useCallback(
    (next: string) => {
      setId(next);
      setTab('book');
      /* 手機上設定在清單下面：帶過去 */
      if (narrow) requestAnimationFrame(() => settings.current?.scrollIntoView({ block: 'start' }));
    },
    [narrow],
  );
  const toAdd = () => {
    setTab('add');
    requestAnimationFrame(() => settings.current?.scrollIntoView({ block: 'start' }));
  };
  const own = doc.books.filter((b) => !b.wish);
  const wish = doc.books.filter((b) => b.wish);
  const cost = wish.reduce((a, b) => a + b.price, 0);
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      onReset={() => {
        setId(null);
        setFilter(NO_FILTER);
      }}
      settings={
        <div ref={settings} className="min-w-0 scroll-mt-16">
          <BrokenLink broken={broken} />
          <Tabs<TabId>
            aria-label="設定分類"
            value={tab}
            onValueChange={setTab}
            items={[
              { value: 'add', label: '加書', content: <AddTab onPick={pick} /> },
              {
                value: 'book',
                label: '這本書',
                content: <BookTab id={id} onRemoved={() => setId(null)} />,
              },
              {
                value: 'output',
                label: '匯出',
                content: <OutputTab books={books} picture={picture} />,
              },
            ]}
          />
        </div>
      }
      preview={
        <div className="flex min-w-0 flex-col gap-3">
          <StatGrid
            aria-label="書架的統計"
            columns={4}
            testId="shelf-stats"
            items={[
              { label: '有的', value: own.length, unit: '本' },
              {
                label: '還沒讀',
                value: own.filter((b) => b.status === 'unread').length,
                unit: '本',
              },
              { label: '借出', value: own.filter((b) => b.lentTo.trim()).length, unit: '本' },
              { label: '想買', value: wish.length, unit: '本' },
            ]}
          />
          {doc.books.length ? (
            <>
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <Segmented<View>
                  aria-label="預覽"
                  value={view}
                  onValueChange={(v) => patch({ view: v })}
                  options={[
                    { value: 'list', label: '清單' },
                    { value: 'series', label: '缺集' },
                    { value: 'picture', label: '書架圖' },
                  ]}
                />
                {narrow ? (
                  <Button icon={<Plus />} onClick={toAdd}>
                    加書
                  </Button>
                ) : null}
              </div>
              {view === 'series' ? (
                <SeriesList groups={groups} />
              ) : (
                <>
                  <Filters value={filter} onChange={setFilter} />
                  <p className="m-0 text-muted text-sm" role="status" data-testid="shelf-count">
                    {books.length ? `列出 ${books.length} 本` : '沒有符合的書。'}
                    {filter.scope === 'wish' && cost
                      ? `，想買的全部加起來 ${cost.toLocaleString('en-US')} 元`
                      : ''}
                  </p>
                  {!books.length && keyOf(filter.query) ? (
                    <AddFound query={filter.query} onAdded={() => setFilter(NO_FILTER)} />
                  ) : null}
                  {view === 'list' ? (
                    <BookList books={books} groups={groups} selected={id} onSelect={pick} />
                  ) : (
                    <PictureStage picture={picture} label="書架圖預覽" testId="shelf-canvas" />
                  )}
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border border-dashed px-6 py-12 text-center">
              <SamplePicture
                src={samplePicture}
                alt="擺滿規則書與劇本的書架"
                className="max-h-80"
              />
              <strong>書架還是空的</strong>
              <p className="m-0 max-w-md text-muted text-sm">
                在「加書」打書名或 ISBN、掃條碼，或貼上現有的清單。想先看看樣子，可以放進範例。
              </p>
              <Button onClick={() => tool.replace(exampleDoc())}>放進範例</Button>
            </div>
          )}
        </div>
      }
    />
  );
}

export function App() {
  const shared = useShareHash(readList);
  const [left, setLeft] = useState<unknown>(null);
  if (typeof shared === 'object' && shared !== left)
    return (
      <ToolShell
        toolId={tool.id}
        usage={
          <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5">
            {S.usage.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        }
        body={
          <SharedView
            list={shared}
            onExit={() => {
              clearShareHash();
              setLeft(shared);
            }}
          />
        }
      />
    );
  return <Shelf broken={shared === 'broken'} />;
}
