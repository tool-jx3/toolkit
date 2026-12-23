/** 填數字的表格：一列一筆、一欄一個數列；在格子裡貼上試算表的一整塊會往右、往下填 */
import { Columns3, Plus, Trash2 } from 'lucide-react';
import { type ClipboardEvent, useEffect, useRef, useState } from 'react';
import { parseDelimited } from '@/core/csv';
import { Button, IconButton, TextInput } from '@/ui';
import {
  addCol,
  addRow,
  type ChartDoc,
  MAX_COLS,
  MAX_ROWS,
  pasteBlock,
  removeCol,
  removeRow,
  tool,
} from './model';
import { parseValue } from './rules';

export type Field = 'values' | 'after';
const CELL = 'h-7 w-20 px-1.5 text-right tabular-nums';

/** 打字中先留著原文（「-」「1.」還不是數字），離開才整理 */
function NumberCell({
  value,
  label,
  placeholder,
  onChange,
  onPaste,
}: {
  value: number | null;
  label: string;
  placeholder?: string;
  onChange: (v: number | null) => void;
  onPaste: (e: ClipboardEvent<HTMLInputElement>) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === null ? '' : String(value));
  const bad = draft !== null && draft.trim() !== '' && parseValue(draft) === null;
  return (
    <TextInput
      aria-label={label}
      inputMode="decimal"
      className={CELL}
      value={shown}
      placeholder={placeholder}
      maxLength={16}
      invalid={bad}
      onFocus={tool.gesture.begin}
      onPaste={(e) => {
        onPaste(e);
        if (e.defaultPrevented) setDraft(null);
      }}
      onChange={(e) => {
        setDraft(e.target.value);
        const v = parseValue(e.target.value);
        if (v !== null || !e.target.value.trim()) onChange(v);
      }}
      onBlur={() => {
        setDraft(null);
        tool.gesture.commit();
      }}
    />
  );
}

export function DataTable({ field }: { field: Field }) {
  const d = tool.use((v) => v);
  const box = useRef<HTMLDivElement>(null);
  /* 加了一欄就捲到看得見 */
  const cols = d.cols.length;
  const before = useRef(cols);
  useEffect(() => {
    if (cols > before.current && box.current) box.current.scrollLeft = box.current.scrollWidth;
    before.current = cols;
  }, [cols]);
  const edit = (fn: (n: ChartDoc) => void) => tool.edit(fn);
  const paste = (e: ClipboardEvent<HTMLInputElement>, row: number, col: number) => {
    const raw = e.clipboardData.getData('text/plain').replace(/\s+$/, '');
    if (!/[\t\n]/.test(raw)) return;
    e.preventDefault();
    const block = parseDelimited(raw, { quotes: true }).map((r) => r.map(parseValue));
    edit((n) => pasteBlock(n, field, row, col, block));
  };
  const name = {
    className: 'h-7 px-1.5',
    maxLength: 24,
    onFocus: tool.gesture.begin,
    onBlur: tool.gesture.commit,
  };
  const real = field === 'after';
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div
        ref={box}
        className="max-h-[30rem] min-w-0 overflow-auto rounded-md border border-border"
        data-testid="chart-table"
      >
        <table className="border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-surface text-left text-xs font-medium text-muted">
                名稱
              </th>
              {d.cols.map((c, k) => (
                <th key={c.id} className="p-0">
                  <TextInput
                    {...name}
                    className="h-7 w-20 px-1.5 font-semibold"
                    aria-label={`第 ${k + 1} 欄的名稱`}
                    value={c.name}
                    onChange={(e) =>
                      edit((n) => {
                        n.cols[k]!.name = e.target.value;
                      })
                    }
                  />
                </th>
              ))}
              <th aria-label="刪除" />
            </tr>
          </thead>
          <tbody>
            {d.rows.map((r, i) => (
              <tr key={r.id}>
                <th className="sticky left-0 z-10 bg-surface p-0">
                  <TextInput
                    {...name}
                    className="h-7 w-28 px-1.5"
                    aria-label={`第 ${i + 1} 列的名稱`}
                    value={r.name}
                    onChange={(e) =>
                      edit((n) => {
                        n.rows[i]!.name = e.target.value;
                      })
                    }
                  />
                </th>
                {d.cols.map((c, k) => (
                  <td key={c.id} className="p-0">
                    <NumberCell
                      label={`${r.name || `第 ${i + 1} 列`}，${c.name || `第 ${k + 1} 欄`}`}
                      value={c[field][i] ?? null}
                      placeholder={real && c.values[i] !== null ? String(c.values[i]) : undefined}
                      onChange={(v) =>
                        edit((n) => {
                          n.cols[k]![field][i] = v;
                        })
                      }
                      onPaste={(e) => paste(e, i, k)}
                    />
                  </td>
                ))}
                <td className="p-0">
                  <IconButton
                    size="sm"
                    variant="ghost"
                    label={`刪掉第 ${i + 1} 列`}
                    icon={<Trash2 />}
                    disabled={d.rows.length < 2}
                    onClick={() => edit((n) => removeRow(n, i))}
                  />
                </td>
              </tr>
            ))}
            <tr>
              <th className="sticky left-0 z-10 bg-surface" aria-label="刪除" />
              {d.cols.map((c, k) => (
                <td key={c.id} className="p-0 text-center">
                  <IconButton
                    size="sm"
                    variant="ghost"
                    label={`刪掉第 ${k + 1} 欄`}
                    icon={<Trash2 />}
                    disabled={d.cols.length < 2}
                    onClick={() => edit((n) => removeCol(n, k))}
                  />
                </td>
              ))}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          icon={<Plus />}
          disabled={d.rows.length >= MAX_ROWS}
          onClick={() => edit((n) => addRow(n))}
        >
          加一列
        </Button>
        <Button
          size="sm"
          icon={<Columns3 />}
          disabled={d.cols.length >= MAX_COLS}
          onClick={() => edit((n) => addCol(n))}
        >
          加一欄
        </Button>
      </div>
    </div>
  );
}
