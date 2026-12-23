/** 主欄：選檔、顯示方式與跳頁的工具列、閱讀區 */
import { Copy, FileUp } from 'lucide-react';
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { copyText } from '@/core/files';
import { missingPdfFeatures } from '@/core/pdf';
import {
  Button,
  COARSE_POINTER,
  cn,
  FileDrop,
  Notice,
  NumberInput,
  ProgressBar,
  Segmented,
  useMediaQuery,
  useToast,
  WindowDrop,
} from '@/ui';
import { openFile } from './actions';
import { PageView } from './PageView';
import { useReader, useSettings, VIEWS, type View } from './store';
import { S } from './strings';
import { type GestureCallbacks, usePageGestures } from './usePageGestures';
import type { Reading } from './useReading';

export const PDF_ACCEPT = 'application/pdf,.pdf';
const missing = missingPdfFeatures();

const setView = (view: View) => useSettings.getState().patch({ view });

function OpenStatus() {
  const loading = useReader((s) => s.loading);
  const error = useReader((s) => s.error);
  if (loading) {
    const { done, total } = loading;
    const label = total ? S.reading(done, total) : S.opening;
    return (
      <Notice tone="progress">
        <span>{label}</span>
        <ProgressBar value={total ? done / total : null} label={label} className="mt-2" />
      </Notice>
    );
  }
  if (!error) return null;
  const close = () => useReader.setState({ error: null });
  return (
    <Notice
      tone="danger"
      action={
        <Button size="sm" variant="ghost" onClick={close}>
          {S.closeError}
        </Button>
      }
    >
      {error}
    </Notice>
  );
}

