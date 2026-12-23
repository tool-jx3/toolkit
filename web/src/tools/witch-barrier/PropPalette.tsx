/** 剪紙的縮圖（照現在的顏色畫），與「挑一張」的對話框 */
import { useCallback, useDeferredValue } from 'react';
import { drawPicture } from '@/core/vector';
import { mix } from '@/core/vector/kit';
import { type PropId, propShapes } from '@/core/vector/papercuts';
import { Dialog } from '@/ui';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { tool } from './model';
import { PROP_GROUPS } from './props';

export function usePropDraw(size: number) {
  const colors = useDeferredValue(tool.use((d) => d.colors));
  return useCallback(
    (ctx: CanvasRenderingContext2D, id: PropId) => {
      const [base, a, b, c, k] = colors;
      drawPicture(
        ctx,
        {
          width: size,
          height: size,
          background: base,
          items: [
            {
              type: 'group',
              x: size / 2,
              y: size / 2,
              scale: (size / 96) * 0.76,
              items: propShapes(id, { a, b, c, p: mix(base, '#ffffff', 0.82), k }),
            },
          ],
        },
        1,
      );
    },
    [colors, size],
  );
}
const NONE: readonly PropId[] = [];
export function PropDialog({
  title,
  open,
  onOpenChange,
  now,
  onPick,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 現在用的那一種（標示出來） */
  now?: PropId;
  onPick: (id: PropId) => void;
}) {
  const draw = usePropDraw(72);
  return (
    <Dialog title={title} open={open} onOpenChange={onOpenChange} size="lg">
      <div className="flex min-w-0 flex-col gap-4">
        {PROP_GROUPS.map((g) => (
          <div key={g.label} className="flex min-w-0 flex-col gap-2">
            <h3 className="m-0 text-sm font-bold">{g.label}</h3>
            <ThumbToggles
              aria-label={g.label}
              values={now ? [now] : NONE}
              onToggle={(id) => {
                onPick(id);
                onOpenChange(false);
              }}
              draw={draw}
              dim={false}
              size={72}
              minItemWidth={68}
              options={g.items.map((q) => ({ value: q.id, label: q.label }))}
            />
          </div>
        ))}
      </div>
    </Dialog>
  );
}
