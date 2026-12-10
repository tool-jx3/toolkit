/**
 * 版型畫布的操作層（G7 介紹圖與宣傳共用）：疊在 Stage 的內容上（DOM，不畫進輸出）。
 * 圖本身由工具用 `@/core/scene` 畫在 canvas 上（預覽與匯出同一段程式），這一層負責：
 * - **點選區**：每個可編輯的元素一個透明按鈕（滑過、聚焦時淡色外框；點一下或 Enter 呼叫 onPick）；
 * - **貼紙**：點選、拖曳移動、四角縮放（維持比例）、旋轉控點（Shift 每 15°），放開時拉回範圍內（keepInside）；
 *   選取中的貼紙下方可以放一排工具按鈕（stickerToolbar；貼紙在畫布邊緣時工具列夾在舞台裡面，2026-12-09）；
 *   鍵盤：方向鍵移動 1 px（Shift 10 px）、Delete／Backspace 刪除、Esc 取消選取；
 * - **從畫布取色**：picker 啟動時整個畫布變成取色區，游標旁顯示放大鏡（15 × 15 像素放大 8 倍）與色碼，點一下取色、Esc 取消。
 * - 社群貼文產生器加的（選填，不給時行為不變）：`children`＝疊在點選區與貼紙下面的操作層（例如拖曳格子裡的照片；
 *   點了不會取消選取貼紙）；`stickerGestures`＝貼紙的滾輪縮放、Shift＋滾輪旋轉（phase 'nudge'）、兩指捏合縮放＋旋轉
 *   （第二指可以落在畫布的任何地方；放開一指後剩下的那指接著拖曳，全部放開才 'end'）。
 *   `stickerClamp`＝放開時用工具自己的範圍代替 keepInside（例如貼紙的中心夾在畫面的 −10%～110%；社群貼文產生器對等驗證後新增）。
 * - 線索道具產生器加的（選填，2026-12-07）：`stickerEdges`＝選取框四邊的中點多四個控點，拖曳時只改寬（左右）或只改高（上下），
 *   對邊固定（`resizeFromEdge`）；四角照舊維持比例。不給時沒有這四個控點，行為不變。
 *
 * ```tsx
 * const picker = useMemo(() => createCanvasPicker(), []);
 * <Stage width={W} height={H}>
 *   <canvas ref={canvas} width={W} height={H} className="block size-full" />
 *   <LayoutCanvas width={W} height={H} regions={regions} onPick={(key) => openGroup(key)}
 *     stickers={stickers} selectedSticker={sel} onSelectSticker={setSel}
 *     onStickerChange={(id, p, phase) => { if (phase === 'start') g.begin(); setPlacement(id, p); if (phase === 'end') g.commit(); }}
 *     onStickerDelete={remove} stickerRange={{ min: 12, max: Math.max(W, H) * 2 }}
 *     picker={picker} pickSource={() => canvas.current} />
 * </Stage>
 * <ColorField value={c} onChange={setC} pickFromCanvas={picker.pick} />
 * ```
 */
import { RotateCw } from 'lucide-react';
import {
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { clientToLocal } from '@/core/layout';
import {
  type Corner,
  type Edge,
  type HitRegion,
  keepInside,
  localToWorld,
  type Placement,
  type Point,
  pixelHex,
  placementBounds,
  type Rect,
  resizeFromCorner,
  resizeFromEdge,
  rotateTo,
} from '@/core/scene';
import { Button } from './Button';
import { cn } from './cn';
import { useStageScale } from './Stage';
import { isEditableTarget, isFormControlTarget } from './shortcuts';

/* ---------- 從畫布取色 ---------- */

export interface CanvasPicker {
  /** 開始取色：回傳選到的色碼（#rrggbb），取消時 null。已經在取色時先取消前一次 */
  pick: () => Promise<string | null>;
  /** 取消目前的取色 */
  cancel: () => void;
  /** 完成（LayoutCanvas 呼叫） */
  finish: (hex: string | null) => void;
  /** 是否正在取色（React hook） */
  useActive: () => boolean;
  isActive: () => boolean;
}

/** 建立一個取色控制器（工具裡一個就夠；交給 LayoutCanvas 與色彩欄的 pickFromCanvas） */
export function createCanvasPicker(): CanvasPicker {
  let resolve: ((v: string | null) => void) | null = null;
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const l of listeners) l();
  };
  const finish = (hex: string | null) => {
    const r = resolve;
    resolve = null;
    emit();
    r?.(hex);
  };
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  };
  const isActive = () => resolve !== null;
  return {
    pick: () => {
      if (resolve) finish(null);
      return new Promise<string | null>((r) => {
        resolve = r;
        emit();
      });
    },
    cancel: () => finish(null),
    finish,
    isActive,
    useActive: () => useSyncExternalStore(subscribe, isActive, isActive),
  };
}

