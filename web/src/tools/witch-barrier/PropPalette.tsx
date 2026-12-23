/** 剪紙的縮圖（照現在的顏色畫），與「挑一張」的對話框 */
import { useCallback, useDeferredValue } from 'react';
import { drawPicture } from '@/core/vector';
import { mix } from '@/core/vector/kit';
import { PROP_GROUPS } from '@/core/vector/papercutCatalog';
import { type PropId, propShapes } from '@/core/vector/papercuts';
import { Dialog, Tabs } from '@/ui';
import { ArtGallery } from '@/ui/ArtGallery';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { artOf, type PieceId, pieceOfArt } from './arts';
import { tool } from './model';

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
  now?: PieceId;
  onPick: (id: PieceId) => void;
}) {
  const draw = usePropDraw(72);
  const art = now ? artOf(now) : null;
  const pick = (id: PieceId) => {
    onPick(id);
    onOpenChange(false);
  };
  const gallery = (kind: 'item' | 'photo') => (
    <ArtGallery kind={kind} now={art ?? ''} onPick={(v) => pick(pieceOfArt(v))} />
  );
  return (
    <Dialog title={title} open={open} onOpenChange={onOpenChange} size="lg">
      <Tabs<'cut' | 'item' | 'photo'>
        aria-label="種類"
        defaultValue={art ? 'item' : 'cut'}
        items={[
          {
            value: 'cut',
            label: '剪紙',
            content: (
              <div className="flex min-w-0 flex-col gap-4">
                {PROP_GROUPS.map((g) => (
                  <div key={g.label} className="flex min-w-0 flex-col gap-2">
                    <h3 className="m-0 text-sm font-bold">{g.label}</h3>
                    <ThumbToggles
                      aria-label={g.label}
                      values={now && !art ? [now as PropId] : NONE}
                      onToggle={pick}
                      draw={draw}
                      dim={false}
                      size={72}
                      minItemWidth={68}
                      options={g.items.map((q) => ({ value: q.id, label: q.label }))}
                    />
                  </div>
                ))}
              </div>
            ),
          },
          { value: 'item', label: '館藏物品', content: gallery('item') },
          { value: 'photo', label: '老照片與景', content: gallery('photo') },
        ]}
      />
    </Dialog>
  );
}
