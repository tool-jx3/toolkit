/** 自己擺剪紙：疊在預覽上的操作層（拖曳、縮放、旋轉）與下面的工具列 */
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  FlipHorizontal2,
  Layers,
  Palette,
  Plus,
  Replace,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { Placement } from '@/core/scene';
import { Button, Field, IconButton, Segmented, Slider, Toggle } from '@/ui';
import { LayoutCanvas, type LayoutSticker } from '@/ui/LayoutCanvas';
import { canvasSize, newPiece, piecesOf } from './layout';
import { fixPiece, LAYERS, type LayerId, PIECE_MAX, type Piece, tool } from './model';
import { PropDialog } from './PropPalette';
import { pieceName } from './props';
import { LAYER_LABEL } from './strings';

interface Props {
  selected: number | null;
  onSelect: (index: number | null) => void;
}
/** 自動排的先變成自己擺的，再改 */
const edit = (recipe: (pieces: Piece[]) => void) => {
  const now = tool.now();
  const pieces = piecesOf(now, now.layer);
  tool.edit((d) => {
    const l = d[d.layer];
    l.pieces ??= pieces;
    recipe(l.pieces);
  });
};
const patch = (i: number, next: Partial<Piece>) =>
  edit((list) => {
    const p = list[i];
    const fixed = p && fixPiece({ ...p, ...next });
    if (fixed) list[i] = fixed;
  });
function usePieces(): { pieces: Piece[]; layer: LayerId } {
  const d = tool.use((v) => v);
  return { pieces: useMemo(() => piecesOf(d, d.layer), [d]), layer: d.layer };
}

export function ArrangeLayer({ selected, onSelect }: Props) {
  const canvas = tool.use((d) => d.canvas);
  const { W, H, M } = canvasSize({ canvas });
  const { pieces, layer } = usePieces();
  const moved = useRef(false);
  const stickers = pieces.map((p, i): LayoutSticker => {
    const s = (p.size / 100) * M;
    return {
      id: String(i),
      label: `${pieceName(p.id)}（第 ${i + 1} 張）`,
      placement: {
        cx: (p.x / 100) * W,
        cy: (p.y / 100) * H,
        width: s,
        height: s,
        rotation: p.turn,
      },
    };
  });
  const place = (id: string, p: Placement) =>
    patch(Number(id), {
      x: (p.cx / W) * 100,
      y: (p.cy / H) * 100,
      size: (p.width / M) * 100,
      turn: p.rotation,
    });
  return (
    <LayoutCanvas
      width={W}
      height={H}
      aria-label={`${LAYER_LABEL[layer]}的剪紙`}
      stickers={stickers}
      selectedSticker={selected === null ? null : String(selected)}
      onSelectSticker={(id) => onSelect(id === null ? null : Number(id))}
      stickerGestures
      stickerRange={{ min: M * 0.02, max: M * 1.5 }}
      onStickerChange={(id, p, phase) => {
        if (phase === 'start') {
          moved.current = false;
          tool.gesture.begin();
        } else if (phase === 'end') {
          /* 只是點一下：不動它（有些剪紙本來就有一半在畫面外） */
          if (moved.current) place(id, p);
          tool.gesture.commit();
        } else {
          moved.current = true;
          place(id, p);
        }
      }}
      onStickerDelete={(id) => {
        edit((list) => list.splice(Number(id), 1));
        onSelect(null);
      }}
    />
  );
}