/* ---------- 型別 ---------- */

export interface LayoutSticker {
  id: string;
  /** 無障礙名稱（例如「貼紙：星星.png」） */
  label: string;
  placement: Placement;
  /** 放開時要留在這個範圍裡（預設整個畫布） */
  bounds?: Rect;
  hidden?: boolean;
}

export type StickerPhase = 'start' | 'move' | 'end' | 'nudge';

export interface LayoutCanvasProps {
  /** 內容的原始尺寸（與 Stage 相同） */
  width: number;
  height: number;
  /** 點選區（依畫的順序；後面的在上層） */
  regions?: readonly HitRegion[];
  /** 點了點選區 */
  onPick?: (key: string, region: HitRegion) => void;
  /** 目前開啟中的點選區（顯示淡色外框） */
  activeKey?: string | null;
  stickers?: readonly LayoutSticker[];
  selectedSticker?: string | null;
  onSelectSticker?: (id: string | null) => void;
  /**
   * at：'nudge'（方向鍵、滾輪）那一下輸入的時間（事件的 timeStamp）。連按要不要併成一步看它（`store.repeatStep`），
   * 不要用處理的時間：重畫慢時按鍵處理得晚（2026-12-09）。
   */
  onStickerChange?: (id: string, placement: Placement, phase: StickerPhase, at?: number) => void;
  onStickerDelete?: (id: string) => void;
  /** 貼紙寬高的範圍（預設 12～畫布長邊 × 2） */
  stickerRange?: { min: number; max: number };
  /** 放開時至少留在範圍裡的距離（預設 16） */
  stickerMargin?: number;
  /**
   * 放開時把位置拉回範圍的方式（給了就代替 keepInside，stickerMargin 不用；回傳 'end' 交出去的位置）。
   * 不給時照舊：至少留 stickerMargin 在 bounds（預設整個畫布）裡。
   */
  stickerClamp?: (placement: Placement, sticker: LayoutSticker) => Placement;
  /** 選取中的貼紙下方的工具按鈕 */
  stickerToolbar?: (id: string) => ReactNode;
  /** 取色控制器 */
  picker?: CanvasPicker;
  /** 取色的來源（與輸出相同的畫面，例如預覽的 canvas） */
  pickSource?: () => HTMLCanvasElement | OffscreenCanvas | null | undefined;
  /** 取色時的說明（預設「在畫布上點一個顏色」） */
  pickHint?: string;
  /** 疊在點選區與貼紙下面的操作層（內容座標；點了不會取消選取貼紙） */
  children?: ReactNode;
  /** 貼紙的滾輪縮放、Shift＋滾輪旋轉、兩指捏合（預設關） */
  stickerGestures?: boolean;
  /** 選取框四邊的中點也有控點：只改寬或只改高（預設關；四角照舊維持比例） */
  stickerEdges?: boolean;
  'aria-label'?: string;
  className?: string;
}

