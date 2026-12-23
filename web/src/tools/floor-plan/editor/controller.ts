/**
 * 編輯畫布：視角（倍率、平移）、指標操作（各工具）、點選測試、畫面（地圖＋選取、控制點、預覽）。
 * React 只負責外框；畫布的事件與重畫都在這裡，避免每次移動滑鼠都重新渲染元件。
 */

import { onFacesChange } from '@/core/fonts/faces';
import { drawThemeEffect, drawWear } from '../draw/effects';
import { labelLayout, textBox } from '../draw/labels';
import { drawFloor, drawItem, drawOpening, lineWidthFor } from '../draw/render';
import { drawBoard, drawStack } from '../draw/stack';
import { getTheme, roomFill } from '../draw/themes';
import { ASSET } from '../model/assets';
import { CELL_M, ROOM_PRESETS } from '../model/catalog';
import { partialRingIds } from '../model/circle';
import { coordGrid, coordLabels } from '../model/coords';
import { CURVE_MIN } from '../model/curve';
import { type ExportSettings, wearSheet } from '../model/exportPlan';
import { donorFloorIndex } from '../model/floorCopy';
import { resizeWithFollow } from '../model/follow';
import {
  clamp,
  floorBounds,
  isRightAngle,
  itemFootprint,
  itemHasPoint,
  itemLocalSize,
  metersText,
  meterText,
  openingRect,
  pingText,
  rectContains,
  round2,
  type ShownFloor,
  snap,
  uid,
  unionRect,
  visibleFloor,
} from '../model/geometry';
import { composedFloor } from '../model/interior';
import {
  bendTo,
  LINE_MIN_LEN,
  lineBounds,
  lineDistance,
  lineLength,
  lineMid,
  lineSamples,
} from '../model/lines';
import { momentNight, momentOf, usesMoments } from '../model/moment';
import { type AnyObj, getObj, movable, nextFloorName, objList } from '../model/ops';
import {
  cutHandlePoint,
  defaultCut,
  fitCut,
  L_MIN,
  roomCellArea,
  roomHasPointClosed,
  roomMainRect,
  traceRoom,
} from '../model/shape';
import {
  axisLock,
  dragOpeningSpan,
  type ItemGhost,
  itemGhost,
  magnet,
  type OpeningGhost,
  snapOpening,
  snapToWall,
  snapWallPoint,
  spansOnLine,
} from '../model/snap';
import {
  type BoardLayout,
  boardLayout,
  inLevelContent,
  levelAt,
  ORBIT_DEG_PER_PX,
  ORBIT_PITCH_PER_PX,
  plateAt,
  STACK_PITCH_DRAG_MAX,
  STACK_PITCH_DRAG_MIN,
  type StackLayout,
  type StackLevel,
  stackCamera,
  stackLayout,
  stackLevels,
  wrapAngle,
} from '../model/stack';
import {
  type Floor,
  type FreeLine,
  type Item,
  type Moment,
  OBJ_TYPES,
  type ObjType,
  type Opening,
  type Project,
  type Rect,
  type Room,
  type SelRef,
  type TextLabel,
  type Wall,
} from '../model/types';
import {
  computeWalls,
  curveSnapLines,
  type OpeningPose,
  type WallRun,
  wallLines,
} from '../model/walls';
import { S } from '../strings';
import * as act from './actions';
import type { StageCanvas } from './stageCanvas';
import { useStage } from './stageStore';
import {
  currentFloor,
  drawnFloor,
  editableFloor,
  setEditor,
  useEditor,
  usePrefs,
  useProject,
  type ViewMode,
  veiledLocked,
} from './store';

export const ZOOM_MIN = 3;
export const ZOOM_MAX = 140;
/** 100% 的倍率（每格 px） */
export const ZOOM_BASE = 24;
const HANDLE = 7;
/** 沿牆拖曳放門窗：滑鼠移動超過幾 px 才算拖曳（沒到＝照預設寬度放） */
const OPENLEN_DRAG_PX = 6;
const SEL = '#2f7cf6';

type P = { x: number; y: number };
type Handle = {
  id: string;
  x: number;
  y: number;
  cursor: string;
  round?: boolean;
  /** 菱形（L 形房間的缺角，2026-10-29） */
  diamond?: boolean;
};

type Drag =
  | { mode: 'pan'; sx: number; sy: number; ox: number; oy: number; button: number; moved: boolean }
  | {
      mode: 'pinch';
      dist: number;
      zoom: number;
      mid: { sx: number; sy: number };
      ox: number;
      oy: number;
      moved: boolean;
    }
  | {
      mode: 'move';
      start: P;
      sx: number;
      sy: number;
      entries: { type: ObjType; id: string; orig: AnyObj }[];
      step: number;
      moved: boolean;
      before: Project;
      /** 按下時已經單獨選著這件家具（放開時沒拖＝換選下面那一件，2026-11-12，F338） */
      cycle?: boolean;
    }
  | {
      mode: 'resize';
      type: ObjType;
      id: string;
      handle: string;
      orig: AnyObj;
      cursor: string;
      moved: boolean;
      before: Project;
      /** 家具跟著房間（2026-10-29，F254）：放開時通知放不下的家具組數 */
      misfit: number;
    }
  /* L 形房間的缺角（2026-10-29，F258） */
  | { mode: 'cut'; id: string; orig: Room; moved: boolean; before: Project }
  | { mode: 'label'; id: string; start: P; lx: number; ly: number; moved: boolean; before: Project }
  | { mode: 'marquee'; start: P; add: boolean; base: SelRef[]; rect: Rect | null; moved: boolean }
  | { mode: 'room'; a: P; sx: number; sy: number; rect: Rect | null; moved: boolean }
  | { mode: 'wall'; a: P; b: P | null; moved: boolean }
  /* 自由線（2026-11-05，F285）：拖曳畫一條線 */
  | { mode: 'line'; a: P; b: P | null; moved: boolean }
  /* 門窗工具在牆上按下後拖曳：沿著牆決定長度（F223） */
  | {
      mode: 'openlen';
      id: string;
      /** 所在的牆段沿著線的範圍、按下的位置（沿著線） */
      run: { a: number; b: number };
      anchor: number;
      sx: number;
      sy: number;
      moved: boolean;
      before: Project;
    }
  | { mode: 'erase'; moved: boolean; before: Project }
  /* 立體樓層圖、樓層總覽（2026-11-09，F304）：拖曳旋轉視角；沒拖＝點一下（切樓層、快速建立的「＋」） */
  | { mode: 'orbit'; sx: number; sy: number; angle: number; pitch: number; moved: boolean };

/** 立體樓層圖、樓層總覽的畫面（每次重畫、點一下時算） */
interface Scene3d {
  levels: StackLevel[];
  floors: Floor[];
  /** 目前的樓層是立體圖的第幾層（外觀層時 −1） */
  active: number;
  stack: StackLayout;
  board: BoardLayout | null;
  /** 快速建立的「＋」（GM 檢視） */
  ghosts: { level: number; text: string }[];
}

const CURSORS: Record<string, string> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
};

const sameRef = (a: SelRef | null, b: SelRef | null) => a?.type === b?.type && a?.id === b?.id;

export class EditorController {
  canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private measureCtx: CanvasRenderingContext2D | null = null;
  private wrap: HTMLElement | null = null;
  private miniBar: HTMLElement | null = null;
  readonly view = { zoom: ZOOM_BASE, ox: 80, oy: 40, w: 0, h: 0, dpr: 1 };
  private drag: Drag | null = null;
  private hover: SelRef | null = null;
  private pointer: { sx: number; sy: number } | null = null;
  private ghostOpening: OpeningGhost | null = null;
  private ghostItem: ItemGhost | null = null;
  private spaceDown = false;
  private pointers = new Map<number, { sx: number; sy: number }>();
  private dirty = false;
  private linesCache: { floor: Floor; lines: WallRun[] } | null = null;
  private openLinesCache: { floor: Floor; lines: WallRun[] } | null = null;
  private posesCache: {
    floor: Floor;
    pv: boolean;
    moment: Moment;
    poses: Map<string, OpeningPose>;
  } | null = null;
  private unsubs: (() => void)[] = [];
  private ro: ResizeObserver | null = null;
  /** 從素材面板拖過來的家具或房間 */
  dragAsset: { kind: 'item'; t: string } | { kind: 'room'; preset: string } | null = null;
  /** 檢視方式（2026-11-09，F303）與平面編輯的視角（從立體圖回來時還原） */
  private mode: ViewMode = 'plan';
  private planView: { zoom: number; ox: number; oy: number } | null = null;
  /** 演出（2026-11-09，F313～）：打開時重畫與指標交給這裡（第一次打開演出時才載入，D131） */
  stage: StageCanvas | null = null;

  /* ---------- 掛上、拿掉 ---------- */

