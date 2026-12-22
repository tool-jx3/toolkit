/**
 * 地圖的編輯畫面（規格 F01～F29）：共用的 PanZoomViewport（世界座標＝紙上的 px，工作台）。
 *
 * - 選取：點選、Shift 加選、拖曳移動（裡面的符號與塗鴉跟著走）、Shift＋拖空白處框選、控制點改大小、多邊形的角、
 *   路線的彎、符號的大小與角度；按兩下地點改名字、按兩下彎折的點拿掉、按兩下跨頁的小牌跳過去。
 * - 地點、多邊形、路線、塗鴉、符號：各自的工具；觸控一指畫、兩指平移縮放。
 * - 右鍵、長按、鍵盤的選單鍵：共用的 ContextMenu。
 * - 玩家版：畫的就是玩家拿到的（Edition），只能看。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import type { Point } from '@/core/path';
import {
  COARSE_POINTER,
  ContextMenu,
  type ContextMenuState,
  contextMenuPoint,
  useMediaQuery,
  useToast,
} from '@/ui';
import {
  type PanZoomView,
  PanZoomViewport,
  type PanZoomViewportHandle,
  type ViewportDrag,
  type ViewportPointer,
} from '@/ui/PanZoomViewport';
import {
  addBend,
  addDoodle,
  addMark,
  addPlace,
  addPlaceWithRoute,
  addRoute,
  applyMove,
  findRoute,
  markBox,
  moveBase,
  pickedOf,
  removeBend,
  setBend,
  setCorners,
  setPlaceBox,
  snapTo,
} from './actions';
import { boardHandle, finishPoly, jumpAcross } from './boardHandle';
import { boardMenu } from './boardMenu';
import { canvasMeasurer, drawPage, drawSheet } from './draw/page';
import { type PagePlan, planPage } from './draw/plan';
import { editionOf } from './edition';
import { useFontTick } from './fonts';
import { type Box, doodleBox, outlineOf, simplify } from './geometry';
import { type Hit, hitTest, insideBox } from './hit';
import {
  DEFAULT_PLACE,
  type Doc,
  LIMITS,
  MARK_MAX,
  MARK_MIN,
  type Page,
  PLACE_MIN,
  type Place,
  type Pt,
  placeIndex,
} from './model';
import { bendAnchors } from './routing';
import {
  askName,
  assets,
  docNow,
  edit,
  leaveField,
  pageOf,
  patchView,
  select,
  setTool,
  uiNow,
  useDoc,
  useUi,
  useView,
  viewNow,
} from './store';
import { S } from './strings';

/** 選取框、控制點的顏色：在每一種底上都看得到（外面再描一圈白） */
const PICK = '#7a4dff';
const HANDLE = 5;
const LONG_PRESS = 520;

type BoxHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
type Grip =
  | { kind: 'box'; at: BoxHandle }
  | { kind: 'corner'; index: number }
  | { kind: 'bend'; index: number }
  /** 還沒有的彎：拖曳就在第 index 個的前面加一個 */
  | { kind: 'newBend'; index: number }
  | { kind: 'size' }
  | { kind: 'turn' };

const CURSORS: Record<BoxHandle, string> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
};

/** 畫到一半的東西（只重畫、不進 React） */
type Sketch =
  | { kind: 'box'; box: Box; marquee: boolean }
  | { kind: 'pen'; pts: Pt[] }
  | { kind: 'link'; from: string; to: Pt; target: string | null }
  | null;

const boxOfDrag = (a: Pt, b: Pt): Box => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: Math.abs(a.x - b.x),
  h: Math.abs(a.y - b.y),
});

function boxHandles(p: Place): [BoxHandle, Pt][] {
  const { x, y, w, h } = p;
  return [
    ['nw', { x, y }],
    ['n', { x: x + w / 2, y }],
    ['ne', { x: x + w, y }],
    ['e', { x: x + w, y: y + h / 2 }],
    ['se', { x: x + w, y: y + h }],
    ['s', { x: x + w / 2, y: y + h }],
    ['sw', { x, y: y + h }],
    ['w', { x, y: y + h / 2 }],
  ];
}

