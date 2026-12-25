/** 剪紙、花紋紙、塗鴉的縮圖（照現在的顏色畫），與「挑一張」的對話框 */
import { useCallback, useDeferredValue } from 'react';
import { peekArt, useArts } from '@/core/artlib/sources';
import { imageSize } from '@/core/image';
import { drawPicture } from '@/core/vector';
import { createRandom, mix, polygon, smooth } from '@/core/vector/kit';
import { PROP_GROUPS } from '@/core/vector/papercutCatalog';
import { type PropId, propShapes } from '@/core/vector/papercuts';
import { Dialog, Tabs } from '@/ui';
import { ArtGallery } from '@/ui/ArtGallery';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { artOf, type PieceId, pieceOfArt } from './arts';
import { paper } from './draw';
import { type DoodleId, type Paper, tool } from './model';
import { DOODLES } from './scenery';

type Ctx = CanvasRenderingContext2D;
export function usePropDraw(size: number) {
  const colors = useDeferredValue(tool.use((d) => d.colors));
  return useCallback(
    (ctx: Ctx, id: PropId) => {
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
/** 剪紙與館藏圖都畫得出來的縮圖；館藏圖還沒下載好的先空著 */
export function usePieceDraw(size: number, ids: readonly PieceId[]) {
  const prop = usePropDraw(size);
  const base = useDeferredValue(tool.use((d) => d.colors[0]));
  const { tick } = useArts(ids.map(artOf).filter((v) => v !== null));
  // biome-ignore lint/correctness/useExhaustiveDependencies: 下載好一張就重畫
  return useCallback(
    (ctx: Ctx, id: PieceId) => {
      const art = artOf(id);
      if (!art) return prop(ctx, id as PropId);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, size, size);
      const img = peekArt(art);
      if (!img) return;
      const s = imageSize(img);
      const k = (size * 0.86) / Math.max(s.width, s.height);
      const [w, h] = [s.width * k, s.height * k];
      ctx.drawImage(img as CanvasImageSource, (size - w) / 2, (size - h) / 2, w, h);
    },
    [prop, base, size, tick],
  );
}
export function usePaperDraw(size: number) {
  const colors = useDeferredValue(tool.use((d) => d.colors));
  return useCallback(
    (ctx: Ctx, v: Paper) => {
      const [base, a] = colors;
      ctx.fillStyle = paper(ctx, v, a, mix(a, base, 0.6), size * 0.23);
      ctx.fillRect(0, 0, size, size);
    },
    [colors, size],
  );
}
export function useDoodleDraw(size: number) {
  const colors = useDeferredValue(tool.use((d) => d.colors));
  return useCallback(
    (ctx: Ctx, v: DoodleId) => {
      const [base, a] = colors;
      const q = DOODLES[v];
      const pts = q
        .pts(createRandom('thumb'))
        .map(([x, y]) => [(x * 0.34 + 0.5) * size, (y * 0.34 + 0.5) * size] as const);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = a;
      ctx.lineWidth = size * 0.052;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(q.soft ? smooth(pts) : polygon(pts, false)));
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
