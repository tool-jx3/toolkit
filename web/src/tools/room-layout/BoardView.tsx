/**
 * 預覽與編輯（規格 F60～F72、F80～F86）：房間的合成畫面上點選、拖曳移動、拖曳控制點改大小、框選；
 * 格線、吸附、工作台的底色、縮放與平移（共用 PanZoomViewport）；CCFOLIA 介面遮擋（估計）與安全範圍；
 * 圖片拖進視窗加入（放在放開的位置）。
 */

import { Grid3x3, Magnet, Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { type ReactNode, useCallback, useMemo, useRef } from 'react';
import {
  type CcfoliaUiLayout,
  ccfoliaScreen,
  ccfoliaUiRects,
  GRID_PX,
  type GridRect,
  type PxRect,
  safeAreaCells,
  standeeDummy,
} from '@/ccfolia';
import { useAssetBitmaps } from '@/core/assets';
import { contrastRatio } from '@/core/color';
import { COARSE_POINTER, IconButton, Select, useMediaQuery } from '@/ui';
import {
  type PanZoomView,
  PanZoomViewport,
  type PanZoomViewportHandle,
  type ViewportDrag,
  type ViewportPointer,
} from '@/ui/PanZoomViewport';
import { moveItems, setRect } from './actions';
import { type DrawEnv, drawItem, ruleGrid } from './draw/items';
import { box, disc, type Ink, polyline, within } from './draw/pen';
import {
  drawBackground,
  drawScene,
  fieldRect,
  renderForeground,
  roomBounds,
  zOrder,
} from './draw/scene';
import { useFontTick } from './fonts';
import { assets } from './images';
import { type Doc, docAssetIds, type Item } from './model';
import { DESKS, type Desk, select, useDoc, useView, viewNow } from './store';
import { S } from './strings';
import { activePalette } from './themes';

type Bitmap = ImageBitmap | HTMLCanvasElement | OffscreenCanvas;

type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
const HANDLES: readonly Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

type DragState =
  | { kind: 'move'; ids: Set<string>; dx: number; dy: number }
  | { kind: 'resize'; id: string; rect: GridRect }
  | { kind: 'marquee'; x0: number; y0: number; x1: number; y1: number };

/** 工作台的底色（'ui'＝跟著介面：由 PanZoomViewport 的 surface="desk" 畫，畫布不鋪） */
const DESK_BG: Record<Exclude<Desk, 'ui'>, string> = {
  dark: '#15181e',
  gray: '#4d535c',
  light: '#e9e6df',
  checker: '#d9d9d9',
  blueprint: '#13294a',
};

/** 點到哪個部件（畫在最上面的；外框的洞裡點不到外框，除非外框已選取） */
export function hitItem(
  d: Doc,
  wx: number,
  wy: number,
  ghosts: boolean,
  selected: ReadonlySet<string>,
): Item | null {
  const f = fieldRect(d);
  const list = zOrder(d.items).reverse();
  for (const it of list) {
    if (!it.active && !ghosts) continue;
    if (wx < it.x || wy < it.y || wx > it.x + it.width || wy > it.y + it.height) continue;
    if (
      it.kind === 'frame' &&
      it.hole &&
      !selected.has(it.id) &&
      wx > f.x &&
      wx < f.x + f.width &&
      wy > f.y &&
      wy < f.y + f.height
    )
      continue;
    return it;
  }
  return null;
}

function handlePoints(r: GridRect): Record<Handle, [number, number]> {
  const { x, y, width: w, height: h } = r;
  return {
    nw: [x, y],
    n: [x + w / 2, y],
    ne: [x + w, y],
    e: [x + w, y + h / 2],
    se: [x + w, y + h],
    s: [x + w / 2, y + h],
    sw: [x, y + h],
    w: [x, y + h / 2],
  };
}

const CURSORS: Record<Handle, string> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
};

