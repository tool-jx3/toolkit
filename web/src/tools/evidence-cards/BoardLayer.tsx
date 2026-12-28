/**
 * 疊在盤面預覽上的操作層：點選、按住 Shift 多選、在空白處拖出範圍、整組拖曳（吸附格線）、右下角拉大小、
 * 方向鍵微調、Delete 拿掉；也收從卡片盒拖過來的卡。座標是盤面的 px。
 */
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';
import { gridPath, snapTo } from './board';
import { type Board, type CardsDoc, cardTitle, type Item, tool } from './model';

export const DRAG_TYPE = 'application/x-evidence-card';
interface Drag {
  kind: 'move' | 'size' | 'range';
  id: string;
  /** 開始時的位置（盤面座標） */
  x: number;
  y: number;
  from: Map<string, Pick<Item, 'x' | 'y' | 'w' | 'h'>>;
  moved: boolean;
}
const itemName = (d: CardsDoc, i: Item, n: number): string =>
  `第 ${n + 1} 個：${i.kind === 'card' ? cardTitle(d.cards.find((c) => c.id === i.card) ?? d.cards[0]!) : i.kind === 'text' ? i.text : (i.image?.name ?? '圖片')}`;

export function BoardLayer({
  board,
  doc,
  picked,
  setPicked,
  onDropCard,
}: {
  board: Board;
  doc: CardsDoc;
  picked: readonly string[];
  setPicked: (ids: string[]) => void;
  onDropCard: (id: string, x: number, y: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [range, setRange] = useState<[number, number, number, number] | null>(null);
  const [dragging, setDragging] = useState(false);
  const at = (e: { clientX: number; clientY: number }): [number, number] => {
    const b = root.current?.getBoundingClientRect();
    return b?.width && b.height
      ? [((e.clientX - b.left) / b.width) * board.w, ((e.clientY - b.top) / b.height) * board.h]
      : [0, 0];
  };
  const begin = (e: PointerEvent, kind: Drag['kind'], id: string, ids: readonly string[]) => {
    const [x, y] = at(e);
    drag.current = {
      kind,
      id,
      x,
      y,
      moved: false,
      from: new Map(
        board.items
          .filter((i) => ids.includes(i.id) && !i.locked)
          .map((i) => [i.id, { x: i.x, y: i.y, w: i.w, h: i.h }]),
      ),
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (kind !== 'range') tool.gesture.begin();
  };
  const down = (e: PointerEvent, i: Item) => {
    if (e.button) return;
    e.stopPropagation();
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      setPicked(picked.includes(i.id) ? picked.filter((v) => v !== i.id) : [...picked, i.id]);
      return;
    }
    const ids = picked.includes(i.id) ? picked : [i.id];
    if (ids !== picked) setPicked([...ids]);
    begin(e, 'move', i.id, ids);
  };
  const move = (e: PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    const [x, y] = at(e);
    let [dx, dy] = [x - g.x, y - g.y];
    if (!g.moved && Math.hypot(dx, dy) < board.w * 0.003) return;
    g.moved = true;
    if (g.kind !== 'range') setDragging(true);
    if (g.kind === 'range') {
      setRange([Math.min(x, g.x), Math.min(y, g.y), Math.abs(dx), Math.abs(dy)]);
      return;
    }
    const lead = g.from.get(g.id);
    if (!lead) return;
    /* 按住 Alt 暫時不吸附 */
    const snap = board.snap && !e.altKey;
    if (g.kind === 'size') {
      const k = Math.max(0.05, (lead.w + dx) / lead.w, (lead.h + dy) / lead.h);
      const w = Math.max(
        16,
        snap
          ? Math.round((lead.w * k) / board.grid) * board.grid || board.grid
          : Math.round(lead.w * k),
      );
      const h = Math.max(16, Math.round((lead.h * w) / lead.w));
      tool.edit((d) => {
        const i = d.board.items.find((v) => v.id === g.id);
        if (!i) return;
        /* 左上角不動 */
        i.x = lead.x - lead.w / 2 + w / 2;
        i.y = lead.y - lead.h / 2 + h / 2;
        i.w = w;
        i.h = h;
      });
      return;
    }
    if (snap) {
      dx = snapTo(lead.x + dx, lead.w, board.grid) - lead.x;
      dy = snapTo(lead.y + dy, lead.h, board.grid) - lead.y;
    }
    tool.edit((d) => {
      for (const i of d.board.items) {
        const f = g.from.get(i.id);
        if (!f) continue;
        i.x = Math.round(Math.min(board.w, Math.max(0, f.x + dx)));
        i.y = Math.round(Math.min(board.h, Math.max(0, f.y + dy)));
      }
    });
  };
  const up = () => {
    const g = drag.current;
    drag.current = null;
    setDragging(false);
    if (!g) return;
    if (g.kind !== 'range') tool.gesture.commit();
    else {
      const r = range;
      setPicked(
        r
          ? board.items
              .filter((i) => i.x > r[0] && i.x < r[0] + r[2] && i.y > r[1] && i.y < r[1] + r[3])
              .map((i) => i.id)
          : [],
      );
      setRange(null);
    }
  };
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? board.grid : board.snap ? board.grid : 4;
    const by = (
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<
        string,
        [number, number]
      >
    )[e.key];
    const ids = new Set(picked);
    if (by) {
      e.preventDefault();
      tool.edit((d) => {
        for (const i of d.board.items)
          if (ids.has(i.id) && !i.locked) {
            i.x = Math.min(board.w, Math.max(0, i.x + by[0] * step));
            i.y = Math.min(board.h, Math.max(0, i.y + by[1] * step));
          }
      });
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && picked.length) {
      e.preventDefault();
      tool.edit((d) => {
        d.board.items = d.board.items.filter((i) => !ids.has(i.id));
      });
      setPicked([]);
    } else if (e.key === 'Escape') setPicked([]);
  };
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 空白處拖出範圍；鍵盤用每個東西自己的按鈕
    <div
      ref={root}
      className="absolute inset-0 overflow-hidden"
      data-testid="evidence-board-layer"
      onPointerDown={(e) => {
        if (e.button || e.pointerType === 'touch') {
          if (!e.button) setPicked([]);
          return;
        }
        begin(e, 'range', '', []);
      }}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(DRAG_TYPE)) e.preventDefault();
      }}
      onDrop={(e) => {
        const id = e.dataTransfer.getData(DRAG_TYPE);
        if (!id) return;
        e.preventDefault();
        onDropCard(id, ...at(e));
      }}
    >
      {board.showGrid || (dragging && board.snap) ? <Grid board={board} /> : null}
      {board.items.map((i, n) => {
        const on = picked.includes(i.id);
        return (
          <button
            key={i.id}
            type="button"
            aria-label={itemName(doc, i, n)}
            aria-pressed={on}
            className="absolute cursor-move touch-none border-2 border-transparent bg-transparent p-0 hover:border-accent/70 focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent"
            style={{
              left: pct(i.x - i.w / 2, board.w),
              top: pct(i.y - i.h / 2, board.h),
              width: pct(i.w, board.w),
              height: pct(i.h, board.h),
              rotate: `${i.rotate}deg`,
              ...(i.locked ? { cursor: 'default' } : {}),
            }}
            onPointerDown={(e) => down(e, i)}
            onClick={(e) => {
              if (!e.detail)
                setPicked(e.shiftKey ? [...picked.filter((v) => v !== i.id), i.id] : [i.id]);
            }}
          />
        );
      })}
      {picked.length === 1
        ? board.items
            .filter((i) => i.id === picked[0] && !i.locked && !i.rotate)
            .map((i) => (
              <span
                key={i.id}
                aria-hidden
                data-testid="evidence-resize"
                className="absolute size-4 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize touch-none rounded-sm border-2 border-white bg-accent"
                style={{ left: pct(i.x + i.w / 2, board.w), top: pct(i.y + i.h / 2, board.h) }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  begin(e, 'size', i.id, [i.id]);
                }}
              />
            ))
        : null}
      {range ? (
        <span
          aria-hidden
          className="pointer-events-none absolute border border-accent bg-accent/15"
          style={{
            left: pct(range[0], board.w),
            top: pct(range[1], board.h),
            width: pct(range[2], board.w),
            height: pct(range[3], board.h),
          }}
        />
      ) : null}
    </div>
  );
}
function Grid({ board }: { board: Board }) {
  const d = gridPath(board);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${board.w} ${board.h}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <path
        d={d}
        fill="none"
        stroke="#000"
        strokeOpacity={0.22}
        strokeWidth={2.4}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke="#fff"
        strokeOpacity={0.3}
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
