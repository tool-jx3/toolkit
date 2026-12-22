/**
 * GM 的畫面：整張地圖，沒揭開的地方暗下來；在上面塗、走、放標記、量距離、對齊格子。
 * 縮放與平移用共用的 PanZoomViewport（滾輪、空白鍵或中鍵拖曳、兩指）。塗的時候直接改 engine 的遮罩，放開才寫進作業。
 */
import { type ReactNode, useCallback, useEffect, useRef } from 'react';
import { create } from 'zustand';
import type { Rect } from '@/core/image';
import {
  type PanZoomView,
  PanZoomViewport,
  type PanZoomViewportHandle,
  type ViewportDrag,
  type ViewportPointer,
} from '@/ui/PanZoomViewport';
import {
  addMark,
  applyBox,
  applyPolygon,
  commitFog,
  moveMark,
  moveParty,
  paintCells,
  paintRooms,
} from './actions';
import {
  type Cell,
  cellDistance,
  cellKey,
  cellsAround,
  cellsBetween,
  distanceText,
  gridFromBox,
  insideImage,
  placeGrid,
  snapCenter,
  snapCorner,
  tidyGrid,
} from './cells';
import { drawGrid, drawLabel, drawMark, drawPartyPiece, type Lens, markRadius } from './draw';
import { brushTo, cancelPaint, isShown, onSurface, surfaceNow, useEngine } from './engine';
import { reportGmView } from './host';
import { cleanFrame, type Doc, type MapDoc, type Mark, type XY } from './model';
import { roomAt, roomBox } from './rooms';
import { editMap, FOG_TOOLS, patchView, type ToolId, useDoc, useView, viewNow } from './store';
import { S } from './strings';
import { holdTouch } from './touchHold';

/** 縮放與換算（快捷鍵、按鈕用） */
export const boardHandle: { current: PanZoomViewportHandle | null } = { current: null };

/** 只在畫面上、還沒寫進作業的東西 */
interface Overlay {
  /** 滑鼠下的位置 */
  hover: XY | null;
  /** 鍵盤的格子游標（格子工具） */
  cursor: Cell | null;
  box: Rect | null;
  measure: { from: XY; to: XY } | null;
  party: XY | null;
  mark: { id: string; at: XY } | null;
  /** 拖曳格線的位移 */
  shift: XY | null;
  /** 剛點過的房間（觸控沒有滑過，點了才顯示名字） */
  room: string;
}
const NOTHING: Overlay = {
  hover: null,
  cursor: null,
  box: null,
  measure: null,
  party: null,
  mark: null,
  shift: null,
  room: '',
};
const over: Overlay = { ...NOTHING };
const redraw = () => boardHandle.current?.redraw();
const show = (patch: Partial<Overlay>) => {
  Object.assign(over, patch);
  redraw();
};

/** 圈到一半的多邊形、量到的距離（狀態列要跟著變，所以放 store） */
export const useSketch = create<{ pts: XY[]; measure: string }>(() => ({ pts: [], measure: '' }));
export const cancelPolygon = () => {
  if (useSketch.getState().pts.length) useSketch.setState({ pts: [] });
  redraw();
};
export const backPolygon = () => {
  useSketch.setState((s) => ({ pts: s.pts.slice(0, -1) }));
  redraw();
};
export const finishPolygon = () => {
  const { pts } = useSketch.getState();
  useSketch.setState({ pts: [] });
  if (pts.length >= 3) applyPolygon(pts, !viewNow().hide);
  redraw();
};

export const keyCursor = (): Cell | null => over.cursor;
export const setKeyCursor = (c: Cell | null) => show({ cursor: c });
const setMeasure = (measure: Overlay['measure'], text = '') => {
  useSketch.setState({ measure: text });
  show({ measure });
};
export const clearMeasure = () => setMeasure(null);

/** 框（兩個對角） */
const boxOf = (a: XY, b: XY): Rect => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
});

const TOUCH_PX = 22;
const CLOSE_PX = 12;