/** 依控制點與位移（格，已取整）算新的矩形；keep：角落的控制點維持比例 */
export function resizeRect(
  o: GridRect,
  h: Handle,
  dx: number,
  dy: number,
  keep: boolean,
): GridRect {
  let { x, y, width: w, height: hh } = o;
  if (h.includes('e')) w = Math.max(1, o.width + dx);
  if (h.includes('s')) hh = Math.max(1, o.height + dy);
  if (h.includes('w')) {
    const c = Math.min(dx, o.width - 1);
    x = o.x + c;
    w = o.width - c;
  }
  if (h.includes('n')) {
    const c = Math.min(dy, o.height - 1);
    y = o.y + c;
    hh = o.height - c;
  }
  if (keep && h.length === 2 && o.width > 0 && o.height > 0) {
    hh = Math.max(1, Math.round(w / (o.width / o.height)));
    if (h.includes('n')) y = o.y + (o.height - hh);
  }
  return { x, y, width: w, height: hh };
}

const UI_COLORS: Record<string, { fill: string; line: string }> = {
  header: { fill: '#ef444438', line: '#f87171e6' },
  chat: { fill: '#ef444442', line: '#f87171f0' },
  charList: { fill: '#f59e0b38', line: '#fbbf24e6' },
  bgm: { fill: '#a855f738', line: '#c084fce6' },
  controls: { fill: '#f59e0b38', line: '#fbbf24e6' },
  phoneChatCover: { fill: '#ef44446b', line: '#fca5a5f0' },
};

/** 目前的 CCFOLIA 介面（估計） */
export function overlayLayout(): CcfoliaUiLayout {
  const o = viewNow().overlay;
  return ccfoliaUiRects(ccfoliaScreen(o.screen), {
    players: o.players,
    phoneChatCover: o.phoneCover,
  });
}

