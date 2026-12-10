/**
 * 編輯一張遭遇表（規格 F41、F42）：表名、骰子、每一列（骰值、名稱、數量、描述；細節、CR、HP、AC），
 * 加一列、上下移、刪除、依骰值排序；下方的檢查列出看不懂或缺的骰值。每個欄位從聚焦到離開算一步復原。
 */
import { ArrowDown, ArrowUp, ChevronRight, Plus, SortAsc, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { historyGesture } from '@/core/storage';
import {
  Button,
  Dialog,
  DialogClose,
  Field,
  IconButton,
  type IssueItem,
  IssueList,
  Select,
  TextArea,
  TextInput,
} from '@/ui';
import { OptionalNumberInput } from '@/ui/OptionalNumberInput';
import { parseRange, readTableDice } from './dice';
import { blankRow, LIMITS, type Row, type Table } from './model';
import { edit, step, useExplore, useUi } from './store';
import { S } from './strings';
import { summaryKeys } from './summaryKeys';
import { compactValues, tableIssues } from './tables';

const g = historyGesture(useExplore);

const DICE_PRESETS = ['1D4', '1D6', '1D8', '1D10', '1D12', '1D20', '1D100', '2D6', 'D66'] as const;
const UNIFORM = '__uniform';
const CUSTOM = '__custom';

function editTable(id: string, recipe: (t: Table) => void) {
  edit((d) => {
    const t = d.tables.find((x) => x.id === id);
    if (t) recipe(t);
  });
}

function editRow(tableId: string, rowId: string, recipe: (r: Row) => void) {
  editTable(tableId, (t) => {
    const r = t.rows.find((x) => x.id === rowId);
    if (r) recipe(r);
  });
}

/** 文字欄：聚焦到離開算一步 */
const textProps = (value: string, max: number, onValue: (v: string) => void) => ({
  value,
  maxLength: max,
  onFocus: g.begin,
  onBlur: g.commit,
  onChange: (e: { target: { value: string } }) => onValue(e.target.value),
});

function DiceField({ t }: { t: Table }) {
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const code = readTableDice(t.dice)?.code ?? t.dice;
  const preset = !t.dice
    ? UNIFORM
    : (DICE_PRESETS as readonly string[]).includes(code) && !custom
      ? code
      : CUSTOM;
  const commit = () => {
    if (draft === null) return;
    const td = readTableDice(draft);
    if (!td) {
      setError(true);
      return;
    }
    setError(false);
    setDraft(null);
    step((d) => {
      const x = d.tables.find((y) => y.id === t.id);
      if (x) x.dice = td.code;
    });
  };
  return (
    <>
      <Field label={S.editor.dice} hint={S.editor.diceHint}>
        <Select
          value={preset}
          onValueChange={(v) => {
            if (v === CUSTOM) {
              setCustom(true);
              setDraft(t.dice);
              return;
            }
            setCustom(false);
            setDraft(null);
            setError(false);
            step((d) => {
              const x = d.tables.find((y) => y.id === t.id);
              if (x) x.dice = v === UNIFORM ? '' : v;
            });
          }}
          options={[
            ...DICE_PRESETS.map((v) => ({ value: v, label: v })),
            { value: UNIFORM, label: S.editor.diceOptions.uniform },
            { value: CUSTOM, label: S.editor.diceOptions.custom },
          ]}
          data-testid="table-dice"
        />
      </Field>
      {preset === CUSTOM ? (
        <Field label={S.editor.diceCustom} error={error ? S.editor.diceError : undefined}>
          <TextInput
            value={draft ?? t.dice}
            maxLength={LIMITS.tableDice}
            invalid={error}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(false);
            }}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
            }}
          />
        </Field>
      ) : null}
    </>
  );
}

