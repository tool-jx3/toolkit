/**
 * 分段選擇（Radix ToggleGroup，單選）。選項少（2～5 個）時取代下拉選單。
 * 方向鍵在選項間移動；不能取消選取（一定有一個值）。再按一次已選的選項時呼叫 onReselect（有給的話）。
 * `columns`：排成固定欄數的格子（選項比較多、一行放不下時，例如 8 個地區排成 4 欄 2 列；npc-names 2026-10 新增）。
 *
 * 選取中的樣子（2026-12-13 介面質感第二批）：軌道（surface-2）上浮起一顆按鈕——`--surface-raised` 的底、1 px 主色框、
 * 主色粗體字、淡陰影，不再是實心主色（畫面上的實心色塊留給主要按鈕）。沒選的選項也有 1 px 透明框、左右內距少 1 px，
 * 框和內距加起來和以前一樣；文字選項另外用粗體的寬度佔位（`tk-bold-reserve`），所以軌道可能比以前寬 0.2～2 px，
 * 換選取時選項最多移 0.3 px（次像素的取整），不會像沒佔位時那樣跟著粗體左右跳。
 * 鍵盤焦點照舊是全站的 2 px 焦點框（外推 2 px），和 1 px 的選取框分得出來。
 */
import { ToggleGroup } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from './cn';
import { useFieldControl } from './Field';

/** 選取中：浮起的按鈕（--surface-raised 底、1 px 主色框、主色粗體字、淡陰影） */
const SEGMENT_ON =
  'data-[state=on]:border-accent data-[state=on]:bg-surface-raised data-[state=on]:font-bold data-[state=on]:text-accent data-[state=on]:shadow-1';

export interface SegmentedOption<V extends string> {
  value: V;
  label: ReactNode;
  /** 只有圖示時必填，給螢幕閱讀器 */
  ariaLabel?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface SegmentedProps<V extends string> {
  value: V;
  onValueChange: (value: V) => void;
  /** 再按一次目前已選的選項時呼叫（例如「再選一次同一種地形也重新產生」）；不給就什麼都不做 */
  onReselect?: (value: V) => void;
  options: readonly SegmentedOption<V>[];
  'aria-label'?: string;
  'aria-labelledby'?: string;
  size?: 'sm' | 'md';
  /** 撐滿寬度、平均分配 */
  fullWidth?: boolean;
  /** 排成固定欄數的格子（撐滿寬度、每格一樣寬）；不給時排成一行（fullWidth 時放不下會換行） */
  columns?: number;
  disabled?: boolean;
  className?: string;
}

export function Segmented<V extends string>({
  value,
  onValueChange,
  onReselect,
  options,
  size = 'md',
  fullWidth,
  columns,
  disabled,
  className,
  ...rest
}: SegmentedProps<V>) {
  const field = useFieldControl(rest);
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => {
        if (v) onValueChange(v as V);
        else onReselect?.(value);
      }}
      disabled={disabled}
      aria-label={rest['aria-label']}
      aria-labelledby={rest['aria-label'] ? undefined : field['aria-labelledby']}
      aria-describedby={field['aria-describedby']}
      id={field.id}
      className={cn(
        'rounded-md border border-border bg-surface-2 p-0.5',
        columns ? 'grid w-full gap-0.5' : 'inline-flex max-w-full',
        !columns && fullWidth && 'flex w-full flex-wrap',
        className,
      )}
      style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          aria-label={o.ariaLabel}
          className={cn(
            'inline-flex min-w-0 items-center justify-center gap-1.5 rounded-sm border border-transparent px-[9px] font-medium text-muted',
            'transition-[color,background-color,border-color,box-shadow] not-data-[state=on]:hover:text-fg disabled:opacity-40',
            SEGMENT_ON,
            '[&_svg]:size-4',
            size === 'sm' ? 'h-6 text-xs' : 'h-7 text-sm',
            columns ? 'w-full' : fullWidth && 'flex-[1_0_auto]',
          )}
        >
          {o.icon ? (
            <span aria-hidden className="inline-flex">
              {o.icon}
            </span>
          ) : null}
          {typeof o.label === 'string' && o.label ? (
            <span className="tk-bold-reserve" data-tk-label={o.label}>
              <span className="truncate">{o.label}</span>
            </span>
          ) : o.label ? (
            <span className="truncate">{o.label}</span>
          ) : null}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
