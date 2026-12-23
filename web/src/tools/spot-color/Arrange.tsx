/** 疊在畫面上的操作層、下面的快速列、裝飾清單 */
import { ChevronDown, ChevronUp, Copy, Eye, FlipHorizontal2, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { artLabel } from '@/core/artlib/sources';
import type { Placement } from '@/core/scene';
import { Button, Field, IconButton, LayerList, Segmented } from '@/ui';
import { LayoutCanvas, type LayoutSticker } from '@/ui/LayoutCanvas';
import { AddDialog } from './AddDialog';
import { addItem, FIGURE, findItem, patchItem, removeItem, reorder } from './actions';
import { type Item, KINDS, type KindId, LAYERS, type LayerId, stylesOf } from './items';
import { newId, sizeOf } from './model';
import { tool } from './presets';

export interface Pick {
  selected: string | null;
  onSelect: (id: string | null) => void;
}
const LAYER_IDS = Object.keys(LAYERS) as LayerId[];
/** 清單上的名字 */
export function itemName(i: Item): string {
  if (i.kind === 'text') {
    const s = i.text.trim();
    return `文字「${s.length > 12 ? `${s.slice(0, 12)}…` : s}」`;
  }
  return `${KINDS[i.kind]}：${i.kind === 'art' ? artLabel(i.art) : (stylesOf(i.kind)[i.style] ?? '')}`;
}
/** 框裡大多是空的 */
const LOOSE: ReadonlySet<KindId> = new Set(['squares', 'marks', 'shards', 'splash', 'melt', 'net']);
/** 蓋住一大片的：選到才放進操作層，不然點不到立繪與下面的東西 */
const isBig = (i: Item, w: number, h: number): boolean =>
  i.w * i.h > w * h * (LOOSE.has(i.kind) ? 0.2 : 0.4);

export function ArrangeLayer({
  selected,
  onSelect,
  ratio,
}: Pick & {
  /** 立繪的高 ÷ 寬；還沒讀好是 0 */
  ratio: number;
}) {
  const d = tool.use((v) => v);
  const [W, H] = sizeOf(d);
  const start = useRef<{ from: Placement; moved: boolean } | null>(null);
  const shown = d.items.filter((i) => !i.hide);
  const p = d.place;
  const figure: LayoutSticker[] =
    ratio && !d.solo
      ? [
          {
            id: FIGURE,
            label: '立繪',
            placement: { cx: p.x, cy: p.y, width: p.w, height: p.w * ratio, rotation: p.turn },
          },
        ]
      : [];
  const list = [
    ...shown.filter((i) => isBig(i, W, H) && i.id === selected),
    ...shown.filter((i) => !isBig(i, W, H) && i.layer === 'back'),
    ...shown.filter((i) => !isBig(i, W, H) && i.layer === 'front'),
  ];
  const put = (id: string, q: Placement, from: Placement) => {
    if (id !== FIGURE) {
      patchItem(id, { x: q.cx, y: q.cy, w: q.width, h: q.height, turn: q.rotation });
      return;
    }
    /* 立繪不拉扁：只拉高的那一邊就照高算 */
    const tall = Math.abs(q.width - from.width) < 0.01 && Math.abs(q.height - from.height) > 0.01;
    tool.edit((v) => {
      Object.assign(v.place, {
        x: q.cx,
        y: q.cy,
        w: tall ? q.height / ratio : q.width,
        turn: q.rotation,
      });
    });
  };
  const now = (id: string): Placement | null => {
    const v = tool.now();
    if (id === FIGURE) {
      const f = v.place;
      return { cx: f.x, cy: f.y, width: f.w, height: f.w * ratio, rotation: f.turn };
    }
    const i = findItem(v, id);
    return i ? { cx: i.x, cy: i.y, width: i.w, height: i.h, rotation: i.turn } : null;
  };
  return (
    <LayoutCanvas
      width={W}
      height={H}
      aria-label="畫面上的立繪與裝飾"
      stickers={[
        ...figure,
        ...list.map(
          (i): LayoutSticker => ({
            id: i.id,
            label: itemName(i),
            placement: { cx: i.x, cy: i.y, width: i.w, height: i.h, rotation: i.turn },
          }),
        ),
      ]}
      selectedSticker={selected}
      onSelectSticker={onSelect}
      stickerGestures
      stickerEdges
      stickerRange={{ min: 8, max: 6000 }}
      onStickerChange={(id, q, phase) => {
        if (phase === 'start') {
          const from = now(id);
          start.current = from ? { from, moved: false } : null;
          tool.gesture.begin();
          return;
        }
        const s = start.current;
        if (phase === 'end') {
          if (s?.moved) put(id, q, s.from);
          start.current = null;
          tool.gesture.commit();
          return;
        }
        const from = s?.from ?? now(id);
        if (!from) return;
        if (s) s.moved = true;
        put(id, q, from);
      }}
      onStickerDelete={(id) => {
        if (id === FIGURE) return;
        removeItem(id);
        onSelect(null);
      }}
    />
  );
}

/** 畫面下面的一列：對選到的東西最常做的事 */
export function QuickBar({ selected, onSelect }: Pick) {
  const d = tool.use((v) => v);
  const i = findItem(d, selected);
  if (selected === FIGURE && !d.solo)
    return (
      <div className="flex min-w-0 flex-wrap items-center gap-2" data-testid="spot-quick">
        <p className="m-0 mr-1 text-sm" data-testid="spot-selected">
          立繪
        </p>
        <IconButton
          label="左右翻"
          icon={<FlipHorizontal2 />}
          onClick={() =>
            tool.edit((v) => {
              v.place.flip = !v.place.flip;
            })
          }
        />
      </div>
    );
  if (!i)
    return (
      <p className="m-0 text-sm text-muted" data-testid="spot-selected">
        點畫面上的立繪或裝飾就能拖曳、縮放、旋轉；鋪滿畫面的裝飾從「裝飾」的清單點選。
      </p>
    );
  const mine = d.items.filter((x) => x.layer === i.layer);
  const at = mine.findIndex((x) => x.id === i.id);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" data-testid="spot-quick">
      <p className="m-0 mr-1 min-w-0 truncate text-sm" data-testid="spot-selected">
        {itemName(i)}
      </p>
      <IconButton
        label="往前一層"
        icon={<ChevronUp />}
        disabled={at === mine.length - 1}
        onClick={() => reorder(i.layer, at, at + 1)}
      />
      <IconButton
        label="往後一層"
        icon={<ChevronDown />}
        disabled={at === 0}
        onClick={() => reorder(i.layer, at, at - 1)}
      />
      <IconButton
        label="左右翻"
        icon={<FlipHorizontal2 />}
        onClick={() => patchItem(i.id, { flip: !i.flip })}
      />
      <IconButton
        label="複製一個"
        icon={<Copy />}
        onClick={() => {
          const q = { ...i, id: newId(), x: i.x + 40, y: i.y + 40 };
          if (addItem(q)) onSelect(q.id);
        }}
      />
      <IconButton
        label="刪除"
        icon={<Trash2 />}
        onClick={() => {
          removeItem(i.id);
          onSelect(null);
        }}
      />
      <Segmented<LayerId>
        size="sm"
        aria-label="放在立繪的前面或後面"
        value={i.layer}
        onValueChange={(v) => patchItem(i.id, { layer: v })}
        options={LAYER_IDS.map((v) => ({ value: v, label: LAYERS[v] }))}
      />
    </div>
  );
}

