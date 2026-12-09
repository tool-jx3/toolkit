/**
 * 「盤面」分頁（規格 F40～F49）：放面板、面板清單與選取、位置、對齊、等間隔、自動排列、格線與盤面大小。
 */
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  LayoutGrid,
  PackagePlus,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Button,
  Checkbox,
  Field,
  FieldRow,
  IconButton,
  NumberInput,
  type NumberInputProps,
  Section,
  Select,
  Slider,
  Toggle,
  useToast,
} from '@/ui';
import {
  addPanels,
  alignPanels,
  arrangePanels,
  distributePanels,
  removePanels,
  setPanelPos,
  setPanelTable,
  unplacedTables,
} from './actions';
import type { AlignMode } from './board';
import { PANEL_MAX, RANGES } from './model';
import { edit, gesture, selectPanels, useDoc, useView } from './store';
import { S } from './strings';
import { commandName } from './table';

/** 數字欄：從聚焦到離開算一步復原（打字時每個字都會套用） */
function NumField(props: NumberInputProps) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 只接住數字欄冒上來的 focus／blur（一次編輯算一步復原）
    <div className="contents" onFocus={gesture.begin} onBlur={gesture.commit}>
      <NumberInput {...props} />
    </div>
  );
}

function PanelsSection() {
  const doc = useDoc((s) => s.data);
  const selected = useView((s) => s.data.panels);
  const toast = useToast();
  const [pick, setPick] = useState(doc.tables[0]?.id ?? '');
  useEffect(() => {
    if (!doc.tables.some((t) => t.id === pick)) setPick(doc.tables[0]?.id ?? '');
  }, [doc.tables, pick]);
  const full = doc.panels.length >= PANEL_MAX;
  const byId = new Map(doc.tables.map((t) => [t.id, t]));
  const set = new Set(selected);
  const toggle = (id: string, on: boolean) =>
    selectPanels(on ? [...selected.filter((x) => x !== id), id] : selected.filter((x) => x !== id));
  const one = selected.length === 1 ? doc.panels.find((p) => p.id === selected[0]) : undefined;
  return (
    <Section title={S.board.panelsSection} persistKey="table-buttons:panels">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <Field label={S.board.addTable} className="min-w-0 flex-1">
            <Select
              value={pick}
              onValueChange={setPick}
              disabled={!doc.tables.length}
              options={doc.tables.map((t) => ({ value: t.id, label: commandName(t.name) }))}
            />
          </Field>
          <Button
            size="sm"
            icon={<Plus />}
            disabled={!pick || full}
            onClick={() => addPanels([pick])}
          >
            {S.board.add}
          </Button>
        </div>
        <Button
          size="sm"
          variant="secondary"
          icon={<PackagePlus />}
          disabled={full || !doc.tables.length}
          onClick={() => {
            const list = unplacedTables(doc);
            if (!list.length) toast({ title: S.board.noUnplaced });
            else addPanels(list.map((t) => t.id));
          }}
        >
          {S.board.addUnplaced}
        </Button>
        {full && <p className="text-xs text-muted">{S.board.max(PANEL_MAX)}</p>}
        {doc.panels.length ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="flex-1">{S.board.selected(selected.length, doc.panels.length)}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => selectPanels(doc.panels.map((p) => p.id))}
              >
                {S.board.selectAll}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => selectPanels([])}>
                {S.board.selectNone}
              </Button>
            </div>
            <ul
              className="flex max-h-64 flex-col gap-1 overflow-y-auto"
              aria-label={S.board.listAria}
            >
              {doc.panels.map((p) => {
                const t = byId.get(p.tableId);
                const name = t ? commandName(t.name) : S.board.missingTable;
                return (
                  <li
                    key={p.id}
                    className="flex min-w-0 items-center gap-2 rounded-md px-1 py-0.5"
                    data-panel={p.id}
                  >
                    <Checkbox
                      checked={set.has(p.id)}
                      onCheckedChange={(v) => toggle(p.id, v)}
                      label={
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-sm">{name}</span>
                          <span className="truncate text-xs text-muted">
                            {S.board.panelMeta(p.x, p.y, t?.style.w ?? 0, t?.style.h ?? 0)}
                          </span>
                        </span>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted">{S.board.empty}</p>
        )}
        {one && (
          <fieldset className="flex flex-col gap-2 rounded-md border border-border p-2">
            <legend className="px-1 text-xs text-muted">{S.board.one}</legend>
            <Field label={S.board.table}>
              <Select
                value={one.tableId}
                onValueChange={(v) => setPanelTable(one.id, v)}
                options={doc.tables.map((t) => ({ value: t.id, label: commandName(t.name) }))}
              />
            </Field>
            <FieldRow columns={2}>
              <Field label={S.board.x}>
                <NumField
                  value={one.x}
                  min={RANGES.pos[0]}
                  max={RANGES.pos[1]}
                  step={1}
                  unit={S.style.cells}
                  onChange={(v) => setPanelPos(one.id, { x: v })}
                />
              </Field>
              <Field label={S.board.y}>
                <NumField
                  value={one.y}
                  min={RANGES.pos[0]}
                  max={RANGES.pos[1]}
                  step={1}
                  unit={S.style.cells}
                  onChange={(v) => setPanelPos(one.id, { y: v })}
                />
              </Field>
            </FieldRow>
            <p className="text-xs text-muted">{S.board.posHint}</p>
          </fieldset>
        )}
        <Button
          size="sm"
          variant="danger"
          icon={<Trash2 />}
          disabled={!selected.length}
          onClick={() => removePanels(selected)}
        >
          {S.board.remove}
        </Button>
      </div>
    </Section>
  );
}

const ALIGNS: { mode: AlignMode; label: string; icon: React.ReactNode }[] = [
  { mode: 'left', label: S.board.alignLeft, icon: <AlignStartVertical /> },
  { mode: 'center', label: S.board.alignCenter, icon: <AlignCenterVertical /> },
  { mode: 'right', label: S.board.alignRight, icon: <AlignEndVertical /> },
  { mode: 'top', label: S.board.alignTop, icon: <AlignStartHorizontal /> },
  { mode: 'middle', label: S.board.alignMiddle, icon: <AlignCenterHorizontal /> },
  { mode: 'bottom', label: S.board.alignBottom, icon: <AlignEndHorizontal /> },
];

function ArrangeSection() {
  const board = useDoc((s) => s.data.board);
  const total = useDoc((s) => s.data.panels.length);
  const selected = useView((s) => s.data.panels);
  const setBoard = (patch: Partial<typeof board>) =>
    edit((d) => {
      Object.assign(d.board, patch);
    });
  return (
    <Section title={S.board.arrangeSection} persistKey="table-buttons:arrange">
      <div className="flex flex-col gap-3">
        <Field label={S.board.align} hint={selected.length < 2 ? S.board.alignHint : undefined}>
          <fieldset className="m-0 flex flex-wrap gap-1 border-0 p-0">
            <legend className="sr-only">{S.board.align}</legend>
            {ALIGNS.map((a) => (
              <IconButton
                key={a.mode}
                size="sm"
                variant="secondary"
                label={a.label}
                icon={a.icon}
                disabled={selected.length < 2}
                onClick={() => alignPanels(selected, a.mode)}
              />
            ))}
          </fieldset>
        </Field>
        <Field
          label={S.board.distribute}
          hint={selected.length < 3 ? S.board.distributeHint : undefined}
        >
          <fieldset className="m-0 flex flex-wrap gap-1 border-0 p-0">
            <legend className="sr-only">{S.board.distribute}</legend>
            <IconButton
              size="sm"
              variant="secondary"
              label={S.board.distributeX}
              icon={<AlignHorizontalDistributeCenter />}
              disabled={selected.length < 3}
              onClick={() => distributePanels(selected, 'x')}
            />
            <IconButton
              size="sm"
              variant="secondary"
              label={S.board.distributeY}
              icon={<AlignVerticalDistributeCenter />}
              disabled={selected.length < 3}
              onClick={() => distributePanels(selected, 'y')}
            />
          </fieldset>
        </Field>
        <FieldRow columns={2}>
          <Field label={S.board.columns}>
            <NumField
              value={board.columns}
              min={RANGES.columns[0]}
              max={RANGES.columns[1]}
              step={1}
              onChange={(v) => setBoard({ columns: v })}
            />
          </Field>
          <Field label={S.board.gap}>
            <NumField
              value={board.gap}
              min={RANGES.gap[0]}
              max={RANGES.gap[1]}
              step={1}
              unit={S.style.cells}
              onChange={(v) => setBoard({ gap: v })}
            />
          </Field>
        </FieldRow>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={<LayoutGrid />}
            disabled={selected.length < 2}
            onClick={() => arrangePanels(selected)}
          >
            {S.board.arrangeSelected}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<LayoutGrid />}
            disabled={!total}
            onClick={() => arrangePanels('all')}
          >
            {S.board.arrangeAll}
          </Button>
        </div>
      </div>
    </Section>
  );
}

function GridSection() {
  const board = useDoc((s) => s.data.board);
  const setBoard = (patch: Partial<typeof board>) =>
    edit((d) => {
      Object.assign(d.board, patch);
    });
  return (
    <Section title={S.board.gridSection} persistKey="table-buttons:grid">
      <div className="flex flex-col gap-3">
        <Field label={S.board.snap} layout="inline">
          <Toggle checked={board.snap} onCheckedChange={(v) => setBoard({ snap: v })} />
        </Field>
        {board.snap && (
          <Field label={S.board.grid} hint={S.board.snapHint}>
            <Slider
              value={board.grid}
              min={RANGES.grid[0]}
              max={RANGES.grid[1]}
              unit={S.style.cells}
              onChange={gesture.live((v: number) => setBoard({ grid: v }))}
              onCommit={gesture.commit}
            />
          </Field>
        )}
        <Field label={S.board.boardSize} hint={S.board.boardHint}>
          <FieldRow columns={2}>
            <NumField
              aria-label={`${S.board.boardSize} ${S.style.width}`}
              value={board.width}
              min={RANGES.boardW[0]}
              max={RANGES.boardW[1]}
              step={1}
              unit={S.style.cells}
              onChange={(v) => setBoard({ width: v })}
            />
            <NumField
              aria-label={`${S.board.boardSize} ${S.style.height}`}
              value={board.height}
              min={RANGES.boardH[0]}
              max={RANGES.boardH[1]}
              step={1}
              unit={S.style.cells}
              onChange={(v) => setBoard({ height: v })}
            />
          </FieldRow>
        </Field>
      </div>
    </Section>
  );
}

export function BoardTab() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <PanelsSection />
      <ArrangeSection />
      <GridSection />
    </div>
  );
}
