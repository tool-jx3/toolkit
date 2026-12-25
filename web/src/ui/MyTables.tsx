/** 「我的隨機表」的對話框（由 MyTablesButton 用到才載入）：各工具裡的表，點一張就拿來用 */
import { useMemo, useState } from 'react';
import type { RollTable } from '@/core/rolltable';
import { readTables, TABLE_TOOLS } from '@/core/rolltable/shelf';
import { getTool, hrefToToolId } from '@/registry';
import { Dialog } from './Dialog';
import type { LazyDialogProps } from './LazyPick';
import { TextInput } from './TextInput';
import { useToast } from './Toast';

export interface TablePick {
  /** 自己的 id：自己的表不列 */
  tool: string;
  /** 拿到之後會怎樣（對話框的說明） */
  does?: string;
  onPick: (t: RollTable) => void;
}
const nameOf = (t: RollTable): string => t.name || '還沒取名字的表';

export function MyTables({
  tool,
  does = '會加成新的一張。',
  onPick,
  title,
  onClose,
  returnFocus,
}: TablePick & LazyDialogProps) {
  const toast = useToast();
  const all = useMemo(() => readTables(tool), [tool]);
  const [find, setFind] = useState('');
  const word = find.trim().toLowerCase();
  const shown = all.filter(
    (t) => !word || [t.name, ...t.lines.map((l) => l.text)].join('\n').toLowerCase().includes(word),
  );
  return (
    <Dialog
      title={title}
      description={`在別的工具裡寫的表。${does}`}
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      returnFocus={returnFocus ?? null}
    >
      {all.length ? (
        <div className="flex min-w-0 flex-col gap-3">
          {all.length > 6 ? (
            <TextInput
              type="search"
              aria-label="找一張表"
              placeholder="表名或內容"
              value={find}
              onChange={(e) => setFind(e.target.value)}
            />
          ) : null}
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0" data-testid="my-tables">
            {shown.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  aria-label={`用「${nameOf(t)}」`}
                  onClick={() => {
                    onPick(t);
                    toast({ title: `拿到「${nameOf(t)}」了`, tone: 'success' });
                    onClose();
                  }}
                  className="focus-visible:focus-ring flex w-full min-w-0 flex-col rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-left hover:bg-surface-3"
                >
                  <span className="w-full truncate text-sm">{nameOf(t)}</span>
                  <span className="w-full truncate text-xs text-muted">
                    {[getTool(t.from)?.name, t.dice, `${t.lines.length} 項`]
                      .filter(Boolean)
                      .join('・')}
                  </span>
                  <span className="w-full truncate text-xs text-muted">
                    {t.lines
                      .slice(0, 4)
                      .map((l) => l.text.split('\n')[0])
                      .join('、')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {shown.length ? null : (
            <p className="m-0 py-6 text-center text-sm text-muted">沒有符合的表。</p>
          )}
        </div>
      ) : (
        <div className="py-6 text-center text-sm text-muted">
          <p className="m-0">還沒有。在這些工具寫過的表，會自己出現在這裡：</p>
          <p className="m-0 mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
            {TABLE_TOOLS.filter((id) => id !== tool).map((id) => (
              <a key={id} href={hrefToToolId(id)} target="_blank" rel="noreferrer">
                {getTool(id)?.name}
              </a>
            ))}
          </p>
        </div>
      )}
    </Dialog>
  );
}
