/** 月曆：點日子加進來或拿掉，點星期選整欄 */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { daysIn, monthGrid, WEEK } from '@/core/civilDate';
import { Button, cn, IconButton } from '@/ui';
import { MAX_DATES } from './rules';

const two = (n: number) => String(n).padStart(2, '0');
export function DatePicker({
  dates,
  today,
  onChange,
}: {
  dates: readonly string[];
  today: string;
  onChange: (next: string[]) => void;
}) {
  const [ym, setYm] = useState(() => {
    const [y = 2026, m = 1] = (dates[0] ?? today).split('-').map(Number);
    return y * 12 + m - 1;
  });
  const [y, m] = [Math.floor(ym / 12), (ym % 12) + 1];
  const on = new Set(dates);
  const id = (d: number) => `${y}-${two(m)}-${two(d)}`;
  const set = (list: readonly string[], add: boolean) => {
    const next = new Set(dates);
    for (const d of list)
      if (add) next.add(d);
      else next.delete(d);
    onChange([...next].sort().slice(0, MAX_DATES));
  };
  const rows = monthGrid(y, m, 1);
  const column = (c: number) =>
    rows
      .map((r) => r[c]!)
      .filter((d) => d > 0 && id(d) >= today)
      .map(id);
  return (
    <div className="flex flex-col gap-1" data-testid="poll-dates">
      <div className="flex items-center justify-between">
        <IconButton label="上個月" icon={<ChevronLeft />} onClick={() => setYm(ym - 1)} />
        <strong className="text-sm">
          {y} 年 {m} 月
        </strong>
        <IconButton label="下個月" icon={<ChevronRight />} onClick={() => setYm(ym + 1)} />
      </div>
      <div className="grid grid-cols-7 gap-1">
        {[1, 2, 3, 4, 5, 6, 0].map((w, c) => {
          const list = column(c);
          const full = list.length > 0 && list.every((d) => on.has(d));
          return (
            <Button
              key={w}
              size="sm"
              variant="ghost"
              className="px-0"
              disabled={!list.length}
              aria-label={full ? `拿掉這個月的星期${WEEK[w]}` : `加這個月的星期${WEEK[w]}`}
              onClick={() => set(list, !full)}
            >
              {WEEK[w]}
            </Button>
          );
        })}
        {rows.flat().map((d, i) => {
          // biome-ignore lint/suspicious/noArrayIndexKey: 空格沒有日期可以當 key
          if (!d || d > daysIn(y, m)) return <span key={`blank-${i}`} />;
          const picked = on.has(id(d));
          const past = id(d) < today;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={picked}
              aria-label={`${m} 月 ${d} 日`}
              disabled={past && !picked}
              onClick={() => set([id(d)], !picked)}
              className={cn(
                'h-9 cursor-pointer rounded-md border text-sm disabled:cursor-default disabled:opacity-40',
                picked
                  ? 'border-accent bg-accent font-bold text-accent-contrast'
                  : 'border-border bg-surface text-fg',
                id(d) === today && 'underline underline-offset-4',
              )}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}
