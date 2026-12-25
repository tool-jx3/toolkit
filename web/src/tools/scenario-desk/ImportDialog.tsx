/** 匯入：選檔 → 先看會分成哪幾頁 → 開新的劇本，或接在目前這一頁後面 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Dialog,
  Field,
  FileDrop,
  Notice,
  ProgressBar,
  Segmented,
  TextArea,
  useToast,
} from '@/ui';
import {
  ACCEPT,
  ImportError,
  levelsIn,
  type Opened,
  openFile,
  place,
  roomFor,
  splitPages,
  type Where,
} from './importing';
import { keepAll } from './library';
import { LIMITS } from './model';
import { readText } from './read/plain';
import { blocksText } from './text';

export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="匯入"
      size="lg"
    >
      {open ? <Import onClose={onClose} /> : null}
    </Dialog>
  );
}

function Import({ onClose }: { onClose: () => void }) {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState('');
  const [pasted, setPasted] = useState('');
  const turn = useRef(0);
  useEffect(() => () => void turn.current++, []);
  const read = async ([file]: File[]) => {
    if (!file) return;
    const mine = ++turn.current;
    const stale = () => mine !== turn.current;
    setError('');
    setBusy({ done: 0, total: 0 });
    try {
      const r = await openFile(
        file,
        (done, total) => {
          if (!stale()) setBusy({ done, total });
        },
        stale,
      );
      if (!stale()) setOpened(r);
    } catch (e) {
      if (!stale()) setError(e instanceof ImportError ? e.message : '這個檔案讀不出來。');
    } finally {
      if (!stale()) setBusy(null);
    }
  };
  if (opened?.kind === 'backup')
    return <Backup opened={opened} onBack={() => setOpened(null)} onClose={onClose} />;
  if (opened) return <Preview opened={opened} onBack={() => setOpened(null)} onClose={onClose} />;
  return (
    <div className="flex flex-col gap-4">
      <FileDrop
        accept={ACCEPT}
        filterByAccept={false}
        paste="off"
        clickable
        disabled={!!busy}
        label="把檔案拖到這裡"
        hint="PDF、Word（docx）、網頁、Markdown、文字檔、劇本排版台的原稿，或這個工具的備份"
        onFiles={read}
      />
      {busy ? (
        <ProgressBar
          value={busy.total ? busy.done / busy.total : null}
          label={busy.total ? `讀了 ${busy.done}／${busy.total} 頁` : '讀取檔案'}
        />
      ) : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <Field label="或貼上文字" hint="「第一章」「■ 書庫」這樣的行會當成標題。">
        <TextArea rows={6} value={pasted} onChange={(e) => setPasted(e.target.value)} />
      </Field>
      <Button
        className="self-end"
        disabled={!pasted.trim()}
        onClick={() => setOpened({ kind: 'text', name: '貼上的劇本', read: readText(pasted) })}
      >
        看看怎麼分頁
      </Button>
    </div>
  );
}

const DEPTH_LABELS = ['不分頁', '最大的標題', '前兩層標題', '全部標題'];

function Preview({
  opened,
  onBack,
  onClose,
}: {
  opened: Extract<Opened, { kind: 'text' }>;
  onBack: () => void;
  onClose: () => void;
}) {
  const { read, name } = opened;
  const levels = levelsIn(read.blocks).length;
  const [count, setCount] = useState(Math.min(2, levels));
  const [busy, setBusy] = useState(false);
  const parts = useMemo(() => splitPages(read.blocks, count, name), [read, count, name]);
  const toast = useToast();
  const go = async (where: Where) => {
    setBusy(true);
    try {
      const { bad, pages } = await place(opened, parts, where);
      const lost = parts.length - pages;
      const notes = [
        lost ? `一份劇本最多 ${LIMITS.pages} 頁，後面的 ${lost} 頁沒有放進來。` : '',
        bad ? `有 ${bad} 張圖讀不了，沒有放進來。` : '',
      ].filter(Boolean);
      toast({
        title: `匯入了 ${pages} 頁`,
        description: notes.join('') || undefined,
        tone: notes.length ? 'warning' : 'success',
      });
      onClose();
    } catch {
      toast({ title: '沒有匯入成功，請再試一次', tone: 'danger' });
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-4">
      {levels ? (
        <Field label="用哪些標題分頁">
          <Segmented
            value={String(count)}
            onValueChange={(v) => setCount(Number(v))}
            options={DEPTH_LABELS.slice(0, levels + 1).map((label, i) => ({
              value: String(i),
              label: i > 0 && i === levels ? '全部標題' : label,
            }))}
          />
        </Field>
      ) : (
        <Notice>沒有找到標題，會放成一頁。匯入後可以自己加頁。</Notice>
      )}
      {read.notes.map((n) => (
        <Notice key={n} tone="warning">
          {n}
        </Notice>
      ))}
      <p role="status" className="text-sm text-muted">
        會變成 {parts.length} 頁
      </p>
      {parts.length > roomFor('here') ? (
        <Notice tone="warning">
          {parts.length > LIMITS.pages
            ? `一份劇本最多 ${LIMITS.pages} 頁，後面的 ${parts.length - LIMITS.pages} 頁不會放進來。分頁的標題選少一層，就放得下。`
            : `接在目前這一頁後面的話，這份劇本會超過 ${LIMITS.pages} 頁，只放得下前 ${roomFor('here')} 頁。`}
        </Notice>
      ) : null}
      <ol
        aria-label="匯入後的頁面"
        className="max-h-[45dvh] overflow-y-auto rounded-md border border-border"
      >
        {parts.map((p, i) => {
          const text = blocksText(p.blocks).replace(/\s+/g, ' ').trim();
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: 照順序列出，沒有自己的 id
              key={i}
              style={{ paddingLeft: `${0.75 + p.depth}rem` }}
              className="border-border border-b py-1.5 pr-3 text-sm last:border-b-0"
            >
              <strong className="block truncate">{p.title || '（沒有標題）'}</strong>
              <span className="block truncate text-xs text-muted">
                {text ? `${text.replace(/\s/g, '').length} 字 · ${text.slice(0, 80)}` : '沒有內文'}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onBack} disabled={busy}>
          換一個檔案
        </Button>
        <Button onClick={() => void go('here')} disabled={busy}>
          接在目前這一頁後面
        </Button>
        <Button variant="primary" onClick={() => void go('new')} loading={busy}>
          開一份新的劇本
        </Button>
      </div>
    </div>
  );
}

function Backup({
  opened,
  onBack,
  onClose,
}: {
  opened: Extract<Opened, { kind: 'backup' }>;
  onBack: () => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const { scenarios, lost } = opened;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">
        {scenarios.length
          ? `這個備份裡有 ${scenarios.length} 份劇本。已經在劇本庫裡的會另外存一份，不會蓋掉。`
          : '這個備份裡沒有劇本。'}
      </p>
      {lost ? (
        <Notice tone="danger">{`有 ${lost} 張圖存不進這個瀏覽器，空間可能不夠。`}</Notice>
      ) : null}
      <ul className="max-h-[45dvh] overflow-y-auto rounded-md border border-border">
        {scenarios.map((s) => (
          <li key={s.id} className="border-border border-b px-3 py-2 text-sm last:border-b-0">
            <strong>{s.work.title}</strong>
            <span className="text-muted">{` · ${s.work.pages.length} 頁`}</span>
          </li>
        ))}
      </ul>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onBack} disabled={busy}>
          換一個檔案
        </Button>
        <Button
          variant="primary"
          disabled={!scenarios.length}
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await keepAll(scenarios);
              toast({ title: `還原了 ${scenarios.length} 份劇本`, tone: 'success' });
              onClose();
            } catch {
              toast({ title: '沒有還原成功，瀏覽器的空間可能不夠', tone: 'danger' });
              setBusy(false);
            }
          }}
        >
          放進劇本庫
        </Button>
      </div>
    </div>
  );
}
