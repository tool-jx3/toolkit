/** 匯出：備份、CCFOLIA 劇本文字、網頁、列印、文字、劇本排版台 */
import { Archive, Copy, Download, Printer } from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { copyText, downloadBytes, downloadText, safeFileName } from '@/core/files';
import { pageImageSaves } from '@/core/storage';
import {
  Button,
  Checkbox,
  Dialog,
  Field,
  SECTION_TITLE_CLASS,
  Segmented,
  Toggle,
  useToast,
} from '@/ui';
import {
  forPlayers,
  noteCards,
  printScenario,
  toHtml,
  toMarkdown,
  toRoomZip,
  toText,
  toTypesetter,
} from './exporting';
import { fileDate } from './LibraryDialog';
import { backupBytes } from './library';
import { CARD_KINDS, CARD_NAMES, type CardKind } from './model';
import { scenarioNow, useDesk, useWork } from './store';

export function ExportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="匯出"
      size="lg"
    >
      {open ? <Export /> : null}
    </Dialog>
  );
}

const fileName = (title: string) => safeFileName(title, { fallback: '劇本' });

/** 存這一份的備份 */
export async function downloadBackup(): Promise<void> {
  await pageImageSaves().settled();
  const s = scenarioNow();
  downloadBytes(
    await backupBytes([s]),
    `${fileName(s.work.title)}-${fileDate()}.zip`,
    'application/zip',
  );
}

function Block({ title, about, children }: { title: string; about: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-2.5 border-border border-t pt-4 first:border-t-0 first:pt-0"
    >
      <div>
        <h3 className={SECTION_TITLE_CLASS}>{title}</h3>
        <p className="text-sm text-muted">{about}</p>
      </div>
      {children}
    </section>
  );
}

function Export() {
  const [busy, setBusy] = useState('');
  const [players, setPlayers] = useState(false);
  const [kinds, setKinds] = useState<ReadonlySet<CardKind>>(
    () => new Set<CardKind>(['desc', 'line', 'info', 'secret']),
  );
  const [scope, setScope] = useState<'all' | 'page'>('all');
  const page = useDesk((s) => s.page);
  const docs = useDesk((s) => s.docs);
  const work = useWork((s) => s.data);
  const toast = useToast();
  const cards = useMemo(
    () => noteCards({ id: '', work, docs, sent: {}, page }, kinds, scope === 'page' ? page : null),
    [work, docs, page, kinds, scope],
  );
  const now = () => (players ? forPlayers(scenarioNow()) : scenarioNow());
  const run = (name: string, job: () => Promise<unknown>) => async () => {
    setBusy(name);
    try {
      await pageImageSaves().settled();
      await job();
    } catch {
      toast({ title: '沒有匯出成功，請再試一次', tone: 'danger' });
    } finally {
      setBusy('');
    }
  };
  const copied = async (text: string, done: string) => {
    const ok = await copyText(text);
    toast({
      title: ok ? done : '瀏覽器不讓網頁寫入剪貼簿，請改用下載',
      tone: ok ? 'success' : 'danger',
    });
  };
  const name = fileName(work.title);
  return (
    <div className="flex flex-col gap-4">
      <Block
        title="備份"
        about="之後可以用「匯入」開回來，圖片也在裡面。Discord 的網址不會放進去。"
      >
        <Button
          variant="primary"
          className="self-start"
          icon={<Archive />}
          loading={busy === 'backup'}
          onClick={run('backup', downloadBackup)}
        >
          存成備份檔
        </Button>
      </Block>
      <Block
        title="CCFOLIA 劇本文字"
        about="把卡片變成房間 ZIP。在 CCFOLIA 的房間裡讀入，就會多出這些劇本文字，按一下就用說話者的名字和立繪送出，房間原本的東西不變。"
      >
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {CARD_KINDS.map((k) => (
            <Checkbox
              key={k}
              label={CARD_NAMES[k]}
              checked={kinds.has(k)}
              onCheckedChange={(on) => {
                const next = new Set(kinds);
                if (on) next.add(k);
                else next.delete(k);
                setKinds(next);
              }}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            aria-label="哪些頁的卡片"
            value={scope}
            onValueChange={setScope}
            options={[
              { value: 'all', label: '全部的頁' },
              { value: 'page', label: '只有這一頁' },
            ]}
          />
          <Button
            icon={<Download />}
            disabled={!cards.length}
            loading={busy === 'room'}
            onClick={run('room', async () => {
              const { bytes, lost } = await toRoomZip(scenarioNow(), cards);
              downloadBytes(bytes, `${name}-劇本文字.zip`, 'application/zip');
              if (lost)
                toast({
                  title: `有 ${lost} 張立繪放不進去`,
                  description: '請把那張圖換成 PNG、JPEG 或 WebP。',
                  tone: 'warning',
                });
            })}
          >
            {`下載房間 ZIP（${cards.length} 則）`}
          </Button>
        </div>
      </Block>
      <Block title="網頁、列印與文字" about="網頁是一個檔案，用瀏覽器就能看，卡片也有複製鈕。">
        <Field
          label="給玩家看的版本"
          layout="inline"
          hint="不放主持人專用的框、祕密與指令卡片，也不放流程圖。"
        >
          <Toggle checked={players} onCheckedChange={setPlayers} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Download />}
            loading={busy === 'html'}
            onClick={run('html', async () =>
              downloadText(await toHtml(now(), players), `${name}.html`, 'text/html'),
            )}
          >
            網頁
          </Button>
          <Button
            icon={<Printer />}
            loading={busy === 'print'}
            onClick={run('print', () => printScenario(now(), players))}
          >
            列印或存成 PDF
          </Button>
          <Button
            icon={<Download />}
            onClick={run('txt', async () =>
              downloadText(toText(now()), `${name}.txt`, 'text/plain'),
            )}
          >
            文字檔
          </Button>
          <Button
            icon={<Download />}
            onClick={run('md', async () =>
              downloadText(toMarkdown(now()), `${name}.md`, 'text/markdown'),
            )}
          >
            Markdown
          </Button>
        </div>
      </Block>
      <Block
        title="排成書頁"
        about="複製後貼到「劇本排版台」，標題、台詞、情報與檢定會變成對應的樣式，再排成 A4 的書頁。圖片要另外放。"
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button
            icon={<Copy />}
            onClick={() => void copied(toTypesetter(now()), '已複製，到劇本排版台貼上')}
          >
            複製給劇本排版台
          </Button>
          <a
            className="text-accent text-sm underline focus-visible:focus-ring"
            href="../scenario-editor/"
          >
            打開劇本排版台
          </a>
        </div>
      </Block>
    </div>
  );
}
