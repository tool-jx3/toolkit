/**
 * 房間 ZIP 的壓小（F120～F130）：選項、試算與下載、前後對照表。房間模式的「壓小」分頁。
 */
import { Download, Gauge } from 'lucide-react';
import { useMemo } from 'react';
import { formatBytes } from '@/core/files';
import { Button, cn, Field, Notice, Select, Toggle, Tooltip } from '@/ui';
import {
  MAX_EDGE_CHOICES,
  type MaxEdge,
  type SlimRow,
  type SlimVerdict,
  sanitizeSlimOptions,
  WEBP_THRESHOLD_CHOICES,
  type WebpThreshold,
} from './slim';
import { sanitizeSettings, useSettings, useSlimOptions, useSlimView, useWorkspace } from './store';
import { S } from './strings';
import { slimKey } from './workflows';

const VERDICT_CLASS: Record<SlimVerdict, string> = {
  unused: 'bg-danger-soft text-danger',
  webp: 'bg-success-soft text-success',
  larger: 'bg-surface-3 text-muted',
  small: 'bg-surface-3 text-muted',
  'no-convert': 'bg-surface-3 text-muted',
  'no-webp': 'bg-surface-3 text-muted',
  animated: 'bg-warning-soft text-warning',
  hidden: 'bg-warning-soft text-warning',
  protected: 'bg-warning-soft text-warning',
  recolor: 'bg-accent-soft text-accent',
  unreadable: 'bg-surface-3 text-muted',
  data: 'bg-accent-soft text-accent',
  other: 'bg-surface-3 text-muted',
};

/** 門檻的字（「未滿 300 KB」） */
const THRESHOLD_TEXT: Record<WebpThreshold, string> = {
  all: '0 B',
  '300k': '300 KB',
  '1m': '1 MB',
  off: '',
};

const resized = (r: SlimRow) =>
  r.verdict === 'webp' &&
  !!r.outSize &&
  !!r.size &&
  (r.outSize.width !== r.size.width || r.outSize.height !== r.size.height);

/** 64 位十六進位的檔名縮短成「前 8 位…後 4 位.副檔名」（滑過看全名） */
export function shortName(path: string): string {
  const m = /^(.*\/)?([0-9a-f]{64})(\.[^.]+)$/i.exec(path);
  return m ? `${m[1] ?? ''}${m[2].slice(0, 8)}…${m[2].slice(-4)}${m[3]}` : path;
}

function verdictLabel(r: SlimRow): string {
  return resized(r) ? S.slimVerdictResized : S.slimVerdicts[r.verdict];
}