export function ArrangeBar({ selected, onSelect }: Props) {
  const both = tool.use((d) => d.both);
  const manual = tool.use((d) => d[d.layer].pieces !== null);
  const { pieces, layer } = usePieces();
  const [dialog, setDialog] = useState<'add' | 'swap' | null>(null);
  const n = pieces.length;
  const i = selected !== null && selected < n ? selected : null;
  const p = i === null ? null : pieces[i]!;
  const other: LayerId = layer === 'back' ? 'front' : 'back';
  const full = n >= PIECE_MAX;
  const step = (by: number) => onSelect(i === null ? (by > 0 ? 0 : n - 1) : (i + by + n) % n);
  /** 換前後：陣列後面的畫在上面 */
  const order = (to: number) => {
    if (i === null) return;
    edit((list) => {
      const [it] = list.splice(i, 1);
      if (it) list.splice(to, 0, it);
    });
    onSelect(to);
  };
  const { gesture } = tool;
  const live = (key: 'size' | 'turn') => ({
    onChange: gesture.live((v: number) => {
      if (i !== null) patch(i, { [key]: v });
    }),
    onCommit: gesture.commit,
  });
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="barrier-arrange-bar">
      {both ? (
        <Segmented<LayerId>
          className="self-start"
          aria-label="擺哪一層"
          value={layer}
          onValueChange={(v) => {
            onSelect(null);
            tool.edit((d) => {
              d.layer = v;
            });
          }}
          options={LAYERS.map((v) => ({ value: v, label: `擺${LAYER_LABEL[v]}` }))}
        />
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button icon={<Plus />} disabled={full} onClick={() => setDialog('add')}>
          加一張
        </Button>
        <IconButton
          label="選上一張"
          icon={<ChevronLeft />}
          disabled={!n}
          onClick={() => step(-1)}
        />
        <IconButton
          label="選下一張"
          icon={<ChevronRight />}
          disabled={!n}
          onClick={() => step(1)}
        />
        <p className="m-0 min-w-0 text-sm" data-testid="barrier-selected">
          {p && i !== null
            ? `${pieceName(p.id)}（第 ${i + 1} 張，共 ${n} 張）`
            : n
              ? `點一張剪紙就能拖曳（共 ${n} 張）`
              : '這一層沒有剪紙'}
        </p>
      </div>
      {p && i !== null ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="大小">
              <Slider min={2} max={150} step={0.5} unit="%" value={p.size} {...live('size')} />
            </Field>
            <Field label="角度">
              <Slider min={-180} max={180} unit="°" value={p.turn} {...live('turn')} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<ChevronUp />}
              disabled={i === n - 1}
              onClick={() => order(i + 1)}
            >
              往前
            </Button>
            <Button size="sm" icon={<ChevronDown />} disabled={!i} onClick={() => order(i - 1)}>
              往後
            </Button>
            <Button
              size="sm"
              icon={<ArrowUpToLine />}
              disabled={i === n - 1}
              onClick={() => order(n - 1)}
            >
              最前面
            </Button>
            <Button size="sm" icon={<ArrowDownToLine />} disabled={!i} onClick={() => order(0)}>
              最後面
            </Button>
            <Button
              size="sm"
              icon={<FlipHorizontal2 />}
              onClick={() => patch(i, { flip: !p.flip })}
            >
              左右翻
            </Button>
            <Button
              size="sm"
              icon={<Palette />}
              onClick={() => patch(i, { tone: (p.tone + 1) % 3 })}
            >
              換配色
            </Button>
            <Button size="sm" icon={<Replace />} onClick={() => setDialog('swap')}>
              換一種
            </Button>
            <Button
              size="sm"
              icon={<Copy />}
              disabled={full}
              onClick={() => {
                edit((list) => {
                  const q = fixPiece({ ...p, x: p.x + 3, y: p.y + (p.hang ? 0 : 3) });
                  if (q) list.push(q);
                });
                onSelect(n);
              }}
            >
              複製
            </Button>
            <Button
              size="sm"
              icon={<Layers />}
              onClick={() => {
                const now = tool.now();
                const here = piecesOf(now, layer).filter((_, k) => k !== i);
                const there = [...piecesOf(now, other), p].slice(-PIECE_MAX);
                tool.edit((d) => {
                  d[layer].pieces = here;
                  d[other].pieces = there;
                  d.both = true;
                });
                onSelect(null);
              }}
            >
              移到{LAYER_LABEL[other]}
            </Button>
            <Button
              size="sm"
              variant="danger"
              icon={<Trash2 />}
              onClick={() => {
                edit((list) => list.splice(i, 1));
                onSelect(null);
              }}
            >
              刪除
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Field label="從上面吊下來" layout="inline">
              <Toggle checked={p.hang} onCheckedChange={(v) => patch(i, { hang: v })} />
            </Field>
            <Field label="深色紙邊" layout="inline">
              <Toggle checked={p.dark} onCheckedChange={(v) => patch(i, { dark: v })} />
            </Field>
          </div>
        </>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={!n}
          onClick={() => {
            edit((list) => list.splice(0));
            onSelect(null);
          }}
        >
          全部拿掉
        </Button>
        <Button
          size="sm"
          disabled={!manual}
          onClick={() => {
            tool.edit((d) => {
              d[d.layer].pieces = null;
            });
            onSelect(null);
          }}
        >
          改回自動排
        </Button>
      </div>
      <PropDialog
        title={dialog === 'swap' ? '換成哪一種' : '加哪一種剪紙'}
        open={dialog !== null}
        onOpenChange={(v) => {
          if (!v) setDialog(null);
        }}
        now={dialog === 'swap' ? p?.id : undefined}
        onPick={(id) => {
          if (dialog === 'swap' && i !== null) patch(i, { id });
          else {
            edit((list) => {
              list.push(newPiece(id));
            });
            onSelect(n);
          }
        }}
      />
    </div>
  );
}
