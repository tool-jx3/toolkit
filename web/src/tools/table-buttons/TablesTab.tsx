/**
 * 「隨機表」分頁（規格 F10～F18）：表的清單、表名、骰子算式、骰值與結果、檢查、讀入。
 */

import {
  ArrowDownNarrowWide,
  CircleAlert,
  CircleCheck,
  Copy,
  FileText,
  ListPlus,
  Plus,
  Sparkles,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react';
import { memo, useMemo, useRef, useState } from 'react';
import { decodeText, pickFiles, readAsBytes } from '@/core/files';
import { toDiced } from '@/core/rolltable';
import {
  Button,
  Chips,
  Dialog,
  Field,
  IconButton,
  type IssueItem,
  IssueList,
  Section,
  Segmented,
  SortableList,
  TextArea,
  TextInput,
  useConfirm,
  useToast,
} from '@/ui';
import { MyTablesButton } from '@/ui/MyTablesButton';
import {
  addRow,
  addTable,
  duplicateTable,
  fillMissing,
  importTables,
  loadExample,
  moveTable,
  removeRow,
  removeTable,
  sortTableRows,
  updateTable,
} from './actions';
import { DICE_PRESETS } from './dice';
import { oneLine } from './lines';
import { LIMITS, ROW_MAX, type RollRow, type RollTable, TABLE_MAX, TOOL_ID } from './model';
import { docNow, gesture, selectTable, useCurrentTable, useDoc, useView } from './store';
import { S } from './strings';
import { checkTable, formatValues, parseImport, type TableCheck, type TableIssue } from './table';

export const pct = (p: number): string => {
  const v = p * 100;
  if (v === 0) return '0%';
  if (v < 0.1) return '<0.1%';
  return `${v >= 10 ? v.toFixed(1) : v.toFixed(2)}%`.replace(/\.?0+%$/, '%');
};

/** 檢查結果 → 文字 */
export function issueText(i: TableIssue, check: TableCheck): string {
  const values = formatValues(i.values ?? [], check.spec);
  switch (i.code) {
    case 'dice':
      return S.issue.dice;
    case 'no-rows':
      return S.issue['no-rows'];
    case 'range-empty':
    case 'range-syntax':
    case 'range-reversed':
    case 'range-wide':
    case 'empty-text':
      return S.issue[i.code](i.row ?? 0);
    case 'outside':
      return S.issue.outside(i.row ?? 0, values, check.spec?.code ?? '');
    case 'duplicate':
      return S.issue.duplicate(i.row ?? 0, values, i.other ?? 0);
    case 'missing':
      return S.issue.missing(values);
    case 'empty-name':
      return S.issue['empty-name'];
  }
}

export function issueItems(check: TableCheck): IssueItem[] {
  return check.issues.map((i, n) => ({
    level: i.level,
    message: issueText(i, check),
    id: `${i.code}-${i.rowId ?? ''}-${n}`,
  }));
}

/* ---------- 表的清單 ---------- */

function StatusIcon({ check }: { check: TableCheck }) {
  const error = !check.ok;
  const warn = check.issues.some((i) => i.level === 'warning');
  const label = error ? S.list.status.error : warn ? S.list.status.warning : S.list.status.ok;
  const Icon = error ? CircleAlert : warn ? TriangleAlert : CircleCheck;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={error ? 'text-danger' : warn ? 'text-warning' : 'text-success'}
    >
      <Icon className="size-4" aria-hidden />
    </span>
  );
}

