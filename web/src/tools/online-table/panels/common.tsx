/** 各個面板共用的小東西 */
import type { ReactNode } from 'react';
import { useState } from 'react';
import { findSystems, SYSTEMS, systemOf } from '@/core/bcdice';
import { Button, cn, Dialog, TextInput } from '@/ui';

/** 每個分頁最上面的一排按鈕與說明 */
export function Panel({
  children,
  className,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  'data-testid'?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-3 p-3', className)} {...rest}>
      {children}
    </div>
  );
}
export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="m-0 rounded-sm bg-surface-2 p-3 text-text-muted">{children}</p>
);
export const Heading = ({ children, count }: { children: ReactNode; count?: number }) => (
  <h3 className="m-0 flex items-baseline gap-1.5 text-base font-bold">
    {children}
    {count !== undefined ? (
      <span className="text-sm font-normal text-text-muted tabular-nums">{count}</span>
    ) : null}
  </h3>
);

/** 選擲骰的規則系統（336 種）：按鈕顯示現在的，按下去搜尋 */
export function SystemPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const now = systemOf(value);
  const list = (q.trim() ? findSystems(q) : SYSTEMS).slice(0, 80);
  return (
    <>
      <Button
        className="w-full justify-start"
        wrap
        onClick={() => setOpen(true)}
        data-testid="pick-system"
      >
        {now?.name ?? value}
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="選規則系統" size="sm">
        <div className="flex flex-col gap-2">
          <TextInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜尋：克蘇魯、DX、忍神、D&D"
            aria-label="搜尋規則系統"
          />
          <ul className="m-0 flex max-h-[50vh] list-none flex-col gap-0.5 overflow-y-auto p-0">
            {list.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={s.id === value || undefined}
                  className={cn(
                    'flex w-full flex-col rounded-sm px-2 py-1.5 text-left hover:bg-surface-2',
                    s.id === value && 'bg-accent-soft',
                  )}
                  onClick={() => {
                    onChange(s.id);
                    setOpen(false);
                  }}
                >
                  <span>{s.name}</span>
                  {s.native && s.native !== s.name ? (
                    <span className="text-xs text-text-muted">{s.native}</span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
          {list.length === 0 ? (
            <Empty>找不到。試試日文或英文名稱，或選「BCDice 通用」。</Empty>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}