const CORNERS: Corner[] = ['nw', 'ne', 'se', 'sw'];
const CORNER_AT: Record<Corner, [number, number]> = {
  nw: [0, 0],
  ne: [1, 0],
  se: [1, 1],
  sw: [0, 1],
};
const CORNER_LABEL: Record<Corner, string> = { nw: '左上', ne: '右上', se: '右下', sw: '左下' };
const CORNER_CURSOR: Record<Corner, string> = {
  nw: 'cursor-nwse-resize',
  se: 'cursor-nwse-resize',
  ne: 'cursor-nesw-resize',
  sw: 'cursor-nesw-resize',
};
const EDGES: Edge[] = ['n', 'e', 's', 'w'];
/** 邊的中點在框裡的位置（0～1） */
const EDGE_AT: Record<Edge, [number, number]> = {
  n: [0.5, 0],
  e: [1, 0.5],
  s: [0.5, 1],
  w: [0, 0.5],
};
/** 放在邊的外側時往哪個方向挪 */
const EDGE_OUT: Record<Edge, [number, number]> = {
  n: [0, -1],
  e: [1, 0],
  s: [0, 1],
  w: [-1, 0],
};
const EDGE_LABEL: Record<Edge, string> = {
  n: '上邊：只改高',
  e: '右邊：只改寬',
  s: '下邊：只改高',
  w: '左邊：只改寬',
};
/** 一個邊的控點（選取框裡的座標：左上角是原點、沒有旋轉） */
interface EdgeHandle {
  edge: Edge;
  outside: boolean;
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * 四邊的控點放在哪裡：長條形（沿著邊），長度最多 1.6 個角的控點，邊短時縮短（扣掉兩角的控點之後的 8 成）；
 * 短到放不下（不到 0.6 個控點，例如細長的塗黑條的左右兩邊）時改放在那一邊的外側（不和四角重疊）；
 * 上邊的外側是旋轉控點，所以那時只放下邊。
 */
function edgeHandles(p: Placement, handle: number): EdgeHandle[] {
  const out: EdgeHandle[] = [];
  for (const ed of EDGES) {
    const [ax, ay] = EDGE_AT[ed];
    const long = ed === 'n' || ed === 's';
    const fit = Math.min(handle * 1.6, ((long ? p.width : p.height) - handle) * 0.8);
    const outside = fit < handle * 0.6;
    if (outside && ed === 'n') continue;
    const len = outside ? handle : fit;
    const w = long ? len : handle * 0.7;
    const h = long ? handle * 0.7 : len;
    const [ox, oy] = outside ? EDGE_OUT[ed] : [0, 0];
    const gap = handle * 0.9;
    out.push({
      edge: ed,
      outside,
      left: p.width * ax - w / 2 + ox * gap,
      top: p.height * ay - h / 2 + oy * gap,
      width: w,
      height: h,
    });
  }
  return out;
}

/**
 * 選取框連同所有控點（四角、四邊、旋轉）的外接範圍（畫布座標）：開了四邊的控點時，工具列放在這個範圍的外面，
 * 才不會蓋住轉到下方的控點（驗證後修正：細長的小物轉 ±90° 時，外側的邊控點被工具列蓋住）。
 */
function handlesBounds(p: Placement, k: number): Rect {
  const handle = 14 * k;
  const stem = 26 * k;
  const rects: [number, number, number, number][] = [
    [-handle / 2, -handle / 2, p.width + handle, p.height + handle],
    [p.width / 2 - 12 * k, -stem - 24 * k, 24 * k, 24 * k],
    ...edgeHandles(p, handle).map((e): [number, number, number, number] => [
      e.left,
      e.top,
      e.width,
      e.height,
    ]),
  ];
  let x0 = Number.POSITIVE_INFINITY;
  let y0 = Number.POSITIVE_INFINITY;
  let x1 = Number.NEGATIVE_INFINITY;
  let y1 = Number.NEGATIVE_INFINITY;
  for (const [l, t, w, h] of rects)
    for (const [lx, ly] of [
      [l, t],
      [l + w, t],
      [l, t + h],
      [l + w, t + h],
    ]) {
      const q = localToWorld(p, lx - p.width / 2, ly - p.height / 2);
      x0 = Math.min(x0, q.x);
      y0 = Math.min(y0, q.y);
      x1 = Math.max(x1, q.x);
      y1 = Math.max(y1, q.y);
    }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/* 游標跟著貼紙的角度（每 45° 一種）：上下的邊在 0° 是 ns，左右的邊是 ew */
const EDGE_CURSORS = [
  'cursor-ns-resize',
  'cursor-nesw-resize',
  'cursor-ew-resize',
  'cursor-nwse-resize',
];
function edgeCursor(edge: Edge, rotation: number): string {
  const base = edge === 'n' || edge === 's' ? 0 : 2;
  const turn = Math.round((((rotation % 180) + 180) % 180) / 45) % 4;
  return EDGE_CURSORS[(base + turn) % 4];
}

interface Drag {
  id: string;
  pointer: number;
  op: 'move' | 'resize' | 'rotate' | 'edge';
  corner?: Corner;
  edge?: Edge;
  start: Placement;
  /** 開始時的指標（內容座標） */
  from: Point;
  moved: boolean;
  /** 最後一次交出去的位置（捏合開始、捏合後改成單指拖曳時用） */
  cur?: Placement;
}

/** 兩指捏合：兩個指標、開始時的位置、距離、角度、中點 */
interface Pinch {
  a: number;
  b: number;
  start: Placement;
  d0: number;
  a0: number;
  m0: Point;
}

const WHEEL_ZOOM = 0.0015;
const WHEEL_TURN = 0.2;

/** 依比例縮放，寬高都夾在範圍內（維持比例） */
function scaleWithin(p: Placement, k: number, range: { min: number; max: number }): Placement {
  let f = k;
  const big = Math.max(p.width, p.height) * f;
  if (big > range.max) f = range.max / Math.max(p.width, p.height);
  const small = Math.min(p.width, p.height) * f;
  if (small < range.min) f = range.min / Math.min(p.width, p.height);
  return { ...p, width: p.width * f, height: p.height * f };
}

/* ---------- 元件 ---------- */

export function LayoutCanvas({
  width,
  height,
  regions = [],
  onPick,
  activeKey,
  stickers = [],
  selectedSticker = null,
  onSelectSticker,
  onStickerChange,
  onStickerDelete,
  stickerRange,
  stickerMargin = 16,
  stickerClamp,
  stickerToolbar,
  picker,
  pickSource,
  pickHint = '在畫布上點一個顏色',
  children,
  stickerGestures = false,
  stickerEdges = false,
  className,
  ...rest
}: LayoutCanvasProps) {
  const scale = useStageScale();
  const k = 1 / scale;
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  /* 捏合用：按在貼紙或畫布上的指標（內容座標） */
  const pts = useRef(new Map<number, Point>());
  const pinch = useRef<Pinch | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const picking = picker?.useActive() ?? false;
  const range = stickerRange ?? { min: 12, max: Math.max(width, height) * 2 };

  const toLocal = (clientX: number, clientY: number): Point => {
    const r = root.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return clientToLocal(clientX, clientY, r, { width, height });
  };

  /* 鍵盤（window）：選取中的貼紙 */
  const latest = useRef({
    stickers,
    selectedSticker,
    onStickerChange,
    onStickerDelete,
    onSelectSticker,
    stickerGestures,
    range,
  });
  latest.current = {
    stickers,
    selectedSticker,
    onStickerChange,
    onStickerDelete,
    onSelectSticker,
    stickerGestures,
    range,
  };

  /* 滾輪（stickerGestures）：React 的 wheel 是被動的、不能擋住頁面捲動，改用原生的監聽 */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const l = latest.current;
      if (!l.stickerGestures) return;
      const t = (e.target as Element | null)?.closest?.('[data-sticker]');
      const id = t?.getAttribute('data-sticker');
      const s = id ? l.stickers.find((it) => it.id === id && !it.hidden) : undefined;
      if (!s) return;
      e.preventDefault();
      const p = s.placement;
      const next = e.shiftKey
        ? { ...p, rotation: p.rotation + (e.deltaY || e.deltaX) * WHEEL_TURN }
        : scaleWithin(p, Math.exp(-e.deltaY * WHEEL_ZOOM), l.range);
      l.onStickerChange?.(s.id, next, 'nudge', e.timeStamp);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const t = e.target;
      if (
        t instanceof Element &&
        t.closest('[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]')
      )
        return;
      const l = latest.current;
      const s = l.stickers.find((it) => it.id === l.selectedSticker && !it.hidden);
      if (!s) return;
      if (e.key === 'Escape') {
        if (isEditableTarget(t)) return;
        l.onSelectSticker?.(null);
        return;
      }
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (isEditableTarget(t)) return;
        e.preventDefault();
        l.onStickerDelete?.(s.id);
        return;
      }
      if (isFormControlTarget(t)) return;
      const step = e.shiftKey ? 10 : 1;
      const d =
        e.key === 'ArrowLeft'
          ? [-step, 0]
          : e.key === 'ArrowRight'
            ? [step, 0]
            : e.key === 'ArrowUp'
              ? [0, -step]
              : e.key === 'ArrowDown'
                ? [0, step]
                : null;
      if (!d) return;
      e.preventDefault();
      l.onStickerChange?.(
        s.id,
        { ...s.placement, cx: s.placement.cx + d[0], cy: s.placement.cy + d[1] },
        'nudge',
        e.timeStamp,
      );
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** 第二指按下（stickerGestures、正在拖曳某張貼紙）：開始捏合 */
  const startPinch = (e: PointerEvent<HTMLElement>): boolean => {
    const d = drag.current;
    if (!stickerGestures || !d || pinch.current || d.pointer === e.pointerId) return false;
    const p = toLocal(e.clientX, e.clientY);
    const a = pts.current.get(d.pointer) ?? d.from;
    const s = stickers.find((it) => it.id === d.id);
    const start = d.cur ?? s?.placement ?? d.start;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    pts.current.set(e.pointerId, p);
    pinch.current = {
      a: d.pointer,
      b: e.pointerId,
      start,
      d0: Math.hypot(p.x - a.x, p.y - a.y) || 1,
      a0: Math.atan2(p.y - a.y, p.x - a.x),
      m0: { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2 },
    };
    d.op = 'move';
    return true;
  };

  const begin = (
    e: PointerEvent<HTMLElement>,
    s: LayoutSticker,
    op: Drag['op'],
    corner?: Corner,
    edge?: Edge,
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    if (startPinch(e)) return;
    onSelectSticker?.(s.id);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const from = toLocal(e.clientX, e.clientY);
    if (stickerGestures) {
      pts.current.clear();
      pts.current.set(e.pointerId, from);
    }
    drag.current = {
      id: s.id,
      pointer: e.pointerId,
      op,
      corner,
      edge,
      start: s.placement,
      from,
      moved: false,
    };
    setDragging(s.id);
    onStickerChange?.(s.id, s.placement, 'start');
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const pc = pinch.current;
    if (pc && (e.pointerId === pc.a || e.pointerId === pc.b)) {
      pts.current.set(e.pointerId, toLocal(e.clientX, e.clientY));
      const a = pts.current.get(pc.a);
      const b = pts.current.get(pc.b);
      if (!a || !b) return;
      const scaled = scaleWithin(pc.start, Math.hypot(b.x - a.x, b.y - a.y) / pc.d0, range);
      const next: Placement = {
        ...scaled,
        cx: pc.start.cx + (a.x + b.x) / 2 - pc.m0.x,
        cy: pc.start.cy + (a.y + b.y) / 2 - pc.m0.y,
        rotation: pc.start.rotation + ((Math.atan2(b.y - a.y, b.x - a.x) - pc.a0) * 180) / Math.PI,
      };
      d.moved = true;
      d.cur = next;
      onStickerChange?.(d.id, next, 'move');
      return;
    }
    if (d.pointer !== e.pointerId) return;
    const p = toLocal(e.clientX, e.clientY);
    if (stickerGestures) pts.current.set(e.pointerId, p);
    let next: Placement;
    if (d.op === 'move')
      next = { ...d.start, cx: d.start.cx + p.x - d.from.x, cy: d.start.cy + p.y - d.from.y };
    else if (d.op === 'resize' && d.corner) next = resizeFromCorner(d.start, d.corner, p, range);
    else if (d.op === 'edge' && d.edge) next = resizeFromEdge(d.start, d.edge, p, range, d.from);
    else next = rotateTo(d.start, d.from, p, e.shiftKey ? 15 : 0);
    d.moved = true;
    d.cur = next;
    onStickerChange?.(d.id, next, 'move');
  };

  const end = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const pc = pinch.current;
    if (pc && (e.pointerId === pc.a || e.pointerId === pc.b)) {
      /* 放開一指：剩下的那指接著拖曳 */
      pts.current.delete(e.pointerId);
      pinch.current = null;
      const rest = e.pointerId === pc.a ? pc.b : pc.a;
      const rp = pts.current.get(rest);
      if (rp) {
        const s = stickers.find((it) => it.id === d.id);
        drag.current = {
          ...d,
          pointer: rest,
          op: 'move',
          start: d.cur ?? s?.placement ?? d.start,
          from: rp,
        };
        return;
      }
    }
    if (d.pointer !== e.pointerId) return;
    pts.current.delete(e.pointerId);
    drag.current = null;
    setDragging(null);
    const s = stickers.find((it) => it.id === d.id);
    const cur = s?.placement ?? d.start;
    const fixed =
      stickerClamp && s
        ? stickerClamp(cur, s)
        : keepInside(cur, s?.bounds ?? { x: 0, y: 0, width, height }, stickerMargin);
    onStickerChange?.(d.id, fixed, 'end');
  };