  attach(canvas: HTMLCanvasElement, wrap: HTMLElement): void {
    this.detach();
    this.canvas = canvas;
    this.wrap = wrap;
    this.ctx = canvas.getContext('2d');
    const on = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
      opts?: AddEventListenerOptions,
    ) => {
      el.addEventListener(type, fn as EventListener, opts);
      this.unsubs.push(() => el.removeEventListener(type, fn as EventListener, opts));
    };
    on(canvas, 'pointerdown', (e) => this.onPointerDown(e));
    on(canvas, 'pointermove', (e) => this.onPointerMove(e));
    on(canvas, 'pointerup', (e) => this.onPointerUp(e));
    on(canvas, 'pointercancel', (e) => this.onPointerCancel(e));
    on(canvas, 'pointerleave', () => this.onPointerLeave());
    on(canvas, 'wheel', (e) => this.onWheel(e), { passive: false });
    on(canvas, 'dblclick', (e) => this.onDoubleClick(e));
    on(canvas, 'contextmenu', (e) => e.preventDefault());
    on(wrap, 'dragover', (e) => this.onDragOver(e));
    on(wrap, 'dragleave', (e) => {
      if (!wrap.contains(e.relatedTarget as Node | null)) {
        this.ghostItem = null;
        wrap.dataset.dropping = 'false';
        this.requestRender();
      }
    });
    on(wrap, 'drop', (e) => this.onDrop(e));
    const blur = () => {
      this.spaceDown = false;
      this.updateCursor();
    };
    window.addEventListener('blur', blur);
    this.unsubs.push(() => window.removeEventListener('blur', blur));
    this.unsubs.push(useProject.subscribe(() => this.onDataChange()));
    this.unsubs.push(onFacesChange(() => this.requestRender()));
    this.mode = act.viewMode();
    this.unsubs.push(
      usePrefs.subscribe((s, prev) => {
        if ((s.data.view ?? 'plan') !== (prev.data.view ?? 'plan'))
          this.onModeChange(s.data.view ?? 'plan');
        this.requestRender();
      }),
    );
    this.unsubs.push(
      useEditor.subscribe((s, prev) => {
        if (s.tool !== prev.tool || s.armed !== prev.armed) this.onToolChange();
        this.requestRender();
      }),
    );
    this.unsubs.push(
      useStage.subscribe((s, prev) => {
        if (s.on !== prev.on) {
          this.cancelDrag();
          this.hover = null;
          this.updateCursor();
          /* 時間軸出現、消失時畫布的大小變了：版面排好之後重新放進畫面 */
          if (typeof requestAnimationFrame !== 'undefined')
            requestAnimationFrame(() => requestAnimationFrame(() => this.fitView()));
        }
      }),
    );
    this.stage?.attach();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(wrap);
    }
    this.resize();
    this.fitView();
  }

  /** 演出的程式載入好了（stageModule.ts 的 install）：接上演出的畫布 */
  attachStage(stage: StageCanvas): void {
    this.stage = stage;
    if (this.canvas) stage.attach();
    this.requestRender();
  }

  detach(): void {
    this.stage?.detach();
    for (const u of this.unsubs.splice(0)) u();
    this.ro?.disconnect();
    this.ro = null;
    this.canvas = null;
    this.ctx = null;
    this.wrap = null;
  }

  setMiniBar(el: HTMLElement | null): void {
    this.miniBar = el;
    this.requestRender();
  }

  /* ---------- 座標 ---------- */

  toWorld(sx: number, sy: number): P {
    return { x: (sx - this.view.ox) / this.view.zoom, y: (sy - this.view.oy) / this.view.zoom };
  }

  toScreen(x: number, y: number): P {
    return { x: x * this.view.zoom + this.view.ox, y: y * this.view.zoom + this.view.oy };
  }

  private eventPos(e: { clientX: number; clientY: number }) {
    const r = this.canvas?.getBoundingClientRect();
    return { sx: e.clientX - (r?.left ?? 0), sy: e.clientY - (r?.top ?? 0) };
  }

  /** 螢幕座標（例如拖放的位置）→ 世界座標 */
  clientToWorld(clientX: number, clientY: number): P {
    const { sx, sy } = this.eventPos({ clientX, clientY });
    return this.toWorld(sx, sy);
  }

  resize(): void {
    if (!this.wrap || !this.canvas) return;
    const r = this.wrap.getBoundingClientRect();
    const pw = this.view.w;
    const ph = this.view.h;
    this.view.w = Math.max(1, r.width);
    this.view.h = Math.max(1, r.height);
    this.view.dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.view.w * this.view.dpr);
    this.canvas.height = Math.round(this.view.h * this.view.dpr);
    if (pw && ph) {
      this.view.ox += (this.view.w - pw) / 2;
      this.view.oy += (this.view.h - ph) / 2;
    }
    this.requestRender();
  }

  /** 換檢視方式：平面編輯的視角留著，立體圖、總覽顯示全部（2026-11-09） */
  private onModeChange(next: ViewMode): void {
    if (this.mode === next) return;
    this.cancelDrag();
    if (this.mode === 'plan')
      this.planView = { zoom: this.view.zoom, ox: this.view.ox, oy: this.view.oy };
    this.mode = next;
    this.hover = null;
    this.ghostItem = null;
    this.ghostOpening = null;
    if (next === 'plan' && this.planView) {
      Object.assign(this.view, this.planView);
      this.syncZoom();
    } else this.fitView();
    this.updateCursor();
    this.requestRender();
  }

  /** 立體樓層圖、樓層總覽的版面與「＋」（2026-11-09） */
  scene3d(): Scene3d {
    const p = useProject.getState().data;
    const levels = stackLevels(p.floors);
    const floors = levels.map((l) => l.floor);
    const cam = stackCamera(p);
    const ghosts: Scene3d['ghosts'] = [];
    if (!useEditor.getState().playerView) {
      levels.forEach((l, level) => {
        if (l.floor.rooms.length) return;
        const donor = donorFloorIndex(p.floors, l.index);
        if (donor >= 0)
          ghosts.push({ level, text: S.view3d.ghostFill(p.floors[donor].name || '—') });
      });
      if (levels.length === 1 && floors[0].rooms.length)
        ghosts.push({
          level: 1,
          text: S.view3d.ghostAdd(nextFloorName(p.floors), floors[0].name || '—'),
        });
    }
    const board = this.mode === 'board' ? boardLayout(floors, cam) : null;
    return {
      levels,
      floors,
      active: levels.findIndex((l) => l.index === p.active),
      stack: board ? board.stack : stackLayout(floors, cam),
      board,
      ghosts,
    };
  }

  /** 所有樓層都放進畫面（換樓層時圖不會跳） */
  fitView(): void {
    if (!this.view.w) return;
    /* 演出的畫面（2026-11-09）：這一步的全體 */
    if (useStage.getState().on && this.stage?.fit()) return;
    if (this.mode !== 'plan') {
      const s = this.scene3d();
      const b = s.board ? { x: 0, y: 0, w: s.board.width, h: s.board.height } : s.stack.bounds;
      const pad = 16;
      const aw = Math.max(80, this.view.w - pad * 2);
      const ah = Math.max(80, this.view.h - pad * 2 - 36);
      this.view.zoom = clamp(Math.min(aw / b.w, ah / b.h), ZOOM_MIN, 64);
      this.view.ox = pad + (aw - b.w * this.view.zoom) / 2 - b.x * this.view.zoom;
      this.view.oy = pad + (ah - b.h * this.view.zoom) / 2 - b.y * this.view.zoom;
      this.syncZoom();
      this.requestRender();
      return;
    }
    const p = useProject.getState().data;
    let box: Rect | null = null;
    for (const f of p.floors) {
      const b = act.floorBox(f);
      if (!b) continue;
      if (!box) box = { ...b };
      else {
        const x2 = Math.max(box.x + box.w, b.x + b.w);
        const y2 = Math.max(box.y + box.h, b.y + b.h);
        box.x = Math.min(box.x, b.x);
        box.y = Math.min(box.y, b.y);
        box.w = x2 - box.x;
        box.h = y2 - box.y;
      }
    }
    /* 座標標示（2026-10-29）：欄名與列號也放進畫面 */
    const grid = box && p.coords ? coordGrid(p.floors, p.tokenGrid) : null;
    if (box && grid) box = unionRect(box, coordLabels(grid, box).rect);
    const b = box ?? { x: 0, y: 0, w: 24, h: 16 };
    const padL = 60;
    const padR = 20;
    const padT = 44;
    const padB = 52;
    const aw = Math.max(80, this.view.w - padL - padR);
    const ah = Math.max(80, this.view.h - padT - padB);
    this.view.zoom = clamp(Math.min(aw / Math.max(b.w, 4), ah / Math.max(b.h, 4)), ZOOM_MIN, 64);
    this.view.ox = padL + (aw - b.w * this.view.zoom) / 2 - b.x * this.view.zoom;
    this.view.oy = padT + (ah - b.h * this.view.zoom) / 2 - b.y * this.view.zoom;
    this.syncZoom();
    this.requestRender();
  }

  /** 新地圖：100%、左上留一點空間 */
  resetView(): void {
    this.view.zoom = ZOOM_BASE;
    this.view.ox = 80;
    this.view.oy = 48;
    this.syncZoom();
    this.requestRender();
  }

  zoomAt(sx: number, sy: number, factor: number): void {
    const next = clamp(this.view.zoom * factor, ZOOM_MIN, ZOOM_MAX);
    const w = this.toWorld(sx, sy);
    this.view.zoom = next;
    this.view.ox = sx - w.x * next;
    this.view.oy = sy - w.y * next;
    this.syncZoom();
    this.requestRender();
  }

  zoomBy(factor: number): void {
    this.zoomAt(this.view.w / 2, this.view.h / 2, factor);
  }

  /** Z／X（2026-11-12 參考 KIIN v3.0，F337）：游標在畫布上時以游標為中心，不然以畫面中心 */
  zoomAtPointer(factor: number): void {
    const p = this.pointer;
    if (p && p.sx >= 0 && p.sy >= 0 && p.sx <= this.view.w && p.sy <= this.view.h)
      this.zoomAt(p.sx, p.sy, factor);
    else this.zoomBy(factor);
  }

  syncZoom(): void {
    const pct = Math.round((this.view.zoom / ZOOM_BASE) * 100);
    if (useEditor.getState().zoomPct !== pct) setEditor({ zoomPct: pct });
  }

  /* ---------- 資料 ---------- */

  private shownFloor(): ShownFloor {
    const pv = useEditor.getState().playerView;
    return visibleFloor(editableFloor(), pv, !usePrefs.getState().data.showClues);
  }

  private wallLines(): WallRun[] {
    const f = currentFloor();
    if (this.linesCache?.floor === f) return this.linesCache.lines;
    const lines = wallLines(f);
    this.linesCache = { floor: f, lines };
    return lines;
  }

  /** 門窗吸附的線：牆線＋曲線的房間的外框線上沒有直的牆的段（2026-11-05，F291） */
  private openingLines(): WallRun[] {
    const f = currentFloor();
    if (this.openLinesCache?.floor === f) return this.openLinesCache.lines;
    const lines = this.wallLines().concat(curveSnapLines(f));
    this.openLinesCache = { floor: f, lines };
    return lines;
  }

  /** 放在曲線上的門窗的位置（畫面上的樓層；沒有曲線的房間時是空的） */
  private poses(): Map<string, OpeningPose> {
    const f = this.shownFloor();
    const key = currentFloor();
    const moment = momentOf(useProject.getState().data);
    if (
      this.posesCache?.floor === key &&
      this.posesCache.pv === useEditor.getState().playerView &&
      this.posesCache.moment === moment
    )
      return this.posesCache.poses;
    const poses = f.rooms.some((r) => r.shape)
      ? computeWalls(f).poses
      : new Map<string, OpeningPose>();
    this.posesCache = { floor: key, pv: useEditor.getState().playerView, moment, poses };
    return poses;
  }

  private onDataChange(): void {
    act.dropMissingSelection();
    this.requestRender();
  }

  private onToolChange(): void {
    this.ghostItem = null;
    this.ghostOpening = null;
    this.hover = null;
    if (this.pointer) this.pointerHover(this.pointer.sx, this.pointer.sy, null);
    act.updateHint(false);
    this.updateCursor();
  }

  private mctx(): CanvasRenderingContext2D | null {
    if (this.ctx) return this.ctx;
    if (!this.measureCtx && typeof document !== 'undefined')
      this.measureCtx = document.createElement('canvas').getContext('2d');
    return this.measureCtx;
  }

  private font(): string {
    return getTheme(useProject.getState().data.theme).font;
  }

  /** 東西的範圍（選取框、範圍選取用） */
  /** 紙的範圍（F263）：專案、匯出設定、線索的顯示沒變時沿用上一次算的 */
  private wearMemo: {
    p: Project;
    exp: ExportSettings;
    clues: boolean;
    sheet: Rect | null;
  } | null = null;

  private wearSheetFor(p: Project, exp: ExportSettings, clues: boolean): Rect | null {
    const m = this.wearMemo;
    if (m && m.p === p && m.exp === exp && m.clues === clues) return m.sheet;
    const sheet = wearSheet(p, exp, clues);
    this.wearMemo = { p, exp, clues, sheet };
    return sheet;
  }

  objBounds(type: ObjType, o: AnyObj): Rect {
    if (type === 'room') {
      const r = o as Room;
      return { x: r.x, y: r.y, w: r.w, h: r.h };
    }
    /* 細角度的家具（2026-11-05，F277）：轉過的範圍 */
    if (type === 'item') return itemFootprint(o as Item);
    if (type === 'line') return lineBounds(o as FreeLine);
    if (type === 'opening')
      return posedRect(o as Opening, this.poses().get((o as Opening).id), 0.3);
    if (type === 'wall') {
      const w = o as Wall;
      return {
        x: Math.min(w.x1, w.x2) - 0.15,
        y: Math.min(w.y1, w.y2) - 0.15,
        w: Math.abs(w.x2 - w.x1) + 0.3,
        h: Math.abs(w.y2 - w.y1) + 0.3,
      };
    }
    const c = this.mctx();
    const t = o as TextLabel;
    return c ? textBox(c, t, this.font()) : { x: t.x - 2, y: t.y - 0.5, w: 4, h: 1 };
  }

  selectionBounds(): Rect | null {
    const f = currentFloor();
    let box: Rect | null = null;
    for (const s of useEditor.getState().sel) {
      const o = getObj(f, s.type, s.id);
      if (!o) continue;
      const b = this.objBounds(s.type, o);
      if (!box) box = { ...b };
      else {
        const x2 = Math.max(box.x + box.w, b.x + b.w);
        const y2 = Math.max(box.y + box.h, b.y + b.h);
        box.x = Math.min(box.x, b.x);
        box.y = Math.min(box.y, b.y);
        box.w = x2 - box.x;
        box.h = y2 - box.y;
      }
    }
    return box;
  }

  /* ---------- 點選測試 ---------- */

  /**
   * 指到的東西：文字 → 門窗 → 家具（一般的在上，地毯之類在下；後放的優先）→ 手畫的牆 → 房間（面積最小的，一樣大時後放的）。
   * 很小的家具（畫面上不到 12 px）四周放寬幾 px。
   */
  hitTest(wx: number, wy: number, opts: { skipRooms?: boolean } = {}): SelRef | null {
    /* PL 檢視的祕密樓層：什麼都點不到（2026-11-09 驗證後修訂） */
    if (veiledLocked()) return null;
    const f = this.shownFloor();
    const tol = 5 / this.view.zoom;
    const inRect = (r: Rect, pad = 0) =>
      wx >= r.x - pad && wx <= r.x + r.w + pad && wy >= r.y - pad && wy <= r.y + r.h + pad;
    const c = this.mctx();
    for (let i = f.texts.length - 1; i >= 0; i--) {
      const t = f.texts[i];
      const box = c ? textBox(c, t, this.font()) : { x: t.x - 2, y: t.y - 0.5, w: 4, h: 1 };
      if (inRect(box, tol)) return { type: 'text', id: t.id };
    }
    /* 貼牆素材畫在牆與門窗的上面，先點到（2026-10 第三批，F233） */
    const hitItem = (list: Item[]) => {
      for (let i = list.length - 1; i >= 0; i--) {
        const it = list[i];
        const pad = Math.min(it.w, it.h) * this.view.zoom < 12 ? tol : 0;
        /* 細角度的家具（F277）：點在轉過的長方形裡 */
        if (isRightAngle(it.rot || 0) ? inRect(it, pad) : itemHasPoint(it, wx, wy, pad)) return it;
      }
      return null;
    };
    const onWall = hitItem(f.items.filter((i) => ASSET[i.t]?.wall));
    if (onWall) return { type: 'item', id: onWall.id };
    /* 自由線（2026-11-05，F285）：畫在牆、門窗、家具的上面，先點到 */
    const lines = f.lines ?? [];
    for (let i = lines.length - 1; i >= 0; i--) {
      const l = lines[i];
      if (lineDistance(l, wx, wy) <= Math.max(0.25, tol)) return { type: 'line', id: l.id };
    }
    const poses = this.poses();
    for (let i = f.openings.length - 1; i >= 0; i--) {
      const o = f.openings[i];
      /* 曲線上的門窗（F291）：把點轉回直的位置再比 */
      const [px, py] = unpose(o, poses.get(o.id), wx, wy);
      const along = (o.o === 'h' ? px : py) - (o.o === 'h' ? o.x : o.y);
      const across = (o.o === 'h' ? py : px) - (o.o === 'h' ? o.y : o.x);
      if (along >= -tol && along <= o.len + tol && Math.abs(across) <= Math.max(0.32, tol * 1.4))
        return { type: 'opening', id: o.id };
    }
    const under = (it: Item) => Boolean(ASSET[it.t]?.under);
    for (const group of [
      f.items.filter((i) => !under(i) && !ASSET[i.t]?.wall),
      f.items.filter(under),
    ]) {
      const it = hitItem(group);
      if (it) return { type: 'item', id: it.id };
    }
    for (let i = f.walls.length - 1; i >= 0; i--) {
      const w = f.walls[i];
      if (segDist(wx, wy, w) <= Math.max(0.25, tol)) return { type: 'wall', id: w.id };
    }
    if (opts.skipRooms) return null;
    let best: { id: string; area: number; index: number } | null = null;
    f.rooms.forEach((r, index) => {
      /* L 形（2026-10-29）：缺角裡點不到 */
      if (!roomHasPointClosed(r, wx, wy)) return;
      const area = roomCellArea(r);
      if (!best || area < best.area || (area === best.area && index > best.index))
        best = { id: r.id, area, index };
    });
    return best ? { type: 'room', id: (best as { id: string }).id } : null;
  }

  /**
   * 這一點上的家具（由上而下：貼牆素材 → 一般的家具 → 畫在底下的；同一組裡後放的在上；2026-11-12，F338）。
   * 規則同 hitTest，只是全部列出來。
   */
  itemsAt(wx: number, wy: number): string[] {
    if (veiledLocked()) return [];
    const f = this.shownFloor();
    const tol = 5 / this.view.zoom;
    const hits = (it: Item) => {
      const pad = Math.min(it.w, it.h) * this.view.zoom < 12 ? tol : 0;
      return isRightAngle(it.rot || 0)
        ? wx >= it.x - pad && wx <= it.x + it.w + pad && wy >= it.y - pad && wy <= it.y + it.h + pad
        : itemHasPoint(it, wx, wy, pad);
    };
    const under = (it: Item) => Boolean(ASSET[it.t]?.under);
    const wall = (it: Item) => Boolean(ASSET[it.t]?.wall);
    const out: string[] = [];
    for (const group of [
      f.items.filter(wall),
      f.items.filter((i) => !under(i) && !wall(i)),
      f.items.filter(under),
    ])
      for (let i = group.length - 1; i >= 0; i--) if (hits(group[i])) out.push(group[i].id);
    return out;
  }

  private labelOpts() {
    const p = useProject.getState().data;
    return {
      playerView: useEditor.getState().playerView,
      showSize: p.showSize,
      hideNames: p.showNames === false,
    };
  }

  /** 選取一個東西時的控制點（螢幕座標） */
  handles(): Handle[] {
    const { sel, tool } = useEditor.getState();
    if (sel.length !== 1 || tool !== 'select') return [];
    const { type, id } = sel[0];
    const obj = getObj(currentFloor(), type, id);
    if (!obj) return [];
    const out: Handle[] = [];
    const labelHandle = (room: Room) => {
      if (room.hideLabel) return;
      const c = this.mctx();
      const m = c
        ? labelLayout(c, room, this.labelOpts(), getTheme(useProject.getState().data.theme))
        : null;
      if (!m) return;
      const p = this.toScreen(m.box.x + m.box.w, m.box.y + m.box.h / 2);
      out.push({ id: 'label', x: p.x + 9, y: p.y, cursor: 'move', round: true });
    };
    if (type === 'room' && (obj as Room).locked) labelHandle(obj as Room);
    else if (type === 'room' || type === 'item') {
      const r = obj as Room;
      const a = this.toScreen(r.x, r.y);
      const b = this.toScreen(r.x + r.w, r.y + r.h);
      const g = 5;
      const x1 = a.x - g;
      const y1 = a.y - g;
      const x2 = b.x + g;
      const y2 = b.y + g;
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      const small = b.x - a.x < 30 || b.y - a.y < 30;
      const pts: [string, number, number][] = [
        ['nw', x1, y1],
        ['ne', x2, y1],
        ['se', x2, y2],
        ['sw', x1, y2],
      ];
      if (!small) pts.push(['n', cx, y1], ['e', x2, cy], ['s', cx, y2], ['w', x1, cy]);
      for (const [hid, x, y] of pts) out.push({ id: hid, x, y, cursor: CURSORS[hid] });
      /* L 形房間：轉角裡面的那一點改缺角（2026-10-29，F258） */
      const cp = type === 'room' ? cutHandlePoint(r) : null;
      if (cp) {
        const sp = this.toScreen(cp.x, cp.y);
        out.push({ id: 'cut', x: sp.x, y: sp.y, cursor: 'move', diamond: true });
      }
      if (type === 'room') labelHandle(r);
    } else if (type === 'opening') {
      const o = obj as Opening;
      const a = this.toScreen(o.x, o.y);
      const b = o.o === 'h' ? this.toScreen(o.x + o.len, o.y) : this.toScreen(o.x, o.y + o.len);
      const cursor = o.o === 'h' ? 'ew-resize' : 'ns-resize';
      out.push({ id: 'a', x: a.x, y: a.y, cursor }, { id: 'b', x: b.x, y: b.y, cursor });
    } else if (type === 'wall') {
      const w = obj as Wall;
      const a = this.toScreen(w.x1, w.y1);
      const b = this.toScreen(w.x2, w.y2);
      out.push(
        { id: 'a', x: a.x, y: a.y, cursor: 'move' },
        { id: 'b', x: b.x, y: b.y, cursor: 'move' },
      );
    } else if (type === 'line') {
      /* 自由線（F286）：兩端的圓點改位置、正中間的方塊改彎曲 */
      const l = obj as FreeLine;
      const a = this.toScreen(l.x1, l.y1);
      const b = this.toScreen(l.x2, l.y2);
      const m0 = lineMid(l);
      const m = this.toScreen(m0.x, m0.y);
      out.push(
        { id: 'a', x: a.x, y: a.y, cursor: 'move', round: true },
        { id: 'b', x: b.x, y: b.y, cursor: 'move', round: true },
        { id: 'm', x: m.x, y: m.y, cursor: 'move' },
      );
    }
    return out;
  }

  private handleAt(sx: number, sy: number): Handle | null {
    return (
      this.handles().find((h) => Math.abs(h.x - sx) <= HANDLE && Math.abs(h.y - sy) <= HANDLE) ??
      null
    );
  }

  /* ---------- 重畫 ---------- */

  requestRender(): void {
    if (this.dirty || typeof requestAnimationFrame === 'undefined') return;
    this.dirty = true;
    requestAnimationFrame(() => this.render());
  }

  render(): void {
    this.dirty = false;
    const c = this.ctx;
    if (!c || !this.canvas) return;
    const p = useProject.getState().data;
    const prefs = usePrefs.getState().data;
    const ed = useEditor.getState();
    const theme = getTheme(p.theme);
    const { zoom: z, dpr, ox, oy } = this.view;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(dpr * z, 0, 0, dpr * z, dpr * ox, dpr * oy);
    const viewRect = { x: -ox / z, y: -oy / z, w: this.view.w / z, h: this.view.h / z };
    /* 事件前後（2026-11-12，F330、F332）：事件後才停電時夜色照狀態 */
    const night = momentNight(p, momentOf(p));
    /* 演出（2026-11-09，F313～）：準備（GM）與演出的畫面（PL）都交給 StageCanvas */
    if (useStage.getState().on && this.stage) {
      this.stage.render(c);
      if (this.wrap) this.wrap.style.background = theme.bg;
      this.positionMiniBar();
      return;
    }
    /* 立體樓層圖、樓層總覽（2026-11-09，F303） */
    if (this.mode !== 'plan') {
      const s = this.scene3d();
      c.fillStyle = theme.bg;
      c.fillRect(viewRect.x, viewRect.y, viewRect.w, viewRect.h);
      const opts = {
        theme,
        zoom: z,
        showSize: p.showSize,
        hideNames: p.showNames === false,
        playerView: ed.playerView,
        hideClues: !prefs.showClues,
        activeLevel: s.active,
        ghosts: s.ghosts,
        ...(night ? { night } : {}),
        /* 事件前後（2026-11-12，F330） */
        ...(usesMoments(p) ? { moment: momentOf(p) } : {}),
      };
      if (s.board) drawBoard(c, s.board, s.floors, { ...opts, title: p.name });
      else drawStack(c, s.stack, s.floors, opts);
      if (theme.effect) {
        c.save();
        c.setTransform(1, 0, 0, 1, 0, 0);
        drawThemeEffect(c, theme, this.canvas.width, this.canvas.height, dpr);
        c.restore();
      }
      if (!ed.playerView) {
        c.save();
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.globalAlpha = 0.4;
        c.font = '900 24px system-ui, sans-serif';
        c.textBaseline = 'top';
        c.fillStyle = theme.gm;
        c.fillText(S.badgeGm, 12, 12);
        c.restore();
      }
      if (this.wrap) this.wrap.style.background = theme.bg;
      this.positionMiniBar();
      return;
    }
    const ghost = prefs.ghost && p.active > 0 ? p.floors[p.active - 1] : null;
    const drawn = drawnFloor();
    /* 座標標示（2026-10-29，F264）：字寫在這一層看得到的東西的外面（2026-11-12：事件前後兩種狀態合起來的範圍，同匯出） */
    const grid = p.coords ? coordGrid(p.floors, p.tokenGrid) : null;
    const coords = grid
      ? coordLabels(
          grid,
          floorBounds(
            visibleFloor(
              composedFloor(currentFloor(), p.floors),
              ed.playerView,
              !prefs.showClues,
            ) as Floor,
          ),
        )
      : null;
    drawFloor(c, drawn, {
      theme,
      zoom: z,
      showSize: p.showSize,
      hideNames: p.showNames === false,
      playerView: ed.playerView,
      hideClues: !prefs.showClues,
      editor: true,
      grid: prefs.grid,
      viewRect,
      ghost,
      tokenGrid: p.tokenGrid
        ? {
            size: p.tokenGrid,
            color: p.tokenGridColor,
            opacity: p.tokenGridOpacity,
            rect: viewRect,
          }
        : undefined,
      coords,
      /* 夜的暗度（2026-11-05，F273） */
      ...(night ? { night } : {}),
      /* 事件前後（2026-11-12，F330）：drawnFloor 已經整理過，下一層的影子照同一個狀態 */
      moment: momentOf(p),
    });
    /* 紙的污漬與摺痕（F263）：匯出這一層時整張圖的範圍當一張紙（和匯出的圖同一個位置） */
    if (p.wear) {
      const sheet = this.wearSheetFor(p, prefs.exp, prefs.showClues);
      if (sheet) drawWear(c, sheet, p.wearSeed ?? 0, p.wear, theme);
    }
    /* 樣式的畫面效果（F261、F262）：螢幕的像素座標 */
    if (theme.effect) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      drawThemeEffect(c, theme, this.canvas.width, this.canvas.height, dpr);
      c.restore();
    }
    this.drawUnderlay(c);
    this.drawOverlays(c);
    if (!ed.playerView) {
      c.save();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = 0.4;
      c.font = '900 24px system-ui, sans-serif';
      c.textBaseline = 'top';
      c.fillStyle = theme.gm;
      c.fillText(S.badgeGm, 60, 12);
      /* 祕密樓層（2026-11-09，F307）：GM 檢視時在「GM 用」下面提醒 */
      if (currentFloor().secret) {
        c.globalAlpha = 0.7;
        c.font = '700 13px system-ui, sans-serif';
        c.fillText(S.secret.tab, 60, 42);
      }
      c.restore();
    }
    if (this.wrap) this.wrap.style.background = theme.bg;
    this.positionMiniBar();
  }

  /** 下繪圖（2026-11-05，F283）：疊在地圖上面（半透明），只在編輯畫面 */
  private underlayImg: { src: string; img: HTMLImageElement } | null = null;

  private drawUnderlay(c: CanvasRenderingContext2D): void {
    const u = useEditor.getState().underlay;
    if (!u?.visible || !u.src) return;
    if (this.underlayImg?.src !== u.src) {
      const img = new Image();
      img.onload = () => this.requestRender();
      img.src = u.src;
      this.underlayImg = { src: u.src, img };
    }
    const img = this.underlayImg.img;
    if (!img.complete || !img.naturalWidth) return;
    const h = u.w * u.aspect;
    c.save();
    c.globalAlpha = clamp(u.opacity, 0.1, 0.9);
    c.drawImage(img, u.x - u.w / 2, u.y - h / 2, u.w, h);
    c.restore();
  }

  private outline(c: CanvasRenderingContext2D, r: Rect, width: number, dash = false): void {
    const px = 1 / this.view.zoom;
    c.save();
    c.lineWidth = (width + 2) * px;
    c.strokeStyle = 'rgba(255,255,255,0.9)';
    c.strokeRect(r.x, r.y, r.w, r.h);
    c.lineWidth = width * px;
    c.strokeStyle = SEL;
    if (dash) c.setLineDash([4 * px, 3 * px]);
    c.strokeRect(r.x, r.y, r.w, r.h);
    c.restore();
  }

  private objOutline(
    c: CanvasRenderingContext2D,
    type: ObjType,
    obj: AnyObj,
    width: number,
    dash = false,
  ): void {
    if (type === 'wall') {
      const w = obj as Wall;
      const px = 1 / this.view.zoom;
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = Math.max(0.36, (width + 8) * px);
      c.beginPath();
      c.moveTo(w.x1, w.y1);
      c.lineTo(w.x2, w.y2);
      c.stroke();
      c.strokeStyle = SEL;
      c.globalAlpha = 0.55;
      c.lineWidth = Math.max(0.3, (width + 5) * px);
      c.stroke();
      c.restore();
      return;
    }
    if (type === 'line') {
      /* 自由線（F286）：沿著曲線描 */
      const px = 1 / this.view.zoom;
      const pts = lineSamples(obj as FreeLine);
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(pts[0].x, pts[0].y);
      for (const q of pts.slice(1)) c.lineTo(q.x, q.y);
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = Math.max(0.36, (width + 8) * px);
      c.stroke();
      c.strokeStyle = SEL;
      c.globalAlpha = 0.55;
      c.lineWidth = Math.max(0.3, (width + 5) * px);
      c.stroke();
      c.restore();
      return;
    }
    if (type === 'item' && !isRightAngle((obj as Item).rot || 0)) {
      /* 細角度的家具（F277）：照轉過的長方形描 */
      const it = obj as Item;
      const px = 1 / this.view.zoom;
      const loc = itemLocalSize(it);
      c.save();
      c.translate(it.x + it.w / 2, it.y + it.h / 2);
      c.rotate(((it.rot || 0) * Math.PI) / 180);
      c.lineWidth = (width + 2) * px;
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.strokeRect(-loc.w / 2, -loc.h / 2, loc.w, loc.h);
      c.lineWidth = width * px;
      c.strokeStyle = SEL;
      if (dash) c.setLineDash([4 * px, 3 * px]);
      c.strokeRect(-loc.w / 2, -loc.h / 2, loc.w, loc.h);
      c.restore();
      return;
    }
    if (type === 'room' && ((obj as Room).cut || (obj as Room).shape)) {
      /* L 形房間（2026-10-29）、曲線的房間（2026-11-05）：照外形描 */
      const px = 1 / this.view.zoom;
      c.save();
      c.lineJoin = 'miter';
      c.beginPath();
      traceRoom(c, obj as Room);
      c.lineWidth = (width + 2) * px;
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.stroke();
      c.lineWidth = width * px;
      c.strokeStyle = SEL;
      if (dash) c.setLineDash([4 * px, 3 * px]);
      c.stroke();
      c.restore();
      return;
    }
    this.outline(c, this.objBounds(type, obj), width, dash);
  }

  /** 畫面上固定大小的說明小標籤（尺寸讀數） */
  private screenLabel(c: CanvasRenderingContext2D, text: string, sx: number, sy: number): void {
    const { dpr } = this.view;
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.font = '700 12px system-ui, sans-serif';
    const w = c.measureText(text).width + 14;
    const x = clamp(sx - w / 2, 4, this.view.w - w - 4);
    const y = clamp(sy, 4, this.view.h - 26);
    c.fillStyle = 'rgba(28, 38, 54, 0.9)';
    c.beginPath();
    c.roundRect(x, y, w, 22, 11);
    c.fill();
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.fillText(text, x + 7, y + 11.5);
    c.restore();
  }

  private drawOverlays(c: CanvasRenderingContext2D): void {
    const px = 1 / this.view.zoom;
    const f = currentFloor();
    const p = useProject.getState().data;
    const theme = getTheme(p.theme);
    const ed = useEditor.getState();
    /* GM 筆記的標記（GM 檢視） */
    if (!ed.playerView)
      for (const room of f.rooms) {
        if (!room.note) continue;
        /* L 形房間：放在最大的那一塊的角上（2026-10-29） */
        const r = roomMainRect(room);
        const s = Math.min(0.55, r.w * 0.2, r.h * 0.2);
        const x = r.x + r.w - s - 0.22;
        const y = r.y + 0.22;
        c.save();
        c.fillStyle = theme.gm;
        c.globalAlpha = 0.9;
        c.beginPath();
        c.roundRect(x, y, s, s * 1.15, s * 0.12);
        c.fill();
        c.strokeStyle = theme.bg === 'transparent' ? '#fff' : theme.bg;
        c.lineWidth = s * 0.1;
        c.beginPath();
        for (const [k, e] of [
          [0.36, 0.78],
          [0.6, 0.78],
          [0.84, 0.6],
        ] as const) {
          c.moveTo(x + s * 0.22, y + s * k);
          c.lineTo(x + s * e, y + s * k);
        }
        c.stroke();
        c.restore();
      }
    /* 鎖定的房間：左上角一個鎖 */
    for (const room of f.rooms) {
      if (!room.locked || (ed.playerView && (room.gm || f.secret))) continue;
      const r = roomMainRect(room);
      const s = Math.min(0.55, r.w * 0.2, r.h * 0.2);
      const x = r.x + 0.22;
      const y = r.y + 0.22;
      c.save();
      c.strokeStyle = theme.label;
      c.fillStyle = theme.label;
      c.globalAlpha = 0.75;
      c.lineWidth = s * 0.14;
      c.beginPath();
      c.arc(x + s / 2, y + s * 0.45, s * 0.26, Math.PI, 0);
      c.stroke();
      c.beginPath();
      c.roundRect(x + s * 0.1, y + s * 0.5, s * 0.8, s * 0.62, s * 0.1);
      c.fill();
      c.restore();
    }
    const d = this.drag;
    if (this.hover && !d && ed.tool === 'select' && !ed.sel.some((s) => sameRef(s, this.hover))) {
      const obj = getObj(f, this.hover.type, this.hover.id);
      if (obj) {
        c.save();
        c.globalAlpha = 0.55;
        this.objOutline(c, this.hover.type, obj, 1.2);
        c.restore();
      }
    }
    if (ed.tool === 'eraser' && this.hover) {
      const obj = getObj(f, this.hover.type, this.hover.id);
      if (obj) {
        const b = this.objBounds(this.hover.type, obj);
        c.save();
        c.fillStyle = 'rgba(207, 61, 61, 0.14)';
        c.fillRect(b.x, b.y, b.w, b.h);
        c.strokeStyle = '#cf3d3d';
        c.lineWidth = 1.5 * px;
        c.strokeRect(b.x, b.y, b.w, b.h);
        c.restore();
      }
    }
    for (const s of ed.sel) {
      const obj = getObj(f, s.type, s.id);
      if (!obj) continue;
      if (s.type === 'room') {
        const r = obj as Room;
        c.save();
        c.fillStyle = 'rgba(47, 124, 246, 0.07)';
        c.beginPath();
        traceRoom(c, r);
        c.fill();
        c.restore();
      }
      this.objOutline(c, s.type, obj, 1.6);
    }
    const hs =
      d && d.mode !== 'resize' && d.mode !== 'label' && d.mode !== 'cut' ? [] : this.handles();
    if (hs.length) {
      const { dpr } = this.view;
      c.save();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const h of hs) {
        c.fillStyle = '#ffffff';
        c.strokeStyle = SEL;
        c.lineWidth = 1.5;
        c.beginPath();
        if (h.diamond) {
          c.moveTo(h.x, h.y - 6);
          c.lineTo(h.x + 6, h.y);
          c.lineTo(h.x, h.y + 6);
          c.lineTo(h.x - 6, h.y);
          c.closePath();
          c.fill();
          c.stroke();
        } else if (h.round) {
          c.arc(h.x, h.y, 5.5, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.beginPath();
          c.moveTo(h.x - 3, h.y);
          c.lineTo(h.x + 3, h.y);
          c.moveTo(h.x, h.y - 3);
          c.lineTo(h.x, h.y + 3);
          c.stroke();
        } else {
          c.rect(h.x - 3.5, h.y - 3.5, 7, 7);
          c.fill();
          c.stroke();
        }
      }
      c.restore();
    }
    if (d?.mode === 'room' && d.rect) {
      const r = d.rect;
      const armed = ed.armed;
      const cat = armed?.kind === 'room' ? ROOM_PRESETS[armed.preset].cat : 'living';
      /* L 形房間工具：預覽也是 L 形（2026-10-29） */
      const cut = ed.tool === 'lroom' ? defaultCut(r.w, r.h) : undefined;
      /* 曲線的房間的預設（2026-11-05）：預覽也是那個形狀 */
      const curve = armed?.kind === 'room' ? ROOM_PRESETS[armed.preset].shape : undefined;
      const shape = {
        ...r,
        cut,
        ...(!cut && curve && r.w >= CURVE_MIN && r.h >= CURVE_MIN ? { shape: curve } : {}),
      };
      c.save();
      c.fillStyle = roomFill(theme, { cat });
      c.globalAlpha = 0.85;
      c.beginPath();
      traceRoom(c, shape);
      c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = SEL;
      c.lineWidth = 2 * px;
      c.setLineDash([5 * px, 3 * px]);
      c.stroke();
      c.restore();
      const sp = this.toScreen(r.x + r.w / 2, r.y + r.h);
      this.screenLabel(
        c,
        `${metersText(r.w, r.h)} · ${pingText(roomCellArea(shape) * CELL_M * CELL_M)}`,
        sp.x,
        sp.y + 8,
      );
    }
    if (d?.mode === 'wall' && d.b) {
      const t = act.wallKindThickness(ed.armed);
      c.save();
      c.strokeStyle = theme.wall;
      c.globalAlpha = 0.7;
      c.lineCap = 'square';
      c.lineWidth = t;
      c.beginPath();
      c.moveTo(d.a.x, d.a.y);
      c.lineTo(d.b.x, d.b.y);
      c.stroke();
      c.restore();
      const sp = this.toScreen((d.a.x + d.b.x) / 2, (d.a.y + d.b.y) / 2);
      this.screenLabel(
        c,
        `${meterText(Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y))}m`,
        sp.x,
        sp.y + 10,
      );
    }
    if (d?.mode === 'line' && d.b) {
      c.save();
      c.strokeStyle = SEL;
      c.globalAlpha = 0.8;
      c.lineCap = 'round';
      c.lineWidth = 3 * px;
      c.setLineDash([6 * px, 4 * px]);
      c.beginPath();
      c.moveTo(d.a.x, d.a.y);
      c.lineTo(d.b.x, d.b.y);
      c.stroke();
      c.restore();
      const sp = this.toScreen((d.a.x + d.b.x) / 2, (d.a.y + d.b.y) / 2);
      this.screenLabel(
        c,
        `${meterText(Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y))}m`,
        sp.x,
        sp.y + 10,
      );
    }
    if (d?.mode === 'resize' && d.type === 'line') {
      const l = getObj(f, 'line', d.id) as FreeLine | null;
      if (l) {
        const m = lineMid(l);
        const sp = this.toScreen(m.x, m.y);
        this.screenLabel(c, `${meterText(lineLength(l))}m`, sp.x, sp.y + 14);
      }
    }
    if (d?.mode === 'marquee' && d.rect) {
      c.save();
      c.fillStyle = 'rgba(47, 124, 246, 0.08)';
      c.fillRect(d.rect.x, d.rect.y, d.rect.w, d.rect.h);
      c.strokeStyle = SEL;
      c.lineWidth = px;
      c.setLineDash([4 * px, 3 * px]);
      c.strokeRect(d.rect.x, d.rect.y, d.rect.w, d.rect.h);
      c.restore();
    }
    if (d?.mode === 'openlen' && d.moved) {
      const o = getObj(f, 'opening', d.id) as Opening | null;
      if (o) {
        const sp = this.toScreen(
          o.o === 'h' ? o.x + o.len / 2 : o.x,
          o.o === 'h' ? o.y : o.y + o.len / 2,
        );
        this.screenLabel(c, `${meterText(o.len)}m`, sp.x, sp.y + 14);
      }
    }
    if (d?.mode === 'cut') {
      const r = getObj(f, 'room', d.id) as Room | null;
      if (r?.cut) {
        const sp = this.toScreen(r.x + r.w / 2, r.y + r.h);
        this.screenLabel(
          c,
          `${S.props.cutCorner} ${metersText(r.cut.w, r.cut.h)}`,
          sp.x,
          sp.y + 12,
        );
      }
    }
    if (d?.mode === 'resize') {
      const obj = getObj(f, d.type, d.id);
      if (obj && (d.type === 'room' || d.type === 'item')) {
        const r = obj as Room;
        const sp = this.toScreen(r.x + r.w / 2, r.y + r.h);
        this.screenLabel(c, metersText(r.w, r.h), sp.x, sp.y + 12);
      } else if (obj && d.type === 'opening') {
        const o = obj as Opening;
        const sp = this.toScreen(
          o.o === 'h' ? o.x + o.len / 2 : o.x,
          o.o === 'h' ? o.y : o.y + o.len / 2,
        );
        this.screenLabel(c, `${meterText(o.len)}m`, sp.x, sp.y + 14);
      }
    }
    const go = this.ghostOpening;
    if (go && !d) {
      c.save();
      /* 吸到曲線上（F291）：預覽也畫在外形上 */
      if (go.pose) {
        const mx = go.o === 'h' ? go.x + go.len / 2 : go.x;
        const my = go.o === 'h' ? go.y : go.y + go.len / 2;
        c.translate(go.pose.x, go.pose.y);
        c.rotate(go.pose.rot);
        c.translate(-mx, -my);
      }
      c.globalAlpha = go.clash ? 0.35 : 0.85;
      c.fillStyle = theme.bg === 'transparent' ? '#ffffff' : theme.bg;
      if (go.o === 'h') c.fillRect(go.x, go.y - go.t / 2 - px, go.len, go.t + px * 2);
      else c.fillRect(go.x - go.t / 2 - px, go.y, go.t + px * 2, go.len);
      const hinge = ed.armed?.kind === 'opening' ? ed.armed.hinge : 0;
      drawOpening(c, { ...go, id: 'ghost', hinge }, go.t, theme, lineWidthFor(this.view.zoom), {
        playerView: false,
        editor: true,
      });
      c.globalAlpha = 1;
      const r = openingRect(go, 0.34);
      c.strokeStyle = go.clash ? '#cf3d3d' : SEL;
      c.lineWidth = 1.5 * px;
      c.setLineDash([4 * px, 3 * px]);
      c.strokeRect(r.x, r.y, r.w, r.h);
      c.restore();
    }
    const gi = this.ghostItem;
    if (gi && !d) {
      c.save();
      c.globalAlpha = 0.72;
      drawItem(c, { ...gi, id: 'ghost' }, theme, lineWidthFor(this.view.zoom), { editor: true });
      c.restore();
      this.outline(c, gi, 1.2, true);
    }
  }

  /** 迷你工具列跟著選取的東西（上方；太靠上時放在下方；看不到時藏起來） */
  private positionMiniBar(): void {
    const el = this.miniBar;
    if (!el) return;
    const ed = useEditor.getState();
    const show =
      this.mode === 'plan' && ed.tool === 'select' && ed.sel.length > 0 && !this.drag?.moved;
    const box = show ? this.selectionBounds() : null;
    if (!box) {
      el.hidden = true;
      return;
    }
    const a = this.toScreen(box.x + box.w / 2, box.y);
    const bottom = this.toScreen(box.x, box.y + box.h).y;
    let top = a.y - 12;
    let below = false;
    if (top < 52) {
      top = bottom + 50;
      below = true;
    }
    const half = Math.min(110, (el.offsetWidth || 200) / 2 + 4);
    const x = clamp(a.x, half, Math.max(half, this.view.w - half));
    const y = clamp(top, 46, this.view.h - 8);
    if (below && y > this.view.h - 60) {
      el.hidden = true;
      return;
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.hidden = false;
  }

  /* ---------- 游標 ---------- */

  private updateCursor(handle?: Handle | null): void {
    if (!this.canvas) return;
    const ed = useEditor.getState();
    const d = this.drag;
    let cursor = 'default';
    if (useStage.getState().on && this.stage) {
      cursor = this.pointer
        ? this.stage.cursor(this.pointer.sx, this.pointer.sy, this.spaceDown || d?.mode === 'pan')
        : 'default';
      if (d?.mode === 'pan') cursor = 'grabbing';
      if (this.canvas.style.cursor !== cursor) this.canvas.style.cursor = cursor;
      return;
    }
    if (this.mode !== 'plan') {
      cursor =
        d?.mode === 'pan' || (d?.mode === 'orbit' && d.moved)
          ? 'grabbing'
          : this.spaceDown
            ? 'grab'
            : this.stackHover
              ? 'pointer'
              : 'grab';
      if (this.canvas.style.cursor !== cursor) this.canvas.style.cursor = cursor;
      return;
    }
    if (d?.mode === 'pan') cursor = 'grabbing';
    else if (this.spaceDown || ed.tool === 'hand') cursor = 'grab';
    else if (d?.mode === 'move') cursor = 'move';
    else if (d?.mode === 'resize') cursor = d.cursor;
    else if (handle) cursor = handle.cursor;
    else if (ed.tool === 'select') cursor = this.hover ? 'move' : 'default';
    else if (ed.tool === 'text') cursor = 'text';
    else if (ed.tool === 'eraser') cursor = this.hover ? 'pointer' : 'default';
    else if (ed.tool === 'place' || ed.tool === 'door' || ed.tool === 'window') cursor = 'copy';
    else cursor = 'crosshair';
    if (this.canvas.style.cursor !== cursor) this.canvas.style.cursor = cursor;
  }

  /** 立體圖、總覽：游標下面是點得到的東西（樓層牌、樓板、卡片、「＋」） */
  private stackHover = false;

  setSpace(down: boolean): void {
    if (this.spaceDown === down) return;
    this.spaceDown = down;
    this.updateCursor();
  }

  get dragging(): boolean {
    return !!this.drag;
  }

  /* ---------- 指標 ---------- */

  private beginEdit(): Project {
    act.flushNudge();
    useProject.beginGesture();
    return useProject.getState().data;
  }

  private endEdit(): void {
    useProject.endGesture();
  }

  private onPointerDown(e: PointerEvent): void {
    const canvas = this.canvas;
    if (!canvas) return;
    canvas.focus({ preventScroll: true });
    const { sx, sy } = this.eventPos(e);
    this.pointers.set(e.pointerId, { sx, sy });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* 有些瀏覽器不支援 */
    }
    if (this.pointers.size === 2) {
      this.cancelDrag();
      const [p1, p2] = [...this.pointers.values()];
      this.drag = {
        mode: 'pinch',
        dist: Math.hypot(p1.sx - p2.sx, p1.sy - p2.sy) || 1,
        zoom: this.view.zoom,
        mid: { sx: (p1.sx + p2.sx) / 2, sy: (p1.sy + p2.sy) / 2 },
        ox: this.view.ox,
        oy: this.view.oy,
        moved: true,
      };
      return;
    }
    if (this.pointers.size > 2) return;
    const w = this.toWorld(sx, sy);
    const ed = useEditor.getState();
    const stageCanvas = useStage.getState().on ? this.stage : null;
    const stageMode = !!stageCanvas;
    if (
      e.button === 1 ||
      e.button === 2 ||
      this.spaceDown ||
      (stageMode ? useStage.getState().tool === 'hand' : ed.tool === 'hand')
    ) {
      e.preventDefault();
      this.drag = {
        mode: 'pan',
        sx,
        sy,
        ox: this.view.ox,
        oy: this.view.oy,
        button: e.button,
        moved: false,
      };
      this.updateCursor();
      return;
    }
    if (e.button !== 0) return;
    /* 演出（2026-11-09）：點房間、畫箭頭、拖曳控制點、旋轉視角 */
    if (stageCanvas) {
      stageCanvas.down(e, sx, sy);
      this.updateCursor();
      return;
    }
    /* 立體樓層圖、樓層總覽（2026-11-09，F304）：拖曳旋轉視角，沒拖＝點一下 */
    if (this.mode !== 'plan') {
      const cam = stackCamera(useProject.getState().data);
      this.drag = { mode: 'orbit', sx, sy, angle: cam.angle, pitch: cam.pitch, moved: false };
      this.updateCursor();
      return;
    }
    /* PL 檢視的祕密樓層是唯讀的（2026-11-09 驗證後修訂）：選取工具什麼都選不到，其他工具提醒 */
    if (veiledLocked()) {
      if (ed.sel.length) setEditor({ sel: [] });
      if (
        ed.tool !== 'select' ||
        this.shownFloor().rooms.some((r) => roomHasPointClosed(r, w.x, w.y))
      )
        act.blockVeiled();
      return;
    }
    switch (ed.tool) {
      case 'select': {
        const hd = this.handleAt(sx, sy);
        if (hd) {
          const { type, id } = ed.sel[0];
          const obj = getObj(currentFloor(), type, id);
          if (!obj) return;
          const before = this.beginEdit();
          if (hd.id === 'label') {
            const r = obj as Room;
            this.drag = {
              mode: 'label',
              id,
              start: w,
              lx: r.lx || 0,
              ly: r.ly || 0,
              moved: false,
              before,
            };
          } else if (hd.id === 'cut') {
            this.drag = {
              mode: 'cut',
              id,
              orig: structuredClone(obj as Room),
              moved: false,
              before,
            };
          } else
            this.drag = {
              mode: 'resize',
              type,
              id,
              handle: hd.id,
              orig: structuredClone(obj),
              cursor: hd.cursor,
              moved: false,
              before,
              misfit: 0,
            };
          this.updateCursor();
          return;
        }
        const top = this.hitTest(w.x, w.y);
        /* 重疊的家具（2026-11-12，F338）：選著的家具在這一點的下面時，按下去的是它（拖曳移動它；沒拖＝換選下一件） */
        const picked = ed.sel.length === 1 && ed.sel[0].type === 'item' ? ed.sel[0] : null;
        const hit =
          top?.type === 'item' &&
          picked &&
          !e.shiftKey &&
          !e.altKey &&
          this.itemsAt(w.x, w.y).includes(picked.id)
            ? picked
            : top;
        if (hit) {
          if (e.shiftKey) {
            const has = ed.sel.some((s) => sameRef(s, hit));
            setEditor({ sel: has ? ed.sel.filter((s) => !sameRef(s, hit)) : [...ed.sel, hit] });
            return;
          }
          const cycle =
            hit.type === 'item' && ed.sel.length === 1 && sameRef(ed.sel[0], hit) && !e.altKey;
          if (!ed.sel.some((s) => sameRef(s, hit))) setEditor({ sel: [hit] });
          const f = currentFloor();
          if (hit.type === 'room' && (getObj(f, 'room', hit.id) as Room).locked) {
            /* 鎖定的房間：只選取；拖曳變成範圍選取 */
            this.drag = {
              mode: 'marquee',
              start: w,
              add: false,
              base: useEditor.getState().sel,
              rect: null,
              moved: false,
            };
            return;
          }
          const sel = useEditor.getState().sel;
          const entries = movable(f, sel, e.altKey).map((s) => ({
            ...s,
            orig: structuredClone(getObj(f, s.type, s.id) as AnyObj),
          }));
          this.drag = {
            mode: 'move',
            start: w,
            sx,
            sy,
            entries,
            step: entries.some((x) => x.type === 'room') ? 1 : 0.25,
            moved: false,
            before: useProject.getState().data,
            ...(cycle ? { cycle: true } : {}),
          };
          this.updateCursor();
          return;
        }
        if (!e.shiftKey && ed.sel.length) setEditor({ sel: [] });
        this.drag = {
          mode: 'marquee',
          start: w,
          add: e.shiftKey,
          base: useEditor.getState().sel,
          rect: null,
          moved: false,
        };
        return;
      }
      case 'room':
      case 'lroom':
        this.drag = {
          mode: 'room',
          a: { x: Math.round(w.x), y: Math.round(w.y) },
          sx,
          sy,
          rect: null,
          moved: false,
        };
        return;
      case 'wall':
        this.drag = { mode: 'wall', a: this.wallPoint(w), b: null, moved: false };
        return;
      case 'line':
        this.drag = { mode: 'line', a: this.linePoint(w, e.altKey), b: null, moved: false };
        return;
      case 'door':
      case 'window': {
        const armed = ed.armed;
        if (armed?.kind !== 'opening') return;
        const hit = this.hitTest(w.x, w.y, { skipRooms: true });
        const g = snapOpening(this.openingLines(), currentFloor().openings, w.x, w.y, armed.type);
        if (hit?.type === 'opening' && (!g || g.clash)) {
          act.setTool('select');
          setEditor({ sel: [hit] });
          return;
        }
        if (!g || g.clash) return;
        const o: Opening = {
          id: uid('o'),
          kind: g.kind,
          o: g.o,
          x: g.x,
          y: g.y,
          len: g.len,
          side: g.side,
          hinge: armed.hinge,
        };
        /* 放下去之後，不放開、沿著牆拖曳就可以決定長度（放開時才算一步復原；沒拖就是照預設寬度放） */
        const before = this.beginEdit();
        act.addObject('opening', o);
        setEditor({ sel: [{ type: 'opening', id: o.id }] });
        this.drag = {
          mode: 'openlen',
          id: o.id,
          run: g.run,
          anchor: g.along,
          sx,
          sy,
          moved: false,
          before,
        };
        this.ghostOpening = null;
        this.updateCursor();
        this.requestRender();
        return;
      }
      case 'place': {
        const armed = ed.armed;
        if (armed?.kind !== 'item') return;
        const g = itemGhost(this.wallLines(), w.x, w.y, armed, e.altKey);
        const item: Item = {
          id: uid('i'),
          t: g.t,
          x: round2(g.x),
          y: round2(g.y),
          w: g.w,
          h: g.h,
          rot: g.rot,
        };
        act.addObject('item', item);
        if (e.shiftKey) {
          setEditor({ sel: [{ type: 'item', id: item.id }] });
          this.pointerHover(sx, sy, e);
        } else {
          act.setTool('select');
          setEditor({ sel: [{ type: 'item', id: item.id }] });
        }
        return;
      }
      case 'text': {
        const t: TextLabel = {
          id: uid('t'),
          x: snap(w.x, 0.25),
          y: snap(w.y, 0.25),
          text: S.newText,
          size: 0.7,
        };
        act.addObject('text', t);
        act.setTool('select');
        setEditor({ sel: [{ type: 'text', id: t.id }] });
        act.focusField('text');
        return;
      }
      case 'eraser':
        this.drag = { mode: 'erase', moved: false, before: this.beginEdit() };
        this.eraseAt(w, true);
        return;
    }
  }

  /** 自由線的點：對齊 0.25 格（Alt 不對齊，0.01 格） */
  private linePoint(w: P, free: boolean): P {
    return free ? { x: round2(w.x), y: round2(w.y) } : { x: snap(w.x, 0.25), y: snap(w.y, 0.25) };
  }

  private wallPoint(w: P): P {
    return snapWallPoint(currentFloor(), w.x, w.y, Math.max(0.35, 8 / this.view.zoom));
  }

  private eraseAt(w: P, allowRooms: boolean): void {
    const hit = this.hitTest(w.x, w.y, { skipRooms: !allowRooms });
    if (!hit) return;
    if (hit.type === 'room' && (getObj(currentFloor(), 'room', hit.id) as Room).locked) {
      act.notify(S.msg.lockedSkip, 'warning');
      return;
    }
    act.removeObjects([hit]);
    this.hover = null;
  }

  private onPointerMove(e: PointerEvent): void {
    const { sx, sy } = this.eventPos(e);
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { sx, sy });
    this.pointer = { sx, sy };
    const d = this.drag;
    if (d?.mode === 'pinch') {
      if (this.pointers.size < 2) return;
      const [p1, p2] = [...this.pointers.values()];
      const dist = Math.hypot(p1.sx - p2.sx, p1.sy - p2.sy) || 1;
      const mid = { sx: (p1.sx + p2.sx) / 2, sy: (p1.sy + p2.sy) / 2 };
      const zoom = clamp(d.zoom * (dist / d.dist), ZOOM_MIN, ZOOM_MAX);
      const wx = (d.mid.sx - d.ox) / d.zoom;
      const wy = (d.mid.sy - d.oy) / d.zoom;
      this.view.zoom = zoom;
      this.view.ox = mid.sx - wx * zoom;
      this.view.oy = mid.sy - wy * zoom;
      this.syncZoom();
      this.requestRender();
      return;
    }
    if (this.stage?.drag) {
      this.stage.move(e, sx, sy);
      this.updateCursor();
      return;
    }
    if (!d) {
      this.pointerHover(sx, sy, e);
      return;
    }
    const w = this.toWorld(sx, sy);
    switch (d.mode) {
      case 'orbit': {
        if (!d.moved && Math.hypot(sx - d.sx, sy - d.sy) < 4) return;
        if (!d.moved) {
          d.moved = true;
          this.updateCursor();
        }
        act.setStackCamera({
          angle: wrapAngle(d.angle + (sx - d.sx) * ORBIT_DEG_PER_PX),
          pitch: clamp(
            d.pitch + (sy - d.sy) * ORBIT_PITCH_PER_PX,
            STACK_PITCH_DRAG_MIN,
            STACK_PITCH_DRAG_MAX,
          ),
        });
        return;
      }
      case 'pan':
        if (Math.hypot(sx - d.sx, sy - d.sy) > 3) d.moved = true;
        this.view.ox = d.ox + (sx - d.sx);
        this.view.oy = d.oy + (sy - d.sy);
        break;
      case 'move':
        if (!d.moved && Math.hypot(sx - d.sx, sy - d.sy) < 4) return;
        if (!d.moved) {
          d.moved = true;
          d.before = this.beginEdit();
        }
        this.dragMove(d, w, e.altKey);
        break;
      case 'resize':
        d.moved = true;
        this.dragResize(d, w, e);
        break;
      case 'cut':
        d.moved = true;
        this.dragCut(d, w);
        break;
      case 'label':
        d.moved = true;
        useProject.getState().update((p) => {
          const r = getObj(p.floors[p.active], 'room', d.id) as Room | null;
          if (!r) return;
          const lx = round2(snap(d.lx + w.x - d.start.x, 0.25));
          const ly = round2(snap(d.ly + w.y - d.start.y, 0.25));
          if (lx) r.lx = lx;
          else delete r.lx;
          if (ly) r.ly = ly;
          else delete r.ly;
        });
        break;
      case 'marquee': {
        d.moved = true;
        const x1 = Math.min(d.start.x, w.x);
        const y1 = Math.min(d.start.y, w.y);
        d.rect = { x: x1, y: y1, w: Math.abs(w.x - d.start.x), h: Math.abs(w.y - d.start.y) };
        const f = this.shownFloor();
        const found: SelRef[] = [];
        for (const type of OBJ_TYPES)
          for (const o of objList(f as Floor, type)) {
            if (rectContains(d.rect, this.objBounds(type, o))) found.push({ type, id: o.id });
          }
        const merged = d.add
          ? d.base.concat(found.filter((s) => !d.base.some((b) => sameRef(b, s))))
          : found;
        setEditor({ sel: merged });
        break;
      }
      case 'room': {
        if (!d.moved && Math.hypot(sx - d.sx, sy - d.sy) < 4) return;
        d.moved = true;
        const b = { x: Math.round(w.x), y: Math.round(w.y) };
        d.rect = {
          x: Math.min(d.a.x, b.x),
          y: Math.min(d.a.y, b.y),
          w: Math.max(1, Math.abs(b.x - d.a.x)),
          h: Math.max(1, Math.abs(b.y - d.a.y)),
        };
        break;
      }
      case 'wall': {
        d.moved = true;
        const b = this.wallPoint(w);
        d.b = e.shiftKey ? b : axisLock(d.a, b);
        break;
      }
      case 'line':
        d.moved = true;
        d.b = this.linePoint(w, e.altKey);
        break;
      case 'openlen':
        if (!d.moved && Math.hypot(sx - d.sx, sy - d.sy) < OPENLEN_DRAG_PX) return;
        d.moved = true;
        this.dragOpeningLength(d, w);
        break;
      case 'erase':
        d.moved = true;
        this.eraseAt(w, false);
        break;
    }
    this.requestRender();
  }

  /** 沿牆拖曳放門窗：範圍＝按下的位置到現在的位置（對齊 0.25 格、不超出牆段、不壓到別的門窗，至少 0.5 格） */
  private dragOpeningLength(d: Extract<Drag, { mode: 'openlen' }>, w: P): void {
    useProject.getState().update((p) => {
      const f = p.floors[p.active];
      const o = getObj(f, 'opening', d.id) as Opening | null;
      if (!o) return;
      const line = o.o === 'h' ? o.y : o.x;
      const span = dragOpeningSpan(
        d.run,
        d.anchor,
        o.o === 'h' ? w.x : w.y,
        spansOnLine(f.openings, o.o, line, o.id),
      );
      if (!span) return;
      if (o.o === 'h') o.x = span.a;
      else o.y = span.a;
      o.len = round2(span.b - span.a);
    });
  }

  private dragMove(d: Extract<Drag, { mode: 'move' }>, w: P, alt: boolean): void {
    const dx = snap(w.x - d.start.x, d.step);
    const dy = snap(w.y - d.start.y, d.step);
    const lines = this.wallLines();
    useProject.getState().update((p) => {
      const f = p.floors[p.active];
      if (d.entries.length === 1 && d.entries[0].type === 'opening') {
        /* 只拖一個門窗：重新吸到附近的牆上 */
        const e = d.entries[0];
        const orig = e.orig as Opening;
        const o = getObj(f, 'opening', e.id) as Opening | null;
        if (!o) return;
        /* 曲線上的門窗（F291）：從外形上的那一點拖 */
        const posed = this.poses().get(orig.id);
        const mid = posed
          ? { x: posed.x, y: posed.y }
          : orig.o === 'h'
            ? { x: orig.x + orig.len / 2, y: orig.y }
            : { x: orig.x, y: orig.y + orig.len / 2 };
        const g = snapOpening(
          this.openingLines(),
          f.openings,
          mid.x + (w.x - d.start.x),
          mid.y + (w.y - d.start.y),
          o.kind,
          orig.len,
          o.id,
        );
        if (g && !g.clash) {
          o.o = g.o;
          o.x = g.x;
          o.y = g.y;
          o.len = g.len;
        }
        return;
      }
      if (d.entries.length === 1 && d.entries[0].type === 'item' && !alt) {
        /* 只拖一件家具：貼牆（貼牆素材吸到同方向的牆線上，F233） */
        const e = d.entries[0];
        const orig = e.orig as Item;
        const it = getObj(f, 'item', e.id) as Item | null;
        if (!it) return;
        const moved = { x: orig.x + dx, y: orig.y + dy, w: it.w, h: it.h };
        const r = (ASSET[it.t]?.wall && snapToWall(lines, moved, false)) || magnet(lines, moved);
        it.x = round2(r.x);
        it.y = round2(r.y);
        return;
      }
      for (const e of d.entries) {
        const o = getObj(f, e.type, e.id);
        if (!o) continue;
        if (e.type === 'wall') {
          const ow = e.orig as Wall;
          const ww = o as Wall;
          ww.x1 = round2(ow.x1 + dx);
          ww.x2 = round2(ow.x2 + dx);
          ww.y1 = round2(ow.y1 + dy);
          ww.y2 = round2(ow.y2 + dy);
        } else if (e.type === 'line') {
          const ol = e.orig as FreeLine;
          const ll = o as FreeLine;
          ll.x1 = round2(ol.x1 + dx);
          ll.x2 = round2(ol.x2 + dx);
          ll.cx = round2(ol.cx + dx);
          ll.cy = round2(ol.cy + dy);
          ll.y1 = round2(ol.y1 + dy);
          ll.y2 = round2(ol.y2 + dy);
        } else {
          const oo = e.orig as Room;
          const pp = o as Room;
          pp.x = round2(oo.x + dx);
          pp.y = round2(oo.y + dy);
        }
      }
    });
  }

  /** L 形房間的缺角：拖轉角裡面的那一點改寬與深（整格，1～外框減 1；2026-10-29，F258） */
  private dragCut(d: Extract<Drag, { mode: 'cut' }>, w: P): void {
    const o = d.orig;
    if (!o.cut) return;
    const west = o.cut.c === 'nw' || o.cut.c === 'sw';
    const north = o.cut.c === 'nw' || o.cut.c === 'ne';
    const cw = west ? Math.round(w.x) - o.x : o.x + o.w - Math.round(w.x);
    const ch = north ? Math.round(w.y) - o.y : o.y + o.h - Math.round(w.y);
    useProject.getState().update((p) => {
      const r = getObj(p.floors[p.active], 'room', d.id) as Room | null;
      if (!r?.cut) return;
      r.cut = {
        c: o.cut?.c ?? 'ne',
        w: clamp(cw, 1, Math.max(1, r.w - 1)),
        h: clamp(ch, 1, Math.max(1, r.h - 1)),
      };
    });
  }

  private dragResize(d: Extract<Drag, { mode: 'resize' }>, w: P, e: PointerEvent): void {
    const wallPt = d.type === 'wall' ? this.wallPoint(w) : null;
    useProject.getState().update((p) => {
      const f = p.floors[p.active];
      const o = getObj(f, d.type, d.id);
      if (!o) return;
      const hd = d.handle;
      if (d.type === 'room' || d.type === 'item') {
        const orig = d.orig as Room;
        const r = o as Room;
        const step = d.type === 'room' ? 1 : e.altKey ? 0.05 : 0.25;
        /* L 形房間的外框至少 2 × 2（2026-10-29） */
        const min = d.type === 'room' ? (orig.cut || orig.shape ? L_MIN : 1) : 0.25;
        const s = (v: number) => snap(v, step);
        let x1 = orig.x;
        let y1 = orig.y;
        let x2 = orig.x + orig.w;
        let y2 = orig.y + orig.h;
        if (hd.includes('w')) x1 = Math.min(s(w.x), x2 - min);
        if (hd.includes('e')) x2 = Math.max(s(w.x), x1 + min);
        if (hd.includes('n')) y1 = Math.min(s(w.y), y2 - min);
        if (hd.includes('s')) y2 = Math.max(s(w.y), y1 + min);
        if (d.type === 'room') {
          /* 缺角跟著它的角、夾到合法的大小；家具跟著房間（F254；地圖設定關掉或按住 Alt 時不跟） */
          const before = d.before.floors[d.before.active];
          const cut = fitCut(orig.cut, round2(x2 - x1), round2(y2 - y1));
          const geo = {
            x: x1,
            y: y1,
            w: x2 - x1,
            h: y2 - y1,
            ...(cut ? { cut } : {}),
            /* 曲線的房間（2026-11-05）：形狀跟著外框 */
            ...(orig.shape ? { shape: orig.shape, radius: orig.radius } : {}),
          };
          /* 每次從拖曳前的位置算（家具回到原位再移） */
          d.misfit = resizeWithFollow(f, before, orig, geo, !p.fixedFurniture && !e.altKey);
          if (cut) r.cut = cut;
          else delete r.cut;
        }
        r.x = round2(x1);
        r.y = round2(y1);
        r.w = round2(x2 - x1);
        r.h = round2(y2 - y1);
      } else if (d.type === 'opening') {
        const orig = d.orig as Opening;
        const op = o as Opening;
        const along = snap(op.o === 'h' ? w.x : w.y, 0.25);
        const a = op.o === 'h' ? orig.x : orig.y;
        const b = a + orig.len;
        const na = hd === 'a' ? Math.min(along, b - 0.5) : a;
        const nb = hd === 'a' ? b : Math.max(along, a + 0.5);
        if (op.o === 'h') op.x = na;
        else op.y = na;
        op.len = round2(nb - na);
      } else if (d.type === 'line') {
        /* 自由線（F286）：兩端（a、b）跟著游標、彎曲的程度不變；中間（m）改彎曲 */
        const ol = d.orig as FreeLine;
        const ll = o as FreeLine;
        const pt = this.linePoint(w, e.altKey);
        if (hd === 'm') {
          const c0 = bendTo(ol, pt);
          ll.cx = round2(c0.x);
          ll.cy = round2(c0.y);
        } else {
          const mx = ol.cx - (ol.x1 + ol.x2) / 2;
          const my = ol.cy - (ol.y1 + ol.y2) / 2;
          if (hd === 'a') {
            ll.x1 = pt.x;
            ll.y1 = pt.y;
          } else {
            ll.x2 = pt.x;
            ll.y2 = pt.y;
          }
          ll.cx = round2((ll.x1 + ll.x2) / 2 + mx);
          ll.cy = round2((ll.y1 + ll.y2) / 2 + my);
        }
      } else if (d.type === 'wall' && wallPt) {
        const wl = o as Wall;
        const other = hd === 'a' ? { x: wl.x2, y: wl.y2 } : { x: wl.x1, y: wl.y1 };
        const pt = e.shiftKey ? wallPt : axisLock(other, wallPt);
        if (hd === 'a') {
          wl.x1 = pt.x;
          wl.y1 = pt.y;
        } else {
          wl.x2 = pt.x;
          wl.y2 = pt.y;
        }
      }
    });
  }

  private onPointerUp(e: PointerEvent): void {
    const { sx, sy } = this.eventPos(e);
    this.pointers.delete(e.pointerId);
    try {
      this.canvas?.releasePointerCapture(e.pointerId);
    } catch {
      /* 已經放開 */
    }
    if (this.stage?.drag) {
      this.stage.up(e, sx, sy);
      this.updateCursor();
      return;
    }
    const d = this.drag;
    if (!d) return;
    if (d.mode === 'pinch') {
      if (!this.pointers.size) this.drag = null;
      return;
    }
    const w = this.toWorld(sx, sy);
    this.drag = null;
    const ed = useEditor.getState();
    switch (d.mode) {
      case 'orbit':
        if (!d.moved) this.clickStack(sx, sy);
        break;
      case 'pan':
        /* 右鍵點一下（沒拖）＝放下目前的工具 */
        if (d.button === 2 && !d.moved && ed.tool !== 'select') act.setTool('select');
        break;
      case 'room': {
        let rect = d.rect;
        const preset = ed.armed?.kind === 'room' ? ed.armed.preset : null;
        if (!rect && preset) {
          const p = ROOM_PRESETS[preset];
          rect = { x: Math.round(w.x - p.w / 2), y: Math.round(w.y - p.h / 2), w: p.w, h: p.h };
        }
        if (rect) {
          const room = act.newRoom(rect, preset, ed.tool === 'lroom');
          act.addObject('room', room);
          setEditor({ sel: [{ type: 'room', id: room.id }] });
        } else {
          const hit = this.hitTest(w.x, w.y);
          setEditor({ sel: hit ? [hit] : [] });
        }
        break;
      }
      case 'wall':
        if (d.b && Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) >= 0.5) {
          const kind = ed.armed?.kind === 'wall' ? ed.armed.type : 'int';
          const wall: Wall = { id: uid('w'), x1: d.a.x, y1: d.a.y, x2: d.b.x, y2: d.b.y, kind };
          act.addObject('wall', wall);
          setEditor({ sel: [{ type: 'wall', id: wall.id }] });
        }
        break;
      case 'line':
        if (d.b && Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) >= LINE_MIN_LEN) {
          const kind = ed.armed?.kind === 'line' ? ed.armed.type : 'rail';
          const line: FreeLine = {
            id: uid('l'),
            kind,
            x1: d.a.x,
            y1: d.a.y,
            cx: round2((d.a.x + d.b.x) / 2),
            cy: round2((d.a.y + d.b.y) / 2),
            x2: d.b.x,
            y2: d.b.y,
          };
          act.addObject('line', line);
          setEditor({ sel: [{ type: 'line', id: line.id }] });
        }
        break;
      case 'marquee':
        break;
      case 'openlen':
        this.endEdit();
        /* 工具還拿著：預覽跟著游標，可以接著放下一個 */
        this.pointerHover(sx, sy, e);
        break;
      case 'move':
        if (!d.moved) {
          /* 選了好幾個時點一下（沒拖）：只留點到的那一個 */
          if (ed.sel.length > 1 && !e.shiftKey) {
            const hit = this.hitTest(w.x, w.y);
            if (hit) setEditor({ sel: [hit] });
          } else if (d.cycle && ed.sel.length === 1 && !e.shiftKey) {
            /* 重疊的家具（2026-11-12，參考 KIIN；F338）：在選著的家具上再點一下＝換選下面那一件（一圈之後回到最上面） */
            const stack = this.itemsAt(w.x, w.y);
            const at = stack.indexOf(ed.sel[0].id);
            if (at >= 0 && stack.length > 1)
              setEditor({ sel: [{ type: 'item', id: stack[(at + 1) % stack.length] }] });
          }
        } else {
          /* 圓形配置（F279）：單獨移動的那幾件離開一圈（同一個手勢） */
          const moved = new Set(d.entries.filter((x) => x.type === 'item').map((x) => x.id));
          if (moved.size && partialRingIds(currentFloor(), moved).length)
            useProject.getState().update((p) => act.detachMovedRings(p.floors[p.active], moved));
          this.endEdit();
        }
        break;
      case 'resize':
        this.endEdit();
        if (d.moved && d.misfit) act.notify(S.msg.followMisfit(d.misfit), 'warning');
        break;
      default:
        this.endEdit();
    }
    this.updateCursor();
    this.requestRender();
  }

  private onPointerCancel(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    if (this.drag && this.drag.mode !== 'pinch') this.cancelDrag();
    else if (!this.pointers.size) this.drag = null;
  }

  /** 拖曳到一半取消（Esc、第二根手指）：資料回到拖曳前 */
  cancelDrag(): boolean {
    if (this.stage?.cancel()) return true;
    const d = this.drag;
    if (!d) return false;
    this.drag = null;
    if ('before' in d && (d.mode !== 'move' || d.moved)) {
      useProject.getState().replace(d.before);
      this.endEdit();
    }
    this.updateCursor();
    this.requestRender();
    return true;
  }

  private onPointerLeave(): void {
    this.pointer = null;
    if (this.drag) return;
    this.hover = null;
    this.ghostItem = null;
    this.ghostOpening = null;
    this.requestRender();
  }

  /** 沒有按著時的指標：滑過的東西、門窗與家具的預覽、提示 */
  pointerHover(sx: number, sy: number, e: { altKey?: boolean } | null): void {
    if (useStage.getState().on) {
      this.updateCursor();
      return;
    }
    if (this.mode !== 'plan') {
      const hit = this.stackHit(sx, sy) !== null;
      if (hit !== this.stackHover) {
        this.stackHover = hit;
        this.updateCursor();
      }
      return;
    }
    const w = this.toWorld(sx, sy);
    const ed = useEditor.getState();
    let handle: Handle | null = null;
    if (ed.tool === 'select' || ed.tool === 'eraser') {
      handle = ed.tool === 'select' ? this.handleAt(sx, sy) : null;
      const hit = handle ? null : this.hitTest(w.x, w.y);
      if (!sameRef(hit, this.hover)) {
        this.hover = hit;
        this.requestRender();
      }
    } else if (ed.tool === 'door' || ed.tool === 'window') {
      this.ghostOpening =
        ed.armed?.kind === 'opening'
          ? snapOpening(this.openingLines(), currentFloor().openings, w.x, w.y, ed.armed.type)
          : null;
      act.updateHint(!this.ghostOpening);
      this.requestRender();
    } else if (ed.tool === 'place') {
      this.ghostItem =
        ed.armed?.kind === 'item'
          ? itemGhost(this.wallLines(), w.x, w.y, ed.armed, Boolean(e?.altKey))
          : null;
      this.requestRender();
    }
    this.updateCursor(handle);
  }

  /** 工具改了方向（R）之後重算預覽 */
  refreshHover(): void {
    if (this.pointer) this.pointerHover(this.pointer.sx, this.pointer.sy, null);
    this.requestRender();
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    const { sx, sy } = this.eventPos(e);
    /* 觸控板的兩指捲動＝平移；滑鼠滾輪、捏合（Ctrl）＝縮放 */
    const trackpadPan =
      !e.ctrlKey && !e.metaKey && e.deltaMode === 0 && (e.deltaX !== 0 || Math.abs(e.deltaY) < 40);
    if (trackpadPan) {
      this.view.ox -= e.deltaX;
      this.view.oy -= e.deltaY;
      this.requestRender();
      return;
    }
    const k = e.deltaMode === 1 ? 0.05 : e.ctrlKey ? 0.012 : 0.0018;
    this.zoomAt(sx, sy, Math.exp(-e.deltaY * k));
  }

  private onDoubleClick(e: MouseEvent): void {
    if (this.mode !== 'plan' || useEditor.getState().tool !== 'select' || useStage.getState().on)
      return;
    const { sx, sy } = this.eventPos(e);
    const w = this.toWorld(sx, sy);
    const top = this.hitTest(w.x, w.y);
    /* 重疊的家具（2026-11-12，F338）：連點換選到下面那一件時，按兩下不跳回最上面那一件 */
    const sel = useEditor.getState().sel;
    const hit =
      top?.type === 'item' &&
      sel.length === 1 &&
      sel[0].type === 'item' &&
      this.itemsAt(w.x, w.y).includes(sel[0].id)
        ? sel[0]
        : top;
    if (!hit) return;
    setEditor({ sel: [hit] });
    act.focusField(
      hit.type === 'text'
        ? 'text'
        : hit.type === 'item'
          ? 'label'
          : hit.type === 'room'
            ? 'name'
            : 'kind',
    );
  }

  /* ---------- 從素材面板拖放 ---------- */

  private onDragOver(e: DragEvent): void {
    const a = this.dragAsset;
    if (!a || this.mode !== 'plan' || useStage.getState().on) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    if (this.wrap) this.wrap.dataset.dropping = 'true';
    const { sx, sy } = this.eventPos(e);
    const w = this.toWorld(sx, sy);
    if (a.kind === 'item') {
      this.ghostItem = itemGhost(this.wallLines(), w.x, w.y, { t: a.t, rot: 0 }, e.altKey);
      this.requestRender();
    }
  }

  private onDrop(e: DragEvent): void {
    const a = this.dragAsset;
    if (!a || this.mode !== 'plan' || useStage.getState().on) return;
    e.preventDefault();
    if (this.wrap) this.wrap.dataset.dropping = 'false';
    this.ghostItem = null;
    const w = this.clientToWorld(e.clientX, e.clientY);
    this.dragAsset = null;
    act.dropAsset(a, w, e.altKey, this.wallLines());
    this.requestRender();
  }

  /**
   * 立體圖、總覽上點到什麼（2026-11-09）：總覽的卡片 → 樓層牌 → 「＋」 → 樓板（上面的樓層先）。
   * 回傳 { kind, level }，沒有時 null。
   */
  stackHit(
    sx: number,
    sy: number,
  ): { kind: 'card' | 'plate' | 'ghost' | 'floor'; level: number } | null {
    const s = this.scene3d();
    const w = this.toWorld(sx, sy);
    let X = w.x;
    let Y = w.y;
    if (s.board) {
      const card = s.board.cards.find(
        (c) => w.x >= c.x && w.x <= c.x + c.w && w.y >= c.y && w.y <= c.y + c.h,
      );
      if (card) return { kind: 'card', level: card.level };
      X = (w.x - s.board.stackTx) / s.board.stackScale;
      Y = (w.y - s.board.stackTy) / s.board.stackScale;
    }
    const plate = plateAt(s.stack, s.floors.length, X, Y);
    if (plate >= 0) return { kind: 'plate', level: plate };
    for (const g of s.ghosts)
      if (inLevelContent(s.stack, g.level, X, Y)) return { kind: 'ghost', level: g.level };
    const level = levelAt(s.stack, s.floors, X, Y);
    return level >= 0 ? { kind: 'floor', level } : null;
  }

  private clickStack(sx: number, sy: number): void {
    const hit = this.stackHit(sx, sy);
    if (!hit) return;
    if (hit.kind === 'ghost') {
      act.stackGhostFill(hit.level);
      return;
    }
    const s = this.scene3d();
    const l = s.levels[hit.level];
    if (l) act.jumpToFloor(l.index);
  }

  /** 外部（測試、對等驗證）用：畫面上看得到的樓層 */
  debugShown(): ShownFloor {
    return this.shownFloor();
  }
}