function TableList() {
  const tables = useDoc((s) => s.data.tables);
  const cur = useCurrentTable();
  const confirm = useConfirm();
  const toast = useToast();
  const panels = useDoc((s) => s.data.panels);
  const full = tables.length >= TABLE_MAX;
  const onRemove = async (t: RollTable) => {
    const n = panels.filter((p) => p.tableId === t.id).length;
    if (n > 0) {
      const ok = await confirm({
        ...S.list.removeConfirm(t.name || S.untitledTable, n),
        danger: true,
      });
      if (!ok) return;
    }
    removeTable(t.id);
  };
  const onExample = async () => {
    if (docNow().tables.length > 0) {
      const ok = await confirm({
        title: S.example.confirmTitle,
        description: S.example.confirmDesc,
        confirmLabel: S.example.confirmLabel,
      });
      if (!ok) return;
    }
    loadExample();
    toast({ title: S.example.loaded, tone: 'success' });
  };
  return (
    <Section title={S.list.title} persistKey="table-buttons:list">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Plus />}
            onClick={() => addTable()}
            disabled={full}
            aria-describedby={full ? 'tb-list-max' : undefined}
          >
            {S.list.add}
          </Button>
          <ImportButton />
          <MyTablesButton
            tool={TOOL_ID}
            disabled={full}
            onPick={(t) => {
              const { dice, lines } = toDiced(t);
              importTables(
                [{ name: t.name || S.untitledTable, dice, rows: lines, line: 1 }],
                'add',
              );
            }}
          />
          <Button size="sm" variant="ghost" icon={<Sparkles />} onClick={onExample}>
            {S.list.example}
          </Button>
        </div>
        {full && (
          <p id="tb-list-max" className="text-xs text-muted">
            {S.list.max(TABLE_MAX)}
          </p>
        )}
        <SortableList<RollTable>
          aria-label={S.list.aria}
          items={tables}
          getId={(t) => t.id}
          selectedId={cur?.id ?? null}
          onSelect={(id) => selectTable(id)}
          onMove={moveTable}
          mode="live"
          onMoveStart={() => useDoc.beginGesture()}
          onMoveEnd={() => useDoc.endGesture()}
          empty={<p className="px-1 py-2 text-sm text-muted">{S.list.empty}</p>}
          renderItem={(t, st) => (
            <TableRow t={t} selected={st.selected} onRemove={onRemove} full={full} />
          )}
        />
      </div>
    </Section>
  );
}

const TableRow = memo(function TableRow({
  t,
  selected,
  onRemove,
  full,
}: {
  t: RollTable;
  selected: boolean;
  onRemove: (t: RollTable) => void;
  full: boolean;
}) {
  const check = useMemo(() => checkTable(t), [t]);
  const name = t.name.trim() || S.untitledTable;
  return (
    <div
      className={`flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 ${selected ? 'bg-accent-soft' : ''}`}
      data-table-row={t.id}
    >
      <StatusIcon check={check} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{name}</div>
        <div className="truncate text-xs text-muted">
          {S.list.rowsMeta(check.spec?.code ?? t.dice, t.rows.length)}
        </div>
      </div>
      <IconButton
        size="sm"
        variant="ghost"
        label={`${S.list.duplicate}：${name}`}
        icon={<Copy />}
        disabled={full}
        onClick={(e) => {
          e.stopPropagation();
          duplicateTable(t.id);
        }}
      />
      <IconButton
        size="sm"
        variant="ghost"
        label={`${S.list.remove}：${name}`}
        icon={<Trash2 />}
        onClick={(e) => {
          e.stopPropagation();
          onRemove(t);
        }}
      />
    </div>
  );
});

/* ---------- 讀入 ---------- */

function ImportButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="secondary" icon={<Upload />} onClick={() => setOpen(true)}>
        {S.list.import}
      </Button>
      {open && <ImportDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'add' | 'replace'>('add');
  const [fileError, setFileError] = useState('');
  const toast = useToast();
  const hasCurrent = useDoc((s) => s.data.tables.length > 0);
  const room = TABLE_MAX - docNow().tables.length;
  const result = useMemo(() => parseImport(text, S.importDialog.importedName, ROW_MAX), [text]);
  const usable = mode === 'replace' ? result.tables.slice(0, 1) : result.tables.slice(0, room);
  const onFile = async () => {
    const [file] = await pickFiles({ accept: '.txt,text/plain' });
    if (!file) return;
    try {
      setText(decodeText(await readAsBytes(file)).text);
      setFileError('');
    } catch {
      setFileError(S.importDialog.fileError);
    }
  };
  const onConfirm = () => {
    const n = importTables(usable, hasCurrent ? mode : 'add');
    toast({ title: S.importDialog.done(n), tone: 'success' });
    onClose();
  };
  const issues: IssueItem[] = [
    ...result.errors.map((e, i) => ({
      level: 'error' as const,
      message: S.importDialog.errors[e.code](e.line),
      id: `e${i}`,
    })),
    ...(mode === 'add' && result.tables.length > room
      ? [{ level: 'warning' as const, message: S.importDialog.over(room), id: 'over' }]
      : []),
  ];
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={S.importDialog.title}
      description={S.importDialog.lead}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {S.importDialog.cancel}
          </Button>
          <Button variant="primary" disabled={!usable.length} onClick={onConfirm}>
            {S.importDialog.confirm(usable.length)}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Field label={S.importDialog.textLabel}>
          <TextArea
            value={text}
            rows={8}
            onChange={(e) => setText(e.target.value)}
            className="font-mono text-xs"
            placeholder={'/roll-table\n今天的天氣\n1D6\n1:晴\n…'}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" icon={<FileText />} onClick={onFile}>
            {S.importDialog.file}
          </Button>
          {fileError && <span className="text-xs text-danger">{fileError}</span>}
        </div>
        {hasCurrent && (
          <Field label={S.importDialog.mode}>
            <Segmented
              value={mode}
              onValueChange={setMode}
              options={[
                { value: 'add', label: S.importDialog.modeAdd },
                { value: 'replace', label: S.importDialog.modeReplace },
              ]}
            />
          </Field>
        )}
        {text.trim() && (
          <div className="flex flex-col gap-1 text-sm" data-testid="import-preview">
            <p className="font-medium">
              {result.tables.length
                ? S.importDialog.preview(result.tables.length)
                : S.importDialog.nothing}
            </p>
            <ul className="list-disc pl-5 text-muted">
              {result.tables.slice(0, 20).map((t) => (
                <li key={t.line}>{S.importDialog.previewItem(t.name, t.dice, t.rows.length)}</li>
              ))}
            </ul>
            {issues.length > 0 && <IssueList items={issues} />}
          </div>
        )}
      </div>
    </Dialog>
  );
}

/* ---------- 編輯一張表 ---------- */

const RowEditor = memo(function RowEditor({
  tableId,
  row,
  index,
  error,
  prob,
}: {
  tableId: string;
  row: RollRow;
  index: number;
  error: boolean;
  prob: number | null;
}) {
  const n = index + 1;
  const set = (patch: Partial<RollRow>) =>
    updateTable(tableId, (t) => {
      const r = t.rows.find((x) => x.id === row.id);
      if (r) Object.assign(r, patch);
    });
  const lines = Math.min(6, Math.max(1, row.text.split('\n').length));
  return (
    <li className="grid grid-cols-[3.75rem_minmax(0,1fr)_auto] items-start gap-2" data-row={row.id}>
      <TextInput
        value={row.range}
        aria-label={`${S.editor.rowLabel(n)}的${S.editor.range}`}
        invalid={error}
        maxLength={LIMITS.range}
        placeholder={S.editor.rangePlaceholder}
        className="text-center font-mono"
        onFocus={gesture.begin}
        onBlur={gesture.commit}
        onChange={(e) => set({ range: e.target.value })}
      />
      <TextArea
        value={row.text}
        rows={lines}
        aria-label={`${S.editor.rowLabel(n)}的${S.editor.text}`}
        maxLength={LIMITS.text}
        className="field-sizing-content min-h-9"
        placeholder={S.editor.textPlaceholder}
        onFocus={gesture.begin}
        onBlur={gesture.commit}
        onChange={(e) => set({ text: e.target.value })}
      />
      <div className="flex items-center gap-1">
        <span className="w-12 text-right text-xs tabular-nums text-muted" title={S.editor.prob}>
          {prob === null ? '—' : pct(prob)}
        </span>
        <IconButton
          size="sm"
          variant="ghost"
          label={S.editor.removeRow(n)}
          icon={<X />}
          onClick={() => removeRow(tableId, row.id)}
        />
      </div>
    </li>
  );
});