  const selected = stickers.find((s) => s.id === selectedSticker && !s.hidden) ?? null;

  return (
    // biome-ignore lint/a11y/useSemanticElements: 疊在預覽上的一組可點的元素，不是表單分組
    <div
      ref={root}
      role="group"
      aria-label={rest['aria-label'] ?? '版型畫布'}
      className={cn('absolute inset-0 select-none', className)}
      data-testid="layout-canvas"
      data-picking={picking || undefined}
      onPointerDown={(e) => {
        /* 正在拖曳貼紙時第二指落在畫布上：捏合（stickerGestures） */
        if (startPinch(e)) return;
        /* 點到沒有點選區的空白處：取消選取貼紙 */
        if (e.target === e.currentTarget) onSelectSticker?.(null);
      }}
      onPointerMove={(e) => {
        if (e.target === e.currentTarget && pinch.current) move(e);
      }}
      onPointerUp={(e) => {
        if (e.target === e.currentTarget && pinch.current) end(e);
      }}
      onPointerCancel={(e) => {
        if (e.target === e.currentTarget && pinch.current) end(e);
      }}
    >
      {children}
      {regions.map((r, i) => (
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: 同一個 key 可能有好幾個區塊（例如名字與標語都開同一個分類）
          key={`${r.key}#${i}`}
          type="button"
          aria-label={r.label}
          data-region={r.key}
          data-active={activeKey === r.key || undefined}
          onClick={() => {
            onSelectSticker?.(null);
            onPick?.(r.key, r);
          }}
          className={cn(
            'absolute cursor-pointer bg-transparent outline-none',
            'hover:[outline:var(--region-line)_dashed_var(--accent)] focus-visible:[outline:var(--region-line)_solid_var(--focus)]',
            'data-[active]:[outline:var(--region-line)_dashed_color-mix(in_srgb,var(--accent)_55%,transparent)]',
          )}
          style={{
            left: r.box.x,
            top: r.box.y,
            width: r.box.width,
            height: r.box.height,
            borderRadius: r.circle ? '50%' : r.radius ? r.radius : undefined,
            ['--region-line' as string]: `${2 * k}px`,
            outlineOffset: -2 * k,
          }}
        />
      ))}
      {stickers.map((s) =>
        s.hidden ? null : (
          <button
            key={s.id}
            type="button"
            aria-label={s.label}
            aria-pressed={s.id === selectedSticker}
            data-sticker={s.id}
            data-placement={`${Math.round(s.placement.cx)},${Math.round(s.placement.cy)},${Math.round(s.placement.width)},${Math.round(s.placement.height)},${Math.round(s.placement.rotation)}`}
            onPointerDown={(e) => begin(e, s, 'move')}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onClick={() => onSelectSticker?.(s.id)}
            className="absolute cursor-move touch-none bg-transparent outline-none focus-visible:[outline:var(--region-line)_solid_var(--focus)]"
            style={{
              left: s.placement.cx - s.placement.width / 2,
              top: s.placement.cy - s.placement.height / 2,
              width: s.placement.width,
              height: s.placement.height,
              transform: `rotate(${s.placement.rotation}deg)`,
              ['--region-line' as string]: `${2 * k}px`,
            }}
          />
        ),
      )}
      {selected ? (
        <Frame
          s={selected}
          k={k}
          begin={begin}
          move={move}
          end={end}
          showToolbar={dragging === null}
          toolbar={stickerToolbar?.(selected.id)}
          canvas={{ width, height }}
          edges={stickerEdges}
        />
      ) : null}
      {picking && picker ? (
        <PickLayer
          k={k}
          width={width}
          height={height}
          toLocal={toLocal}
          source={pickSource}
          picker={picker}
          hint={pickHint}
        />
      ) : null}
    </div>
  );
}