export function SlimPanel({ busy, onRun }: { busy: boolean; onRun: (download: boolean) => void }) {
  const optionsData = useSlimOptions((s) => s.data);
  const options = useMemo(() => sanitizeSlimOptions(optionsData), [optionsData]);
  const patch = useSlimOptions((s) => s.patch);
  const view = useSlimView((s) => s.view);
  const settingsData = useSettings((s) => s.data);
  const assets = useWorkspace((s) => s.assets);
  const zip = useWorkspace((s) => s.zip);
  const mode = useWorkspace((s) => s.mode);
  const stale = useMemo(
    () => !!view && slimKey({ zip, assets }, sanitizeSettings(settingsData), options) !== view.key,
    [view, settingsData, options, assets, zip],
  );
  const rows = useMemo(
    () =>
      view
        ? [...view.rows].sort((a, b) => b.before - a.before || a.name.localeCompare(b.name))
        : [],
    [view],
  );
  const totals = useMemo(() => {
    const t = { before: 0, after: 0, dropped: 0, webp: 0, resized: 0, saves: 0 };
    for (const r of rows) {
      t.before += r.before;
      t.after += r.after;
      if (r.verdict === 'unused') t.dropped++;
      if (r.verdict === 'webp') t.webp++;
      if (resized(r)) t.resized++;
      if (r.saves) t.saves += r.saves.snapshots + r.saves.savedatas;
    }
    return t;
  }, [rows]);
  const threshold = THRESHOLD_TEXT[view?.options.webp ?? options.webp];

  return (
    <div className="flex flex-col gap-3 pt-2" data-testid="slim-panel">
      <p className="m-0 text-sm text-muted">{S.slimIntro}</p>
      <fieldset className="m-0 grid min-w-0 gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold">{S.slimOptions}</legend>
        <Field label={S.slimDropUnused} hint={S.slimDropUnusedHint} layout="inline">
          <Toggle
            checked={options.dropUnused}
            onCheckedChange={(dropUnused) => patch({ dropUnused })}
          />
        </Field>
        <Field label={S.slimDropSaves} hint={S.slimDropSavesHint} layout="inline">
          <Toggle
            checked={options.dropSaves}
            onCheckedChange={(dropSaves) => patch({ dropSaves })}
          />
        </Field>
        <Field label={S.slimWebp} hint={S.slimWebpHint}>
          <Select<WebpThreshold>
            value={options.webp}
            onValueChange={(webp) => patch({ webp })}
            options={WEBP_THRESHOLD_CHOICES.map((v) => ({ value: v, label: S.slimWebpOptions[v] }))}
          />
        </Field>
        <Field label={S.slimMaxEdge} hint={S.slimMaxEdgeHint}>
          <Select
            value={String(options.maxEdge)}
            onValueChange={(v) => patch({ maxEdge: Number(v) as MaxEdge })}
            disabled={options.webp === 'off'}
            options={MAX_EDGE_CHOICES.map((v) => ({
              value: String(v),
              label: S.slimMaxEdgeOptions[v],
            }))}
          />
        </Field>
      </fieldset>
      <p className="m-0 text-xs text-muted">{S.slimRecolorNote}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Tooltip content={S.slimRunHint}>
          <Button
            icon={<Gauge />}
            onClick={() => onRun(false)}
            disabled={busy || mode !== 'room'}
            data-testid="slim-run"
          >
            {S.slimRun}
          </Button>
        </Tooltip>
        <Button
          variant="primary"
          icon={<Download />}
          onClick={() => onRun(true)}
          disabled={busy || mode !== 'room'}
          data-testid="slim-download"
        >
          {view && !stale ? S.slimDownloadSized(view.zipAfter) : S.slimDownload}
        </Button>
      </div>
      {view && !view.webp && view.options.webp !== 'off' ? (
        <Notice tone="warning">{S.slimNoWebp}</Notice>
      ) : null}
      {stale ? <Notice tone="warning">{S.slimStale}</Notice> : null}
      {view ? (
        <>
          <div
            className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-lg border border-border bg-surface px-3 py-2"
            data-testid="slim-summary"
          >
            <span className="text-sm">
              <span className="text-muted">{S.slimSummaryZip}：</span>
              <strong className="tabular-nums">
                {S.slimSummaryZipValue(view.zipBefore, view.zipAfter)}
              </strong>
            </span>
            <span
              className={cn(
                'text-sm tabular-nums',
                view.zipAfter < view.zipBefore ? 'text-success' : 'text-warning',
              )}
            >
              {S.slimSummaryChange(view.zipBefore, view.zipAfter)}
            </span>
            <span className="text-xs text-muted">{S.slimSummaryCounts(totals)}</span>
          </div>
          <div className="max-h-[min(560px,70dvh)] min-w-0 overflow-auto rounded-lg border border-border bg-surface">
            <table className="w-full border-collapse text-sm" data-testid="slim-table">
              <caption className="sr-only">{S.slimTable}</caption>
              <thead className="sticky top-0 z-10 bg-surface-2">
                <tr className="text-left text-xs text-muted">
                  <th scope="col" className="px-2 py-1.5 font-semibold">
                    {S.slimCols.name}
                  </th>
                  <th scope="col" className="px-2 py-1.5 font-semibold whitespace-nowrap">
                    {S.slimCols.verdict}
                  </th>
                  <th scope="col" className="px-2 py-1.5 font-semibold max-sm:hidden">
                    {S.slimCols.detail}
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-1.5 text-right font-semibold whitespace-nowrap max-sm:hidden"
                  >
                    {S.slimCols.before}
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-1.5 text-right font-semibold whitespace-nowrap max-sm:hidden"
                  >
                    {S.slimCols.after}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.name}
                    className="border-t border-border align-top"
                    data-testid="slim-row"
                    data-verdict={r.verdict}
                  >
                    <td
                      className="max-w-[12rem] min-w-[6.5rem] px-2 py-1.5 font-mono text-xs [overflow-wrap:anywhere]"
                      title={
                        r.outName && r.outName !== r.name
                          ? `${r.name}\n${S.slimRenamedTo(r.outName)}`
                          : r.name
                      }
                      data-name={r.name}
                    >
                      {shortName(r.name)}
                      {/* 窄畫面：大小接在檔名底下（兩個大小欄藏起來） */}
                      <span className="mt-0.5 block font-ui whitespace-nowrap text-muted tabular-nums sm:hidden">
                        {S.slimSizes(formatBytes(r.before), formatBytes(r.after))}
                      </span>
                    </td>
                    <td className="px-2 py-1.5">
                      <span
                        className={cn(
                          'inline-block rounded-sm px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap',
                          VERDICT_CLASS[r.verdict],
                        )}
                      >
                        {verdictLabel(r)}
                      </span>
                      {/* 窄畫面：內容接在判定底下（內容欄藏起來） */}
                      <span className="mt-1 block text-xs text-muted sm:hidden">
                        {S.slimDetail(r, threshold)}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-xs text-muted max-sm:hidden">
                      {S.slimDetail(r, threshold)}
                    </td>
                    <td className="px-2 py-1.5 text-right text-xs whitespace-nowrap tabular-nums max-sm:hidden">
                      {formatBytes(r.before)}
                    </td>
                    <td
                      className={cn(
                        'px-2 py-1.5 text-right text-xs whitespace-nowrap tabular-nums max-sm:hidden',
                        r.after < r.before && 'text-success',
                      )}
                    >
                      {formatBytes(r.after)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-border font-semibold" data-testid="slim-total">
                  <th scope="row" colSpan={2} className="px-2 py-1.5 text-left text-xs">
                    {S.slimTotal(rows.length)}
                    <span className="mt-0.5 block tabular-nums sm:hidden">
                      {S.slimSizes(formatBytes(totals.before), formatBytes(totals.after))}
                    </span>
                  </th>
                  <td className="max-sm:hidden" />
                  <td className="px-2 py-1.5 text-right text-xs whitespace-nowrap tabular-nums max-sm:hidden">
                    {formatBytes(totals.before)}
                  </td>
                  <td className="px-2 py-1.5 text-right text-xs whitespace-nowrap tabular-nums max-sm:hidden">
                    {formatBytes(totals.after)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      ) : (
        <p className="m-0 rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
          {S.slimEmpty}
        </p>
      )}
    </div>
  );
}
