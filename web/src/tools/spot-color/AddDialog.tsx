/** 裝飾的小圖：用現在的配色即時畫；加裝飾與換樣子共用 */
import { useCallback, useMemo } from 'react';
import { drawPicture } from '@/core/vector';
import { Dialog, Tabs, useToast } from '@/ui';
import { ArtGallery } from '@/ui/ArtGallery';
import { ThumbToggles } from '@/ui/ThumbToggles';
import { addItem } from './actions';
import { type Item, itemShapes, KINDS, type KindId, stylesOf } from './items';
import { MAX_ITEMS, makeItem, type SpotDoc, sizeOf } from './model';
import { tool } from './presets';

const THUMB = 132;
/** 小圖裡一格一格的東西太小會看不到：框取小一點 */
const SHOW: Partial<Record<KindId, readonly [number, number]>> = {
  drips: [330, 330],
  squares: [260, 260],
  threads: [330, 330],
  net: [280, 280],
  screen: [240, 240],
  shards: [330, 330],
  melt: [330, 300],
  text: [380, 90],
};
export const isTall = (style: string): boolean => style === 'vertical' || style === 'serifV';
const parse = (v: string): [KindId, string] => v.split('|') as [KindId, string];

export function StyleGrid({
  label,
  kinds,
  like,
  onPick,
}: {
  label: string;
  kinds: readonly KindId[];
  /** 正在改哪一個（帶著它的設定畫，並標示選中的） */
  like?: Item;
  onPick: (kind: KindId, style: string) => void;
}) {
  const inks = tool.use((d) => d.inks);
  const { ink, amount, thick, text } = like ?? {};
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, value: string) => {
      const [kind, style] = parse(value);
      const base = makeItem(kind, {
        style,
        seed: 3,
        ...(ink ? { ink, amount, thick, text } : {}),
        ...(isTall(style) ? { text: text?.slice(0, 6) || 'MAGIC' } : {}),
      });
      const [w, h] = SHOW[kind] ?? [base.w, base.h];
      const i: Item = isTall(style) ? { ...base, w: 90, h: 340 } : { ...base, w, h };
      const color = inks[i.ink === 'auto' ? 'main' : i.ink];
      drawPicture(
        ctx,
        {
          width: THUMB,
          height: THUMB,
          background: inks.paper,
          items: [
            {
              type: 'group',
              x: THUMB / 2,
              y: THUMB / 2,
              scale: (THUMB * 0.84) / Math.max(i.w, i.h),
              items: itemShapes(i, color, inks),
            },
          ],
        },
        ctx.canvas.width / THUMB,
      );
    },
    [inks, ink, amount, thick, text],
  );
  const options = useMemo(
    () =>
      kinds.flatMap((k) =>
        Object.entries(stylesOf(k)).map(([s, name]) => ({
          value: `${k}|${s}`,
          label: name,
          group: kinds.length > 1 ? KINDS[k] : undefined,
        })),
      ),
    [kinds],
  );
  return (
    <ThumbToggles
      aria-label={label}
      values={like ? [`${like.kind}|${like.style}`] : []}
      onToggle={(v) => onPick(...parse(v))}
      draw={draw}
      size={THUMB}
      minItemWidth={84}
      dim={false}
      options={options}
    />
  );
}

/** 加裝飾時怎麼分頁 */
const GROUPS: readonly { id: string; label: string; kinds: readonly KindId[] }[] = [
  { id: 'line', label: '線', kinds: ['drips', 'wire', 'threads', 'rings', 'net'] },
  { id: 'bits', label: '散落的', kinds: ['squares', 'marks', 'shards', 'splash'] },
  { id: 'mass', label: '色塊與筆刷', kinds: ['slab', 'brush', 'scribble', 'screen', 'melt'] },
  { id: 'flora', label: '花與蝶', kinds: ['flora'] },
  { id: 'emblem', label: '圖案', kinds: ['emblem'] },
  { id: 'text', label: '文字', kinds: ['text'] },
];

/** 新的裝飾大小照畫面的短邊；放在中間，立繪後面的放右上角才看得到 */
function placed(d: SpotDoc, kind: KindId, style: string, art = ''): Item {
  const [w, h] = sizeOf(d);
  const i = makeItem(kind, { style, x: w / 2, y: h / 2, ...(art ? { art } : {}) });
  if (isTall(style)) Object.assign(i, { w: 90, h: 620 });
  if (i.layer === 'back') Object.assign(i, { x: w * 0.72, y: h * 0.26 });
  const k = Math.min(w, h) / 1200;
  return { ...i, w: i.w * k, h: i.h * k, seed: 1 + ((d.items.length * 37) % 997) };
}

export function AddDialog({
  open,
  onOpenChange,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onAdded: (id: string) => void;
}) {
  const toast = useToast();
  const add = (kind: KindId, style: string, art?: string) => {
    const i = placed(tool.now(), kind, style, art);
    if (addItem(i)) onAdded(i.id);
    else toast({ title: `最多放 ${MAX_ITEMS} 個裝飾`, tone: 'warning' });
    onOpenChange(false);
  };
  return (
    <Dialog title="加裝飾" open={open} onOpenChange={onOpenChange} size="lg">
      <Tabs
        aria-label="裝飾的種類"
        defaultValue="line"
        items={[
          ...GROUPS.map((g) => ({
            value: g.id,
            label: g.label,
            content: <StyleGrid label={g.label} kinds={g.kinds} onPick={add} />,
          })),
          {
            value: 'art',
            label: '館藏圖',
            content: (
              <div className="flex min-w-0 flex-col gap-3">
                <p className="m-0 text-sm text-muted">
                  公有領域的雕像、花、器物，加上去之後會轉成和立繪一樣的顏色與畫法。
                </p>
                <ArtGallery kind="item" now="" onPick={(art) => add('art', 'pic', art)} />
              </div>
            ),
          },
        ]}
      />
    </Dialog>
  );
}
