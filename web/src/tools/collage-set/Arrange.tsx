/** 疊在畫面上的操作層、下面的快速列、元素清單 */
import { ChevronDown, ChevronUp, Copy, Eye, FlipHorizontal2, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { artLabel } from '@/core/artlib/sources';
import type { Placement } from '@/core/scene';
import { Button, Field, IconButton, LayerList, Segmented } from '@/ui';
import { LayoutCanvas, type LayoutSticker } from '@/ui/LayoutCanvas';
import { shownEls, type ViewId } from './draw/board';
import { addEl, elsOf, findEl, isBig, patchEl, removeEl, reorder } from './elements';
import { BOARD_SIZE, type El, fillWords, LAYERS, type LayerId, newId, type SetDoc } from './model';
import { AddDialog } from './StylePicker';
import { KIND_LABEL, LAYER_LABEL, STYLE_LABEL } from './strings';
import { tool } from './themes';

export interface Pick {
  selected: string | null;
  onSelect: (id: string | null) => void;
}
/** 清單上的名字 */
export function elName(d: SetDoc, e: El): string {
  if (e.kind === 'text' || e.kind === 'title') {
    const s = fillWords(d, e.text).replace(/\s+/g, ' ').trim();
    if (s) return `${KIND_LABEL[e.kind]}「${s.length > 12 ? `${s.slice(0, 12)}…` : s}」`;
  }
  if (e.kind === 'photo' || e.kind === 'item') {
    const p = e.src === 'own' ? e.pic : e.src in d.pics ? d.pics[e.src as 'p1'] : null;
    const name = p ? (p.image?.name ?? artLabel(p.art)) : '';
    if (name) return `${KIND_LABEL[e.kind]}：${name}`;
  }
  return `${KIND_LABEL[e.kind]}：${STYLE_LABEL[e.kind][e.style] ?? e.style}`;
}
const r1 = (v: number) => Math.round(v * 10) / 10;
/** 拖角落是整個放大：字的大小、間隔、線跟著變 */
function placed(from: El, p: Placement): Partial<El> {
  const kx = p.width / from.w;
  const ky = p.height / from.h;
  const same = Math.abs(kx - ky) < 0.01 && Math.abs(kx - 1) > 0.001;
  return {
    x: p.cx,
    y: p.cy,
    w: p.width,
    h: p.height,
    turn: p.rotation,
    ...(same && from.kind !== 'title'
      ? {
          size: Math.round(from.size * kx),
          gap: Math.round(from.gap * kx),
          ...(from.kind === 'panels' || from.kind === 'screen' || from.kind === 'person'
            ? { line: r1(from.line * kx) }
            : {}),
        }
      : {}),
  };
}

export function ArrangeLayer({ view, selected, onSelect }: Pick & { view: ViewId }) {
  const d = tool.use((v) => v);
  const [W, H] = BOARD_SIZE[d.board];
  const start = useRef<{ el: El; moved: boolean } | null>(null);
  const shown = shownEls(d, d.board, view);
  /* 滿版的選到才放進來，放在最下面，才不會擋住其他的 */
  const list = [
    ...shown.filter((e) => isBig(e, d.board) && e.id === selected),
    ...shown.filter((e) => !isBig(e, d.board)),
  ];
  const stickers = list.map(
    (e): LayoutSticker => ({
      id: e.id,
      label: elName(d, e),
      placement: { cx: e.x, cy: e.y, width: e.w, height: e.h, rotation: e.turn },
    }),
  );
  return (
    <LayoutCanvas
      width={W}
      height={H}
      aria-label="版面上的元素"
      stickers={stickers}
      selectedSticker={selected}
      onSelectSticker={onSelect}
      stickerGestures
      stickerEdges
      stickerRange={{ min: 8, max: 5000 }}
      onStickerChange={(id, p, phase) => {
        if (phase === 'start') {
          const e = findEl(tool.now(), id);
          start.current = e ? { el: e, moved: false } : null;
          tool.gesture.begin();
          return;
        }
        const s = start.current;
        if (phase === 'end') {
          if (s?.moved) patchEl(id, placed(s.el, p));
          start.current = null;
          tool.gesture.commit();
          return;
        }
        const from = s?.el ?? findEl(tool.now(), id);
        if (!from) return;
        if (s) s.moved = true;
        patchEl(id, placed(from, p));
      }}
      onStickerDelete={(id) => {
        removeEl(id);
        onSelect(null);
      }}
    />
  );
}

/** 畫面下面的一列：對選到的元素最常做的事 */
export function QuickBar({ selected, onSelect }: Pick) {
  const d = tool.use((v) => v);
  const e = findEl(d, selected);
  if (!e)
    return (
      <p className="m-0 text-sm text-muted" data-testid="collage-selected">
        點畫面上的東西就能拖曳、縮放、旋轉；滿版的雪、煙、雜點從「元素」的清單點選。
      </p>
    );
  const mine = elsOf(d).filter((x) => x.layer === e.layer);
  const at = mine.findIndex((x) => x.id === e.id);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" data-testid="collage-quick">
      <p className="m-0 mr-1 min-w-0 truncate text-sm" data-testid="collage-selected">
        {elName(d, e)}
      </p>
      <IconButton
        label="往前一層"
        icon={<ChevronUp />}
        disabled={at === mine.length - 1}
        onClick={() => reorder(e.layer, at, at + 1)}
      />
      <IconButton
        label="往後一層"
        icon={<ChevronDown />}
        disabled={at === 0}
        onClick={() => reorder(e.layer, at, at - 1)}
      />
      <IconButton
        label="左右翻"
        icon={<FlipHorizontal2 />}
        onClick={() => patchEl(e.id, { flip: !e.flip })}
      />
      <IconButton
        label="複製一個"
        icon={<Copy />}
        onClick={() => {
          const q = { ...e, id: newId(), x: e.x + 40, y: e.y + 40 };
          if (addEl(q)) onSelect(q.id);
        }}
      />
      <IconButton
        label="刪除"
        icon={<Trash2 />}
        onClick={() => {
          removeEl(e.id);
          onSelect(null);
        }}
      />
      <Segmented<LayerId>
        size="sm"
        aria-label="放在哪一層"
        value={e.layer}
        onValueChange={(v) => patchEl(e.id, { layer: v })}
        options={LAYERS.map((v) => ({ value: v, label: LAYER_LABEL[v] }))}
      />
    </div>
  );
}