/** 選到的那一個東西的控制點（選了好幾個時沒有） */
function gripsOf(doc: Doc, page: Page, plan: PagePlan, sel: readonly string[]): [Grip, Pt][] {
  if (sel.length !== 1) return [];
  const own = pickedOf(doc, page, sel);
  const place = own.places[0];
  if (place) {
    if (place.shape === 'poly')
      return outlineOf(place).map((p, index) => [{ kind: 'corner', index }, p]);
    return boxHandles(place).map(([at, p]) => [{ kind: 'box', at }, p]);
  }
  const mark = own.marks[0];
  if (mark) {
    const b = markBox(mark);
    return [
      [{ kind: 'size' }, { x: b.x + b.w, y: b.y + b.h }],
      [{ kind: 'turn' }, { x: mark.x, y: b.y - 22 }],
    ];
  }
  const route = own.routes[0];
  const line = route && plan.lines.get(route.id);
  if (route && line) {
    const a = page.places.find((p) => p.id === route.a);
    const b = page.places.find((p) => p.id === route.b);
    if (!a || !b) return [];
    const out: [Grip, Pt][] = bendAnchors(route, line, a, b).map(([index, p]) => [
      { kind: 'newBend', index },
      p,
    ]);
    route.bends.forEach((p, index) => {
      out.push([{ kind: 'bend', index }, p]);
    });
    return out;
  }
  return [];
}

