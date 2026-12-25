/**
 * 「遭遇表」分頁（規格 F40、F43～F45）：表的清單（用這張、編輯、複製、刪除、新增）、讀入 CSV／JSON、匯出、加回範例的表。
 * 編輯一張表在對話框裡（TableEditor）。
 */

import { Check, Copy, Download, FileUp, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { type RollTable, toDiced } from '@/core/rolltable';
import { Button, cn, FileDrop, IconButton, Section, useChoice, useConfirm, useToast } from '@/ui';
import { MyTablesButton } from '@/ui/MyTablesButton';
import { addExamples, exportTable, importTableFile } from './actions';
import { blankRow, LIMITS, newId, TOOL_ID } from './model';
import { step, useExplore, useUi } from './store';
import { S } from './strings';
import { TableEditor } from './TableEditor';

const ACCEPT = '.csv,.tsv,.txt,.json';

export function TablesPanel() {
  const tables = useExplore((s) => s.data.tables);
  const active = useExplore((s) => s.data.active);
  const toast = useToast();
  const confirm = useConfirm();
  const choose = useChoice();
  const full = tables.length >= LIMITS.tables;

  const addTable = () => {
    let id = '';
    step((d) => {
      if (d.tables.length >= LIMITS.tables) return;
      id = newId('tb');
      d.tables.push({
        id,
        name: S.tables.newName(d.tables.length + 1),
        dice: '1D6',
        rows: Array.from({ length: 6 }, (_, i) => blankRow(String(i + 1))),
      });
      d.active = id;
    });
    if (id) useUi.setState({ editing: id });
  };

  const addShared = (t: RollTable) => {
    const { dice, lines } = toDiced(t);
    const cut = (v: string, max: number) => Array.from(v).slice(0, max).join('');
    const id = newId('tb');
    step((d) => {
      if (d.tables.length >= LIMITS.tables) return;
      d.tables.push({
        id,
        name: cut(t.name, LIMITS.tableName),
        dice,
        rows: lines.slice(0, LIMITS.rows).map((l) => {
          /* 名字放不下的整句放到細節 */
          const [first = ''] = l.text.split('\n');
          const name = cut(first, LIMITS.rowName);
          return {
            ...blankRow(l.range),
            name,
            detail: name === l.text ? '' : cut(l.text, LIMITS.detail),
          };
        }),
      });
      d.active = id;
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <Section title={S.tables.title} persistKey="explore-turns:tables" description={S.tables.lead}>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="table-list">
          {tables.map((t) => {
            const on = t.id === active;
            const name = t.name || S.tables.untitled;
            return (
              <li
                key={t.id}
                className={cn(
                  'flex flex-wrap items-center gap-2 rounded-md border p-2',
                  on ? 'border-accent bg-accent-soft' : 'border-border bg-surface-2',
                )}
                data-testid="table-item"
                data-name={t.name}
                data-active={on || undefined}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{name}</div>
                  <div className="text-xs text-muted">{S.tables.rows(t.dice, t.rows.length)}</div>
                </div>
                <div className="flex items-center gap-1">
                  {on ? (
                    <span className="inline-flex items-center gap-1 px-1 text-xs text-accent">
                      <Check aria-hidden className="size-3.5" />
                      {S.tables.active}
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        step((d) => {
                          d.active = t.id;
                        })
                      }
                    >
                      {S.tables.use}
                    </Button>
                  )}
                  <IconButton
                    size="sm"
                    label={`${S.tables.edit}：${name}`}
                    icon={<Pencil />}
                    onClick={() => useUi.setState({ editing: t.id })}
                  />
                  <IconButton
                    size="sm"
                    label={`${S.tables.copy}：${name}`}
                    icon={<Copy />}
                    disabled={full}
                    onClick={() =>
                      step((d) => {
                        const src = d.tables.find((x) => x.id === t.id);
                        if (!src || d.tables.length >= LIMITS.tables) return;
                        const i = d.tables.indexOf(src);
                        d.tables.splice(i + 1, 0, {
                          id: newId('tb'),
                          name: Array.from(S.tables.copyName(src.name || S.tables.untitled))
                            .slice(0, LIMITS.tableName)
                            .join(''),
                          dice: src.dice,
                          rows: src.rows.map((r) => ({ ...r, id: newId('r') })),
                        });
                      })
                    }
                  />
                  <IconButton
                    size="sm"
                    label={`${S.tables.remove}：${name}`}
                    icon={<Trash2 />}
                    onClick={async () => {
                      if (
                        !(await confirm({
                          title: S.tables.removeTitle(name),
                          description: S.tables.removeDesc,
                          danger: true,
                        }))
                      )
                        return;
                      step((d) => {
                        d.tables = d.tables.filter((x) => x.id !== t.id);
                        if (d.active === t.id) d.active = d.tables[0]?.id ?? '';
                      });
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Plus />}
            disabled={full}
            title={full ? S.tables.full(LIMITS.tables) : undefined}
            onClick={addTable}
          >
            {S.tables.add}
          </Button>
          <MyTablesButton tool={TOOL_ID} disabled={full} onPick={addShared} />
          <Button
            variant="ghost"
            icon={<Sparkles />}
            title={S.tables.examplesHint}
            onClick={() => addExamples(toast)}
          >
            {S.tables.examples}
          </Button>
        </div>
        <p className="m-0 text-xs text-muted" data-testid="examples-note">
          {S.tables.examplesNote}
        </p>
      </Section>
      <Section title={S.tables.importTitle} persistKey="explore-turns:import">
        <FileDrop
          compact
          paste="off"
          accept={ACCEPT}
          filterByAccept={false}
          icon={<FileUp />}
          label={S.tables.drop}
          buttonLabel={S.tables.import}
          hint={S.tables.importHint}
          onFiles={(files) => {
            if (files[0]) void importTableFile(files[0], choose, toast);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button icon={<Download />} disabled={!tables.length} onClick={() => exportTable('csv')}>
            {S.tables.exportCsv}
          </Button>
          <Button icon={<Download />} disabled={!tables.length} onClick={() => exportTable('json')}>
            {S.tables.exportJson}
          </Button>
        </div>
        <p className="m-0 text-xs text-muted">{S.tables.exportHint}</p>
      </Section>
      <TableEditor />
    </div>
  );
}