/** 預覽裡要畫的範圍（格）：房間＋四周 8 格；介面遮擋打開時也包含整個畫面 */
function worldOf(d: Doc, ghosts: boolean, ui: CcfoliaUiLayout | null): GridRect {
  const b = roomBounds(d, ghosts);
  let x0 = b.x - 8;
  let y0 = b.y - 8;
  let x1 = b.x + b.width + 8;
  let y1 = b.y + b.height + 8;
  if (ui) {
    const s = ui.screen;
    x0 = Math.min(x0, s.x / GRID_PX - 2);
    y0 = Math.min(y0, s.y / GRID_PX - 3);
    x1 = Math.max(x1, (s.x + s.width) / GRID_PX + 2);
    y1 = Math.max(y1, (s.y + s.height) / GRID_PX + 2);
  }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/** 預覽的縮放與座標換算（拖放圖片時用放開的位置） */
export const boardHandle: { current: PanZoomViewportHandle | null } = { current: null };

export function BoardView({ toolbarExtra }: { toolbarExtra?: ReactNode }) {
  const doc = useDoc((s) => s.data);
  const view = useView((s) => s.data);
  const patch = useView((s) => s.patch);
  const tick = useFontTick((s) => s.tick);
  const ids = useMemo(() => docAssetIds(doc), [doc]);
  const { bitmaps } = useAssetBitmaps(assets, ids);
  const palette = useMemo(() => activePalette(doc), [doc]);
  const coarse = useMediaQuery(COARSE_POINTER);
  const vp = useRef<PanZoomViewportHandle>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);
  /* 部件在畫布上的快取（內容、配色、前景窗、圖片、字型、解析度都一樣時沿用） */
  const itemCache = useMemo(
    () => new Map<string, { key: string; canvas: HTMLCanvasElement }>(),
    [],
  );
  const fgCache = useRef<{ key: string; canvas: Bitmap | null }>({ key: '', canvas: null });
  const ui = useMemo(
    () =>
      view.overlay.on
        ? ccfoliaUiRects(ccfoliaScreen(view.overlay.screen), {
            players: view.overlay.players,
            phoneChatCover: view.overlay.phoneCover,
          })
        : null,
    [view.overlay],
  );
  const world = useMemo(() => worldOf(doc, view.ghosts, ui), [doc, view.ghosts, ui]);
  /* 測試與除錯用：每個部件的種類、位置、大小、堆疊順序、一開始顯示 */
  const itemsSummary = useMemo(
    () =>
      JSON.stringify(
        doc.items.map((it) => ({
          id: it.id,
          kind: it.kind,
          name: it.name,
          rect: [it.x, it.y, it.width, it.height],
          z: it.z,
          active: it.active,
          ...(it.kind === 'standee' ? { tag: it.tag } : {}),
          ...(it.kind === 'frame' ? { style: it.style } : {}),
          ...(it.flipH || it.flipV ? { flip: `${it.flipH ? 'h' : ''}${it.flipV ? 'v' : ''}` } : {}),
        })),
      ),
    [doc.items],
  );

  const env = useMemo<DrawEnv>(
    () => ({
      palette,
      room: doc.room,
      image: (id) => bitmaps.get(id),
      editor: true,
    }),
    [palette, doc.room, bitmaps],
  );

  const imageSig = useCallback(
    (it: Item): string => {
      if (it.kind === 'image') return `${bitmaps.has((it.edited ?? it.image).id) ? 1 : 0}`;
      if ((it.kind === 'mapSlot' || it.kind === 'polaroid') && it.image)
        return `${bitmaps.has(it.image.id) ? 1 : 0}`;
      return '';
    },
    [bitmaps],
  );

  const cachedItem = useCallback(
    (it: Item, cellPx: number): Bitmap | null => {
      if (typeof document === 'undefined') return null;
      const key = `${JSON.stringify(it)}|${JSON.stringify(palette)}|${it.kind === 'frame' ? `${doc.room.fieldWidth}x${doc.room.fieldHeight}` : ''}|${imageSig(it)}|${tick}|${cellPx}`;
      const hit = itemCache.get(it.id);
      if (hit && hit.key === key) return hit.canvas;
      const canvas = hit?.canvas ?? document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(it.width * cellPx));
      canvas.height = Math.max(1, Math.round(it.height * cellPx));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawItem(ctx, it, cellPx, env);
      itemCache.set(it.id, { key, canvas });
      return canvas;
    },
    [itemCache, palette, doc.room.fieldWidth, doc.room.fieldHeight, imageSig, tick, env],
  );

  const cachedFg = useCallback(
    (f: GridRect, cellPx: number): Bitmap | null => {
      const fgId = doc.room.fgPhoto?.id ?? '';
      const img = fgId ? (bitmaps.get(fgId) ?? null) : null;
      /* 預覽的前景最長 1280 px（切換時間帶時才快） */
      const pw = f.width * cellPx;
      const ph = f.height * cellPx;
      const k = Math.min(1, 1280 / Math.max(pw, ph));
      const w = Math.max(24, Math.round(pw * k));
      const h = Math.max(24, Math.round(ph * k));
      const key = `${fgId}|${img ? 1 : 0}|${doc.scenePack.preview}|${w}x${h}|${img ? '' : JSON.stringify(palette)}`;
      if (fgCache.current.key === key) return fgCache.current.canvas;
      const canvas = renderForeground(img, doc.scenePack.preview, w, h, env);
      fgCache.current = { key, canvas };
      return canvas;
    },
    [doc.room.fgPhoto, doc.scenePack.preview, bitmaps, palette, env],
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, v: PanZoomView) => {
      const k = v.scale;
      const ratio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
      const want = k * ratio;
      const cellPx = want <= 14 ? 12 : want <= 30 ? 24 : 48;
      /* 跟著介面：工作台是 CSS 畫的（點格、房間的陰影），畫布只畫房間 */
      const follow = view.desk === 'ui';
      /* 格線用深色或淺色：其他工作台看工作台的底色；跟著介面時格線只在房間上，看房間的底色 */
      const light = follow
        ? contrastRatio('#000000', doc.room.bgColor) > contrastRatio('#ffffff', doc.room.bgColor)
        : view.desk === 'light' || view.desk === 'checker';
      /* 工作台 */
      if (!follow) {
        ctx.fillStyle = DESK_BG[view.desk as Exclude<Desk, 'ui'>];
        ctx.fillRect(0, 0, v.width, v.height);
      }
      if (view.desk === 'checker') {
        const c = 10;
        ctx.fillStyle = '#ffffff';
        for (let y = 0; y < v.height; y += c)
          for (let x = (y / c) % 2 ? c : 0; x < v.width; x += c * 2) ctx.fillRect(x, y, c, c);
      }
      /* 房間：背景（範圍＝房間）→ 部件與前景 */
      const o = v.toScreen(0, 0);
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.scale(k / cellPx, k / cellPx);
      ctx.imageSmoothingQuality = 'high';
      if (view.desk !== 'checker')
        drawBackground(ctx, doc, env, roomBounds(doc, view.ghosts), cellPx);
      const d = drag.current;
      const shown: Doc =
        d && d.kind !== 'marquee'
          ? {
              ...doc,
              items: doc.items.map((it) =>
                d.kind === 'move' && d.ids.has(it.id)
                  ? { ...it, x: it.x + d.dx, y: it.y + d.dy }
                  : d.kind === 'resize' && d.id === it.id
                    ? { ...it, ...d.rect }
                    : it,
              ),
            }
          : doc;
      drawScene(ctx, shown, env, {
        cellPx,
        ghosts: view.ghosts,
        itemCanvas: (it) => cachedItem(it, cellPx),
        foreground: (f) => cachedFg(f, cellPx),
      });
      ctx.restore();
      /* 格線（每格；太密時每 5 格）。跟著介面時只畫在房間上（工作台有自己的點格，兩種紋路疊在一起會亂） */
      if (view.grid) {
        if (follow) {
          const rb = roomBounds(doc, view.ghosts);
          const at = v.toScreen(rb.x, rb.y);
          ctx.save();
          ctx.beginPath();
          ctx.rect(at.x, at.y, rb.width * k, rb.height * k);
          ctx.clip();
        }
        const step = k >= 6 ? 1 : 5;
        const vis = v.visible;
        const runs: number[][] = [];
        for (let gx = Math.floor(vis.x / step) * step; gx <= vis.x + vis.width; gx += step) {
          const at = Math.round(v.toScreen(gx, 0).x) + 0.5;
          runs.push([at, 0, at, v.height]);
        }
        for (let gy = Math.floor(vis.y / step) * step; gy <= vis.y + vis.height; gy += step) {
          const at = Math.round(v.toScreen(0, gy).y) + 0.5;
          runs.push([0, at, v.width, at]);
        }
        polyline(ctx, runs, { line: light ? '#0000001a' : '#ffffff17', width: 1 });
        if (follow) ctx.restore();
      }
      /* 前景窗的框線與標示 */
      const field = fieldRect(shown);
      const corner = v.toScreen(field.x, field.y);
      box(ctx, corner.x + 0.5, corner.y + 0.5, field.width * k, field.height * k, {
        line: '#38bdf8',
        width: 1,
        dash: [6, 4],
      });
      /* CCFOLIA 介面（估計） */
      if (ui) {
        ctx.save();
        paintUiGuide(ctx, v, ui, shown);
        ctx.restore();
      }
      /* 選取框與控制點、框選 */
      const rects: Record<string, [number, number, number, number]> = {};
      for (const it of shown.items) {
        const at = v.toScreen(it.x, it.y);
        rects[it.id] = [at.x, at.y, it.width * k, it.height * k].map(Math.round) as [
          number,
          number,
          number,
          number,
        ];
      }
      const accent =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#6aa6ff';
      for (const id of view.selected) {
        const r = rects[id];
        if (r) box(ctx, r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 2, { line: accent, width: 2 });
      }
      const only =
        view.selected.length === 1 ? shown.items.find((x) => x.id === view.selected[0]) : undefined;
      if (only) {
        const pts = handlePoints(only);
        const knob = coarse ? 12 : 8;
        for (const hd of HANDLES) {
          const q = v.toScreen(pts[hd][0], pts[hd][1]);
          box(ctx, q.x - knob / 2, q.y - knob / 2, knob, knob, { fill: '#ffffff' });
          box(ctx, q.x - knob / 2 + 0.5, q.y - knob / 2 + 0.5, knob - 1, knob - 1, {
            line: accent,
            width: 1.5,
          });
        }
      }
      if (d?.kind === 'marquee') {
        const from = v.toScreen(Math.min(d.x0, d.x1), Math.min(d.y0, d.y1));
        const mw = Math.abs(d.x1 - d.x0) * k;
        const mh = Math.abs(d.y1 - d.y0) * k;
        box(ctx, from.x, from.y, mw, mh, { fill: `${accent}22` });
        box(ctx, from.x + 0.5, from.y + 0.5, mw, mh, { line: accent, dash: [4, 3] });
      }
      if (wrap.current) {
        wrap.current.dataset.rects = JSON.stringify(rects);
        wrap.current.dataset.cellPx = String(cellPx);
        wrap.current.dataset.scale = String(Math.round(k * 1000) / 1000);
      }
    },
    [doc, env, view.desk, view.grid, view.ghosts, view.selected, ui, cachedItem, cachedFg, coarse],
  );

  const handleAt = useCallback(
    (p: ViewportPointer): { it: Item; handle: Handle } | null => {
      if (view.selected.length !== 1) return null;
      const it = doc.items.find((x) => x.id === view.selected[0]);
      const v = vp.current?.getView();
      if (!it || !v) return null;
      const r = (coarse ? 14 : 9) / v.scale;
      const pts = handlePoints(it);
      for (const h of HANDLES) {
        if (Math.abs(p.wx - pts[h][0]) <= r && Math.abs(p.wy - pts[h][1]) <= r)
          return { it, handle: h };
      }
      return null;
    },
    [doc.items, view.selected, coarse],
  );

  const beginDrag = useCallback(
    (p: ViewportPointer): ViewportDrag | undefined => {
      wrap.current?.focus({ preventScroll: true });
      const handle = handleAt(p);
      if (handle) {
        const o = {
          x: handle.it.x,
          y: handle.it.y,
          width: handle.it.width,
          height: handle.it.height,
        };
        const st: DragState = { kind: 'resize', id: handle.it.id, rect: o };
        return {
          cursor: CURSORS[handle.handle],
          onMove: (q) => {
            const dx = Math.round(q.wx - p.wx);
            const dy = Math.round(q.wy - p.wy);
            st.rect = resizeRect(o, handle.handle, dx, dy, q.shiftKey || viewNow().keepRatio);
            drag.current = st;
            vp.current?.redraw();
          },
          onEnd: () => {
            drag.current = null;
            const r = st.rect;
            if (r.x !== o.x || r.y !== o.y || r.width !== o.width || r.height !== o.height)
              setRect(handle.it.id, r);
            else vp.current?.redraw();
          },
          onCancel: () => {
            drag.current = null;
            vp.current?.redraw();
          },
        };
      }
      const cur = viewNow();
      const hit = hitItem(doc, p.wx, p.wy, cur.ghosts, new Set(cur.selected));
      if (hit) {
        if (p.shiftKey || p.ctrlKey || p.metaKey) {
          select(
            cur.selected.includes(hit.id)
              ? cur.selected.filter((x) => x !== hit.id)
              : [...cur.selected, hit.id],
          );
          return { onEnd: () => {} };
        }
        const ids = cur.selected.includes(hit.id) ? cur.selected : [hit.id];
        if (!cur.selected.includes(hit.id)) select([hit.id]);
        const st = { kind: 'move' as const, ids: new Set(ids), dx: 0, dy: 0 };
        return {
          cursor: 'move',
          onMove: (q) => {
            const rx = q.wx - p.wx;
            const ry = q.wy - p.wy;
            const snap = viewNow().snap;
            st.dx = snap ? Math.round(rx) : rx;
            st.dy = snap ? Math.round(ry) : ry;
            drag.current = st;
            vp.current?.redraw();
          },
          onEnd: () => {
            drag.current = null;
            const dx = Math.round(st.dx);
            const dy = Math.round(st.dy);
            if (dx || dy) moveItems([...st.ids], dx, dy);
            else vp.current?.redraw();
          },
          onCancel: () => {
            drag.current = null;
            vp.current?.redraw();
          },
        };
      }
      /* 空白處：滑鼠拖曳框選（觸控拖曳照樣平移） */
      if (p.pointerType !== 'mouse') return undefined;
      const additive = p.shiftKey || p.ctrlKey || p.metaKey;
      const st: DragState = { kind: 'marquee', x0: p.wx, y0: p.wy, x1: p.wx, y1: p.wy };
      return {
        cursor: 'crosshair',
        onMove: (q) => {
          st.x1 = q.wx;
          st.y1 = q.wy;
          drag.current = st;
          vp.current?.redraw();
        },
        onEnd: (_q, moved) => {
          drag.current = null;
          const v = vp.current?.getView();
          const minCells = v ? 4 / v.scale : 0.2;
          const x0 = Math.min(st.x0, st.x1);
          const x1 = Math.max(st.x0, st.x1);
          const y0 = Math.min(st.y0, st.y1);
          const y1 = Math.max(st.y0, st.y1);
          const now = viewNow();
          if (!moved || (x1 - x0 < minCells && y1 - y0 < minCells)) {
            if (!additive) select([]);
            vp.current?.redraw();
            return;
          }
          const inside = doc.items
            .filter(
              (it) =>
                (it.active || now.ghosts) &&
                it.x < x1 &&
                it.x + it.width > x0 &&
                it.y < y1 &&
                it.y + it.height > y0,
            )
            .map((it) => it.id);
          select(additive ? [...new Set([...now.selected, ...inside])] : inside);
          vp.current?.redraw();
        },
        onCancel: () => {
          drag.current = null;
          vp.current?.redraw();
        },
      };
    },
    [doc, handleAt],
  );

  const getCursor = useCallback(
    (p: ViewportPointer) => {
      const h = handleAt(p);
      if (h) return CURSORS[h.handle];
      const cur = viewNow();
      return hitItem(doc, p.wx, p.wy, cur.ghosts, new Set(cur.selected)) ? 'move' : 'default';
    },
    [doc, handleAt],
  );

  const getTooltip = useCallback(
    (p: ViewportPointer): ReactNode => {
      const cur = viewNow();
      const it = hitItem(doc, p.wx, p.wy, cur.ghosts, new Set(cur.selected));
      if (!it) return null;
      const memo = it.kind === 'rules' ? ruleMemoAt(it, p.wx, p.wy) : it.memo;
      return (
        <span className="block">
          <span className="block font-semibold">
            {S.board.tooltip(it.name, it.x, it.y, it.width, it.height)}
          </span>
          {memo ? (
            <span className="mt-1 block whitespace-pre-line text-muted">{memo.slice(0, 400)}</span>
          ) : null}
        </span>
      );
    },
    [doc],
  );

  const fitAll = () => vp.current?.zoomTo(1);
  const zoom100 = () => {
    const v = vp.current?.getView();
    if (!v) return;
    const base = v.scale / v.zoom;
    vp.current?.zoomTo(GRID_PX / base);
  };

  const safe = safeAreaCells(
    ccfoliaUiRects(ccfoliaScreen(view.overlay.screen), {
      players: view.overlay.players,
      phoneChatCover: view.overlay.phoneCover,
    }),
  );

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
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
          onClick={fitAll}
        />
        <button
          type="button"
          className="rounded-sm px-1.5 py-0.5 text-xs text-muted hover:bg-surface-3 focus-visible:focus-ring"
          onClick={zoom100}
        >
          {S.board.zoom100}
        </button>
        <span className="mx-1 h-5 w-px bg-border" aria-hidden />
        <IconButton
          size="sm"
          variant="ghost"
          label={S.board.grid}
          icon={<Grid3x3 />}
          pressed={view.grid}
          onClick={() => patch({ grid: !view.grid })}
        />
        <IconButton
          size="sm"
          variant="ghost"
          label={`${S.board.snap}：${S.board.snapHint}`}
          icon={<Magnet />}
          pressed={view.snap}
          onClick={() => patch({ snap: !view.snap })}
        />
        <Select<Desk>
          size="sm"
          className="w-auto"
          aria-label={S.board.desk}
          value={view.desk}
          onValueChange={(v) => patch({ desk: v })}
          options={DESKS.map((d) => ({ value: d, label: `${S.board.desk}：${S.board.desks[d]}` }))}
        />
        {toolbarExtra}
      </div>
      <div
        ref={wrap}
        role="application"
        aria-label={S.board.aria}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: 預覽要能用方向鍵移動、Delete 刪除選取的部件
        tabIndex={0}
        className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]"
        data-testid="room-board"
        data-selected={view.selected.join(',')}
        data-field={`${doc.room.fieldWidth}x${doc.room.fieldHeight}`}
        data-items={itemsSummary}
      >
        <PanZoomViewport
          ref={(h) => {
            vp.current = h;
            boardHandle.current = h;
          }}
          world={world}
          baseScale="fit"
          defaultZoom={1}
          minZoom={0.25}
          maxZoom={16}
          padding={8}
          pinch
          {...(view.desk === 'ui'
            ? { surface: 'desk' as const, sheet: roomBounds(doc, view.ghosts) }
            : { background: DESK_BG[view.desk] })}
          draw={draw}
          onPointerDown={beginDrag}
          onEmptyClick={(p) => {
            if (!p.shiftKey && !p.ctrlKey && !p.metaKey) select([]);
          }}
          getCursor={getCursor}
          getTooltip={getTooltip}
          aria-label={S.board.aria}
          className="h-[min(62dvh,560px,calc(70vw+40px))] min-h-56"
        />
      </div>
      <p className="text-xs text-muted">{coarse ? S.board.hintTouch : S.board.hint}</p>
      <p className="text-xs text-muted" data-testid="safe-readout">
        {S.overlay.safeReadout(
          safe.width,
          safe.height,
          safe.left,
          safe.right,
          safe.top,
          safe.bottom,
        )}
        <span className="ml-1 rounded-sm border border-border px-1 text-[11px]">
          {S.overlay.badge}
        </span>
        {view.overlay.on ? `　${S.overlay.outside(outsideSafe(doc, ui))}` : null}
      </p>
    </div>
  );
}

