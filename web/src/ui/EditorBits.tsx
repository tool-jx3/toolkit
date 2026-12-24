/** 富文字編輯器工具列的零件（2026-12-24 從 scenario-desk 搬來）：按了打開的小面板、文字顏色的色票 */
import { Popover } from 'radix-ui';
import { type ReactNode, useState } from 'react';
import { TINT_NAMES, TINTS, type Tint } from '@/core/tiptap/tints';
import { IconButton } from './Button';
import { cn } from './cn';

export function EditorPop({
  label,
  icon,
  pressed,
  disabled,
  children,
}: {
  label: string;
  icon: ReactNode;
  pressed?: boolean;
  disabled?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <IconButton
          size="sm"
          variant="ghost"
          label={label}
          icon={icon}
          disabled={disabled}
          className={pressed ? 'text-accent' : undefined}
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          collisionPadding={8}
          aria-label={label}
          className="z-50 w-64 max-w-[calc(100vw-1rem)] rounded-md border border-border bg-surface p-2 text-sm shadow-2"
        >
          {children(() => setOpen(false))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** 顏色照 `[data-tint=…]{--k:…}` 的樣式（工具自己的 CSS 要有） */
export function TintSwatches({ value, onPick }: { value: Tint; onPick: (t: Tint) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {TINTS.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={value === t}
          onClick={() => onPick(t)}
          data-tint={t}
          className={cn(
            'flex flex-col items-center gap-1 rounded-sm border p-1.5 text-xs hover:bg-surface-3 focus-visible:focus-ring',
            value === t ? 'border-accent' : 'border-transparent',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'size-5 rounded-full border border-border-strong',
              t === 'none' ? '' : 'bg-(--k)',
            )}
          />
          {t === 'none' ? '沒有' : TINT_NAMES[t]}
        </button>
      ))}
    </div>
  );
}
