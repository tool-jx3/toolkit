/** 預覽欄：題目紙、檢查、匯出與列印 */
import { Dices, Printer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { makeCanvas } from '@/core/image';
import { Button, Checkbox, ExportPanel, type ExportSettings, Stage, Toggle, useToast } from '@/ui';
import { CheckPanel } from './CheckPanel';
import { exportSheet, printSheets } from './exporting';
import { useFontTick, useSheetFonts } from './fonts';
import type { Puzzle } from './make';
import type { Doc } from './model';
import { type Ctx, canvasMeasure, layoutSheet, paintSheet } from './sheet';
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

function PrintRow({ disabled }: { disabled: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const run = async (key: string, withAnswer: boolean) => {
    setBusy(key);
    try {
      await printSheets(docNow(), withAnswer);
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
    <fieldset
      className="m-0 flex min-w-0 flex-wrap items-center gap-2 border-0 p-0"
      aria-label={S.print.label}
      data-testid="print"
    >
      <span className="text-sm font-medium text-fg">{S.print.label}</span>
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
          disabled={disabled || !!busy}
          onClick={() => void run(key, withAnswer)}
        >
          {label}
        </Button>
      ))}
    </fieldset>
  );
}

function ExportArea({ doc: d, ready }: { doc: Doc; ready: boolean }) {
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
  const settings: ExportSettings = { format, fps: 10, plays: 0, scale, quantize: false };
  /* 作業或透明底變了：上次匯出的結果作廢 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只要一個新的鍵
  const version = useMemo(() => ({}), [d, transparent]);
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
          <PrintRow disabled={!ready} />
        </div>
      }
      onExport={(s, ctx) => exportSheet(docNow(), s.format, { transparent, scale: s.scale }, ctx)}
    />
  );
}

export function Preview({ puzzle, pending }: { puzzle: Puzzle | null; pending: boolean }) {
  const d = useDoc((s) => s.data);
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
      {puzzle ? <CheckPanel puzzle={puzzle} pending={pending} /> : null}
      <ExportArea doc={d} ready={!!puzzle} />
    </div>
  );
}
