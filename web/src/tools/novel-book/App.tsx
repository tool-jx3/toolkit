/** 小說本排版：貼上小說 → 排成書 → PDF、PNG。規格：docs/refactor/specs/novel-book.md */
import { useCallback, useMemo, useRef, useState } from 'react';
import { type Shortcut, Tabs, useMediaQuery, useToast, WindowDrop } from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import type { HighlightTextAreaHandle } from '@/ui/HighlightTextArea';
import { findPage, spreads } from './book';
import { CheckTab } from './CheckTab';
import { ExportTab } from './ExportTab';
import { ImagesTab } from './ImagesTab';
import { importFiles } from './importFiles';
import { LayoutTab } from './LayoutTab';
import { ManuscriptTab, TEXT_ACCEPT } from './ManuscriptTab';
import { assets, type BookDoc, imageIds, tool, useBookView } from './model';
import { PartsTab } from './PartsTab';
import { Preview } from './Preview';
import { S } from './strings';
import { BookContext, type BookCtx, type Jump, useBook } from './useBook';

type TabId = 'text' | 'layout' | 'parts' | 'images' | 'check' | 'export';
const FILES = docAssets(tool, assets, imageIds);
const RESIZE = { persistKey: 'novel-book', max: 760, defaultWidth: 'minmax(340px,440px)' } as const;

function Settings({
  tab,
  setTab,
  opened,
  setOpened,
  areas,
}: {
  tab: TabId;
  setTab: (t: TabId) => void;
  opened: ReadonlySet<string>;
  setOpened: (ids: ReadonlySet<string>) => void;
  areas: React.RefObject<Map<string, HighlightTextAreaHandle>>;
}) {
  const toast = useToast();
  const onFiles = async (files: File[]) => {
    const r = await importFiles(files);
    toast(r);
    if (r.open) {
      setOpened(new Set([r.open]));
      setTab('text');
    }
  };
  return (
    <>
      <WindowDrop
        accept={TEXT_ACCEPT}
        label="放開就讀進來"
        hint="TXT、Markdown，照章名切成一章一章"
        onDrop={onFiles}
        disabled={tab === 'images'}
      />
      <Tabs<TabId>
        aria-label="設定分類"
        value={tab}
        onValueChange={setTab}
        items={[
          {
            value: 'text',
            label: '原稿',
            content: (
              <ManuscriptTab
                opened={opened}
                setOpened={setOpened}
                areas={areas}
                onFiles={onFiles}
              />
            ),
          },
          { value: 'layout', label: '版面', content: <LayoutTab /> },
          { value: 'parts', label: '配件', content: <PartsTab /> },
          { value: 'images', label: '圖片', content: <ImagesTab /> },
          { value: 'check', label: '檢查', content: <CheckTab /> },
          { value: 'export', label: '匯出', content: <ExportTab /> },
        ]}
      />
    </>
  );
}

export function App() {
  const { book, images, fontLoading, fontFailed } = useBook();
  const [tab, setTab] = useState<TabId>('text');
  const [opened, setOpened] = useState<ReadonlySet<string>>(
    () =>
      new Set(
        tool
          .now()
          .chapters.slice(0, 1)
          .map((c) => c.id),
      ),
  );
  const [at, setAt] = useState(0);
  const [spot, setSpot] = useState<BookCtx['spot']>(null);
  const areas = useRef(new Map<string, HighlightTextAreaHandle>());
  const narrow = useMediaQuery('(max-width: 1023px)');
  useAssetCleanup(tool, assets, imageIds);
  /** 換成另一本：從第一頁、第一章看起 */
  const start = (d: BookDoc) => {
    setAt(0);
    setSpot(null);
    setOpened(new Set(d.chapters.slice(0, 1).map((c) => c.id)));
  };
  const page = Math.max(0, Math.min(at, book.pages.length - 1));

  const setPage = useCallback((n: number) => {
    setAt(n);
    setSpot(null);
  }, []);
  const toSource = useCallback((j: Jump) => {
    const c = tool.now().chapters[j.chapter];
    if (!c) return;
    setTab('text');
    setOpened((o) => (o.has(c.id) ? o : new Set(o).add(c.id)));
    /* 分頁與這一章都畫出來之後再選 */
    const select = (left: number) =>
      requestAnimationFrame(() => {
        const h = areas.current.get(c.id);
        if (!h?.textarea) {
          if (left) select(left - 1);
          return;
        }
        h.textarea.focus({ preventScroll: true });
        h.textarea.setSelectionRange(j.start, j.end);
        h.revealCaret();
        h.wrapper?.scrollIntoView({ block: 'nearest' });
      });
    select(10);
  }, []);
  const latest = useRef(book);
  latest.current = book;
  const toPage = useCallback((chapter: number, src: number) => {
    const p = findPage(latest.current, chapter, src);
    if (!p) return;
    setAt(p.page);
    setSpot(p.line >= 0 ? p : null);
  }, []);
  const ctx = useMemo<BookCtx>(
    () => ({
      book,
      images,
      fontLoading,
      fontFailed,
      page,
      spot,
      setPage,
      toSource,
      toPage,
    }),
    [book, images, fontLoading, fontFailed, page, spot, setPage, toSource, toPage],
  );

  const shortcuts = useMemo<Shortcut[]>(() => {
    const go = (d: number) => {
      const b = latest.current;
      if (useBookView.getState().data.mode !== 'spread') {
        setPage(Math.max(0, Math.min(b.pages.length - 1, page + d)));
        return;
      }
      const list = spreads(b);
      const i = list.findIndex((s) =>
        ('single' in s ? [s.single] : [s.left, s.right]).includes(page),
      );
      const s = list[i + d];
      if (!s) return;
      const first =
        'single' in s
          ? s.single
          : b.binding === 'right'
            ? (s.right ?? s.left)
            : (s.left ?? s.right);
      if (first !== null) setPage(first);
    };
    const side = (left: boolean) => go((latest.current.binding === 'right') === left ? 1 : -1);
    return [
      { keys: 'arrowleft', label: '往左翻', group: '書頁', handler: () => side(true) },
      { keys: 'arrowright', label: '往右翻', group: '書頁', handler: () => side(false) },
      { keys: 'pagedown', label: '下一頁', group: '書頁', handler: () => go(1) },
      { keys: 'pageup', label: '上一頁', group: '書頁', handler: () => go(-1) },
    ];
  }, [page, setPage]);

  return (
    <BookContext value={ctx}>
      <DocToolShell
        pictureFonts={false}
        tool={tool}
        usage={S.usage}
        shortcuts={shortcuts}
        settingsResize={narrow ? undefined : RESIZE}
        getFiles={FILES.getFiles}
        beforeLoad={async (next, files) => {
          await FILES.beforeLoad(next, files);
          start(next);
        }}
        onReset={() => start(tool.now())}
        settings={
          <Settings tab={tab} setTab={setTab} opened={opened} setOpened={setOpened} areas={areas} />
        }
        preview={<Preview />}
      />
    </BookContext>
  );
}
