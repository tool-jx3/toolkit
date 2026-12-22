/**
 * 「清單＋選一個來改」（2026-12-22）：上面是可以拖曳排序的清單，下面兩顆按鈕（加一個、刪掉選取的），
 * 選到的那一項的設定由工具放在清單下面。用在一份文件裡有好幾個同類項目、每個項目欄位很多的工具
 * （密碼鎖的鎖、復古終端機的檔案、架空曆法的月份與節日…）。
 *
 * `pickedIndex(items, id)`：選取的那一項不見時（刪掉、復原）退回第一項；清單是空的回傳 -1。
 */
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { SortableList } from './SortableList';

export const pickedIndex = (items: readonly { id: string }[], id: string | null): number =>
  items.length
    ? Math.max(
        0,
        items.findIndex((x) => x.id === id),
      )
    : -1;

export function PickList<T extends { id: string }>({
  items,
  selectedId,
  onSelect,
  onItems,
  create,
  name,
  meta,
  max,
  min = 0,
  addLabel,
  removeLabel,
  empty,
  ...rest
}: {
  items: readonly T[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** 改清單（在工具的 edit 裡呼叫，直接改傳進來的陣列） */
  onItems: (fn: (list: T[]) => void) => void;
  /** 做一個新的項目 */
  create: () => T;
  name: (item: T, index: number) => ReactNode;
  /** 列右邊的小字 */
  meta?: (item: T, index: number) => ReactNode;
  max: number;
  /** 至少留幾個（預設 0） */
  min?: number;
  addLabel: string;
  removeLabel: string;
  empty?: ReactNode;
  'aria-label': string;
  'data-testid'?: string;
}) {
  const index = pickedIndex(items, selectedId);
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid={rest['data-testid']}>
      <SortableList
        aria-label={rest['aria-label']}
        items={items}
        getId={(x) => x.id}
        mode="drop"
        selectedId={items[index]?.id ?? null}
        onSelect={onSelect}
        onMove={(a, b) =>
          onItems((list) => {
            const [x] = list.splice(a, 1);
            if (x) list.splice(b, 0, x);
          })
        }
        empty={empty ? <p className="m-0 text-sm text-muted">{empty}</p> : undefined}
        renderItem={(x, { index: i }) => (
          <div className="flex min-w-0 items-center gap-2 py-1 pr-2">
            <GripVertical
              data-drag-handle
              aria-hidden
              className="size-4 shrink-0 touch-none text-muted"
            />
            <span className="min-w-0 flex-1 truncate text-sm">{name(x, i)}</span>
            {meta ? <span className="shrink-0 text-xs text-muted">{meta(x, i)}</span> : null}
          </div>
        )}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          icon={<Plus />}
          disabled={items.length >= max}
          onClick={() => {
            const x = create();
            onItems((list) => {
              list.push(x);
            });
            onSelect(x.id);
          }}
        >
          {addLabel}
        </Button>
        <Button
          size="sm"
          icon={<Trash2 />}
          disabled={items.length <= min}
          onClick={() => {
            onSelect((items[index + 1] ?? items[index - 1])?.id ?? '');
            onItems((list) => {
              list.splice(index, 1);
            });
          }}
        >
          {removeLabel}
        </Button>
      </div>
    </div>
  );
}
