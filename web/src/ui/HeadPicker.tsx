/** 挑一張臉的對話框（由 HeadPickButton 用到才載入） */
import { useState } from 'react';
import { readHeads, type SharedHead } from '@/core/flat/share';
import { getTool } from '@/registry';
import { Dialog } from './Dialog';
import type { LazyDialogProps } from './LazyPick';
import { LoopThumb } from './ThumbChoice';

export interface HeadPick<T> {
  /** 從哪個工具拿 */
  from: 'flat-avatar' | 'full-figure';
  /** 換上那一顆頭之後的樣子 */
  make: (h: SharedHead) => T;
  draw: (ctx: CanvasRenderingContext2D, made: T) => void;
  thumb: number;
  onPick: (made: T) => void;
}
export function HeadPicker<T extends object>({
  title,
  from,
  make,
  draw,
  thumb,
  onPick,
  onClose,
  returnFocus,
}: HeadPick<T> & LazyDialogProps) {
  const [all] = useState(() =>
    readHeads(from).map((h) => {
      const made = make(h);
      return { ...h, made, draw: (ctx: CanvasRenderingContext2D) => draw(ctx, made) };
    }),
  );
  const name = getTool(from)?.name;
  return (
    <Dialog
      title={title}
      description="會換掉五官、髮型、頭飾和它們的顏色，其他的不變。"
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      returnFocus={returnFocus ?? null}
    >
      {all.length ? (
        <ul
          className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2 p-0"
          data-testid="shared-heads"
        >
          {all.map((h, i) => {
            const label = h.name || (i ? `留下來的第 ${i} 個` : '現在的這一個');
            return (
              <li key={h.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    onPick(h.made);
                    onClose();
                  }}
                  className="focus-visible:focus-ring flex w-full min-w-0 cursor-pointer flex-col gap-1 rounded-md border border-border bg-surface-2 p-1.5 text-center hover:border-accent"
                >
                  <span className="block aspect-square w-full">
                    <LoopThumb width={thumb} height={thumb} draw={h.draw} playing={false} />
                  </span>
                  <span className="truncate text-xs text-fg">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-sm text-muted">還沒有。先在{name}做一個，這裡就會有。</p>
      )}
    </Dialog>
  );
}