function RowEditor({
  t,
  r,
  i,
  uniform,
  xp,
}: {
  t: Table;
  r: Row;
  i: number;
  uniform: boolean;
  xp: boolean;
}) {
  const label = S.editor.rowLabel(i + 1, r.name);
  const move = (delta: number) =>
    step((d) => {
      const x = d.tables.find((y) => y.id === t.id);
      if (!x) return;
      const from = x.rows.findIndex((y) => y.id === r.id);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= x.rows.length) return;
      const [row] = x.rows.splice(from, 1);
      x.rows.splice(to, 0, row);
    });
  const put =
    <K extends keyof Row>(key: K) =>
    (v: Row[K]) =>
      editRow(t.id, r.id, (x) => {
        x[key] = v;
      });
  return (
    <li
      className="flex flex-col gap-1.5 rounded-md border border-border bg-surface-2 p-2"
      data-testid="row-editor"
      aria-label={label}
    >
      <div className="flex flex-wrap items-end gap-1.5">
        {uniform ? null : (
          <div className="flex w-20 flex-col gap-0.5 text-xs text-muted">
            <span aria-hidden>{S.editor.roll}</span>
            <TextInput
              size={6}
              placeholder={S.editor.rollPlaceholder}
              aria-label={`${label}：${S.editor.roll}`}
              invalid={parseRange(r.roll) === null || parseRange(r.roll) === 'empty'}
              {...textProps(r.roll, LIMITS.roll, put('roll'))}
            />
          </div>
        )}
        <div className="flex min-w-32 flex-[3] flex-col gap-0.5 text-xs text-muted">
          <span aria-hidden>{S.editor.rowName}</span>
          <TextInput
            aria-label={`${label}：${S.editor.rowName}`}
            {...textProps(r.name, LIMITS.rowName, put('name'))}
          />
        </div>
        <div className="flex w-24 flex-col gap-0.5 text-xs text-muted">
          <span aria-hidden>{S.editor.count}</span>
          <TextInput
            placeholder={S.editor.countPlaceholder}
            aria-label={`${label}：${S.editor.count}`}
            {...textProps(r.count, LIMITS.count, put('count'))}
          />
        </div>
        <div className="flex items-center">
          <IconButton
            size="sm"
            label={`${S.editor.up}：${label}`}
            icon={<ArrowUp />}
            disabled={i === 0}
            onClick={() => move(-1)}
          />
          <IconButton
            size="sm"
            label={`${S.editor.down}：${label}`}
            icon={<ArrowDown />}
            disabled={i === t.rows.length - 1}
            onClick={() => move(1)}
          />
          <IconButton
            size="sm"
            label={`${S.editor.removeRow}：${label}`}
            icon={<Trash2 />}
            onClick={() =>
              step((d) => {
                const x = d.tables.find((y) => y.id === t.id);
                if (x) x.rows = x.rows.filter((y) => y.id !== r.id);
              })
            }
          />
        </div>
      </div>
      <div className="flex flex-col gap-0.5 text-xs text-muted">
        <span aria-hidden>{S.editor.note}</span>
        <TextInput
          aria-label={`${label}：${S.editor.note}`}
          {...textProps(r.note, LIMITS.note, put('note'))}
        />
      </div>
      <details className="group text-sm">
        <summary
          {...summaryKeys}
          className="flex cursor-pointer list-none items-center gap-1 text-xs text-muted"
        >
          <ChevronRight
            aria-hidden
            className="size-3.5 transition-transform group-open:rotate-90"
          />
          {S.editor.more}
        </summary>
        <div className="mt-1.5 flex flex-col gap-1.5">
          <div className="flex flex-col gap-0.5 text-xs text-muted">
            <span aria-hidden>{S.editor.detail}</span>
            <TextArea
              rows={3}
              placeholder={S.editor.detailPlaceholder}
              aria-label={`${label}：${S.editor.detail}`}
              {...textProps(r.detail, LIMITS.detail, put('detail'))}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {xp ? (
              <div className="flex w-36 flex-col gap-0.5 text-xs text-muted">
                <span aria-hidden>{S.editor.cr}</span>
                <TextInput
                  placeholder={S.editor.crPlaceholder}
                  aria-label={`${label}：${S.editor.cr}`}
                  {...textProps(r.cr, LIMITS.cr, put('cr'))}
                />
              </div>
            ) : null}
            <div className="flex w-24 flex-col gap-0.5 text-xs text-muted">
              <span aria-hidden>{S.editor.hp}</span>
              <OptionalNumberInput
                value={r.hp}
                min={LIMITS.hp[0]}
                max={LIMITS.hp[1]}
                aria-label={`${label}：${S.editor.hp}`}
                onFocus={g.begin}
                onBlur={g.commit}
                onChange={put('hp')}
              />
            </div>
            <div className="flex w-24 flex-col gap-0.5 text-xs text-muted">
              <span aria-hidden>{S.editor.ac}</span>
              <OptionalNumberInput
                value={r.ac}
                min={LIMITS.ac[0]}
                max={LIMITS.ac[1]}
                aria-label={`${label}：${S.editor.ac}`}
                onFocus={g.begin}
                onBlur={g.commit}
                onChange={put('ac')}
              />
            </div>
          </div>
        </div>
      </details>
    </li>
  );
}

