/**
 * 「存檔與備份」頁（2026-12-23）：每個工具在這個瀏覽器裡存了多少、下載備份、讀回備份、清掉。
 * 不執行工具自己的程式，所以工具打不開時也能用；從救援畫面（build/rescueInit.ts）、
 * 儲存失敗的提醒（ui/SaveAlerts.tsx）與首頁連過來，`?tool=<id>` 時把那個工具放在最上面並說明怎麼做。
 */
import { ArrowLeft, Download, FolderOpen, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { downloadBlob, pickFiles } from '@/core/files';
import { isQuotaError } from '@/core/image/store';
import { SHARED_ID } from '@/core/mine/shelf';
import {
  BACKUP_EXT,
  BackupError,
  backupFileName,
  clearSaved,
  createBackup,
  LOCAL_LIMIT,
  listSaved,
  localUsage,
  RestoreHalfDoneError,
  readBackup,
  type SavedTool,
} from '@/core/storage/backup';
import { getTool, outputDir, TOOLS } from '@/registry';
import { Button, buttonClass, Notice, ThemeToggle, useChoice, useConfirm, useToast } from '@/ui';
import { S } from './strings';

/** 每個工具，加上所有工具共用的「我的圖」「我的顏色」（`@/core/mine`） */
const TOOL_IDS = [
  SHARED_ID,
  ...TOOLS.flatMap((t) => [t.id, ...(t.parts ?? []).map((p) => p.id).filter((id) => id !== t.id)]),
];
/** 合併的工具每個部分各存各的：後面寫是哪一個部分 */
const nameOf = (id: string): string => {
  if (id === SHARED_ID) return S.shared;
  const t = getTool(id);
  const part = t?.parts?.find((p) => p.id === id);
  return t ? `${t.name}${part ? `：${part.name}` : ''}` : id;
};
/** 工具的名稱，最多列 6 個 */
const someNames = (ids: readonly string[]): string =>
  `${ids.slice(0, 6).map(nameOf).join('、')}${ids.length > 6 ? S.andMore(ids.length) : ''}`;
const share = (chars: number): string => {
  const p = (chars / LOCAL_LIMIT) * 100;
  return p < 0.1 ? '不到 0.1%' : ` ${p < 10 ? p.toFixed(1) : Math.round(p)}%`;
};
/** 用到這個比例就提醒 */
const NEARLY_FULL = 0.8;

export function App() {
  const toast = useToast();
  const confirm = useConfirm();
  const choose = useChoice();
  const focus = useMemo(() => {
    const id = new URLSearchParams(location.search).get('tool') ?? '';
    return TOOL_IDS.includes(id) ? id : null;
  }, []);
  const [saved, setSaved] = useState<SavedTool[] | null>(null);
  const [usage, setUsage] = useState(localUsage);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setSaved(await listSaved(TOOL_IDS));
    setUsage(localUsage());
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** 做一件事：做的時候按鈕停用，做完重新讀清單；失敗時說明 */
  const run = async (failed: string, job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } catch (e) {
      if (e instanceof RestoreHalfDoneError) {
        toast({
          title: S.restoreHalf,
          description: S.restoreHalfBody(someNames(e.toolIds)),
          tone: 'danger',
          duration: 60_000,
        });
        return;
      }
      const description = isQuotaError(e)
        ? S.noSpace
        : e instanceof BackupError
          ? e.message
          : undefined;
      toast({ title: failed, description, tone: 'danger' });
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  const backup = (ids: readonly string[], what: string) =>
    run(S.backupFailed, async () => {
      downloadBlob(await createBackup(ids), `${backupFileName(what)}.${BACKUP_EXT}`);
      toast({ title: S.backedUp, tone: 'success' });
    });

  const restore = async () => {
    const [file] = await pickFiles({ accept: `.${BACKUP_EXT}` });
    if (!file) return;
    await run(S.restoreFailed, async () => {
      const b = await readBackup(file, TOOL_IDS);
      const when = new Date(b.savedAt);
      const ok = await confirm({
        title: S.restoreTitle,
        description: S.restoreBody(
          someNames(b.toolIds),
          Number.isNaN(when.getTime()) ? '' : when.toLocaleString('zh-TW'),
        ),
        confirmLabel: S.restoreConfirm,
        danger: true,
      });
      if (!ok) return;
      await b.restore();
      toast({ title: S.restored(b.toolIds.length), tone: 'success' });
    });
  };

  const clear = async (t: SavedTool) => {
    const name = nameOf(t.id);
    const what = await choose({
      title: S.clearTitle(name),
      description: S.clearBody,
      choices:
        t.dbs.length && t.keys.length
          ? [
              { value: 'settings', label: S.clearSettings },
              { value: 'all', label: S.clearAll, variant: 'danger' },
            ]
          : [{ value: 'all', label: S.clearOne, variant: 'danger' }],
    });
    if (!what) return;
    await run(S.clearFailed, async () => {
      await clearSaved(t, what as 'settings' | 'all');
      toast({ title: S.cleared(name), tone: 'success' });
    });
  };

  const full = usage / LOCAL_LIMIT;
  /* 合併的工具：從哪一個部分過來都把整個工具放在上面 */
  const home = focus ? getTool(focus) : undefined;
  const focused =
    focus && saved ? saved.filter((t) => t.id === focus || (home && getTool(t.id) === home)) : [];
  const rest = saved?.filter((t) => !focused.includes(t)) ?? [];
  const row = (t: SavedTool) => (
    <SavedRow
      key={t.id}
      tool={t}
      busy={busy}
      onBackup={() => void backup([t.id], t.id)}
      onClear={() => void clear(t)}
    />
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <a
            href="../"
            title={S.home}
            className="inline-flex shrink-0 items-center gap-1 rounded-sm text-sm text-muted no-underline hover:text-fg"
          >
            <ArrowLeft aria-hidden className="size-4" />
            TRPG Toolkit
          </a>
          <h1 className="m-0 min-w-0 flex-1 text-lg font-semibold">{S.title}</h1>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-5">
        {focus && saved ? (
          <section aria-label={nameOf(focus)} className="flex flex-col gap-3">
            <Notice
              tone="warning"
              action={
                <a href={toolHref(focus)} className={buttonClass('secondary', 'sm')}>
                  {S.open}
                </a>
              }
            >
              <strong className="block">{S.focusTitle(nameOf(focus))}</strong>
              {focused.length ? S.focusBody : S.focusEmpty}
            </Notice>
            {focused.length ? (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">{focused.map(row)}</ul>
            ) : null}
          </section>
        ) : null}

        <p className="m-0 text-sm text-muted">{S.intro}</p>
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
            <span>{S.usage(Math.min(100, Math.round(full * 100)))}</span>
            <span className="text-xs text-muted">{S.usageHint}</span>
          </div>
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-surface-2">
            <div
              className={full >= NEARLY_FULL ? 'h-full bg-warning' : 'h-full bg-accent'}
              style={{ width: `${Math.min(100, full * 100)}%` }}
            />
          </div>
          {full >= NEARLY_FULL ? <Notice tone="warning">{S.full}</Notice> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Download />}
            disabled={busy || !saved?.length}
            onClick={() => void backup(TOOL_IDS, 'all')}
          >
            {S.backupAll}
          </Button>
          <Button icon={<FolderOpen />} disabled={busy} onClick={() => void restore()}>
            {S.restore}
          </Button>
        </div>
        {saved === null ? (
          <p role="status" className="m-0 text-sm text-muted">
            {S.loading}
          </p>
        ) : rest.length ? (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">{rest.map(row)}</ul>
        ) : focused.length ? null : (
          <p className="m-0 text-sm text-muted">{S.empty}</p>
        )}
      </main>
    </div>
  );
}

function toolHref(id: string): string {
  const t = getTool(id);
  return t ? `../${outputDir(t)}/${t.id === id ? '' : `#${id}`}` : '../';
}

function SavedRow({
  tool,
  busy,
  onBackup,
  onClear,
}: {
  tool: SavedTool;
  busy: boolean;
  onBackup: () => void;
  onClear: () => void;
}) {
  const name = nameOf(tool.id);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-surface px-3 py-2">
      <div className="min-w-40 flex-1">
        {tool.id === SHARED_ID ? (
          <span className="font-medium">{name}</span>
        ) : (
          <a href={toolHref(tool.id)} className="font-medium text-fg">
            {name}
          </a>
        )}
        <p className="m-0 text-xs text-muted">
          {S.size(share(tool.chars))}
          {tool.dbs.length ? `・${S.hasWorks}` : ''}
        </p>
      </div>
      <Button
        size="sm"
        icon={<Download />}
        disabled={busy}
        aria-label={`${S.backup}：${name}`}
        onClick={onBackup}
      >
        {S.backup}
      </Button>
      <Button
        size="sm"
        icon={<Trash2 />}
        disabled={busy}
        aria-label={`${S.clear}：${name}`}
        onClick={onClear}
      >
        {S.clear}
      </Button>
    </li>
  );
}