/** 規則帶滑過的那一項的說明（每一項的範圍同房間 ZIP 的面板） */
function ruleMemoAt(it: Extract<Item, { kind: 'rules' }>, wx: number, wy: number): string {
  const lx = it.flipH ? it.x + it.width - wx : wx - it.x;
  const ly = it.flipV ? it.y + it.height - wy : wy - it.y;
  const cell = ruleGrid(it).find(
    (c) => lx >= c.x && lx < c.x + c.width && ly >= c.y && ly < c.y + c.height,
  );
  return cell ? it.rules[cell.index].memo : '';
}

/** 超出安全範圍的部件數（一開始顯示、不是透明備忘的） */
export function outsideSafe(d: Doc, ui: CcfoliaUiLayout | null): number {
  if (!ui) return 0;
  const s = ui.safe;
  return d.items.filter((it) => {
    if (!it.active || it.kind === 'memo') return false;
    const r: PxRect = {
      x: it.x * GRID_PX,
      y: it.y * GRID_PX,
      width: it.width * GRID_PX,
      height: it.height * GRID_PX,
    };
    return (
      r.x < s.x || r.y < s.y || r.x + r.width > s.x + s.width || r.y + r.height > s.y + s.height
    );
  }).length;
}

/** 在 rect（螢幕 px）中央寫一行白字；glow：加黑色光暈，而且放不下就不寫 */
function centerLabel(
  ctx: CanvasRenderingContext2D,
  label: string,
  r: { x: number; y: number; w: number; h: number },
  font: string,
  glow: boolean,
) {
  ctx.font = font;
  if (glow && (r.w < ctx.measureText(label).width + 8 || r.h < 14)) return;
  within(
    ctx,
    (c) => {
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (glow) {
        c.shadowColor = '#000000d9';
        c.shadowBlur = 4;
      }
    },
    () => ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2, r.w - 6),
  );
}