/** 「元素」分頁的清單：一層一層，上面的在前面 */
export function ElementList({ selected, onSelect, view }: Pick & { view: ViewId }) {
  const d = tool.use((v) => v);
  const [adding, setAdding] = useState(false);
  const now = findEl(d, selected);
  const [tab, setTab] = useState<LayerId>('front');
  const layer = now?.layer ?? tab;
  const mine = elsOf(d)
    .filter((e) => e.layer === layer)
    .reverse();
  const n = mine.length;
  const hidden = elsOf(d).filter((e) => e.hide).length;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" icon={<Plus />} onClick={() => setAdding(true)}>
          加元素
        </Button>
        {hidden ? (
          <Button
            icon={<Eye />}
            onClick={() =>
              tool.edit((q) => {
                for (const e of elsOf(q)) e.hide = false;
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
          options={[...LAYERS].reverse().map((v) => ({
            value: v,
            label: `${LAYER_LABEL[v]} ${elsOf(d).filter((e) => e.layer === v).length}`,
          }))}
        />
      </Field>
      <div className="max-h-72 overflow-y-auto" data-testid="collage-elements">
        <LayerList
          aria-label={`${LAYER_LABEL[layer]}的元素`}
          compact
          items={mine.map((e) => ({ id: e.id, name: elName(d, e), visible: !e.hide }))}
          selectedId={selected}
          onSelect={onSelect}
          onVisibleChange={(id, v) => patchEl(id, { hide: !v })}
          onMove={(a, b) => reorder(layer, n - 1 - a, n - 1 - b)}
          mode="drop"
          empty={<p className="m-0 text-sm text-muted">這一層沒有東西。</p>}
        />
      </div>
      <AddDialog
        open={adding}
        onOpenChange={setAdding}
        layer={LAYERS.find((l) => l === view) ?? null}
        onAdded={onSelect}
      />
    </div>
  );
}
