/** 劇本庫：全部的劇本（照資料夾分）、垃圾桶、過去的版本 */
import { Archive, Copy, FilePlus2, History, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { downloadBytes } from '@/core/files';
import {
  Button,
  cn,
  Dialog,
  IconButton,
  Notice,
  SECTION_TITLE_CLASS,
  Section,
  TextInput,
  useConfirm,
  useToast,
} from '@/ui';
import {
  allScenarios,
  backupBytes,
  discard,
  duplicate,
  freshList,
  openVersion,
  restore,
} from './library';
import { erase, type Meta } from './storage';
import { createScenario, openScenario, useDesk } from './store';

const pad = (n: number) => String(n).padStart(2, '0');
export const stampOf = (t: number): string => {
  const d = new Date(t);
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const fileDate = (t = Date.now()): string =>
  stampOf(t).replace(/[/:]/g, '').replace(' ', '-');

export function LibraryDialog({
  open,
  onClose,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  onImport: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="劇本庫"
      size="lg"
    >
      {open ? <Library onClose={onClose} onImport={onImport} /> : null}
    </Dialog>
  );
}

const hit = (m: Meta, q: string) =>
  !q || [m.title, m.system, m.folder].some((t) => t.toLowerCase().includes(q.toLowerCase()));

function Library({ onClose, onImport }: { onClose: () => void; onImport: () => void }) {
  const here = useDesk((s) => s.id);
  const [list, setList] = useState<Meta[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<string | null>(null);
  const toast = useToast();
  const confirm = useConfirm();
  const reload = useCallback(
    () =>
      freshList().then(setList, () => {
        setList([]);
        setFailed(true);
      }),
    [],
  );
  useEffect(() => void reload(), [reload]);

  const alive = (list ?? []).filter((m) => !m.deleted);
  const trash = (list ?? []).filter((m) => m.deleted);
  const shown = alive.filter((m) => hit(m, query.trim()));
  const folders = [...new Set(shown.map((m) => m.folder))].sort((a, b) =>
    /* 沒有資料夾的排最後 */
    a && b ? a.localeCompare(b, 'zh-Hant') : a ? -1 : 1,
  );

  const run = async (work: Promise<unknown>, title?: string) => {
    try {
      if ((await work) === false) throw new Error('missing');
      if (title) toast({ title, tone: 'success' });
    } catch {
      toast({ title: '沒有成功，請再試一次', tone: 'danger' });
    }
    await reload();
  };
  const openIt = async (m: Meta) => {
    if (m.id === here || (await openScenario(m).catch(() => false))) onClose();
    else toast({ title: `打不開「${m.title}」`, tone: 'danger' });
  };
  const backupAll = async () => {
    const all = await allScenarios();
    downloadBytes(await backupBytes(all), `劇本主持台備份-${fileDate()}.zip`, 'application/zip');
  };

  const row = (m: Meta) => (
    <li key={m.id} className="flex flex-col gap-2">
      <div
        className={cn(
          'flex items-center gap-1 rounded-md border px-1',
          m.id === here ? 'border-accent bg-accent-soft' : 'border-border',
        )}
      >
        <button
          type="button"
          aria-current={m.id === here ? 'true' : undefined}
          onClick={() => void openIt(m)}
          className="min-w-0 flex-1 rounded-sm px-2 py-2 text-left focus-visible:focus-ring"
        >
          <strong className="block truncate">{m.title}</strong>
          <span className="block truncate text-xs text-muted">
            {[
              m.system,
              `${m.pages} 頁`,
              `${m.chars.toLocaleString('en-US')} 字`,
              stampOf(m.updated),
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </button>
        <IconButton
          size="sm"
          variant="ghost"
          label={`「${m.title}」過去的版本`}
          icon={<History />}
          pressed={history === m.id}
          disabled={!m.versions.length}
          onClick={() => setHistory(history === m.id ? null : m.id)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={`複製「${m.title}」`}
          icon={<Copy />}
          onClick={() => void run(duplicate(m))}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={`把「${m.title}」丟進垃圾桶`}
          icon={<Trash2 />}
          onClick={() => void run(discard(m))}
        />
      </div>
      {history === m.id ? (
        <ul className="mb-2 ml-4 flex flex-col gap-1 border-border border-l pl-3">
          {[...m.versions].reverse().map((t) => (
            <li key={t} className="flex items-center justify-between gap-2 text-sm">
              <span className="tabular-nums">{stampOf(t)}</span>
              <Button
                size="sm"
                onClick={async () => {
                  if (await openVersion(m, t, stampOf(t)).catch(() => false)) onClose();
                  else toast({ title: '這個版本打不開', tone: 'danger' });
                }}
              >
                另開一份
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          icon={<FilePlus2 />}
          onClick={async () => {
            await createScenario();
            onClose();
          }}
        >
          新的劇本
        </Button>
        <Button onClick={onImport}>匯入檔案</Button>
        <Button icon={<Archive />} disabled={!alive.length} onClick={() => void run(backupAll())}>
          備份全部
        </Button>
      </div>
      {failed ? (
        <Notice tone="danger">讀不到這個瀏覽器裡的劇本，可能是無痕模式或空間不夠。</Notice>
      ) : null}
      {alive.length > 5 ? (
        <TextInput
          type="search"
          aria-label="找劇本"
          placeholder="找標題、規則、資料夾"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      ) : null}
      {folders.map((f) => (
        <section key={f} className="flex flex-col gap-2">
          {folders.length > 1 || f ? (
            <h3 className={SECTION_TITLE_CLASS}>{f || '沒有資料夾'}</h3>
          ) : null}
          <ul className="flex flex-col gap-2">{shown.filter((m) => m.folder === f).map(row)}</ul>
        </section>
      ))}
      {list && !shown.length && !failed ? (
        <p className="text-sm text-muted">沒有符合的劇本。</p>
      ) : null}
      {trash.length ? (
        <Section title="垃圾桶" defaultOpen={false} summary={`${trash.length} 份`}>
          <p className="text-xs text-muted">放滿 30 天會自動清掉。</p>
          <ul className="flex flex-col gap-1">
            {trash.map((m) => (
              <li key={m.id} className="flex items-center gap-1 text-sm">
                <span className="min-w-0 flex-1 truncate">{m.title}</span>
                <IconButton
                  size="sm"
                  variant="ghost"
                  label={`還原「${m.title}」`}
                  icon={<RotateCcw />}
                  onClick={() => void run(restore(m), `已還原「${m.title}」`)}
                />
                <IconButton
                  size="sm"
                  variant="ghost"
                  label={`永久刪除「${m.title}」`}
                  icon={<Trash2 />}
                  onClick={async () => {
                    const ok = await confirm({
                      title: `永久刪除「${m.title}」？`,
                      description: '過去的版本也會一起刪掉，刪掉後拿不回來。',
                      confirmLabel: '永久刪除',
                      danger: true,
                    });
                    if (ok) await run(erase(m));
                  }}
                />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}