/** 點到的標記（畫在上面的優先） */
function markAt(map: MapDoc, p: ViewportPointer, k: number): Mark | null {
  const r = markRadius(map.grid.size, k) + (p.pointerType === 'touch' ? 8 : 2);
  for (let i = map.marks.length - 1; i >= 0; i--) {
    const m = map.marks[i];
    if (Math.hypot(m.x - p.wx, m.y - p.wy) * k <= r) return m;
  }
  return null;
}

const SHOW_INK = '#ffd24a';
const HIDE_INK = '#ff7a7a';

function strokeOver(
  ctx: CanvasRenderingContext2D,
  color: string,
  fill: string | null,
  dash: number[],
) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.setLineDash([]);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(10,8,14,.65)';
  ctx.stroke();
  ctx.setLineDash(dash);
  ctx.lineWidth = 1.75;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.setLineDash([]);
}

function trace(ctx: CanvasRenderingContext2D, lens: Lens, pts: readonly XY[], close = true) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const q = lens.at(p);
    if (i) ctx.lineTo(q.x, q.y);
    else ctx.moveTo(q.x, q.y);
  });
  if (close) ctx.closePath();
}

const rectPoints = (r: Rect): XY[] => [
  { x: r.x, y: r.y },
  { x: r.x + r.width, y: r.y },
  { x: r.x + r.width, y: r.y + r.height },
  { x: r.x, y: r.y + r.height },
];

