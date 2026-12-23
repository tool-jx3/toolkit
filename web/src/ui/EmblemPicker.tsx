/**
 * 共用紋樣（`@/core/vector/emblems`，54 個單色圖案）的小圖與選擇器（2026-12-22）。
 * - EmblemGlyph：畫一個紋樣，顏色跟著文字。
 * - EmblemPicker：按鈕顯示現在的紋樣，點開是分組的圖案格；放在 Field 裡會接好標籤。`none` 有給時多一個「沒有」。
 */
import { ChevronDown } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState } from 'react';
import { EMBLEM_GROUPS, type EmblemId, emblemName, emblemShapes } from '@/core/vector/emblems';
import { cn, PRESSED_CLASS } from './cn';
import { useFieldControl } from './Field';

export function EmblemGlyph({ id, className }: { id: EmblemId; className?: string }) {
  return (
    <svg viewBox="-55 -55 110 110" aria-hidden="true" className={cn('size-6 shrink-0', className)}>
      {emblemShapes(id, { fill: 'currentColor' }).map((s, i) =>
        s.type === 'path' ? (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: 同一個紋樣的圖元固定不變
            key={i}
            d={s.d}
            fill={typeof s.fill === 'string' ? s.fill : 'none'}
            stroke={s.stroke}
            strokeWidth={s.width}
            strokeLinecap={s.cap}
            strokeLinejoin={s.join}
          />
        ) : null,
      )}
    </svg>
  );
}

export interface EmblemPickerProps {
  value: EmblemId | null;
  onChange: (id: EmblemId | null) => void;
  /** 有給時多一個「沒有」的選項（給它的文字） */
  none?: string;
  disabled?: boolean;
  /** 只顯示圖案、不顯示名稱（排成格子時用） */
  compact?: boolean;
  'aria-label'?: string;
  'data-testid'?: string;
}

export function EmblemPicker({
  value,
  onChange,
  none,
  disabled,
  compact,
  ...rest
}: EmblemPickerProps) {
  const [open, setOpen] = useState(false);
  const field = useFieldControl(rest);
  const name = value ? emblemName(value) : (none ?? '選擇圖案');
  const label = rest['aria-label'];
  const pick = (id: EmblemId | null) => {
    onChange(id);
    setOpen(false);
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        {...field}
        aria-label={label ? `${label}：${name}` : undefined}
        aria-labelledby={label ? undefined : `${field['aria-labelledby'] ?? ''} ${field.id}-name`}
        disabled={disabled}
        data-testid={rest['data-testid']}
        className={cn(
          'flex min-w-0 items-center gap-2 rounded-md border border-border-strong bg-input text-sm text-fg transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-50',
          compact ? 'size-12 justify-center' : 'min-h-10 w-full px-2.5 py-1',
        )}
      >
        {value ? <EmblemGlyph id={value} className="size-7" /> : null}
        {compact && value ? null : (
          <span id={`${field.id}-name`} className="min-w-0 flex-1 text-left">
            {name}
          </span>
        )}
        {compact ? null : <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          align="start"
          collisionPadding={8}
          aria-label="選擇圖案"
          className="z-50 flex max-h-(--radix-popover-content-available-height) w-80 max-w-[calc(100vw-1rem)] flex-col gap-2 overflow-y-auto rounded-lg border border-border bg-surface p-3 shadow-2"
        >
          {none !== undefined ? (
            <button
              type="button"
              aria-pressed={value === null}
              onClick={() => pick(null)}
              className={cn(
                'rounded-md border px-2.5 py-1.5 text-left text-sm',
                value === null ? PRESSED_CLASS : 'border-border',
              )}
            >
              {none}
            </button>
          ) : null}
          {EMBLEM_GROUPS.map((g) => (
            <fieldset key={g.label} className="m-0 min-w-0 border-0 p-0">
              <legend className="mb-1 p-0 text-xs text-muted">{g.label}</legend>
              <div className="grid grid-cols-7 gap-1">
                {g.ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    title={emblemName(id)}
                    aria-label={emblemName(id)}
                    aria-pressed={id === value}
                    onClick={() => pick(id)}
                    className={cn(
                      'flex aspect-square items-center justify-center rounded-md border transition-colors',
                      id === value ? PRESSED_CLASS : 'border-transparent hover:border-accent',
                    )}
                  >
                    <EmblemGlyph id={id} className="size-7" />
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