function issueItems(t: Table, xp: boolean): IssueItem[] {
  const m = S.editor.issue;
  return tableIssues(t)
    .filter((x) => xp || x.kind !== 'badCr')
    .map((x, i) => {
      const rows = compactValues(x.rows ?? []);
      const values = compactValues(x.values ?? []);
      const message =
        x.kind === 'dice'
          ? m.dice
          : x.kind === 'empty'
            ? m.empty
            : x.kind === 'overlap'
              ? m.overlap(values)
              : x.kind === 'missing'
                ? m.missing(values)
                : m[x.kind](rows);
      return { id: `${x.kind}-${i}`, level: x.level, message };
    });
}

export function TableEditor() {
  const editing = useUi((u) => u.editing);
  const t = useExplore((s) => s.data.tables.find((x) => x.id === editing));
  const xp = useExplore((s) => s.data.settings.xp);
  const open = !!editing && !!t;
  const close = () => useUi.setState({ editing: null });
  if (!t) return null;
  const uniform = !t.dice;
  const full = t.rows.length >= LIMITS.rows;
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) close();
      }}
      title={S.editor.title(t.name || S.tables.untitled)}
      size="xl"
      footer={<DialogClose>{S.editor.close}</DialogClose>}
    >
      <div className="flex flex-col gap-3" data-testid="table-editor">
        <Field label={S.editor.name}>
          <TextInput
            {...textProps(t.name, LIMITS.tableName, (v) =>
              editTable(t.id, (x) => {
                x.name = v;
              }),
            )}
          />
        </Field>
        <DiceField t={t} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted">{S.editor.rows(t.rows.length, LIMITS.rows)}</span>
          {uniform ? null : (
            <Button
              size="sm"
              variant="ghost"
              icon={<SortAsc />}
              disabled={t.rows.length < 2}
              onClick={() =>
                step((d) => {
                  const x = d.tables.find((y) => y.id === t.id);
                  if (!x) return;
                  const key = (r: Row) => {
                    const p = parseRange(r.roll);
                    return p && p !== 'empty' ? p.lo : Number.POSITIVE_INFINITY;
                  };
                  x.rows = x.rows
                    .map((r, i) => ({ r, i }))
                    .sort((a, b) => key(a.r) - key(b.r) || a.i - b.i)
                    .map((o) => o.r);
                })
              }
            >
              {S.editor.sort}
            </Button>
          )}
        </div>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {t.rows.map((r, i) => (
            <RowEditor key={r.id} t={t} r={r} i={i} uniform={uniform} xp={xp} />
          ))}
        </ul>
        <Button
          className="self-start"
          icon={<Plus />}
          disabled={full}
          title={full ? S.editor.full(LIMITS.rows) : undefined}
          onClick={() =>
            step((d) => {
              const x = d.tables.find((y) => y.id === t.id);
              if (!x || x.rows.length >= LIMITS.rows) return;
              const last = x.rows[x.rows.length - 1];
              const p = last ? parseRange(last.roll) : null;
              const next = p && p !== 'empty' ? String(p.hi + 1) : String(x.rows.length + 1);
              x.rows.push(blankRow(uniform ? '' : next));
            })
          }
        >
          {S.editor.addRow}
        </Button>
        <section aria-label={S.editor.issues}>
          <IssueList items={issueItems(t, xp)} empty={S.editor.ok} aria-label={S.editor.issues} />
        </section>
      </div>
    </Dialog>
  );
}