/* ---------- 選取框 ---------- */

function Frame({
  s,
  k,
  begin,
  move,
  end,
  showToolbar,
  toolbar,
  canvas,
  edges,
}: {
  s: LayoutSticker;
  k: number;
  begin: (
    e: PointerEvent<HTMLElement>,
    s: LayoutSticker,
    op: Drag['op'],
    corner?: Corner,
    edge?: Edge,
  ) => void;
  move: (e: PointerEvent<HTMLElement>) => void;
  end: (e: PointerEvent<HTMLElement>) => void;
  showToolbar: boolean;
  toolbar?: ReactNode;
  canvas: { width: number; height: number };
  /** 四邊的中點也有控點（stickerEdges） */
  edges: boolean;
}) {
  const p = s.placement;
  const handle = 14 * k;
  const stem = 26 * k;
  const b = placementBounds(p);
  /* 工具列的實際大小（CSS px，還沒縮放）：量到之後才把位置夾在舞台裡面（2026-12-09） */
  const bar = useRef<HTMLDivElement>(null);
  const [barSize, setBarSize] = useState<ToolbarSize | null>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    setBarSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
  });
  /* 工具列：外接框下方置中；放不下時放上方（固定螢幕大小） */
  let toolbarTop: number;
  let avoid: Rect | null = null;
  if (!edges) {
    const below = b.y + b.height + 10 * k;
    toolbarTop = below + 44 * k > canvas.height ? Math.max(0, b.y - 54 * k) : below;
  } else {
    /* 開了四邊的控點：避開所有控點（含轉到下方的旋轉控點）；上下都放不下時放下方 */
    const hb = handlesBounds(p, k);
    const below = hb.y + hb.height + 10 * k;
    const above = hb.y - 54 * k;
    toolbarTop = below + 44 * k > canvas.height && above >= 0 ? above : below;
    avoid = hb;
  }
  const toolbarTransform = placeToolbar(b.x + b.width / 2, toolbarTop, k, barSize, canvas, avoid);
  return (
    <>
      <div
        className="pointer-events-none absolute"
        data-testid="sticker-frame"
        style={{
          left: p.cx - p.width / 2,
          top: p.cy - p.height / 2,
          width: p.width,
          height: p.height,
          transform: `rotate(${p.rotation}deg)`,
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            outline: `${2 * k}px solid var(--accent)`,
            boxShadow: `0 0 0 ${3 * k}px rgba(0, 0, 0, 0.3)`,
          }}
        />
        {/* 旋轉控點：上緣中央往上一段 */}
        <div
          aria-hidden
          className="absolute bg-accent"
          style={{ left: p.width / 2 - k, top: -stem, width: 2 * k, height: stem }}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`旋轉「${s.label}」`}
          data-sticker-rotate={s.id}
          onPointerDown={(e) => begin(e, s, 'rotate')}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className="pointer-events-auto absolute flex cursor-grab touch-none items-center justify-center rounded-md border-accent bg-surface text-fg shadow-1"
          style={{
            left: p.width / 2 - 12 * k,
            top: -stem - 24 * k,
            width: 24 * k,
            height: 24 * k,
            borderWidth: 2 * k,
            borderStyle: 'solid',
          }}
        >
          <RotateCw aria-hidden style={{ width: 14 * k, height: 14 * k }} />
        </button>
        {CORNERS.map((c) => {
          const [ax, ay] = CORNER_AT[c];
          return (
            <button
              key={c}
              type="button"
              tabIndex={-1}
              aria-label={`縮放「${s.label}」（${CORNER_LABEL[c]}）`}
              data-sticker-corner={c}
              onPointerDown={(e) => begin(e, s, 'resize', c)}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              className={cn(
                'pointer-events-auto absolute touch-none rounded-sm border-accent bg-surface shadow-1',
                CORNER_CURSOR[c],
              )}
              style={{
                left: p.width * ax - handle / 2,
                top: p.height * ay - handle / 2,
                width: handle,
                height: handle,
                borderWidth: 2 * k,
                borderStyle: 'solid',
              }}
            />
          );
        })}
        {edges
          ? edgeHandles(p, handle).map((eh) => (
              <button
                key={eh.edge}
                type="button"
                tabIndex={-1}
                aria-label={`縮放「${s.label}」（${EDGE_LABEL[eh.edge]}）`}
                data-sticker-edge={eh.edge}
                onPointerDown={(e) => begin(e, s, 'edge', undefined, eh.edge)}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                className={cn(
                  'pointer-events-auto absolute touch-none rounded-sm border-accent bg-surface shadow-1',
                  edgeCursor(eh.edge, p.rotation),
                )}
                data-outside={eh.outside || undefined}
                style={{
                  left: eh.left,
                  top: eh.top,
                  width: eh.width,
                  height: eh.height,
                  borderWidth: 2 * k,
                  borderStyle: 'solid',
                }}
              />
            ))
          : null}
      </div>
      {toolbar && showToolbar ? (
        <div
          ref={bar}
          className="pointer-events-auto absolute top-0 left-0 flex items-center gap-1 rounded-md border border-border bg-surface p-1 shadow-2"
          data-testid="sticker-toolbar"
          style={{ transform: toolbarTransform, transformOrigin: '0 0' }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {toolbar}
        </div>
      ) : null}
    </>
  );
}