function TableEditor({ t }: { t: RollTable }) {
  const check = useMemo(() => checkTable(t), [t]);
  const toast = useToast();
  const listRef = useRef<HTMLOListElement>(null);
  const spec = check.spec;
  const errorRows = new Set(check.rows.filter((r) => r.error).map((r) => r.id));
  const full = t.rows.length >= ROW_MAX;
  const focusRow = (rowId: string) =>
    queueMicrotask(() =>
      listRef.current?.querySelector<HTMLInputElement>(`[data-row="${rowId}"] input`)?.focus(),
    );
  return (
    <>
      <Section title={t.name.trim() || S.untitledTable} persistKey="table-buttons:editor">
        <div className="flex flex-col gap-3">
          <Field label={S.editor.name} hint={S.editor.nameHint}>
            <TextInput
              value={t.name}
              maxLength={LIMITS.name}
              placeholder={S.editor.namePlaceholder}
              onFocus={gesture.begin}
              onBlur={gesture.commit}
              onChange={(e) =>
                updateTable(t.id, (x) => {
                  x.name = oneLine(e.target.value);
                })
              }
            />
          </Field>
          <Field
            label={S.editor.dice}
            error={spec ? undefined : S.editor.diceBad}
            hint={spec ? S.editor.diceHint(spec.min, spec.max, spec.outcomes.length) : undefined}
          >
            <TextInput
              value={t.dice}
              maxLength={LIMITS.dice}
              placeholder={S.editor.dicePlaceholder}
              className="font-mono"
              invalid={!spec}
              onFocus={gesture.begin}
              onBlur={gesture.commit}
              onChange={(e) =>
                updateTable(t.id, (x) => {
                  x.dice = e.target.value;
                })
              }
            />
          </Field>
          <Chips
            aria-label={S.editor.dicePresets}
            items={[...DICE_PRESETS]}
            value={spec?.code}
            size="sm"
            onPick={(v) =>
              updateTable(t.id, (x) => {
                x.dice = v;
              })
            }
          />
        </div>
      </Section>
      <Section title={S.editor.rowsTitle} persistKey="table-buttons:rows">
        <div className="flex flex-col gap-2">
          <div
            className="grid grid-cols-[3.75rem_minmax(0,1fr)_auto] gap-2 px-0.5 text-xs text-muted"
            aria-hidden
          >
            <span className="text-center">{S.editor.range}</span>
            <span>{S.editor.text}</span>
            <span className="w-[4.75rem] pr-9 text-right">{S.editor.prob}</span>
          </div>
          <ol ref={listRef} className="flex flex-col gap-2" aria-label={S.editor.rowsAria}>
            {t.rows.map((r, i) => (
              <RowEditor
                key={r.id}
                tableId={t.id}
                row={r}
                index={i}
                error={errorRows.has(r.id)}
                prob={check.rows[i]?.prob ?? null}
              />
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<Plus />}
              disabled={full}
              onClick={() => {
                const id = addRow(t.id);
                if (id) focusRow(id);
              }}
            >
              {S.editor.addRow}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<ListPlus />}
              disabled={!spec || full}
              onClick={() => {
                if (!fillMissing(t.id)) toast({ title: S.editor.fillNone });
              }}
            >
              {S.editor.fillMissing}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<ArrowDownNarrowWide />}
              onClick={() => sortTableRows(t.id)}
            >
              {S.editor.sort}
            </Button>
          </div>
          {full && <p className="text-xs text-muted">{S.editor.rowMax(ROW_MAX)}</p>}
        </div>
      </Section>
      <Section title={S.editor.issuesTitle} persistKey="table-buttons:issues">
        <div data-testid="table-issues">
          <IssueList
            items={issueItems(check)}
            notice={check.issues.length ? null : { tone: 'success', message: S.editor.issuesOk }}
          />
        </div>
      </Section>
    </>
  );
}

export function TablesTab() {
  const cur = useCurrentTable();
  useView((s) => s.data.table);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <TableList />
      {cur && <TableEditor t={cur} />}
    </div>
  );
}