/** 「裝飾」分頁的清單：上面的在前面 */
export function ItemList({ selected, onSelect }: Pick) {
  const d = tool.use((v) => v);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState<LayerId>('front');
  const layer = findItem(d, selected)?.layer ?? tab;
  const mine = d.items.filter((i) => i.layer === layer).reverse();
  const n = mine.length;
  const hidden = d.items.filter((i) => i.hide).length;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" icon={<Plus />} onClick={() => setAdding(true)}>
          加裝飾
        </Button>
        {hidden ? (
          <Button
            icon={<Eye />}
            onClick={() =>
              tool.edit((q) => {
                for (const i of q.items) i.hide = false;
              })
            }
          >
            顯示藏起來的 {hidden} 個
          </Button>
        ) : null}
      </div>
      <Field label="哪一層">
        <Segmented<LayerId>
          fullWidth
          value={layer}
          onValueChange={(v) => {
            onSelect(null);
            setTab(v);
          }}
          options={LAYER_IDS.toReversed().map((v) => ({
            value: v,
            label: `${LAYERS[v]} ${d.items.filter((i) => i.layer === v).length}`,
          }))}
        />
      </Field>
      <div className="max-h-72 overflow-y-auto" data-testid="spot-items">
        <LayerList
          aria-label={`${LAYERS[layer]}的裝飾`}
          compact
          items={mine.map((i) => ({ id: i.id, name: itemName(i), visible: !i.hide }))}
          selectedId={selected}
          onSelect={onSelect}
          onVisibleChange={(id, v) => patchItem(id, { hide: !v })}
          onMove={(a, b) => reorder(layer, n - 1 - a, n - 1 - b)}
          mode="drop"
          empty={<p className="m-0 text-sm text-muted">這一層沒有東西。</p>}
        />
      </div>
      <AddDialog open={adding} onOpenChange={setAdding} onAdded={onSelect} />
    </div>
  );
}