function drawBoard(ctx: CanvasRenderingContext2D, view: PanZoomView, map: MapDoc, doc: Doc) {
  const s = surfaceNow();
  const v = viewNow();
  const lens: Lens = { k: view.scale, at: (p) => view.toScreen(p.x, p.y) };
  const o = lens.at({ x: 0, y: 0 });
  const W = map.image.width * lens.k;
  const H = map.image.height * lens.k;
  const ready = s?.map === map.id;
  ctx.fillStyle = '#1b1922';
  ctx.fillRect(o.x, o.y, W, H);
  if (s && ready) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = lens.k * map.image.width < s.image.width * 0.6 ? 'medium' : 'low';
    ctx.drawImage(s.image, o.x, o.y, W, H);
    ctx.globalAlpha = v.dim;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(s.veil, o.x, o.y, W, H);
    ctx.globalAlpha = 1;
  }
  const grid = over.shift
    ? { ...map.grid, x: map.grid.x + over.shift.x, y: map.grid.y + over.shift.y }
    : map.grid;
  const aligning = v.tool === 'align' || v.tool === 'box';
  if (v.gmGrid || aligning) {
    if (aligning) drawGrid(ctx, lens, grid, 'rgba(0,0,0,.6)', map.image, view.visible, 3);
    drawGrid(ctx, lens, grid, aligning ? '#7df0ff' : doc.play.gridColor, map.image, view.visible);
  }
  const hiding = v.hide;
  const ink = hiding ? HIDE_INK : SHOW_INK;
  const wash = hiding ? 'rgba(255,122,122,.18)' : 'rgba(255,210,74,.18)';

  if (v.tool === 'rooms') {
    const hot = over.hover && roomAt(map.rooms, over.hover.x, over.hover.y);
    for (const r of map.rooms) {
      trace(
        ctx,
        lens,
        r.pts.map(([x, y]) => ({ x, y })),
      );
      strokeOver(
        ctx,
        hot === r ? ink : '#ffffff',
        hot === r ? wash : null,
        hot === r ? [] : [6, 4],
      );
    }
    /* 名字只寫指著的（觸控：剛點的）那一間：平面圖的圖上本來就有名字，全部都寫會疊兩層 */
    const named = hot ?? map.rooms.find((r) => r.id === over.room);
    if (named?.name) {
      const b = roomBox(named);
      const c = lens.at({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
      drawLabel(ctx, named.name, c.x, c.y - 9, 12);
    }
  }

  if (v.playerView === 'frame' && map.frame) {
    trace(ctx, lens, rectPoints(map.frame));
    strokeOver(ctx, '#7df0ff', null, [10, 5]);
    const at = lens.at(map.frame);
    ctx.save();
    ctx.textAlign = 'left';
    drawLabel(ctx, S.tabs.player, at.x + 38, at.y + 4, 11);
    ctx.restore();
  }

  for (const m of map.marks) {
    const held = over.mark?.id === m.id ? { ...m, ...over.mark.at } : m;
    drawMark(ctx, lens, held, map.grid.size, {
      dim: m.show === 'gm' || !(s && ready && isShown(held)),
      selected: v.mark === m.id,
    });
  }
  const party = over.party ?? map.party;
  if (party) drawPartyPiece(ctx, lens, party, map.grid.size);

  /* 滑鼠、鍵盤指著的地方 */
  if (v.tool === 'cells') {
    const placed = placeGrid(map.grid);
    const c = over.cursor ?? (over.hover ? placed.cellAt(over.hover) : null);
    if (c) {
      ctx.beginPath();
      for (const n of cellsAround(map.grid, c, v.around)) {
        placed.corners(n).forEach(([x, y], i) => {
          const q = lens.at({ x, y });
          if (i) ctx.lineTo(q.x, q.y);
          else ctx.moveTo(q.x, q.y);
        });
        ctx.closePath();
      }
      ctx.fillStyle = wash;
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
  }
  if (v.tool === 'brush' && over.hover) {
    const c = lens.at(over.hover);
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(2, (v.brush * map.grid.size * lens.k) / 2), 0, Math.PI * 2);
    strokeOver(ctx, ink, null, []);
  }
  if (over.box) {
    trace(ctx, lens, rectPoints(over.box));
    if (v.tool === 'box') {
      strokeOver(ctx, '#7df0ff', 'rgba(125,240,255,.14)', []);
      ctx.beginPath();
      for (let i = 1; i < v.boxCells; i++) {
        const t = i / v.boxCells;
        const a = lens.at({ x: over.box.x + over.box.width * t, y: over.box.y });
        const b = lens.at({ x: over.box.x, y: over.box.y + over.box.height * t });
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x, a.y + over.box.height * lens.k);
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + over.box.width * lens.k, b.y);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#7df0ff';
      ctx.stroke();
    } else if (v.tool === 'frame') strokeOver(ctx, '#7df0ff', 'rgba(125,240,255,.12)', []);
    else strokeOver(ctx, ink, wash, []);
  }
  const { pts } = useSketch.getState();
  if (v.tool === 'poly' && pts.length) {
    trace(ctx, lens, over.hover ? [...pts, over.hover] : pts, false);
    strokeOver(ctx, ink, pts.length > 1 ? wash : null, []);
    pts.forEach((p, i) => {
      const q = lens.at(p);
      ctx.beginPath();
      ctx.arc(q.x, q.y, i ? 4 : 6, 0, Math.PI * 2);
      ctx.fillStyle = i ? '#ffffff' : ink;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#1c1826';
      ctx.stroke();
    });
  }
  if (v.tool === 'measure' && over.measure) {
    const { from, to } = over.measure;
    trace(ctx, lens, [from, to], false);
    strokeOver(ctx, '#7df0ff', null, []);
    for (const p of [from, to]) {
      const q = lens.at(p);
      ctx.beginPath();
      ctx.arc(q.x, q.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#7df0ff';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#1c1826';
      ctx.stroke();
    }
    const q = lens.at({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
    drawLabel(ctx, useSketch.getState().measure, q.x, q.y + 8, 14);
  }
}

function measureText(map: MapDoc, doc: Doc, a: XY, b: XY): string {
  const grid = placeGrid(map.grid);
  return distanceText(
    cellDistance(map.grid, grid.cellAt(a), grid.cellAt(b), doc.play.distance),
    doc.play,
  );
}

/** 按下去之後做什麼；沒有回傳時是平移（點一下交給 onTap） */
function beginTool(map: MapDoc, tool: ToolId, p: ViewportPointer): ViewportDrag | undefined {
  const { width: w, height: h } = map.image;
  const at = { x: p.wx, y: p.wy };
  const v = viewNow();
  const ready = surfaceNow()?.map === map.id;
  const reveal = v.hide === p.altKey;
  const inside = at.x >= 0 && at.y >= 0 && at.x <= w && at.y <= h;
  const grid = placeGrid(map.grid);
  const k = boardHandle.current?.getView().scale ?? 1;

  if (FOG_TOOLS.includes(tool) && !ready) return { cursor: 'wait' };

  const paint = (onMove: (to: XY) => void): ViewportDrag => ({
    cursor: 'crosshair',
    onMove: (q) => {
      const to = { x: q.wx, y: q.wy };
      onMove(to);
      show({ hover: to });
    },
    onEnd: () => commitFog(),
    onCancel: () => cancelPaint(),
  });
  const startBrush = () => {
    const r = (v.brush * map.grid.size) / 2;
    let last = at;
    brushTo(at, at, r, reveal);
    return paint((to) => {
      brushTo(last, to, r, reveal);
      last = to;
    });
  };
  const startCells = () => {
    let last = grid.cellAt(at);
    const done = new Set([cellKey(last)]);
    paintCells(map, [last], v.around, reveal);
    return paint((to) => {
      const next = grid.cellAt(to);
      if (cellKey(next) === cellKey(last)) return;
      const path = cellsBetween(grid, last, next).filter((c) => !done.has(cellKey(c)));
      for (const c of path) done.add(cellKey(c));
      last = next;
      if (path.length) paintCells(map, path, v.around, reveal);
    });
  };

  /* 一按下就塗的兩個工具：觸控時先等一下，確定不是兩指縮放才開始（touchHold.ts） */
  if (tool === 'brush' || tool === 'cells') {
    show({ cursor: null, hover: at });
    return holdTouch(p, tool === 'brush' ? startBrush : startCells, {
      cursor: 'crosshair',
      onWait: (q) => show({ hover: { x: q.wx, y: q.wy } }),
      ready: () => surfaceNow()?.map === map.id,
    });
  }
  if (tool === 'rect' || tool === 'box' || tool === 'frame') {
    const fix = (q: XY) => insideImage(tool === 'rect' && v.snap ? snapCorner(grid, q) : q, w, h);
    const from = fix(at);
    let box: Rect | null = null;
    return {
      cursor: 'crosshair',
      onMove: (q) => {
        let to = fix({ x: q.wx, y: q.wy });
        if (tool === 'box') {
          /* 對齊用的框一定是正方形 */
          const d = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
          to = {
            x: from.x + Math.sign(to.x - from.x || 1) * d,
            y: from.y + Math.sign(to.y - from.y || 1) * d,
          };
        }
        box = boxOf(from, to);
        show({ box, hover: null });
      },
      onEnd: () => {
        show({ box: null });
        if (!box || box.width * k < 6 || box.height * k < 6) return;
        const b = box;
        if (tool === 'rect') applyBox(b, reveal);
        else if (tool === 'frame') {
          editMap((m) => {
            m.frame = cleanFrame(b, w, h);
          });
          patchView({ playerView: 'frame', tool: 'hand' });
        } else {
          editMap((m) => {
            const kind = m.grid.kind;
            m.grid = kind === 'square' ? gridFromBox(m.grid, b, v.boxCells) : m.grid;
          });
        }
      },
      onCancel: () => show({ box: null }),
    };
  }
  if (tool === 'poly') {
    return {
      cursor: 'crosshair',
      onMove: (q) => show({ hover: { x: q.wx, y: q.wy } }),
      onEnd: (q) => {
        const { pts } = useSketch.getState();
        const next = insideImage(
          v.snap ? snapCorner(grid, { x: q.wx, y: q.wy }) : { x: q.wx, y: q.wy },
          w,
          h,
        );
        const near = q.pointerType === 'touch' ? TOUCH_PX : CLOSE_PX;
        const close = (a: XY) => Math.hypot(a.x - next.x, a.y - next.y) * k <= near;
        /* 點回起點、或在最後一點再點一下：完成 */
        if (pts.length >= 3 && (close(pts[0]) || close(pts[pts.length - 1]))) finishPolygon();
        else if (!pts.length || !close(pts[pts.length - 1]))
          useSketch.setState({ pts: [...pts, next] });
        redraw();
      },
    };
  }
  if (tool === 'party' && map.party) {
    const c = map.party;
    if (Math.hypot(c.x - at.x, c.y - at.y) * k > markRadius(map.grid.size, k) * 1.12 + 6)
      return undefined;
    const trail: Cell[] = [grid.cellAt(c)];
    return {
      cursor: 'grabbing',
      onMove: (q) => {
        const to = { x: q.wx, y: q.wy };
        const at2 = viewNow().snap ? snapCenter(grid, to, w, h) : insideImage(to, w, h);
        trail.push(...cellsBetween(grid, trail[trail.length - 1], grid.cellAt(at2)).slice(1));
        show({ party: at2 });
      },
      onEnd: (_q, moved) => {
        const to = over.party;
        show({ party: null });
        if (moved && to) moveParty(to, { trail });
      },
      onCancel: () => show({ party: null }),
    };
  }
  if (tool === 'mark' || tool === 'hand') {
    const hit = markAt(map, p, k);
    if (!hit) return undefined;
    if (tool === 'hand')
      return { cursor: 'pointer', onEnd: () => patchView({ mark: hit.id, tab: 'marks' }) };
    patchView({ mark: hit.id });
    return {
      cursor: 'grabbing',
      onMove: (q) => {
        if (!over.mark && Math.hypot(q.x - p.x, q.y - p.y) < 4) return;
        const to = {
          x: hit.x + (q.wx - p.wx),
          y: hit.y + (q.wy - p.wy),
        };
        show({
          mark: { id: hit.id, at: v.snap ? snapCenter(grid, to, w, h) : insideImage(to, w, h) },
        });
      },
      onEnd: () => {
        const m = over.mark;
        show({ mark: null });
        patchView({ tab: 'marks' });
        if (m) moveMark(m.id, m.at);
      },
      onCancel: () => show({ mark: null }),
    };
  }
  if (tool === 'measure' && inside) {
    const fix = (q: XY) => (v.snap ? snapCenter(grid, q, w, h) : insideImage(q, w, h));
    const from = fix(at);
    const measure = (to: XY) =>
      setMeasure({ from, to }, measureText(map, useDoc.getState().data, from, to));
    measure(from);
    return {
      cursor: 'crosshair',
      onMove: (q) => measure(fix({ x: q.wx, y: q.wy })),
    };
  }
  if (tool === 'align') {
    return {
      cursor: 'move',
      onMove: (q) => show({ shift: { x: q.wx - p.wx, y: q.wy - p.wy } }),
      onEnd: () => {
        const d = over.shift;
        show({ shift: null });
        if (d)
          editMap((m) => {
            m.grid = tidyGrid({ ...m.grid, x: m.grid.x + d.x, y: m.grid.y + d.y });
          });
      },
      onCancel: () => show({ shift: null }),
    };
  }
  return undefined;
}

/** 點一下（沒有拖動） */
function tapTool(map: MapDoc, tool: ToolId, p: ViewportPointer, onFull: () => void): void {
  const at = { x: p.wx, y: p.wy };
  const { width: w, height: h } = map.image;
  if (at.x < 0 || at.y < 0 || at.x > w || at.y > h) return;
  if (tool === 'party') moveParty(at);
  else if (tool === 'mark') {
    const to = viewNow().snap ? snapCenter(placeGrid(map.grid), at, w, h) : at;
    if (!addMark(to)) onFull();
  } else if (tool === 'rooms') {
    const room = roomAt(map.rooms, at.x, at.y);
    show({ room: room?.id ?? '' });
    if (room) paintRooms(map, [room], viewNow().hide === p.altKey);
  } else if (tool === 'hand' && viewNow().mark) patchView({ mark: '' });
}

export function Board({ map, onFull }: { map: MapDoc; onFull: () => void }) {
  const doc = useDoc((s) => s.data);
  const tool = useView((s) => s.data.tool);
  const hide = useView((s) => s.data.hide);
  /* 這些改了要重畫（作畫時從 viewNow 讀） */
  useView((s) => s.data);
  useEngine((s) => s.rev);
  useSketch((s) => s.pts);
  const wrap = useRef<HTMLDivElement>(null);

  /* 換地圖、換工具：畫到一半的都清掉 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了就清
  useEffect(() => {
    Object.assign(over, NOTHING);
    useSketch.setState({ pts: [], measure: '' });
    redraw();
  }, [map.id, tool]);
  /* 這張地圖沒有房間、不是方格時，用不了的工具換回格子 */
  const useless =
    (tool === 'rooms' && !map.rooms.length) || (tool === 'box' && map.grid.kind !== 'square');
  useEffect(() => {
    if (useless) patchView({ tool: 'cells' });
  }, [useless]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換地圖時回到整張
  useEffect(() => {
    boardHandle.current?.zoomTo(1);
  }, [map.id]);
  useEffect(() => onSurface(redraw), []);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, view: PanZoomView) => {
      drawBoard(ctx, view, map, doc);
      const { x, y, width, height } = view.visible;
      reportGmView({ x, y, width, height });
      if (wrap.current) wrap.current.dataset.scale = String(Math.round(view.scale * 1000) / 1000);
    },
    [map, doc],
  );
  const onPointerDown = useCallback(
    (p: ViewportPointer) => {
      wrap.current?.focus({ preventScroll: true });
      return beginTool(map, viewNow().tool, p);
    },
    [map],
  );
  const onHover = useCallback((p: ViewportPointer | null) => {
    show({ hover: p ? { x: p.wx, y: p.wy } : null, ...(p ? { cursor: null } : {}) });
  }, []);
  const getCursor = useCallback(
    (p: ViewportPointer) => {
      const t = viewNow().tool;
      const k = boardHandle.current?.getView().scale ?? 1;
      if (t === 'hand') return markAt(map, p, k) ? 'pointer' : null;
      if (t === 'mark') return markAt(map, p, k) ? 'move' : 'copy';
      if (t === 'party') return 'pointer';
      if (t === 'rooms') return roomAt(map.rooms, p.wx, p.wy) ? 'pointer' : null;
      if (t === 'align') return 'move';
      return 'crosshair';
    },
    [map],
  );
  const getTooltip = useCallback(
    (p: ViewportPointer): ReactNode => {
      const m = markAt(map, p, boardHandle.current?.getView().scale ?? 1);
      return m ? S.board.tipNote(m.name, m.note) : null;
    },
    [map],
  );

  return (
    <div
      ref={wrap}
      role="application"
      aria-label={S.board.aria}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: 畫面要能用方向鍵操作
      tabIndex={0}
      /* 高度跟著地圖的比例：橫的地圖在手機上不會留一大片空白 */
      style={{ aspectRatio: `${map.image.width} / ${map.image.height}` }}
      className="relative max-h-[min(72dvh,820px)] min-h-72 w-full rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] max-sm:max-h-[56dvh]"
      data-testid="board"
      data-tool={tool}
      data-hide={hide || undefined}
      data-map={map.id}
    >
      <div className="absolute inset-0">
        <PanZoomViewport
          ref={(h) => {
            boardHandle.current = h;
          }}
          world={{ x: 0, y: 0, width: map.image.width, height: map.image.height }}
          baseScale="fit"
          minZoom={0.5}
          maxZoom={24}
          padding={12}
          pinch
          surface="desk"
          sheet={{ x: 0, y: 0, width: map.image.width, height: map.image.height }}
          draw={draw}
          onPointerDown={onPointerDown}
          onEmptyClick={(p) => tapTool(map, viewNow().tool, p, onFull)}
          onHover={onHover}
          getCursor={getCursor}
          getTooltip={getTooltip}
          aria-label={S.board.aria}
          className="h-full! min-h-0! w-full"
        />
      </div>
    </div>
  );
}

/** 目前的畫面範圍（「用 GM 現在的畫面」） */
export function gmRectNow(map: MapDoc): Rect | null {
  const v = boardHandle.current?.getView().visible;
  return v ? cleanFrame(v, map.image.width, map.image.height) : null;
}

/** 把隊伍捲到畫面中央 */
export function centerParty(map: MapDoc): void {
  const h = boardHandle.current;
  if (!h || !map.party) return;
  const v = h.getView();
  const at = v.toScreen(map.party.x, map.party.y);
  h.scrollBy(at.x - v.width / 2, at.y - v.height / 2);
}
