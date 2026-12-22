/** 預覽欄：題目紙、檢查、匯出與列印 */
import { Dices, Printer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { makeCanvas } from '@/core/image';
import {
  Button,
  Checkbox,
  ExportPanel,
  type ExportSettings,
  Notice,
  Segmented,
  Stage,
  Toggle,
  useToast,
} from '@/ui';
import { CheckPanel, reportOf } from './CheckPanel';
import { exportSheet, type Paper, printSheets } from './exporting';
import { useFontTick, useSheetFonts } from './fonts';
import type { Puzzle } from './make';
import type { Doc } from './model';
import { type Ctx, canvasMeasure, layoutSheet, paintSheet, smallestPrint } from './sheet';
import {
  docNow,
  FORMAT_IDS,
  type FormatId,
  nextSeed,
  patchView,
  SCALES,
  useDoc,
  useView,
} from './store';
import { S } from './strings';

let probe: Ctx | null = null;
const measureCtx = (): Ctx => {
  probe ??= makeCanvas(1, 1).getContext('2d') as Ctx;
  return probe;
};

function SheetCanvas({ doc: d, puzzle }: { doc: Doc; puzzle: Puzzle }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const answer = useView((s) => s.data.answer);
  const transparent = useView((s) => s.data.transparent);
  const tick = useFontTick((s) => s.tick);
  const [size, setSize] = useState({ width: 1240, height: 1754 });
  const board = useRef('');
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 只用來在字型載好後重排
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const L = layoutSheet(d, puzzle, answer, canvasMeasure(measureCtx(), d));
    const k = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = Math.round(L.width * k);
    canvas.height = Math.round(L.height * k);
    paintSheet(canvas.getContext('2d') as Ctx, d, puzzle, L, { answer, transparent, scale: k });
    board.current = [L.board.x, L.board.y, L.board.cell, L.board.cols, L.board.rows].join(',');
    canvas.dataset.board = board.current;
    canvas.dataset.painted = String(Number(canvas.dataset.painted ?? 0) + 1);
    setSize((s) =>
      s.width === L.width && s.height === L.height ? s : { width: L.width, height: L.height },
    );
  }, [d, puzzle, answer, transparent, tick]);
  return (
    <>
      <Stage
        width={size.width}
        height={size.height}
        backgrounds={[]}
        aria-label={S.preview.label}
        maxViewportHeight="min(62dvh, 860px)"
      >
        <canvas
          ref={ref}
          role="img"
          aria-label={S.preview.label}
          className="block size-full"
          data-testid="sheet"
        />
      </Stage>
      <p className="m-0 text-xs text-muted tabular-nums" data-testid="sheet-size">
        {S.preview.status(size.width, size.height)}
      </p>
    </>
  );
}

/** 印在 A4 上最小的字小於幾 pt 時提醒 */
const SMALL_PT = 7;

function PrintRow({ doc: d, puzzle }: { doc: Doc; puzzle: Puzzle | null }) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const paper = useView((s) => s.data.paper);
  const tick = useFontTick((s) => s.tick);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 只用來在字型載好後重算
  const pt = useMemo(
    () => (puzzle ? smallestPrint(d, puzzle, canvasMeasure(measureCtx(), d)) : 99),
    [d, puzzle, tick],
  );
  const run = async (key: string, withAnswer: boolean) => {
    setBusy(key);
    try {
      await printSheets(docNow(), withAnswer, paper);
    } catch (e) {
      toast({
        title: `${S.print.failed}${e instanceof Error ? e.message : String(e)}`,
        tone: 'danger',
      });
    } finally {
      setBusy('');
    }
  };
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <fieldset
        className="m-0 flex min-w-0 flex-wrap items-center gap-2 border-0 p-0"
        aria-label={S.print.label}
        data-testid="print"
      >
        <span className="text-sm font-medium text-fg">{S.print.label}</span>
        <Segmented<Paper>
          aria-label={S.print.paper}
          size="sm"
          value={paper}
          onValueChange={(v) => patchView({ paper: v })}
          options={(['a4', 'a3'] as const).map((v) => ({ value: v, label: S.print.papers[v] }))}
        />
        {(
          [
            ['both', S.print.both, true],
            ['question', S.print.question, false],
          ] as const
        ).map(([key, label, withAnswer]) => (
          <Button
            key={key}
            size="sm"
            icon={<Printer />}
            loading={busy === key}
            disabled={!puzzle || !!busy}
            onClick={() => void run(key, withAnswer)}
          >
            {label}
          </Button>
        ))}
      </fieldset>
      {pt < SMALL_PT && paper === 'a4' ? (
        <p className="m-0 text-xs text-warning" data-testid="print-small">
          {S.print.small(Math.round(pt * 10) / 10)}
        </p>
      ) : null}
    </div>
  );
}