interface ToolbarSize {
  /** offsetWidth／offsetHeight（CSS px，還沒乘上 k） */
  w: number;
  h: number;
}

/**
 * 工具列的位置（2026-12-09：夾在舞台裡面）：中心在 cx、上緣在 top（內容座標），畫面上固定大小（scale(k)）。
 * 量到大小之後，左右超出舞台時推回來（比舞台寬時對齊左邊），上下超出時推回來；
 * 沒有超出時（或還沒量到）照舊寫成以中心置中的寫法，位置和改版前逐字相同。
 * avoid（開了 stickerEdges 時是所有控點的外接範圍）：上下推回來之後蓋到控點時，改放在控點範圍的右邊或左邊（同一個高度）；
 * 兩邊都放不下時上下不推（照以前放在下方），控點不被蓋住（規格的「任何角度都不蓋住控點」）。
 */
function placeToolbar(
  cx: number,
  top: number,
  k: number,
  size: ToolbarSize | null,
  canvas: { width: number; height: number },
  avoid: Rect | null,
): string {
  const centered = (y: number) => `translate(${cx}px, ${y}px) scale(${k}) translateX(-50%)`;
  if (!size) return centered(top);
  const w = size.w * k;
  const h = size.h * k;
  const left = cx - w / 2;
  let x = Math.max(0, Math.min(left, canvas.width - w));
  let y = Math.max(0, Math.min(top, canvas.height - h));
  if (avoid && y !== top && overlaps({ x, y, width: w, height: h }, avoid)) {
    const right = avoid.x + avoid.width + 10 * k;
    const leftSide = avoid.x - 10 * k - w;
    if (right + w <= canvas.width) x = right;
    else if (leftSide >= 0) x = leftSide;
    else y = top;
  }
  if (x === left) return centered(y);
  return `translate(${x}px, ${y}px) scale(${k})`;
}

