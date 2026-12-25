/** 角色與世界觀維基。規格：docs/refactor/specs/lore-wiki.md */
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  EllipsisVertical,
  Link,
  List,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { interactiveFileName } from '@/core/interactive';
import { clearShareHash } from '@/core/share';
import { useShareHash } from '@/core/share/react';
import {
  Button,
  cn,
  MenuButton,
  Notice,
  Segmented,
  type Shortcut,
  useConfirm,
  useMediaQuery,
  useToast,
} from '@/ui';
import { docAssets, useAssetCleanup } from '@/ui/DocImage';
import { DocToolShell } from '@/ui/DocToolShell';
import { ShareLinkDialog } from '@/ui/InteractiveHtmlDialog';
import { PlayerHtmlButton } from '@/ui/PlayerHtml';
import { ChartEditor } from './ChartEditor';
import { addPages, CcfoliaDialog, ManyDialog } from './Dialogs';
import { assets } from './images';
import { imageIds, KIND_NAMES, type Kind, MAX, newWiki, type Page } from './model';
import { PageEditor } from './PageEditor';
import { Reader } from './Reader';
import { SharedDialog } from './SharedDialog';
import { SideNav } from './SideNav';
import { pageLink, readLink, SHARE_MAX, wikiHtml } from './share';
import { addPage, copyPage, goTo, type Mode, removePage, shiftPage, tool, useView } from './store';
import { S } from './strings';
import { WikiSettings } from './WikiSettings';

const files = docAssets(tool, assets, imageIds);

export function App() {
  const doc = tool.use((d) => d);
  useAssetCleanup(tool, assets, imageIds);
  const build = useCallback(() => wikiHtml(doc), [doc]);
  const hidden = doc.pages.filter((x) => x.secret).length;
  const shortcuts = useMemo<Shortcut[]>(
    () => [
      {
        keys: 'mod+e',
        label: '切換閱讀與編輯',
        group: '編輯',
        handler: () => {
          const { route, mode } = useView.getState().data;
          goTo(route, mode === 'read' ? 'edit' : 'read');
        },
      },
    ],
    [],
  );
  return (
    <DocToolShell
      tool={tool}
      usage={S.usage}
      shortcuts={shortcuts}
      getFiles={files.getFiles}
      beforeLoad={files.beforeLoad}
      onReset={() => goTo('', 'read')}
      settings={null}
      preview={null}
      pictureFonts={false}
      headerActions={
        <PlayerHtmlButton
          build={build}
          fileName={interactiveFileName('維基', doc.title)}
          note={S.note(doc.pages.length - hidden, hidden)}
          label={S.html}
          testId="wiki-html"
        />
      }
      body={<Desk />}
    />
  );
}

