/**
 * 「匯出」分頁（規格 F60～F66）：指令（這張、全部的 TXT）、按鈕圖（畫質、PNG、ZIP）、
 * CCFOLIA 房間 ZIP（只有面板；加進既有的房間 ZIP）與自我檢查。
 */
import { Download, FileArchive, FileText, FolderInput, Image as ImageIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { RoomZipProblem } from '@/ccfolia';
import { downloadBlob, downloadText, readAsBytes } from '@/core/files';
import { imageSavesToWait, PENDING_STALLED_NOTICE } from '@/core/storage';
import {
  Button,
  Field,
  FileDrop,
  type IssueItem,
  IssueList,
  Notice,
  Section,
  Segmented,
  TextOutputPanel,
  Toggle,
  useAfterImageSaves,
  useToast,
} from '@/ui';
import {
  appendedName,
  blockedTables,
  fileBase,
  panelExports,
  panelOptions,
  tablesPngZip,
} from './exporting';
import { renderTablePng } from './images';
import { QUALITY_CHOICES, type Quality } from './model';
import { AppendError, appendPanelsToRoomZip, buildPanelRoomZip } from './room';
import { docNow, edit, useCurrentTable, useDoc } from './store';
import { S } from './strings';
import { allCommandsText, commandName, commandText } from './table';

function problemItems(problems: readonly RoomZipProblem[], level: 'error' | 'info'): IssueItem[] {
  return problems.map((p, i) => ({
    level,
    message:
      `${S.output.problems[p.code] ?? p.code}` +
      ('names' in p && p.names.length ? `：${p.names.slice(0, 5).join('、')}` : ''),
    id: `${p.code}-${i}`,
  }));
}

function CommandSection() {
  const t = useCurrentTable();
  const tables = useDoc((s) => s.data.tables);
  const toast = useToast();
  const command = useMemo(() => (t ? commandText(t) : null), [t]);
  const onTxt = () => {
    const { text, skipped } = allCommandsText(tables);
    if (!text) {
      toast({ title: S.output.txtEmpty, tone: 'warning' });
      return;
    }
    downloadText(text, S.output.txtName);
    if (skipped.length)
      toast({
        title: S.output.txtSkipped(skipped.map((x) => commandName(x.name)).join('、')),
        tone: 'warning',
      });
  };
  return (
    <Section title={S.output.commandsSection} persistKey="table-buttons:out-commands">
      <div className="flex flex-col gap-3">
        {t &&
          (command ? (
            <TextOutputPanel
              title={`${S.output.commandFor}：${commandName(t.name)}`}
              text={command}
              font="mono"
              count={(x) => S.command.count(Array.from(x).length)}
              messages={{ copied: S.command.copied }}
            />
          ) : (
            <p className="text-sm text-muted">{S.command.blocked}</p>
          ))}
        <Button variant="secondary" icon={<FileText />} disabled={!tables.length} onClick={onTxt}>
          {S.output.downloadTxt}
        </Button>
      </div>
    </Section>
  );
}

function ImagesSection() {
  const t = useCurrentTable();
  const tables = useDoc((s) => s.data.tables);
  const quality = useDoc((s) => s.data.output.quality);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast({
        title: S.output.failed,
        description: e instanceof Error ? e.message : String(e),
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };
  /* 剛換的按鈕圖片還在存時先等它換上，再用新的內容畫（2026-12-10） */
  const [downloadPngNow, pngWaiting] = useAfterImageSaves(() =>
    t
      ? run(async () => {
          downloadBlob(await renderTablePng(t, quality), `${fileBase(t)}.png`);
        })
      : undefined,
  );
  const [downloadZipNow, zipWaiting] = useAfterImageSaves(() =>
    run(async () => {
      downloadBlob(await tablesPngZip(tables, quality), S.output.zipName);
    }),
  );
  return (
    <Section title={S.output.imagesSection} persistKey="table-buttons:out-images">
      <div className="flex flex-col gap-3">
        <Field label={S.output.quality} hint={S.output.qualityHint}>
          <Segmented<string>
            value={String(quality)}
            onValueChange={(v) =>
              edit((d) => {
                d.output.quality = Number(v) as Quality;
              })
            }
            options={QUALITY_CHOICES.map((q) => ({
              value: String(q),
              label: S.output.qualityLabel(q),
            }))}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={<ImageIcon />}
            disabled={!t || busy}
            loading={pngWaiting}
            onClick={() => void downloadPngNow()}
          >
            {S.output.downloadPng}
          </Button>
          <Button
            variant="secondary"
            icon={<FileArchive />}
            disabled={!tables.length || busy}
            loading={busy || zipWaiting}
            onClick={() => void downloadZipNow()}
          >
            {S.output.downloadZip}
          </Button>
        </div>
      </div>
    </Section>
  );
}

interface RoomResult {
  title: string;
  lines: string[];
  problems: IssueItem[];
}

function RoomSection() {
  const doc = useDoc((s) => s.data);
  const toast = useToast();
  const [busy, setBusy] = useState<'room' | 'append' | null>(null);
  const [result, setResult] = useState<RoomResult | null>(null);
  const [error, setError] = useState('');
  const blocked = useMemo(() => blockedTables(doc), [doc]);
  const noPanels = !doc.panels.length;
  const disabled = noPanels || blocked.length > 0 || busy !== null;
  const setOut = (patch: Partial<typeof doc.output>) =>
    edit((d) => {
      Object.assign(d.output, patch);
    });

  const onRoom = async () => {
    setBusy('room');
    setError('');
    try {
      /* 剛換的按鈕圖片還在存時先寫進內容（沒有時不等；2026-12-10） */
      const wait = imageSavesToWait();
      if (wait && !(await wait)) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
      const d = docNow();
      const out = await buildPanelRoomZip(await panelExports(d, d.output.quality), panelOptions(d));
      downloadBlob(new Blob([out.bytes], { type: 'application/zip' }), S.output.roomName);
      setResult({
        title: S.output.done(S.output.roomName, out.bytes.length),
        lines: [],
        problems: problemItems(out.problems, 'error'),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const onAppend = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setBusy('append');
    setError('');
    try {
      /* 同上（拖放的是要接上去的房間 ZIP，不是加圖：拖放區不登記這段，見下面的 onFiles） */
      const wait = imageSavesToWait();
      if (wait && !(await wait)) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
      const d = docNow();
      const list = await panelExports(d, d.output.quality);
      const r = await appendPanelsToRoomZip(await readAsBytes(file), list, panelOptions(d));
      const name = appendedName(file.name);
      downloadBlob(new Blob([r.bytes], { type: 'application/zip' }), name);
      setResult({
        title: S.output.done(name, r.bytes.length),
        lines: [
          S.output.appendDone(r.originalItems, Object.keys(r.items).length, r.originalFiles),
          S.output.appendImages(r.addedImages.length),
          ...(r.addedToken ? [S.output.appendToken] : []),
          S.output.appendKeep,
        ],
        problems: [
          ...problemItems(r.problems, 'error'),
          ...(r.preexisting.length
            ? [
                { level: 'info' as const, message: S.output.preexisting, id: 'pre' },
                ...problemItems(r.preexisting, 'info'),
              ]
            : []),
        ],
      });
    } catch (e) {
      if (e instanceof AppendError) {
        const m = S.output.appendErrors[e.code];
        setError(typeof m === 'function' ? m(e.detail) : (m ?? e.message));
      } else setError(e instanceof Error ? e.message : String(e));
      toast({ title: S.output.failed, tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Section
      title={S.output.roomSection}
      description={S.output.roomLead}
      persistKey="table-buttons:out-room"
    >
      <div className="flex flex-col gap-3">
        <Field label={S.output.locked} layout="inline">
          <Toggle checked={doc.output.locked} onCheckedChange={(v) => setOut({ locked: v })} />
        </Field>
        <Field label={S.output.memo} layout="inline">
          <Toggle checked={doc.output.memo} onCheckedChange={(v) => setOut({ memo: v })} />
        </Field>
        {noPanels && <Notice tone="info">{S.output.noPanels}</Notice>}
        {blocked.length > 0 && (
          <Notice tone="warning">
            {S.output.blockedTables(blocked.map((t) => commandName(t.name)).join('、'))}
          </Notice>
        )}
        <Button
          variant="primary"
          icon={<Download />}
          disabled={disabled}
          loading={busy === 'room'}
          onClick={onRoom}
        >
          {S.output.exportRoom}
        </Button>
        <div className="flex flex-col gap-2 rounded-md border border-border p-3">
          <h3 className="text-sm font-semibold">{S.output.appendTitle}</h3>
          <p className="text-xs text-muted">{S.output.appendLead}</p>
          <FileDrop
            onFiles={(f) => void onAppend(f)}
            accept=".zip,application/zip"
            label={S.output.appendDrop}
            buttonLabel={S.output.appendPick}
            icon={<FolderInput />}
            paste="off"
            compact
            disabled={disabled}
          />
          {busy === 'append' && <p className="text-xs text-muted">{S.output.building}</p>}
        </div>
        {error && (
          <div data-testid="room-error">
            <Notice tone="danger">{error}</Notice>
          </div>
        )}
        {result && !error && (
          <div className="flex flex-col gap-2" data-testid="room-result">
            <Notice tone="success">{result.title}</Notice>
            {result.lines.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-muted">
                {result.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            )}
            <div>
              <h4 className="text-xs font-semibold">{S.output.checkTitle}</h4>
              <IssueList
                items={result.problems}
                notice={
                  result.problems.some((p) => p.level === 'error')
                    ? null
                    : { tone: 'success', message: S.output.checkOk }
                }
              />
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}

export function OutputTab() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <RoomSection />
      <ImagesSection />
      <CommandSection />
    </div>
  );
}
