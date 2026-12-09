/**
 * 盤面配置的預覽（規格 F40～F46、4）：CCFOLIA 的盤面（每格一條線）上畫出每個面板的按鈕圖。
 * 點選（Shift／Ctrl／⌘＋點加選或取消）、拖曳移動（吸附格線；整次拖曳一步復原）、方向鍵、Delete、Ctrl＋A、Esc；
 * 空白處拖曳平移、滾輪縮放、觸控兩指縮放（共用 PanZoomViewport）。
 */
import { Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { type KeyboardEvent, useCallback, useMemo, useRef } from 'react';
import { COARSE_POINTER, IconButton, useMediaQuery } from '@/ui';
import {
  type PanZoomView,
  PanZoomViewport,
  type PanZoomViewportHandle,
  type ViewportDrag,
  type ViewportPointer,
} from '@/ui/PanZoomViewport';
import { nudgePanels, removePanels } from './actions';
import { hitPanel, panelBoxes, snapTo, viewWorld } from './board';
import { envFor, useBaseImages, useFontTick } from './images';
import type { RollTable } from './model';
import { buttonPixelSize, drawButton } from './render';
import { selectPanels, useDoc, useView, viewNow } from './store';
import { S } from './strings';
import { commandName } from './table';

/** 盤面上按鈕圖的解析度（每格 px；放大到 2 倍也清楚） */
const BOARD_CELL_PX = 48;

interface Cached {
  table: RollTable;
  bitmap: ImageBitmap | null;
  tick: number;
  canvas: HTMLCanvasElement;
}

/** 每張表一張畫好的按鈕圖（表、底圖、字型都沒變時沿用） */
function usePanelImages(tables: readonly RollTable[]) {
  const { bitmaps } = useBaseImages(tables);
  const tick = useFontTick((s) => s.tick);
  const cache = useRef(new Map<string, Cached>());
  return useMemo(() => {
    const out = new Map<string, HTMLCanvasElement>();
    if (typeof document === 'undefined') return out;
    for (const t of tables) {
      const bitmap = t.style.image ? (bitmaps.get(t.style.image.id) ?? null) : null;
      const hit = cache.current.get(t.id);
      if (hit && hit.table === t && hit.bitmap === bitmap && hit.tick === tick) {
        out.set(t.id, hit.canvas);
        continue;
      }
      const { width, height } = buttonPixelSize(t.style, BOARD_CELL_PX);
      const canvas = hit?.canvas ?? document.createElement('canvas');
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d');
      if (ctx) drawButton(ctx, t, BOARD_CELL_PX, envFor(t, bitmaps));
      cache.current.set(t.id, { table: t, bitmap, tick, canvas });
      out.set(t.id, canvas);
    }
    for (const id of [...cache.current.keys()]) if (!out.has(id)) cache.current.delete(id);
    return out;
  }, [tables, bitmaps, tick]);
}

function cssVar(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function BoardView({ className }: { className?: string }) {
  const doc = useDoc((s) => s.data);
  const selected = useView((s) => s.data.panels);
  const images = usePanelImages(doc.tables);
  const boxes = useMemo(() => panelBoxes(doc), [doc]);
  const world = useMemo(() => viewWorld(doc.board, boxes), [doc.board, boxes]);
  const vp = useRef<PanZoomViewportHandle>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ ids: Set<string>; dx: number; dy: number } | null>(null);
  const coarse = useMediaQuery(COARSE_POINTER);
  const tableOf = useMemo(() => {
    const byPanel = new Map(doc.panels.map((p) => [p.id, p.tableId]));
    const byId = new Map(doc.tables.map((t) => [t.id, t]));
    return (panelId: string) => byId.get(byPanel.get(panelId) ?? '');
  }, [doc.panels, doc.tables]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const grid = doc.board.snap ? doc.board.grid : 1;

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, view: PanZoomView) => {
      const { board } = doc;
      const k = view.scale;
      /* 盤面外 */
      ctx.fillStyle = '#16181d';
      ctx.fillRect(0, 0, view.width, view.height);
      const tl = view.toScreen(-board.width / 2, -board.height / 2);
      const bw = board.width * k;
      const bh = board.height * k;
      ctx.fillStyle = '#2a2f3a';
      ctx.fillRect(tl.x, tl.y, bw, bh);
      /* 格線（每格；太密時每 5 格） */
      const step = k >= 6 ? 1 : 5;
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= board.width; x += step) {
        const sx = Math.round(tl.x + x * k) + 0.5;
        ctx.moveTo(sx, tl.y);
        ctx.lineTo(sx, tl.y + bh);
      }
      for (let y = 0; y <= board.height; y += step) {
        const sy = Math.round(tl.y + y * k) + 0.5;
        ctx.moveTo(tl.x, sy);
        ctx.lineTo(tl.x + bw, sy);
      }
      ctx.stroke();
      /* 盤面中央的十字 */
      const o = view.toScreen(0, 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(o.x - 6, o.y);
      ctx.lineTo(o.x + 6, o.y);
      ctx.moveTo(o.x, o.y - 6);
      ctx.lineTo(o.x, o.y + 6);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.strokeRect(
        Math.round(tl.x) + 0.5,
        Math.round(tl.y) + 0.5,
        Math.round(bw),
        Math.round(bh),
      );
      /* 面板 */
      const d = drag.current;
      const accent = cssVar('--accent', '#6aa6ff');
      ctx.imageSmoothingQuality = 'high';
      /* 每個面板在畫布上的位置（CSS px；e2e 用來點選、拖曳） */
      const rects: Record<string, [number, number, number, number]> = {};
      for (const b of boxes) {
        const off = d?.ids.has(b.id) ? d : null;
        const p = view.toScreen(b.x + (off?.dx ?? 0), b.y + (off?.dy ?? 0));
        const w = b.w * k;
        const h = b.h * k;
        const t = tableOf(b.id);
        const img = t ? images.get(t.id) : undefined;
        if (img) ctx.drawImage(img, p.x, p.y, w, h);
        rects[b.id] = [Math.round(p.x), Math.round(p.y), Math.round(w), Math.round(h)];
        if (selectedSet.has(b.id)) {
          ctx.save();
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.setLineDash([]);
          ctx.strokeRect(p.x - 1, p.y - 1, w + 2, h + 2);
          ctx.restore();
        }
      }
      if (wrap.current) wrap.current.dataset.rects = JSON.stringify(rects);
    },
    [doc, boxes, images, tableOf, selectedSet],
  );

  const onPointerDown = useCallback(
    (p: ViewportPointer): ViewportDrag | undefined => {
      const hit = hitPanel(boxes, p.wx, p.wy);
      wrap.current?.focus({ preventScroll: true });
      if (!hit) return undefined;
      const cur = viewNow().panels;
      if (p.shiftKey || p.ctrlKey || p.metaKey) {
        selectPanels(cur.includes(hit.id) ? cur.filter((x) => x !== hit.id) : [...cur, hit.id]);
        return { onEnd: () => {} };
      }
      const ids = cur.includes(hit.id) ? cur : [hit.id];
      if (!cur.includes(hit.id)) selectPanels([hit.id]);
      const state = { ids: new Set(ids), dx: 0, dy: 0 };
      return {
        cursor: 'move',
        onMove: (q: ViewportPointer) => {
          const nx = snapTo(hit.x + (q.wx - p.wx), grid);
          const ny = snapTo(hit.y + (q.wy - p.wy), grid);
          state.dx = nx - hit.x;
          state.dy = ny - hit.y;
          drag.current = state;
          vp.current?.redraw();
        },
        onEnd: () => {
          drag.current = null;
          if (state.dx || state.dy) nudgePanels([...state.ids], state.dx, state.dy);
          else vp.current?.redraw();
        },
        onCancel: () => {
          drag.current = null;
          vp.current?.redraw();
        },
      };
    },
    [boxes, grid],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const ids = viewNow().panels;
    const dir: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    if (e.key in dir) {
      if (!ids.length) return;
      e.preventDefault();
      const [x, y] = dir[e.key];
      const n = grid * (e.shiftKey ? 10 : 1);
      nudgePanels(ids, x * n, y * n);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (!ids.length) return;
      e.preventDefault();
      removePanels(ids);
    } else if (e.key === 'Escape') {
      if (ids.length) {
        e.preventDefault();
        selectPanels([]);
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      selectPanels(doc.panels.map((p) => p.id));
    }
  };

  return (
    <div className={className}>
      <div className="mb-2 flex flex-wrap items-center gap-1">
        <IconButton
          size="sm"
          variant="ghost"
          label={S.board.zoomOut}
          icon={<ZoomOut />}
          onClick={() => vp.current?.zoomBy(1 / 1.25)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.board.zoomIn}
          icon={<ZoomIn />}
          onClick={() => vp.current?.zoomBy(1.25)}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.board.zoomFit}
          icon={<Maximize />}
          onClick={() => vp.current?.zoomTo(1)}
        />
        <p className="min-w-0 flex-1 text-xs text-muted">
          {coarse ? S.board.viewHintTouch : S.board.viewHint}
        </p>
      </div>
      <div
        ref={wrap}
        role="application"
        aria-label={S.board.viewAria}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: 盤面要能用方向鍵移動、Delete 刪除選取的面板
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
        data-testid="board-view"
        data-selected={selected.join(',')}
      >
        <PanZoomViewport
          ref={vp}
          world={world}
          baseScale="fit"
          defaultZoom={1}
          minZoom={0.3}
          maxZoom={6}
          padding={12}
          pinch
          background="#16181d"
          draw={draw}
          onPointerDown={onPointerDown}
          onEmptyClick={(p) => {
            if (!p.shiftKey && !p.ctrlKey && !p.metaKey) selectPanels([]);
          }}
          getCursor={(p) => (hitPanel(boxes, p.wx, p.wy) ? 'move' : undefined)}
          getTooltip={(p) => {
            const h = hitPanel(boxes, p.wx, p.wy);
            if (!h) return null;
            const t = tableOf(h.id);
            return S.board.tooltip(t ? commandName(t.name) : S.board.missingTable, h.x, h.y);
          }}
          aria-label={S.board.viewAria}
          className="h-[min(60dvh,520px,calc(75vw+24px))] min-h-56"
        />
      </div>
    </div>
  );
}