function Desk() {
  const toast = useToast();
  const [many, setMany] = useState(false);
  const [ccfolia, setCcfolia] = useState(false);
  const wide = useMediaQuery('(min-width: 1024px)');
  const doc = tool.use((d) => d);
  const { route, mode } = useView((s) => s.data);
  const [list, setList] = useState(false);
  const page = route.startsWith('p:') ? doc.pages.find((x) => x.id === route.slice(2)) : undefined;
  const chart = route.startsWith('c:')
    ? doc.charts.find((x) => x.id === route.slice(2))
    : undefined;
  /* 分類與標籤的清單只有閱讀 */
  const listing = /^[kt]:/.test(route);
  /* 頁面不見了（復原、刪掉、換一份專案）：回到首頁 */
  const lost = /^[pc]:/.test(route) && !page && !chart;
  useEffect(() => {
    if (lost) goTo('');
  }, [lost]);
  const missing = useCallback((title: string) => {
    addPage(title, 'other');
  }, []);
  const title =
    page?.title ??
    chart?.title ??
    (route.startsWith('k:')
      ? KIND_NAMES[route.slice(2) as Kind]
      : route.startsWith('t:')
        ? `#${route.slice(2)}`
        : doc.title);
  const reading = mode === 'read' || listing;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SampleNotice />
      <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div
          className={cn(
            'flex min-w-0 flex-col rounded-lg border border-border bg-surface',
            wide && 'sticky-pane overflow-hidden!',
          )}
        >
          {wide ? null : (
            <Button
              variant="ghost"
              className="justify-start"
              icon={<List />}
              aria-expanded={list}
              onClick={() => setList(!list)}
            >
              <span className="min-w-0 truncate">
                {list ? '收起頁面' : `頁面（${doc.pages.length}）：找一頁或加一頁`}
              </span>
            </Button>
          )}
          {wide || list ? (
            <div className={cn('flex min-h-0 flex-col', wide ? 'flex-1' : 'max-h-[60dvh]')}>
              <SideNav
                onMany={() => setMany(true)}
                onCcfolia={() => setCcfolia(true)}
                onPicked={() => setList(false)}
              />
            </div>
          ) : null}
        </div>
        <main className="flex min-w-0 flex-col gap-3" aria-label={title}>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="m-0 min-w-32 flex-1 truncate font-bold text-lg max-sm:basis-full">
              {route ? title : '首頁'}
            </h2>
            {listing ? null : (
              <Segmented<Mode>
                aria-label="閱讀或編輯"
                value={mode}
                onValueChange={(m) => goTo(route, m)}
                options={[
                  { value: 'read', label: '閱讀', icon: <BookOpen /> },
                  { value: 'edit', label: '編輯', icon: <Pencil /> },
                ]}
              />
            )}
            {page ? <PageMenu page={page} /> : null}
          </div>
          {reading ? (
            <Reader doc={doc} route={route} onGo={(r) => goTo(r)} onMissing={missing} />
          ) : page ? (
            <PageEditor page={page} />
          ) : chart ? (
            <ChartEditor key={chart.id} chart={chart} />
          ) : (
            <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[20rem_minmax(0,1fr)]">
              <WikiSettings />
              <Reader doc={doc} route="" onGo={(r) => goTo(r)} onMissing={missing} />
            </div>
          )}
        </main>
      </div>
      <ManyDialog open={many} onClose={() => setMany(false)} />
      <CcfoliaDialog open={ccfolia} onClose={() => setCcfolia(false)} />
      <Shared
        onTake={(p) => {
          if (addPages([p])) toast({ title: `「${p.title}」加進來了`, tone: 'success' });
          else toast({ title: `最多 ${MAX.pages} 頁，放不下了`, tone: 'warning' });
        }}
      />
    </div>
  );
}

function PageMenu({ page }: { page: Page }) {
  const confirm = useConfirm();
  const [link, setLink] = useState(false);
  const shared = useMemo(() => (link ? pageLink(page) : null), [link, page]);
  return (
    <>
      <MenuButton
        size="md"
        label="這一頁"
        icon={<EllipsisVertical />}
        align="end"
        data-testid="page-menu"
        items={[
          {
            label: '用連結分享…',
            description: '不含自己放的圖',
            icon: <Link />,
            onSelect: () => setLink(true),
          },
          { label: '複製一頁', icon: <Copy />, onSelect: () => copyPage(page.id) },
          { label: '在清單裡往上', icon: <ArrowUp />, onSelect: () => shiftPage(page.id, -1) },
          { label: '在清單裡往下', icon: <ArrowDown />, onSelect: () => shiftPage(page.id, 1) },
          {
            label: '刪除這一頁…',
            icon: <Trash2 />,
            onSelect: async () => {
              if (
                await confirm({
                  title: `刪除「${page.title}」？`,
                  description: '連到這一頁的地方會變成紅字。按復原可以拿回來。',
                  confirmLabel: '刪除',
                  danger: true,
                })
              )
                removePage(page.id);
            },
          },
        ]}
      />
      <ShareLinkDialog
        open={link}
        onOpenChange={setLink}
        strings={S.share}
        url={shared?.url ?? null}
        tooLong={!!shared?.tooLong}
        maxLength={SHARE_MAX}
        data-testid="page-link"
      />
    </>
  );
}

function SampleNotice() {
  const sample = tool.use((d) => d.sample);
  if (!sample) return null;
  return (
    <Notice
      tone="info"
      action={
        <span className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="primary"
            data-testid="start-blank"
            onClick={() => {
              tool.replace(newWiki());
              goTo('', 'edit');
            }}
          >
            從空白開始
          </Button>
          <Button
            size="sm"
            onClick={() =>
              tool.edit((d) => {
                d.sample = false;
              })
            }
          >
            用範例改
          </Button>
        </span>
      }
    >
      這是範例，讓你看看寫好的樣子。
    </Notice>
  );
}

/** 別人傳來的一頁：先看，再決定要不要加 */
function Shared({ onTake }: { onTake: (p: Page) => void }) {
  const got = useShareHash(readLink);
  const [done, setDone] = useState<unknown>(null);
  if (got === 'none' || got === done) return null;
  const close = () => {
    clearShareHash();
    setDone(got);
  };
  return (
    <SharedDialog
      page={got === 'broken' ? null : got}
      onClose={close}
      onTake={() => {
        if (got !== 'broken') onTake(got);
        close();
      }}
    />
  );
}
