/**
 * 預覽欄的「房間 ZIP」（規格 F100～F112）：格式、2 倍、建立 → 匯出前的檢查表 → 下載。
 * 剛加的圖還在存時先等（useAfterImageSaves）。
 */
import { Download, PackageCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import type { RoomZipProblem } from '@/ccfolia';
import { downloadBytes, formatBytes } from '@/core/files';
import {
  Button,
  Dialog,
  Field,
  Notice,
  Section,
  Segmented,
  Toggle,
  useAfterImageSaves,
  useToast,
} from '@/ui';
import { docNow, useView } from './store';
import { S } from './strings';
import { buildLayoutZip, ZipImageMissing, type ZipResult, zipFileName } from './zipExport';
import type { ZipFormat } from './zipPlan';

const problemText = (problems: readonly RoomZipProblem[]) => problems.map((p) => p.code).join('、');

function Summary({ r }: { r: ZipResult }) {
  const rows: [string, string][] = [
    [S.zip.summary.size, formatBytes(r.bytes.length)],
    [S.zip.summary.images, String(r.counts.images)],
    [S.zip.summary.panels, String(r.counts.panels)],
    [S.zip.summary.markers, String(r.counts.markers)],
    [S.zip.summary.scenes, r.counts.scenes ? String(r.counts.scenes) : S.zip.summary.none],
    ...(r.startName ? ([[S.zip.summary.start, r.startName]] as [string, string][]) : []),
    [S.zip.summary.format, r.webp ? S.zip.formats.webp : S.zip.formats.png],
    [
      S.zip.summary.check,
      r.check.ok ? S.zip.checkOk : S.zip.checkBad(problemText(r.check.problems)),
    ],
  ];
  return (
    <dl
      className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm"
      data-testid="zip-summary"
    >
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="min-w-0 break-words text-fg">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function FileTable({ r }: { r: ZipResult }) {
  return (
    <div className="max-h-[45dvh] overflow-auto rounded-md border border-border">
      <table className="w-full min-w-[36rem] text-left text-xs" aria-label={S.zip.table.aria}>
        <thead className="sticky top-0 bg-surface-2 text-muted">
          <tr>
            <th className="px-2 py-1 font-medium">{S.zip.table.role}</th>
            <th className="px-2 py-1 font-medium">{S.zip.table.size}</th>
            <th className="px-2 py-1 font-medium">{S.zip.table.format}</th>
            <th className="px-2 py-1 font-medium">{S.zip.table.bytes}</th>
            <th className="px-2 py-1 font-medium">{S.zip.table.note}</th>
          </tr>
        </thead>
        <tbody data-testid="zip-rows">
          {r.rows.map((row) => (
            <tr key={row.key} className="border-t border-border align-top" data-zip-row={row.key}>
              <td className="px-2 py-1 text-fg">{row.role}</td>
              <td className="whitespace-nowrap px-2 py-1 tabular-nums">
                {row.width} × {row.height}
                {row.width % 24 === 0 && row.height % 24 === 0 ? (
                  <span className="ml-1 text-muted">（{S.zip.grid24}）</span>
                ) : null}
              </td>
              <td className="px-2 py-1">{row.mime.replace('image/', '').toUpperCase()}</td>
              <td className="whitespace-nowrap px-2 py-1 tabular-nums">
                {formatBytes(row.bytes)}
                {row.over ? (
                  <span className="ml-1 rounded-sm bg-danger/15 px-1 text-danger">
                    {S.zip.overBadge}
                  </span>
                ) : null}
              </td>
              <td className="px-2 py-1 text-muted">{row.notes.join('・')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ZipDialog({
  r,
  onClose,
  opener,
}: {
  r: ZipResult | null;
  onClose: () => void;
  opener: HTMLElement | null;
}) {
  const toast = useToast();
  const over = r ? r.rows.filter((x) => x.over && !x.shared).length : 0;
  const save = () => {
    if (!r) return;
    const name = zipFileName();
    downloadBytes(r.bytes, name, 'application/zip');
    toast({ title: S.zip.done(name), tone: 'success', replace: true });
  };
  return (
    <Dialog
      open={r !== null}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title={S.zip.dialogTitle}
      size="xl"
      returnFocus={opener}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {S.zip.close}
          </Button>
          <Button
            variant="primary"
            icon={<Download />}
            onClick={save}
            disabled={!r?.check.ok}
            data-testid="download-zip"
          >
            {S.zip.download}
          </Button>
        </>
      }
    >
      {r ? (
        <div className="flex min-w-0 flex-col gap-3">
          <Summary r={r} />
          {r.webpRequested && !r.webp ? <Notice tone="warning">{S.zip.webpFallback}</Notice> : null}
          {over ? <Notice tone="warning">{S.zip.over(over)}</Notice> : null}
          {r.plan.notes.length ? (
            <Notice tone="info">
              <p className="font-medium">{S.zip.notesTitle}</p>
              <ul className="list-disc pl-4" data-testid="zip-notes">
                {r.plan.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </Notice>
          ) : null}
          <FileTable r={r} />
        </div>
      ) : null}
    </Dialog>
  );
}

export function ZipPanel() {
  const format = useView((s) => s.data.zipFormat);
  const hiDpi = useView((s) => s.data.zipHiDpi);
  const patch = useView((s) => s.patch);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ZipResult | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [build, waiting] = useAfterImageSaves(async () => {
    setBusy(true);
    try {
      setResult(await buildLayoutZip(docNow(), { format, hiDpi }));
    } catch (e) {
      toast({
        title: S.zip.failed,
        description:
          e instanceof ZipImageMissing
            ? S.zip.missing(e.names.join('、'))
            : e instanceof Error
              ? e.message
              : String(e),
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  });
  return (
    <Section title={S.zip.title} persistKey="room-layout:zip" description={S.zip.hint}>
      <Field label={S.zip.format}>
        <Segmented<ZipFormat>
          size="sm"
          value={format}
          onValueChange={(v) => patch({ zipFormat: v })}
          options={[
            { value: 'webp', label: S.zip.formats.webp },
            { value: 'png', label: S.zip.formats.png },
          ]}
        />
      </Field>
      <Field label={S.zip.hiDpi} layout="inline" hint={S.zip.hiDpiHint}>
        <Toggle checked={hiDpi} onCheckedChange={(v) => patch({ zipHiDpi: v })} />
      </Field>
      <div>
        <Button
          ref={opener}
          variant="primary"
          icon={<PackageCheck />}
          loading={busy || waiting}
          onClick={() => void build()}
          data-testid="build-zip"
        >
          {busy ? S.zip.building : S.zip.build}
        </Button>
      </div>
      <ZipDialog r={result} onClose={() => setResult(null)} opener={opener.current} />
    </Section>
  );
}