export function Board() {
  const doc = useDoc((s) => s.data);
  const pageId = useView((s) => s.data.pageId);
  const audience = useView((s) => s.data.audience);
  const ui = useUi();
  const tick = useFontTick((s) => s.tick);
  const coarse = useMediaQuery(COARSE_POINTER);
  const toast = useToast();
  const vp = useRef<PanZoomViewportHandle>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const sketch = useRef<Sketch>(null);
  const hover = useRef<Pt | null>(null);
  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  /** 長按：計時器、按下的位置、已經打開選單（這一次的拖曳不算） */
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const held = useRef(false);

  const editable = audience === 'gm';
  const source = pageOf(doc, pageId);
  const ed = useMemo(() => editionOf(doc, audience), [doc, audience]);
  /* 玩家版沒有這一頁（整頁未公開）時 page 是 null：畫空的紙 */
  const page = ed.pages.find((p) => p.id === source.id) ?? null;
  const measurer = useMemo(() => {
    void tick;
    const c = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
    return canvasMeasurer(c, ed.look);
  }, [ed.look, tick]);
  const plan = useMemo(() => (page ? planPage(ed, page, measurer) : null), [ed, page, measurer]);
  const imageIds = useMemo(
    () => (page?.backdrop ? [page.backdrop.image.id] : []),
    [page?.backdrop],
  );
  const { bitmaps } = useAssetBitmaps(assets, imageIds);
  const world = useMemo(
    () => ({ x: 0, y: 0, width: source.w, height: source.h }),
    [source.w, source.h],
  );

  /** 選取裡還在這一頁的（復原、刪除之後可能不在了） */
  const sel = useMemo(() => {
    const own = pickedOf(doc, source, ui.sel);
    return [...own.places, ...own.routes, ...own.marks, ...own.doodles].map((x) => x.id);
  }, [doc, source, ui.sel]);

  /* 紙（底）畫一次留著：拖曳時只重畫上面的東西 */
  const ground = useMemo(() => {
    const k = source.w * source.h > 4_000_000 ? 1 : 1.5;
    const c = document.createElement('canvas');
    c.width = Math.round(source.w * k);
    c.height = Math.round(source.h * k);
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.scale(k, k);
      drawSheet(ctx, ed.look, source.w, source.h, k);
    }
    return c;
  }, [ed.look, source.w, source.h]);

  useEffect(() => {
    boardHandle.current = vp.current;
    return () => {
      boardHandle.current = null;
      finishPoly.current = null;
    };
  }, []);
  useEffect(
    () => () => {
      if (press.current) clearTimeout(press.current.timer);
    },
    [],
  );

  const redraw = () => vp.current?.redraw();
  const complain = useCallback(
    (reason: string | null) => {
      if (reason) toast({ title: reason, tone: 'warning', replace: true });
    },
    [toast],
  );

  /* ---------- 作畫 ---------- */

  const draw = (ctx: CanvasRenderingContext2D, view: PanZoomView) => {
    const o = view.toScreen(0, 0);
    const k = view.scale;
    const dpr = window.devicePixelRatio || 1;
    if (wrap.current)
      wrap.current.dataset.view = `${o.x.toFixed(2)},${o.y.toFixed(2)},${k.toFixed(5)}`;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(k, k);
    ctx.drawImage(ground, 0, 0, source.w, source.h);
    if (plan) drawPage(ctx, ed.look, plan, { k: k * dpr, ground: false, images: bitmaps });
    ctx.restore();
    if (editable && plan) drawOverlay(ctx, view, plan);
  };

  const drawOverlay = (ctx: CanvasRenderingContext2D, view: PanZoomView, pl: PagePlan) => {
    const at = (p: Pt) => view.toScreen(p.x, p.y);
    /** 先白後紫：深色淺色的底都看得到 */
    const twice = (paint: () => void, dash: number[] = []) => {
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3.5;
      paint();
      ctx.setLineDash(dash);
      ctx.strokeStyle = PICK;
      ctx.lineWidth = 1.75;
      paint();
      ctx.setLineDash([]);
    };
    const ring = (b: Box, by = 0) => {
      const p = at(b);
      const q = at({ x: b.x + b.w, y: b.y + b.h });
      twice(
        () => ctx.strokeRect(p.x - by, p.y - by, q.x - p.x + by * 2, q.y - p.y + by * 2),
        [6, 4],
      );
    };
    const path = (pts: readonly Pt[], closed = false) => {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const s = at(p);
        if (i) ctx.lineTo(s.x, s.y);
        else ctx.moveTo(s.x, s.y);
      });
      if (closed) ctx.closePath();
      ctx.stroke();
    };
    const knob = (p: Pt, filled = true, r = HANDLE) => {
      const s = at(p);
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fillStyle = filled ? '#ffffff' : 'rgba(255,255,255,0.65)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = PICK;
      ctx.stroke();
    };
    ctx.save();
    const own = pickedOf(doc, source, sel);
    for (const p of own.places) ring(p);
    for (const m of own.marks) ring(markBox(m));
    for (const s of own.doodles) ring(doodleBox(s), 3);
    for (const r of own.routes) {
      const line = pl.lines.get(r.id);
      if (line && !line.touching) {
        /* 選取的線不畫過標示的字 */
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, view.width, view.height);
        for (const l of pl.labels) {
          const a = at(l.box);
          ctx.rect(a.x, a.y, l.box.w * view.scale, l.box.h * view.scale);
        }
        ctx.clip('evenodd');
        twice(() => path(line.pts));
        ctx.restore();
      } else if (line) knob(line.joint, false, 16);
      for (const b of pl.badges) if (b.route.id === r.id) ring(b.box, 2);
    }
    for (const [g, p] of gripsOf(doc, source, pl, sel)) knob(p, g.kind !== 'newBend');

    /* 畫到一半的東西 */
    const s = sketch.current;
    if (s?.kind === 'box') ring(s.box);
    if (s?.kind === 'pen') {
      ctx.lineCap = 'round';
      ctx.strokeStyle = PICK;
      ctx.lineWidth = Math.max(1.5, viewNow().penWidth * view.scale);
      path(s.pts);
    }
    const from = s?.kind === 'link' ? s.from : ui.from;
    if (from) {
      const a = pl.places.find((p) => p.place.id === from);
      const to = s?.kind === 'link' ? s.to : hover.current;
      if (a) {
        ring(a.place);
        if (to) {
          const target = s?.kind === 'link' && pl.places.find((p) => p.place.id === s.target);
          twice(() => path([a.center, target ? target.center : to]), [8, 5]);
          if (target) ring(target.place);
        }
      }
    }
    if (ui.poly.length) {
      twice(() => path(hover.current ? [...ui.poly, hover.current] : ui.poly));
      ui.poly.forEach((p, i) => {
        knob(p, true, i ? HANDLE : HANDLE + 2);
      });
    }
    ctx.restore();
  };

  /* ---------- 點選 ---------- */

  const scale = () => vp.current?.getView().scale ?? 1;
  const reach = (p: Pick<ViewportPointer, 'pointerType'>) =>
    (p.pointerType === 'mouse' ? 4 : 12) / scale();
  const pick = (p: ViewportPointer): Hit | null =>
    plan ? hitTest(plan, { x: p.wx, y: p.wy }, reach(p)) : null;
  const gripAt = (p: ViewportPointer): Grip | null => {
    if (!plan) return null;
    const r = (p.pointerType === 'mouse' ? 9 : 18) / scale();
    /* 後面的（已經有的彎）優先 */
    const list = gripsOf(docNow(), source, plan, sel);
    for (let i = list.length - 1; i >= 0; i--) {
      const [g, q] = list[i];
      if (Math.hypot(q.x - p.wx, q.y - p.wy) <= r) return g;
    }
    return null;
  };
  const snapOn = (p: { altKey: boolean }) => viewNow().snap && !p.altKey;
  const toGrid = (p: ViewportPointer): Pt => ({
    x: snapTo(p.wx, snapOn(p)),
    y: snapTo(p.wy, snapOn(p)),
  });

  /** 一次手勢：放開時記一步，取消時放回原樣 */
  const gestured = (drag: {
    onMove: (p: ViewportPointer) => void;
    cursor?: string;
  }): ViewportDrag => {
    const before = docNow();
    let open = false;
    return {
      cursor: drag.cursor,
      onMove: (p) => {
        if (held.current) return;
        if (!open) {
          open = true;
          useDoc.beginGesture();
        }
        drag.onMove(p);
      },
      onEnd: () => {
        if (open) useDoc.endGesture();
      },
      onCancel: () => {
        if (!open) return;
        useDoc.getState().replace(before);
        useDoc.endGesture();
      },
    };
  };

  const dragGrip = (g: Grip, start: ViewportPointer): ViewportDrag => {
    const id = sel[0];
    const d = docNow();
    const place = placeIndex(d.pages).get(id)?.place;
    if (g.kind === 'box' && place) {
      const o = { x: place.x, y: place.y, w: place.w, h: place.h };
      return gestured({
        cursor: CURSORS[g.at],
        onMove: (p) => {
          const q = toGrid(p);
          let [l, t, r, b] = [o.x, o.y, o.x + o.w, o.y + o.h];
          if (g.at.includes('w')) l = Math.max(0, Math.min(q.x, r - PLACE_MIN));
          if (g.at.includes('e')) r = Math.min(source.w, Math.max(q.x, l + PLACE_MIN));
          if (g.at.includes('n')) t = Math.max(0, Math.min(q.y, b - PLACE_MIN));
          if (g.at.includes('s')) b = Math.min(source.h, Math.max(q.y, t + PLACE_MIN));
          setPlaceBox(id, { x: l, y: t, w: r - l, h: b - t });
        },
      });
    }
    if (g.kind === 'corner' && place) {
      const pts = outlineOf(place).map((q) => ({ ...q }));
      return gestured({
        cursor: 'move',
        onMove: (p) => {
          const q = toGrid(p);
          setCorners(
            id,
            pts.map((c, i) =>
              i === g.index
                ? {
                    x: Math.min(source.w, Math.max(0, q.x)),
                    y: Math.min(source.h, Math.max(0, q.y)),
                  }
                : c,
            ),
          );
        },
      });
    }
    if (g.kind === 'bend') return gestured({ onMove: (p) => setBend(id, g.index, toGrid(p)) });
    if (g.kind === 'newBend') {
      let made = false;
      return gestured({
        onMove: (p) => {
          if (!made) {
            /* 手抖一下不算 */
            if (Math.hypot(p.x - start.x, p.y - start.y) < 4) return;
            made = addBend(id, g.index, toGrid(p));
            return;
          }
          setBend(id, g.index, toGrid(p));
        },
      });
    }
    const mark = source.marks.find((m) => m.id === id);
    return gestured({
      onMove: (p) => {
        if (!mark) return;
        edit((dd) => {
          const m = pageOf(dd, source.id).marks.find((x) => x.id === id);
          if (!m) return;
          if (g.kind === 'size') {
            const s = Math.max(Math.abs(p.wx - m.x), Math.abs(p.wy - m.y)) * 2;
            m.size = Math.round(Math.min(MARK_MAX, Math.max(MARK_MIN, s)));
          } else {
            const deg = (Math.atan2(p.wx - m.x, m.y - p.wy) * 180) / Math.PI;
            m.turn = Math.round(deg / 5) * 5;
          }
        });
      },
    });
  };

  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };

  /** 觸控長按：打開選單（和右鍵同一個） */
  const armPress = (p: ViewportPointer, hit: Hit | null) => {
    cancelPress();
    if (p.pointerType === 'mouse') return;
    const el = wrap.current?.querySelector('canvas')?.getBoundingClientRect();
    if (!el) return;
    const at = { x: el.left + p.x, y: el.top + p.y };
    const timer = setTimeout(() => {
      press.current = null;
      held.current = true;
      openMenu(hit, { x: p.wx, y: p.wy }, at);
    }, LONG_PRESS);
    press.current = { timer, ...at };
  };

  const dragSelected = (p: ViewportPointer, ids: readonly string[]): ViewportDrag | null => {
    const base = moveBase(ids);
    if (!base) return { cursor: 'pointer' };
    /* 對齊格線以抓到的那一個為準 */
    const lead = base.places[0] ? { x: base.places[0].x, y: base.places[0].y } : base.box;
    let started = false;
    return gestured({
      cursor: 'grabbing',
      onMove: (q) => {
        /* 手抖一下不算；開始移動之後拖回原位也要跟著回來 */
        started ||= Math.hypot(q.x - p.x, q.y - p.y) >= 3;
        if (!started) return;
        const on = snapOn(q) && base.places.length > 0;
        const dx = snapTo(lead.x + q.wx - p.wx, on) - lead.x;
        const dy = snapTo(lead.y + q.wy - p.wy, on) - lead.y;
        applyMove(base, dx, dy);
      },
    });
  };

  const down = (p: ViewportPointer): ViewportDrag | null => {
    leaveField();
    held.current = false;
    if (!editable || !plan) return null;
    const here = { x: p.wx, y: p.wy };
    const tool = uiNow().tool;
    if (tool === 'select') {
      const g = p.shiftKey ? null : gripAt(p);
      if (g) return dragGrip(g, p);
      const hit = pick(p);
      armPress(p, hit);
      if (hit) {
        const has = sel.includes(hit.id);
        if (p.shiftKey) {
          select(has ? sel.filter((x) => x !== hit.id) : [...sel, hit.id]);
          return { cursor: 'pointer' };
        }
        const next = has ? sel : [hit.id];
        if (!has) {
          select(next);
          patchView({ tab: 'item' });
        }
        return dragSelected(p, next);
      }
      if (!p.shiftKey) return null;
      return {
        cursor: 'crosshair',
        onMove: (q) => {
          sketch.current = {
            kind: 'box',
            marquee: true,
            box: boxOfDrag(here, { x: q.wx, y: q.wy }),
          };
          redraw();
        },
        onEnd: () => {
          const s = sketch.current;
          sketch.current = null;
          if (s?.kind === 'box' && plan) select([...new Set([...sel, ...insideBox(plan, s.box)])]);
          redraw();
        },
        onCancel: () => {
          sketch.current = null;
          redraw();
        },
      };
    }
    if (tool === 'place') return drawPlaceDrag(p);
    if (tool === 'poly')
      return {
        cursor: 'crosshair',
        onMove: (q) => {
          hover.current = toGrid(q);
          redraw();
        },
        onEnd: (q) => {
          addPolyPoint(toGrid(q), (p.pointerType === 'mouse' ? 10 : 20) / scale());
          redraw();
        },
      };
    if (tool === 'route') return linkDrag(p);
    if (tool === 'pen') {
      sketch.current = { kind: 'pen', pts: [here] };
      redraw();
      const stop = () => {
        sketch.current = null;
        redraw();
      };
      return {
        cursor: 'crosshair',
        onMove: (q) => {
          const s = sketch.current;
          if (s?.kind !== 'pen') return;
          const last = s.pts[s.pts.length - 1];
          if (Math.hypot(q.wx - last.x, q.wy - last.y) * scale() < 2) return;
          s.pts.push({
            x: Math.min(source.w, Math.max(0, q.wx)),
            y: Math.min(source.h, Math.max(0, q.wy)),
          });
          redraw();
        },
        onEnd: () => {
          const s = sketch.current;
          stop();
          if (s?.kind === 'pen') complain(addDoodle(simplify(s.pts, 1.2)));
        },
        onCancel: stop,
      };
    }
    /* 符號：放開的位置（觸控可以先滑到想放的地方） */
    return {
      cursor: 'crosshair',
      onEnd: (q) => {
        const x = Math.min(source.w, Math.max(0, q.wx));
        const y = Math.min(source.h, Math.max(0, q.wy));
        complain(addMark({ x, y }));
      },
    };
  };

  const drawPlaceDrag = (p: ViewportPointer): ViewportDrag => {
    const from = toGrid(p);
    const stop = () => {
      sketch.current = null;
      redraw();
    };
    return {
      cursor: 'crosshair',
      onMove: (q) => {
        sketch.current = { kind: 'box', marquee: false, box: boxOfDrag(from, toGrid(q)) };
        redraw();
      },
      onEnd: (q) => {
        const b = boxOfDrag(from, toGrid(q));
        stop();
        /* 點一下（或拖得很小）：放一個預設大小的 */
        const tiny = b.w < PLACE_MIN && b.h < PLACE_MIN;
        const box = tiny
          ? {
              x: snapTo(p.wx - DEFAULT_PLACE.w / 2, snapOn(q)),
              y: snapTo(p.wy - DEFAULT_PLACE.h / 2, snapOn(q)),
              ...DEFAULT_PLACE,
            }
          : b;
        made(addPlace({ ...box, shape: viewNow().shape }));
      },
      onCancel: stop,
    };
  };

  /** 新的地點：選起來、換回選取工具、名字欄聚焦（觸控不聚焦，免得鍵盤跳出來蓋住地圖） */
  const made = (r: ReturnType<typeof addPlace>) => {
    if ('error' in r) return complain(r.error);
    setTool('select');
    select([r.id]);
    patchView({ tab: 'item' });
    if (!coarse) askName();
  };

  const linkDrag = (p: ViewportPointer): ViewportDrag | null => {
    const hit = pick(p);
    const start = hit?.type === 'place' ? hit.id : null;
    const waiting = uiNow().from;
    const finish = (from: string, q: ViewportPointer, moved: boolean) => {
      const end = pick(q);
      const to = end?.type === 'place' ? end.id : null;
      useUi.setState({ from: null });
      if (to && to !== from) return complain(addRoute(from, to));
      if (!to && moved) {
        complain(addPlaceWithRoute(from, { x: q.wx, y: q.wy }));
        if (!coarse) askName();
      }
    };
    /* 點的方式：先點一個、再點另一個（點空白處＝取消，見 onEmptyClick） */
    if (waiting && start && waiting !== start)
      return { cursor: 'crosshair', onEnd: (q) => finish(waiting, q, false) };
    if (!start) return null;
    const stop = () => {
      sketch.current = null;
      redraw();
    };
    return {
      cursor: 'crosshair',
      onMove: (q) => {
        const over = pick(q);
        sketch.current = {
          kind: 'link',
          from: start,
          to: { x: q.wx, y: q.wy },
          target: over?.type === 'place' && over.id !== start ? over.id : null,
        };
        redraw();
      },
      onEnd: (q) => {
        const moved = Math.hypot(q.x - p.x, q.y - p.y) > 6;
        stop();
        if (moved) finish(start, q, true);
        else useUi.setState({ from: waiting === start ? null : start });
      },
      onCancel: stop,
    };
  };

  const addPolyPoint = (q: Pt, near: number) => {
    const pts = uiNow().poly;
    if (pts.length >= 3 && Math.hypot(pts[0].x - q.x, pts[0].y - q.y) <= near)
      return closePoly(made, complain);
    if (pts.length >= LIMITS.corners) return complain(S.limit.corners(LIMITS.corners));
    const last = pts[pts.length - 1];
    if (last && Math.hypot(last.x - q.x, last.y - q.y) < 1) return;
    useUi.setState({
      poly: [
        ...pts,
        { x: Math.min(source.w, Math.max(0, q.x)), y: Math.min(source.h, Math.max(0, q.y)) },
      ],
    });
  };
  /* Enter 由 App 的快捷鍵觸發，要用這裡的「做好之後」 */
  finishPoly.current = () => closePoly(made, complain);

  /* ---------- 選單、按兩下 ---------- */

  const openMenu = (hit: Hit | null, at: Point, screen: { x: number; y: number }) => {
    if (!editable || !plan) return;
    leaveField();
    const ids = hit ? (sel.includes(hit.id) ? sel : [hit.id]) : [];
    if (hit) select(ids);
    const items = boardMenu({
      hit,
      ids,
      at,
      page: source,
      plan,
      near: 14 / scale(),
      complain,
      made,
    });
    if (items.length) setMenu({ ...screen, items });
  };

  /** 選到的東西在紙上的位置（鍵盤打開選單時用） */
  const spotOf = (id: string): Pt | null => {
    const p = plan?.places.find((q) => q.place.id === id);
    if (p) return p.center;
    const m = source.marks.find((q) => q.id === id);
    if (m) return m;
    const s = source.doodles.find((q) => q.id === id);
    if (s) return { x: s.pts[0], y: s.pts[1] };
    const b = plan?.badges.find((q) => q.route.id === id);
    return plan?.lines.get(id)?.joint ?? (b ? { x: b.box.x, y: b.box.y } : null);
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    if (!editable || !plan || uiNow().tool === 'poly') return;
    const w = vp.current?.clientToWorld(e.clientX, e.clientY);
    if (!w) return;
    const route = sel.length === 1 ? findRoute(docNow(), sel[0]) : undefined;
    const bend = route?.bends.findIndex((b) => Math.hypot(b.x - w.x, b.y - w.y) <= 10 / scale());
    if (route && bend !== undefined && bend >= 0) return removeBend(route.id, bend);
    const hit = hitTest(plan, w, 4 / scale());
    if (hit?.type === 'badge') return jumpAcross(hit.id, hit.place);
    if (hit?.type === 'place') {
      select([hit.id]);
      askName();
    }
  };

  const getCursor = (p: ViewportPointer): string | null => {
    if (!editable) return null;
    if (ui.tool !== 'select') return 'crosshair';
    const g = gripAt(p);
    if (g?.kind === 'box') return CURSORS[g.at];
    if (g) return 'move';
    const hit = pick(p);
    if (!hit) return null;
    return hit.type === 'route' || hit.type === 'badge' ? 'pointer' : 'move';
  };

  const empty = !!plan && !source.places.length && !source.marks.length && !source.doodles.length;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 右鍵選單、按兩下是捷徑；同樣的功能在設定欄與快捷鍵都有
    <div
      ref={wrap}
      className="relative"
      data-testid="board"
      data-tool={ui.tool}
      data-page={source.id}
      data-selected={sel.join(' ')}
      onDoubleClick={onDoubleClick}
      /* 第二指放上去（捏合）時也取消長按 */
      onPointerDownCapture={cancelPress}
      onPointerMoveCapture={(e) => {
        const p = press.current;
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) cancelPress();
      }}
      onPointerUpCapture={cancelPress}
      onPointerCancelCapture={cancelPress}
      onMouseDownCapture={(e) => {
        /* 長按打開選單之後放開手指：瀏覽器補的 mousedown 會把焦點移到地圖、選單就關了 */
        if (held.current) e.preventDefault();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        /* 選單鍵、Shift＋F10：選到的東西的選單，開在它的旁邊（沒有選取時是空白處的選單） */
        const type = (e.nativeEvent as PointerEvent).pointerType;
        if ((!type && e.button !== 2) || (!e.clientX && !e.clientY)) {
          const id = sel[0];
          const spot = (id && spotOf(id)) || { x: source.w / 2, y: source.h / 2 };
          const box = e.currentTarget.getBoundingClientRect();
          const p = vp.current?.getView().toScreen(spot.x, spot.y) ?? { x: 0, y: 0 };
          openMenu(id ? { type: typeOf(doc, source, id), id } : null, spot, {
            x: Math.min(box.right, Math.max(box.left, box.left + p.x)),
            y: Math.min(box.bottom, Math.max(box.top, box.top + p.y)),
          });
          return;
        }
        const w = vp.current?.clientToWorld(e.clientX, e.clientY);
        if (w && plan) openMenu(hitTest(plan, w, 6 / scale()), w, contextMenuPoint(e));
      }}
    >
      <PanZoomViewport
        ref={vp}
        world={world}
        baseScale="fit"
        minZoom={0.4}
        maxZoom={6}
        padding={20}
        pinch
        surface="desk"
        sheet={world}
        draw={draw}
        onPointerDown={down}
        onEmptyClick={() => {
          if (uiNow().tool === 'select') select([]);
          if (uiNow().tool === 'route') useUi.setState({ from: null });
        }}
        onHover={(p) => {
          if (!ui.poly.length && !ui.from) return;
          hover.current = p ? (ui.poly.length ? toGrid(p) : { x: p.wx, y: p.wy }) : null;
          redraw();
        }}
        getCursor={getCursor}
        aria-label={S.board.label}
        className="h-[min(64dvh,680px)] min-h-72 max-lg:h-[min(52dvh,420px)] max-sm:h-[min(46dvh,340px)]"
      />
      {empty || !page ? (
        <p className="pointer-events-none absolute inset-x-4 top-1/2 m-0 -translate-y-1/2 text-center">
          <span className="inline-block rounded-md bg-surface px-3 py-1.5 text-sm text-fg shadow-1">
            {page ? S.board.empty : S.board.emptyPlayer}
          </span>
        </p>
      ) : null}
      <ContextMenu state={menu} onClose={() => setMenu(null)} aria-label={S.board.menu} />
    </div>
  );
}

function typeOf(doc: Doc, page: Page, id: string): 'place' | 'route' | 'mark' | 'doodle' {
  if (page.places.some((p) => p.id === id)) return 'place';
  if (doc.routes.some((r) => r.id === id)) return 'route';
  return page.marks.some((m) => m.id === id) ? 'mark' : 'doodle';
}

/** 把點好的角變成地點；太小或不到三個角時說明 */
function closePoly(
  made: (r: ReturnType<typeof addPlace>) => void,
  complain: (reason: string | null) => void,
): void {
  const pts = uiNow().poly;
  if (pts.length < 3) return;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const w = Math.max(...xs) - x;
  const h = Math.max(...ys) - y;
  if (w < PLACE_MIN || h < PLACE_MIN) {
    complain(S.limit.small);
    return;
  }
  useUi.setState({ poly: [] });
  made(
    addPlace({
      x,
      y,
      w,
      h,
      shape: 'poly',
      corners: pts.map((p) => [(p.x - x) / w, (p.y - y) / h]),
    }),
  );
}
