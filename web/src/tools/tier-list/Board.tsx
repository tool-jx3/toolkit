/** 可以拖曳的分級表。拖曳用指標事件（滑鼠、觸控、筆都能用），另外可以用方向鍵移動。 */
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { on } from './art';
import { type Item, inTier, nudge, place, type TierDoc, tool } from './model';
import { S } from './strings';

const nameOf = (i: Item) => i.text.trim() || i.image?.name || '沒有名字';

/** 圖片裁成正方形（和匯出的圖同樣的位置） */
function Photo({ bitmap, size }: { bitmap: ImageBitmap; size: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const k = Math.min(bitmap.width, bitmap.height);
    ctx.drawImage(
      bitmap,
      (bitmap.width - k) / 2,
      (bitmap.height - k) * 0.2,
      k,
      k,
      0,
      0,
      size * 2,
      size * 2,
    );
  }, [bitmap, size]);
  return <canvas ref={canvas} width={size * 2} height={size * 2} className="block size-full" />;
}

function Tile({
  item,
  size,
  src,
  captions,
}: {
  item: Item;
  size: number;
  src: ImageBitmap | undefined;
  captions: boolean;
}) {
  return src ? (
    <span className="relative block overflow-hidden" style={{ width: size, height: size }}>
      <Photo bitmap={src} size={size} />
      {captions && item.text.trim() ? (
        <span className="absolute inset-x-0 bottom-0 truncate bg-black/65 px-1 text-xs text-white">
          {item.text}
        </span>
      ) : null}
    </span>
  ) : (
    <span
      className="flex items-center justify-center overflow-hidden break-words p-1 text-center font-bold leading-tight"
      style={{
        width: size,
        height: size,
        background: item.color,
        color: on(item.color),
        fontSize: Math.max(
          11,
          Math.min(
            size * 0.26,
            (size * 0.88) / Math.ceil(Math.sqrt(Math.max(1, [...item.text].length))),
          ),
        ),
      }}
    >
      {item.text.trim() || '？'}
    </span>
  );
}

export function Board({
  doc: d,
  srcOf,
  selected,
  onSelect,
}: {
  doc: TierDoc;
  srcOf: (id: string) => ImageBitmap | undefined;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const size = Math.min(d.size, 96);

  /** 指標下面是哪一級、插在第幾個 */
  const target = (x: number, y: number): { tier: string | null; index: number } | null => {
    const rows = [...(root.current?.querySelectorAll<HTMLElement>('[data-tier]') ?? [])];
    const row = rows.find((r) => {
      const b = r.getBoundingClientRect();
      return y >= b.top && y < b.bottom && x >= b.left && x <= b.right;
    });
    if (!row) return null;
    const mates = [...row.querySelectorAll<HTMLElement>('[data-item]')].filter(
      (m) => m.dataset.item !== drag.current?.id,
    );
    const at = mates.findIndex((m) => {
      const b = m.getBoundingClientRect();
      return y < b.top || (y < b.bottom && x < b.left + b.width / 2);
    });
    return { tier: row.dataset.tier || null, index: at < 0 ? mates.length : at };
  };
  const down = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button) return;
    onSelect(id);
    drag.current = { id, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return;
    g.moved = true;
    setGhost({ id: g.id, x: e.clientX, y: e.clientY });
    const t = target(e.clientX, e.clientY);
    setOver(t ? (t.tier ?? '') : null);
  };
  const up = (e: PointerEvent, drop: boolean) => {
    const g = drag.current;
    const t = drop && g?.moved ? target(e.clientX, e.clientY) : null;
    if (g && t) tool.edit((n) => place(n, g.id, t.tier, t.index));
    drag.current = null;
    setGhost(null);
    setOver(null);
  };
  const row = (tier: string | null, label: string) => (
    <ul
      data-tier={tier ?? ''}
      aria-label={label}
      className="m-0 flex min-w-0 flex-1 list-none flex-wrap content-start gap-0.5 p-1"
      style={{ minHeight: size + 8 }}
    >
      {inTier(d, tier).map((i) => (
        <li key={i.id} className="flex">
          <button
            type="button"
            data-item={i.id}
            aria-label={`${nameOf(i)}（${label}）`}
            aria-pressed={i.id === selected}
            className="cursor-grab touch-none rounded-sm border-0 bg-transparent p-0 outline-offset-1 focus-visible:outline-2 focus-visible:outline-focus aria-pressed:ring-2 aria-pressed:ring-accent"
            style={{ opacity: ghost?.id === i.id ? 0.35 : 1 }}
            onClick={() => onSelect(i.id)}
            onPointerDown={(e) => down(e, i.id)}
            onPointerMove={move}
            onPointerUp={(e) => up(e, true)}
            onPointerCancel={(e) => up(e, false)}
            onKeyDown={(e) => {
              const by = (
                {
                  ArrowLeft: [-1, 0],
                  ArrowRight: [1, 0],
                  ArrowUp: [0, -1],
                  ArrowDown: [0, 1],
                } as Record<string, [number, number]>
              )[e.key];
              if (!by) return;
              e.preventDefault();
              tool.edit((n) => nudge(n, i.id, by[0], by[1]));
              /* 換了一級之後按鈕是新的，把焦點接回去 */
              requestAnimationFrame(() =>
                root.current?.querySelector<HTMLElement>(`[data-item="${i.id}"]`)?.focus(),
              );
            }}
          >
            <Tile
              item={i}
              size={size}
              src={i.image ? srcOf(i.image.id) : undefined}
              captions={d.captions}
            />
          </button>
        </li>
      ))}
    </ul>
  );
  const held = ghost ? d.items.find((i) => i.id === ghost.id) : null;
  return (
    <div ref={root} data-testid="tier-board" className="flex min-w-0 select-none flex-col gap-1.5">
      {d.tiers.map((t) => (
        <div
          key={t.id}
          className="flex min-w-0 overflow-hidden rounded-md border border-border bg-surface data-[over]:border-accent data-[over]:ring-2 data-[over]:ring-accent/40"
          data-over={over === t.id || undefined}
        >
          <div
            className="flex w-20 shrink-0 items-center justify-center break-words p-1 text-center font-bold sm:w-28"
            style={{
              background: t.color,
              color: on(t.color),
              fontSize: [...t.name].length > 3 ? 15 : 28,
            }}
          >
            {t.name}
          </div>
          {row(t.id, t.name.trim() || '沒有名字的一級')}
        </div>
      ))}
      <div
        className="mt-2 rounded-md border-2 border-dashed border-border-strong bg-surface-2 p-2 data-[over]:border-accent"
        data-over={over === '' || undefined}
      >
        <p className="m-0 px-1 text-sm text-muted">
          {S.pool}（{inTier(d, null).length}）
        </p>
        {row(null, S.pool)}
      </div>
      {ghost && held ? (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rotate-3 opacity-90 shadow-lg"
          style={{ left: ghost.x, top: ghost.y }}
        >
          <Tile
            item={held}
            size={size}
            src={held.image ? srcOf(held.image.id) : undefined}
            captions={d.captions}
          />
        </div>
      ) : null}
    </div>
  );
}