const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/* ---------- 取色 ---------- */

const LOUPE = 120;
const LOUPE_PX = 15;

function PickLayer({
  k,
  width,
  height,
  toLocal,
  source,
  picker,
  hint,
}: {
  k: number;
  width: number;
  height: number;
  toLocal: (x: number, y: number) => Point;
  source?: () => HTMLCanvasElement | OffscreenCanvas | null | undefined;
  picker: CanvasPicker;
  hint: string;
}) {
  const loupe = useRef<HTMLCanvasElement>(null);
  const [at, setAt] = useState<{ x: number; y: number; hex: string } | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        picker.cancel();
      }
    };
    /* 點畫布以外的地方＝取消 */
    const onDown = (e: globalThis.PointerEvent) => {
      const t = e.target as Element | null;
      if (t?.closest('[data-pick-layer]')) return;
      picker.cancel();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onDown, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onDown, true);
    };
  }, [picker]);

  const sample = (clientX: number, clientY: number) => {
    const p = toLocal(clientX, clientY);
    if (p.x < 0 || p.y < 0 || p.x >= width || p.y >= height) {
      setAt(null);
      return null;
    }
    const src = source?.();
    if (!src) return null;
    const sx = (p.x / width) * src.width;
    const sy = (p.y / height) * src.height;
    const hex = pixelHex(src, sx, sy);
    const c = loupe.current?.getContext('2d');
    if (c) {
      c.imageSmoothingEnabled = false;
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, LOUPE, LOUPE);
      const half = Math.floor(LOUPE_PX / 2);
      c.drawImage(
        src,
        Math.floor(sx) - half,
        Math.floor(sy) - half,
        LOUPE_PX,
        LOUPE_PX,
        0,
        0,
        LOUPE,
        LOUPE,
      );
      const cell = LOUPE / LOUPE_PX;
      const o = half * cell;
      c.lineWidth = 3;
      c.strokeStyle = '#ffffff';
      c.strokeRect(o, o, cell, cell);
      c.lineWidth = 1;
      c.strokeStyle = '#111111';
      c.strokeRect(o, o, cell, cell);
    }
    setAt({ x: p.x, y: p.y, hex });
    return hex;
  };

  return (
    <div
      data-pick-layer
      data-testid="pick-layer"
      className="absolute inset-0 cursor-crosshair touch-none"
      onPointerMove={(e) => sample(e.clientX, e.clientY)}
      onPointerLeave={() => setAt(null)}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        const hex = sample(e.clientX, e.clientY);
        if (hex) picker.finish(hex);
      }}
    >
      <div
        role="dialog"
        aria-label="從畫布取色"
        className="absolute top-0 left-0 flex items-center gap-2 rounded-md border border-border bg-surface px-2 py-1 text-sm text-fg shadow-2"
        style={{
          transform: `translate(${8 * k}px, ${8 * k}px) scale(${k})`,
          transformOrigin: '0 0',
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
      >
        <span role="status">{hint}</span>
        <Button ref={cancelRef} size="sm" variant="secondary" onClick={() => picker.cancel()}>
          取消
        </Button>
      </div>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute top-0 left-0 flex flex-col items-center gap-1 rounded-md border border-border bg-surface p-1 shadow-2',
          !at && 'invisible',
        )}
        data-testid="pick-loupe"
        data-hex={at?.hex}
        style={{
          transform: at
            ? `translate(${Math.min(width - (LOUPE + 16) * k, at.x + 20 * k)}px, ${Math.max(0, at.y - (LOUPE + 48) * k)}px) scale(${k})`
            : undefined,
          transformOrigin: '0 0',
        }}
      >
        <canvas ref={loupe} width={LOUPE} height={LOUPE} className="block rounded-sm" />
        <span className="font-mono text-xs">{at?.hex.toUpperCase() ?? ''}</span>
      </div>
    </div>
  );
}