function segDist(px: number, py: number, w: Wall): number {
  const dx = w.x2 - w.x1;
  const dy = w.y2 - w.y1;
  const len2 = dx * dx + dy * dy || 1e-9;
  const k = clamp(((px - w.x1) * dx + (py - w.y1) * dy) / len2, 0, 1);
  return Math.hypot(px - (w.x1 + k * dx), py - (w.y1 + k * dy));
}

export const editor = new EditorController();

/** 曲線上的門窗（F291）：世界座標的點 → 門窗直的位置的座標（沒有 pose 時原樣） */
function unpose(
  o: Pick<Opening, 'o' | 'x' | 'y' | 'len'>,
  pose: OpeningPose | undefined,
  wx: number,
  wy: number,
): [number, number] {
  if (!pose) return [wx, wy];
  const mx = o.o === 'h' ? o.x + o.len / 2 : o.x;
  const my = o.o === 'h' ? o.y : o.y + o.len / 2;
  const dx = wx - pose.x;
  const dy = wy - pose.y;
  const cos = Math.cos(-pose.rot);
  const sin = Math.sin(-pose.rot);
  return [mx + dx * cos - dy * sin, my + dx * sin + dy * cos];
}

/** 門窗的範圍（曲線上的：轉過的長方形的外接範圍） */
function posedRect(o: Opening, pose: OpeningPose | undefined, pad: number): Rect {
  const r = openingRect(o, pad);
  if (!pose) return r;
  const mx = o.o === 'h' ? o.x + o.len / 2 : o.x;
  const my = o.o === 'h' ? o.y : o.y + o.len / 2;
  const cos = Math.cos(pose.rot);
  const sin = Math.sin(pose.rot);
  const pts = [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x + r.w, r.y + r.h],
    [r.x, r.y + r.h],
  ].map(([x, y]) => [
    pose.x + (x - mx) * cos - (y - my) * sin,
    pose.y + (x - mx) * sin + (y - my) * cos,
  ]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  };
}