/** 匯出前看得到的提醒：詞或句子放不下、重複（不擋） */
function ExportWarning({ doc: d, puzzle }: { doc: Doc; puzzle: Puzzle }) {
  const issues = reportOf(d, puzzle).issues.filter((i) => i.level !== 'info');
  if (!issues.length) return null;
  return (
    <Notice tone="warning">
      <span className="block" data-testid="export-warning">
        {S.warn.title}
        {issues.map((i) => (
          <span key={String(i.message)} className="block break-words">
            {i.message}
          </span>
        ))}
      </span>
    </Notice>
  );
}

function ExportArea({
  doc: d,
  puzzle,
  pending,
}: {
  doc: Doc;
  puzzle: Puzzle | null;
  pending: boolean;
}) {
  /* 換了一種謎題、第一張還在做時也可以按：匯出會等它做好 */
  const ready = !!puzzle || pending;
  const format = useView((s) => s.data.format);
  const scale = useView((s) => s.data.scale);
  const transparent = useView((s) => s.data.transparent);
  const sized = format === 'question' || format === 'answer' || format === 'bundle';
  const formats = FORMAT_IDS.map((id) => ({
    id,
    label: S.formats[id],
    description: S.formats[`${id}Desc`],
    disabled: !ready,
    sized: id !== 'html' && id !== 'gm',
  }));
  const now = useDoc((s) => s.data);
  const settings: ExportSettings = { format, fps: 10, plays: 0, scale, quantize: false };
  /* 作業或透明底變了：上次匯出的結果作廢（題目做好不算，等它做好的匯出才不會被清掉） */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只要一個新的鍵
  const version = useMemo(() => ({}), [now, transparent]);
  const [size, setSize] = useState({ width: 1240, height: 1754 });
  /* 匯出的尺寸：高度照內容（用已經量過的字型） */
  const tick = useFontTick((s) => s.tick);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 只用來在字型載好後重算
  useEffect(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="sheet"]');
    if (!canvas?.width) return;
    setSize({ width: 1240, height: Math.round((canvas.height * 1240) / canvas.width) });
  }, [d, format, tick, ready]);
  return (
    <ExportPanel
      title={S.exportTitle}
      headerShortcut
      formats={formats}
      baseSize={size}
      scaleOptions={SCALES}
      settings={settings}
      onSettingsChange={(n) => patchView({ format: n.format as FormatId, scale: n.scale })}
      resetKey={version}
      extra={
        <div className="flex min-w-0 flex-col gap-3">
          {sized ? (
            <div className="flex min-w-0 flex-col gap-1">
              <Checkbox
                checked={transparent}
                onCheckedChange={(v) => patchView({ transparent: v })}
                label={S.formats.transparent}
              />
              <p className="m-0 text-xs text-muted">{S.formats.transparentHint}</p>
            </div>
          ) : null}
          <PrintRow doc={d} puzzle={puzzle} />
          {puzzle ? <ExportWarning doc={d} puzzle={puzzle} /> : null}
        </div>
      }
      onExport={(s, ctx) => exportSheet(docNow(), s.format, { transparent, scale: s.scale }, ctx)}
    />
  );
}

export function Preview({
  puzzle,
  doc: d,
  pending,
  old,
}: {
  puzzle: Puzzle | null;
  /** 和這張題目一致的作業（題目重做中時是上一張的設定） */
  doc: Doc;
  pending: boolean;
  old: boolean;
}) {
  const answer = useView((s) => s.data.answer);
  useSheetFonts(d, puzzle);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex min-h-8 flex-wrap items-center gap-x-4 gap-y-2">
        <Toggle
          checked={answer}
          onCheckedChange={(v) => patchView({ answer: v })}
          label={S.preview.answer}
        />
        {d.kind === 'nonogram' ? null : (
          <Button size="sm" icon={<Dices />} onClick={() => nextSeed()} data-testid="again">
            {S.seed.next}
          </Button>
        )}
        <span className="text-xs text-muted" role="status" data-testid="making">
          {pending ? S.preview.making : ''}
        </span>
      </div>
      {puzzle ? (
        <div className="flex min-w-0 flex-col gap-1.5">
          <SheetCanvas doc={d} puzzle={puzzle} />
        </div>
      ) : (
        <p
          className="tk-desk m-0 rounded-md border border-dashed border-border-strong px-3 py-16 text-center text-sm text-fg"
          data-testid="preview-empty"
        >
          {pending
            ? S.preview.making
            : d.kind === 'words' || d.kind === 'nonogram'
              ? S.preview.empty[d.kind]
              : S.preview.empty.other}
        </p>
      )}
      {puzzle ? <CheckPanel doc={d} puzzle={puzzle} pending={pending} old={old} /> : null}
      <ExportArea doc={d} puzzle={puzzle} pending={pending} />
    </div>
  );
}