/** CCFOLIA 介面的遮擋預覽（估計）：整個畫面、安全範圍、各部分、盤面原點、立繪假人 */
function paintUiGuide(ctx: CanvasRenderingContext2D, v: PanZoomView, ui: CcfoliaUiLayout, d: Doc) {
  const perPx = v.scale / GRID_PX;
  const onScreen = (r: PxRect) => {
    const at = v.toScreen(r.x / GRID_PX, r.y / GRID_PX);
    return { x: at.x, y: at.y, w: r.width * perPx, h: r.height * perPx };
  };
  const outline = (r: { x: number; y: number; w: number; h: number }, k: Ink) =>
    box(ctx, r.x, r.y, r.w, r.h, k);
  const o = viewNow().overlay;
  /* 整個畫面與左上的名稱 */
  const whole = onScreen(ui.screen);
  outline(whole, { line: '#38bdf8', width: 2, dash: [10, 6] });
  ctx.save();
  ctx.font = '600 12px system-ui, sans-serif';
  /* 名稱：放不下時改短的（窄畫面）；左邊超出畫布時往右挪 */
  const screenName = S.overlay.screens[o.screen] ?? o.screen;
  const left = Math.max(4, whole.x);
  const room = v.width - left - 4;
  const caption =
    [S.overlay.screenLabel(screenName), S.overlay.screenLabelShort(screenName)].find(
      (t) => ctx.measureText(t).width + 16 <= room,
    ) ?? S.overlay.screenLabelShort(screenName);
  const capW = Math.min(room, ctx.measureText(caption).width + 16);
  box(ctx, left, whole.y - 24, capW, 21, { fill: '#0e2230eb' });
  ctx.fillStyle = '#e0f2fe';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(caption, left + 8, whole.y - 13.5, capW - 16);
  ctx.restore();
  /* 安全範圍 */
  outline(onScreen(ui.safe), { line: '#34d399cc', width: 1.5, dash: [4, 4] });
  /* 介面的各部分 */
  for (const part of ui.parts) {
    const r = onScreen(part);
    const tone = UI_COLORS[part.kind] ?? UI_COLORS.header;
    outline(r, { fill: tone.fill, line: tone.line, width: 1.5 });
    centerLabel(
      ctx,
      S.overlay.parts[part.kind] ?? part.kind,
      r,
      '700 11px system-ui, sans-serif',
      true,
    );
  }
  /* 盤面原點的十字 */
  const origin = v.toScreen(0, 0);
  polyline(
    ctx,
    [
      [origin.x - 12, origin.y, origin.x + 12, origin.y],
      [origin.x, origin.y - 12, origin.x, origin.y + 12],
    ],
    { line: '#38bdf8b3', width: 1 },
  );
  if (!o.dummies) return;
  /* 立繪假人：一開始顯示的立繪位，最多到角色清單的人數 */
  const slots = d.items.filter((it) => it.kind === 'standee' && it.active).slice(0, o.players);
  for (const slot of slots) {
    const dummy = standeeDummy(slot);
    outline(onScreen(dummy.token), { fill: '#38bdf81f', line: '#38bdf8a6', dash: [4, 3] });
    const body = onScreen(dummy.portrait);
    outline(body, { fill: '#ec489933', line: '#f472b6e6', width: 1.5 });
    /* 人形：頭與身體 */
    const head = body.w * 0.18;
    disc(ctx, body.x + body.w / 2, body.y + head * 1.5, head, { fill: '#f472b66b' });
    box(ctx, body.x + body.w * 0.24, body.y + head * 2.8, body.w * 0.52, body.h - head * 2.8, {
      fill: '#f472b66b',
    });
    const plate = onScreen(dummy.name);
    outline(plate, { fill: '#0f172ae0', line: '#f472b6', width: 1 });
    const tag = (slot as Extract<Item, { kind: 'standee' }>).tag || 'PC';
    const size = Math.max(8, Math.min(11, plate.h * 0.6));
    centerLabel(ctx, S.overlay.dummyName(tag), plate, `600 ${size}px system-ui, sans-serif`, false);
  }
}
