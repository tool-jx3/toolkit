/** 勾時段的格子：先選「可以／也許／不行」，再點格子（滑鼠可以按住拖過去）。主持人與玩家共用 */
import { useEffect, useRef, useState } from 'react';
import { Button, cn, Segmented } from '@/ui';
import { dateLabel, isWeekend, keyOf, type Mark, type Marks, type Slot } from './rules';
import { MARK, slotName } from './strings';

const LOOK: Record<Mark, string> = {
  2: 'border-success bg-success-soft text-success',
  1: 'border-warning bg-warning-soft text-warning',
  0: 'border-border bg-surface-2 text-muted',
};
export function MarkGrid({
  dates,
  slots,
  marks,
  onChange,
}: {
  dates: readonly string[];
  slots: readonly Slot[];
  marks: Marks;
  onChange: (next: Marks) => void;
}) {
  const [brush, setBrush] = useState<Mark>(2);
  /** 按住拖曳時正在塗的（null＝擦掉） */
  const paint = useRef<Mark | null | undefined>(undefined);
  const latest = useRef(marks);
  latest.current = marks;
  useEffect(() => {
    const stop = () => {
      paint.current = undefined;
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, []);
  const put = (keys: readonly string[], m: Mark | null) => {
    const next = { ...latest.current };
    for (const k of keys)
      if (m === null) delete next[k];
      else next[k] = m;
    latest.current = next;
    onChange(next);
  };
  const all = (keys: readonly string[]) => put(keys, brush);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Segmented
        aria-label="要塗的答案"
        value={String(brush)}
        onValueChange={(v) => setBrush(Number(v) as Mark)}
        options={([2, 1, 0] as const).map((m) => ({
          value: String(m),
          label: `${MARK[m].sign} ${MARK[m].label}`,
        }))}
      />
      <p className="m-0 text-xs text-muted">
        選好答案再點格子；再點一次擦掉。點日期塗整天，點時段塗整欄。
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1 text-sm" data-testid="poll-grid">
          <thead>
            <tr>
              <td />
              {slots.map((s, i) => (
                <th key={s.id} scope="col" className="p-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-auto w-full whitespace-normal"
                    aria-label={`${slotName(s.name, i)}全部塗成${MARK[brush].label}`}
                    onClick={() => all(dates.map((d) => keyOf(d, s.id)))}
                  >
                    {slotName(s.name, i)}
                  </Button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dates.map((d) => (
              <tr key={d}>
                <th scope="row" className="w-px p-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    className={cn('w-full justify-start', isWeekend(d) && 'text-accent')}
                    aria-label={`${dateLabel(d)}整天塗成${MARK[brush].label}`}
                    onClick={() => all(slots.map((s) => keyOf(d, s.id)))}
                  >
                    {dateLabel(d)}
                  </Button>
                </th>
                {slots.map((s, i) => {
                  const key = keyOf(d, s.id);
                  const m = marks[key];
                  return (
                    <td key={s.id} className="p-0">
                      <button
                        type="button"
                        aria-label={`${dateLabel(d)} ${slotName(s.name, i)}：${m === undefined ? '還沒填' : MARK[m].label}`}
                        className={cn(
                          'h-10 w-full min-w-12 cursor-pointer rounded-md border text-base font-bold select-none',
                          m === undefined
                            ? 'border-dashed border-border-strong bg-transparent text-muted'
                            : LOOK[m],
                        )}
                        onPointerDown={(e) => {
                          if (e.pointerType !== 'mouse' || e.button !== 0) return;
                          paint.current = m === brush ? null : brush;
                        }}
                        onPointerEnter={() => {
                          if (paint.current !== undefined) put([key], paint.current);
                        }}
                        onPointerLeave={() => {
                          /* 開始拖曳：起點也要塗 */
                          if (paint.current !== undefined) put([key], paint.current);
                        }}
                        onClick={() => put([key], m === brush ? null : brush)}
                      >
                        {m === undefined ? '' : MARK[m].sign}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
