/**
 * 選取的部件的操作列（規格 F50～F53）：往前、往後、左右翻轉、上下翻轉、複本、刪除；預覽下方另有名稱與「編輯屬性」。
 */
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  Settings2,
  Trash2,
} from 'lucide-react';
import { Button, IconButton, useToast } from '@/ui';
import { duplicateItems, flipItems, removeItems, shiftZ } from './actions';
import { useDoc, useView } from './store';
import { S } from './strings';

export function useFlip() {
  const toast = useToast();
  return (ids: readonly string[], axis: 'h' | 'v') => {
    const r = flipItems(ids, axis);
    const notes = [r.frames ? S.sel.noFlipFrame : null, r.apngs ? S.sel.noFlipApng : null].filter(
      Boolean,
    );
    if (notes.length)
      toast({ title: notes.join('\n'), tone: r.flipped ? 'info' : 'warning', replace: true });
  };
}

export function SelectionActions() {
  const selected = useView((s) => s.data.selected);
  const toast = useToast();
  const flip = useFlip();
  if (!selected.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1" data-testid="selection-actions">
      <IconButton
        size="sm"
        variant="secondary"
        label={S.sel.front}
        icon={<ArrowUpToLine />}
        onClick={() => shiftZ(selected, 1)}
      />
      <IconButton
        size="sm"
        variant="secondary"
        label={S.sel.back}
        icon={<ArrowDownToLine />}
        onClick={() => shiftZ(selected, -1)}
      />
      <IconButton
        size="sm"
        variant="secondary"
        label={S.sel.flipH}
        icon={<FlipHorizontal2 />}
        onClick={() => flip(selected, 'h')}
      />
      <IconButton
        size="sm"
        variant="secondary"
        label={S.sel.flipV}
        icon={<FlipVertical2 />}
        onClick={() => flip(selected, 'v')}
      />
      <IconButton
        size="sm"
        variant="secondary"
        label={S.sel.duplicate}
        icon={<Copy />}
        onClick={() => {
          const n = duplicateItems(selected);
          if (!n) toast({ title: S.toast.full, tone: 'warning' });
        }}
      />
      <IconButton
        size="sm"
        variant="danger"
        label={S.sel.remove}
        icon={<Trash2 />}
        onClick={() => {
          const n = removeItems(selected);
          if (n) toast({ title: S.sel.removed(n), tone: 'info', replace: true });
        }}
      />
    </div>
  );
}

/** 預覽下方：選了什麼、操作列、到「圖層」分頁編輯屬性 */
export function SelectionBar() {
  const selected = useView((s) => s.data.selected);
  const tab = useView((s) => s.data.tab);
  const patch = useView((s) => s.patch);
  const items = useDoc((s) => s.data.items);
  if (!selected.length) return null;
  const first = items.find((it) => it.id === selected[0]);
  const label = selected.length > 1 ? S.sel.many(selected.length) : (first?.name ?? '');
  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-2 rounded-md border border-border bg-surface px-2 py-1.5"
      data-testid="selection-bar"
    >
      <span className="min-w-0 flex-1 truncate text-sm text-fg">{label}</span>
      <SelectionActions />
      {tab !== 'layers' ? (
        <Button
          size="sm"
          variant="ghost"
          icon={<Settings2 />}
          onClick={() => patch({ tab: 'layers' })}
        >
          {S.sel.edit}
        </Button>
      ) : null}
    </div>
  );
}
