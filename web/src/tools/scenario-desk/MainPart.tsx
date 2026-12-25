/** 劇本主持台：寫劇本，主持時按一下送出。規格：docs/refactor/specs/scenario-desk.md */
import {
  Download,
  FileInput,
  Library,
  List,
  PictureInPicture2,
  Presentation,
  Search,
  Settings2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  cn,
  Notice,
  Select,
  type Shortcut,
  ToolShell,
  useMediaQuery,
  useToast,
} from '@/ui';
import { EditorPane } from './EditorPane';
import { downloadBackup, ExportDialog } from './ExportDialog';
import { FlowPanel } from './FlowPanel';
import { ImportDialog } from './ImportDialog';
import { LibraryDialog } from './LibraryDialog';
import { MiniWindow, useMiniWindow } from './MiniWindow';
import { PageTree } from './PageTree';
import { SearchDialog } from './SearchDialog';
import { SetupDialog, type SetupTab } from './SetupDialog';
import { usePrefs } from './send';
import { stepPage, useDesk, useWork } from './store';
import { S } from './strings';
import { progressOf, totalChars } from './text';

type Panel = 'library' | 'search' | 'import' | 'export' | null;

const SIZES = [14, 16, 18, 20, 24].map((n) => ({ value: String(n), label: `字級 ${n}` }));

export function App() {
  const [panel, setPanel] = useState<Panel>(null);
  const [setup, setSetup] = useState<SetupTab | null>(null);
  const ready = useDesk((s) => s.id !== null);
  const shortcuts = useMemo<Shortcut[]>(() => {
    const work = () => useWork.temporal.getState();
    return [
      { keys: 'mod+z', label: '復原（頁面、流程圖、設定）', handler: () => work().undo() },
      {
        keys: ['mod+shift+z', 'mod+y'],
        label: '重做（頁面、流程圖、設定）',
        handler: () => work().redo(),
      },
      { keys: 'mod+f', label: '搜尋', allowInInput: true, handler: () => setPanel('search') },
      { keys: 'alt+arrowup', label: '上一頁', allowInInput: true, handler: () => stepPage(-1) },
      { keys: 'alt+arrowdown', label: '下一頁', allowInInput: true, handler: () => stepPage(1) },
      { keys: 'mod+enter', label: '離開卡片，在下面接著寫' },
    ];
  }, []);
  return (
    <ToolShell
      toolId="scenario-desk"
      shortcuts={shortcuts}
      headerActions={
        <>
          <Button icon={<FileInput />} onClick={() => setPanel('import')}>
            匯入
          </Button>
          <Button icon={<Download />} onClick={() => setPanel('export')}>
            匯出
          </Button>
        </>
      }
      usage={
        <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5">
          {S.usage.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      }
      body={
        ready ? (
          <>
            <Desk onPanel={setPanel} onSetup={() => setSetup('work')} />
            <LibraryDialog
              open={panel === 'library'}
              onClose={() => setPanel(null)}
              onImport={() => setPanel('import')}
            />
            <SearchDialog open={panel === 'search'} onClose={() => setPanel(null)} />
            <ImportDialog open={panel === 'import'} onClose={() => setPanel(null)} />
            <ExportDialog open={panel === 'export'} onClose={() => setPanel(null)} />
            <SetupDialog tab={setup} onTab={setSetup} onClose={() => setSetup(null)} />
          </>
        ) : (
          <p role="status" className="p-8 text-center text-muted">
            讀取劇本…
          </p>
        )
      }
    />
  );
}

function Desk({ onPanel, onSetup }: { onPanel: (p: Panel) => void; onSetup: () => void }) {
  const wide = useMediaQuery('(min-width: 1024px)');
  const page = useDesk((s) => s.page);
  const title = useWork((s) => s.data.pages.find((p) => p.id === page)?.title);
  const count = useWork((s) => s.data.pages.length);
  const [tree, setTree] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 手機上選好一頁就收起來
  useEffect(() => setTree(false), [page]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Bar onPanel={onPanel} onSetup={onSetup} />
      <SaveFailed />
      <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav
          aria-label="頁面"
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
              aria-expanded={tree}
              onClick={() => setTree(!tree)}
            >
              <span className="min-w-0 truncate">
                {tree ? '收起頁面' : `頁面（${count}）：${title || '（沒有標題）'}`}
              </span>
            </Button>
          )}
          {wide || tree ? (
            <div className={cn('flex min-h-0 flex-col', wide ? 'flex-1' : 'max-h-[60dvh]')}>
              <PageTree />
            </div>
          ) : null}
        </nav>
        <div className="flex min-w-0 flex-col gap-3">
          <FlowPanel />
          <EditorPane />
        </div>
      </div>
    </div>
  );
}

function Bar({ onPanel, onSetup }: { onPanel: (p: Panel) => void; onSetup: () => void }) {
  const { title, system, pages } = useWork((s) => s.data);
  const host = useDesk((s) => s.host);
  const docs = useDesk((s) => s.docs);
  const sent = useDesk((s) => s.sent);
  const savedAt = useDesk((s) => s.savedAt);
  const fontSize = usePrefs((s) => s.data.fontSize);
  const mini = useMiniWindow();
  const toast = useToast();
  const total = useMemo(() => {
    let done = 0;
    let all = 0;
    for (const p of pages) {
      const r = progressOf(docs[p.id], sent);
      done += r.done;
      all += r.total;
    }
    return { done, all, chars: totalChars(pages, docs) };
  }, [pages, docs, sent]);
  const facts = [
    system,
    `${total.chars.toLocaleString('en-US')} 字`,
    total.all ? `卡片送過 ${total.done}／${total.all}` : '',
    savedAt ? `${new Date(savedAt).toTimeString().slice(0, 5)} 已存` : '',
  ];
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button icon={<Library />} onClick={() => onPanel('library')}>
        劇本庫
      </Button>
      <div className="min-w-40 flex-1 px-1">
        <h2 className="truncate font-bold text-lg leading-tight">{title || '未命名的劇本'}</h2>
        <p className="truncate text-xs text-muted tabular-nums" data-testid="desk-facts">
          {facts.filter(Boolean).join(' · ')}
        </p>
      </div>
      {host ? (
        <span className="w-28">
          <Select
            aria-label="字級"
            value={String(fontSize)}
            onValueChange={(v) => usePrefs.getState().patch({ fontSize: Number(v) })}
            options={SIZES}
          />
        </span>
      ) : (
        <Button icon={<Settings2 />} onClick={onSetup}>
          劇本設定
        </Button>
      )}
      <Button icon={<Search />} onClick={() => onPanel('search')}>
        搜尋
      </Button>
      <Button
        icon={<PictureInPicture2 />}
        pressedLook={!!mini.win}
        onClick={async () => {
          if (mini.win) mini.close();
          else if ((await mini.open()) === 'blocked')
            toast({ title: '瀏覽器擋住了小視窗，請允許這個網站開新視窗', tone: 'warning' });
        }}
      >
        小視窗
      </Button>
      <Button
        icon={<Presentation />}
        pressed={host}
        onClick={() => useDesk.setState({ host: !host })}
      >
        主持模式
      </Button>
      {mini.win ? <MiniWindow win={mini.win} /> : null}
    </div>
  );
}

function SaveFailed() {
  const failed = useDesk((s) => s.saveFailed);
  if (!failed) return null;
  return (
    <Notice
      tone="danger"
      action={
        <Button size="sm" onClick={() => void downloadBackup()}>
          下載備份
        </Button>
      }
    >
      寫的東西存不進這個瀏覽器，關掉就會不見。請先下載備份。
    </Notice>
  );
}
