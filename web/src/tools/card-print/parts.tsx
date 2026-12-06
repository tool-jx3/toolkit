/**
 * 兩個分頁共用的小元件：數字欄（放開才記一步）、紙張、雙面的偏移校正、換張紙的按鈕、匯出按鈕與進度。
 */
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  Button,
  Field,
  FieldRow,
  IconButton,
  NumberInput,
  ProgressBar,
  Segmented,
  Select,
} from '@/ui';
import { CUSTOM, OFFSET_MAX, PAPER_MAX, PAPER_MIN, PAPERS, type PaperSetting } from './model';
import { gesture } from './store';
import { S } from './strings';

export function MmField({
  label,
  value,
  onChange,
  min,
  max,
  step = 0.5,
  hint,
  precision = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  hint?: ReactNode;
  precision?: number;
}) {
  return (
    <Field label={label} hint={hint}>
      <NumberInput
        value={value}
        min={min}
        max={max}
        step={step}
        precision={precision}
        unit="mm"
        onChange={gesture.live(onChange)}
        onCommit={gesture.commit}
      />
    </Field>
  );
}

/** 紙張：預設集＋（自訂時）寬高＋（可以選時）方向 */
export function PaperFields({
  value,
  onChange,
  extra = [],
  orientation = true,
}: {
  value: PaperSetting;
  onChange: (patch: Partial<PaperSetting>) => void;
  extra?: readonly string[];
  orientation?: boolean;
}) {
  const ids = [...PAPERS.map((p) => p.id), ...extra, CUSTOM];
  return (
    <>
      <Field label={S.paper}>
        <Select
          value={value.preset}
          onValueChange={(preset) => onChange({ preset })}
          options={ids.map((id) => ({ value: id, label: S.paperLabels[id] ?? id }))}
          data-testid="paper"
        />
      </Field>
      {value.preset === CUSTOM ? (
        <FieldRow columns={2}>
          <MmField
            label={S.width}
            value={value.w}
            min={PAPER_MIN}
            max={PAPER_MAX}
            step={1}
            onChange={(w) => onChange({ w })}
          />
          <MmField
            label={S.height}
            value={value.h}
            min={PAPER_MIN}
            max={PAPER_MAX}
            step={1}
            onChange={(h) => onChange({ h })}
          />
        </FieldRow>
      ) : null}
      {orientation ? (
        <Field label={S.orientation}>
          <Segmented
            value={value.orientation}
            onValueChange={(o) => onChange({ orientation: o })}
            options={[
              { value: 'portrait', label: S.orientations.portrait },
              { value: 'landscape', label: S.orientations.landscape },
            ]}
          />
        </Field>
      ) : null}
    </>
  );
}

/** 雙面的偏移校正（從正面看：往右、往下是正的） */
export function OffsetFields({
  x,
  y,
  onChange,
  calibration,
}: {
  x: number;
  y: number;
  onChange: (patch: { offsetX?: number; offsetY?: number }) => void;
  calibration: ReactNode;
}) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0" data-testid="offset">
      <legend className="mb-1 p-0 font-medium text-sm">{S.offset}</legend>
      <FieldRow columns={2}>
        <MmField
          label={S.offsetX}
          value={x}
          min={-OFFSET_MAX}
          max={OFFSET_MAX}
          step={0.1}
          onChange={(v) => onChange({ offsetX: v })}
        />
        <MmField
          label={S.offsetY}
          value={y}
          min={-OFFSET_MAX}
          max={OFFSET_MAX}
          step={0.1}
          onChange={(v) => onChange({ offsetY: v })}
        />
      </FieldRow>
      <p className="m-0 text-muted text-xs">{S.offsetHint}</p>
      {calibration}
    </fieldset>
  );
}

/** 第幾張紙＋上一張、下一張 */
export function SheetNav({
  index,
  total,
  onChange,
  children,
}: {
  index: number;
  total: number;
  onChange: (i: number) => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" data-testid="sheet-nav">
      <IconButton
        label={S.prevSheet}
        icon={<ChevronLeft />}
        onClick={() => onChange(index - 1)}
        disabled={index <= 0}
        size="sm"
      />
      <span className="min-w-[7em] text-center text-sm tabular-nums" aria-live="polite">
        {S.sheetNav(index + 1, Math.max(1, total))}
      </span>
      <IconButton
        label={S.nextSheet}
        icon={<ChevronRight />}
        onClick={() => onChange(index + 1)}
        disabled={index >= total - 1}
        size="sm"
      />
      <div className="ml-auto flex min-w-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export interface ExportState {
  running: boolean;
  done: number;
  total: number;
}

/** 下載按鈕；產生中顯示進度與取消 */
export function ExportBar({
  label,
  state,
  onExport,
  onCancel,
  disabled,
  note,
}: {
  label: string;
  state: ExportState;
  onExport: () => void;
  onCancel: () => void;
  disabled?: boolean;
  note?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="export-bar">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button
          variant="primary"
          icon={<Download />}
          onClick={onExport}
          disabled={disabled || state.running}
          loading={state.running}
          wrap
        >
          {label}
        </Button>
        {state.running ? (
          <Button variant="ghost" icon={<X />} onClick={onCancel}>
            {S.cancel}
          </Button>
        ) : null}
        {note ? <span className="min-w-0 text-muted text-sm">{note}</span> : null}
      </div>
      {state.running ? (
        <ProgressBar
          value={state.total ? state.done / state.total : null}
          label={S.exporting}
          valueText={state.total ? S.exportProgress(state.done, state.total) : undefined}
        />
      ) : null}
    </div>
  );
}