/** 記住讀到哪一頁的哪裡：換顯示方式、改頁面寬度之後回到同一個地方 */
function usePlace(scroller: React.RefObject<HTMLElement | null>, layoutKey: string) {
  const place = useRef({ page: 1, part: 0 });
  const [page, setPage] = useState(1);

  const sections = useCallback(
    () => [...(scroller.current?.querySelectorAll<HTMLElement>('[data-page]') ?? [])],
    [scroller],
  );
  const go = useCallback(
    (to: { page: number; part: number }) => {
      const view = scroller.current;
      const el = sections()[to.page - 1];
      if (!view || !el) return;
      const box = el.getBoundingClientRect();
      view.scrollTop += box.top - view.getBoundingClientRect().top + to.part * box.height;
    },
    [scroller, sections],
  );
  const onScroll = useCallback(() => {
    const view = scroller.current;
    if (!view) return;
    const top = view.getBoundingClientRect().top;
    const index = sections().findIndex((el) => el.getBoundingClientRect().bottom > top + 1);
    if (index < 0) return;
    const box = sections()[index].getBoundingClientRect();
    place.current = { page: index + 1, part: Math.max(0, top - box.top) / box.height };
    setPage(index + 1);
  }, [scroller, sections]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 版面變了才要回到原本的地方
  useLayoutEffect(() => go(place.current), [layoutKey, go]);

  return { page, onScroll, goToPage: (n: number) => go({ page: n, part: 0 }) };
}

function Document({ reading }: { reading: Reading }) {
  const settings = useSettings((s) => s.data);
  const overrides = useReader((s) => s.overrides);
  const toast = useToast();
  const touch = useMediaQuery(COARSE_POINTER);
  const scroller = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const { view } = settings;
  const { book, layouts, overlays, paras, text } = reading;
  const place = usePlace(scroller, `${view} ${settings.pageWidth}`);

  const say = useMemo<GestureCallbacks>(() => {
    const done = (title: string) =>
      toast({ title, tone: 'success', replace: true, duration: 2200 });
    return {
      onParagraph: (count) => done(S.copiedParagraph(count)),
      onSelection: (count) => done(S.copiedSelection(count)),
      onFailed: () => toast({ title: S.copyFailed, tone: 'danger', replace: true }),
    };
  }, [toast]);
  usePageGestures(scroller, pages, paras, say, view !== 'text');

  const copyAll = async () => {
    if (!(await copyText(text))) say.onFailed();
    else toast({ title: S.copiedAll(text.length), tone: 'success', replace: true });
  };

  /* 對照時，頁面寬度 100% 是頁面 6：文字 4 */
  const share = settings.pageWidth * 0.6;
  const style = {
    fontSize: settings.fontSize,
    maxWidth: view === 'page' ? `${settings.pageWidth}%` : undefined,
    '--beside': `minmax(0, ${share}fr) minmax(0, ${100 - share}fr)`,
  } as CSSProperties;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<View>
          aria-label={S.view}
          value={view}
          onValueChange={setView}
          size="sm"
          options={VIEWS.map((v) => ({ value: v, label: S.views[v] }))}
        />
        {view === 'text' ? null : (
          <div className="flex items-center gap-1.5 text-sm text-muted">
            <NumberInput
              size="sm"
              aria-label={S.goToPage}
              value={place.page}
              onChange={place.goToPage}
              min={1}
              max={book.sheets.length}
              className="w-16"
            />
            <span>{S.pageTotal(book.sheets.length)}</span>
          </div>
        )}
        <Button
          variant="primary"
          size="sm"
          icon={<Copy />}
          disabled={!text}
          onClick={() => void copyAll()}
          className="ml-auto"
        >
          {S.copyAll}
        </Button>
      </div>
      <section
        ref={scroller}
        aria-label={S.reader}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: 自己捲動的區域要能用鍵盤捲
        tabIndex={0}
        onScroll={view === 'text' ? undefined : place.onScroll}
        data-testid="reader"
        className={cn(
          view === 'page' ? 'tk-desk' : 'bg-surface',
          '@container h-[75dvh] min-h-80 overflow-y-auto rounded-lg border border-border p-2 outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset sm:p-3.5 lg:h-[calc(100dvh-var(--sticky-top)-var(--sticky-bottom)-5rem)]',
        )}
      >
        {view === 'text' ? (
          <div
            data-testid="text"
            style={{ fontSize: settings.fontSize }}
            className="mx-auto max-w-[46em] leading-[1.9] whitespace-pre-wrap wrap-anywhere"
          >
            {text || <span className="text-sm text-muted">{S.noTextAtAll}</span>}
          </div>
        ) : (
          <div ref={pages} style={style} className="mx-auto">
            {book.sheets.map((sheet, i) => (
              <PageView
                key={`${book.id} ${sheet.number}`}
                book={book.id}
                sheet={sheet}
                layout={layouts[i]}
                overlay={overlays[i]}
                override={overrides[sheet.number]}
                auto={settings.mode === 'auto'}
                top={settings.top}
                bottom={settings.bottom}
                beside={view === 'both'}
                scroller={scroller}
              />
            ))}
          </div>
        )}
      </section>
      <p className="m-0 text-xs text-muted" data-testid="status">
        {view === 'text' ? S.statusText : touch ? S.statusTouch : S.statusPage}
      </p>
    </>
  );
}

export function MainColumn({ reading }: { reading: Reading | null }) {
  const open = (files: File[]) => {
    if (files[0]) void openFile(files[0]);
  };
  const unsupported = missing.length > 0;
  /* 換一份 PDF 時從頭開始 */
  useEffect(() => {
    if (reading?.book.id) window.getSelection()?.removeAllRanges();
  }, [reading?.book.id]);
  return (
    <>
      {unsupported ? (
        <Notice tone="danger">{S.unsupported(missing.join('、'))}</Notice>
      ) : (
        <OpenStatus />
      )}
      {reading ? (
        <Document key={reading.book.id} reading={reading} />
      ) : (
        <FileDrop
          onFiles={open}
          accept={PDF_ACCEPT}
          filterByAccept={false}
          readNow={false}
          clickable
          disabled={unsupported}
          icon={<FileUp />}
          label={S.dropLabel}
          buttonLabel={S.dropButton}
          hint={S.dropHint}
          className="min-h-64"
        />
      )}
      <WindowDrop
        readNow={false}
        disabled={unsupported}
        icon={<FileUp />}
        label={S.windowDrop}
        onDrop={open}
      />
    </>
  );
}
