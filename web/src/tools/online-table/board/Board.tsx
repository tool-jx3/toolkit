/**
 * 桌面：地圖與上面的東西、移動鏡頭、拖曳、量距離、畫線、指一下。
 *
 * 所有手勢都在外框的 pointer 事件裡處理：按到東西（`data-item`）就拖東西，按到空白就移動畫面，
 * 兩根手指縮放與旋轉，右鍵拖曳轉方向。盤面是一個 CSS 3D 轉換過的層，換算在 camera.ts。
 */
import { type PointerEvent as RPointer, useEffect, useMemo, useRef, useState } from 'react';
import { ContextMenu, type ContextMenuState, cn } from '@/ui';
import { uid } from '../chance';
import type { Fx } from '../live';
import type { Card, Line, Piece, Tables } from '../model';
import { mayEdit, mayMove } from '../rights';
import { act, fxBus, request, useMe, useSession } from '../session';
import { fitView, type ItemRef, type ItemTable, openDialog, useBoard, usePrefs } from '../ui';
import {
  type Camera,
  CELL,
  clampCamera,
  DEPTH,
  distance,
  type Pt,
  pin,
  snapTo,
  toBoard,
  toScreen,
  worldTransform,
} from './camera';
import { menuFor } from './menus';
import {
  Areas,
  CoverBox,
  Ground,
  Handle,
  Lines,
  type Look,
  NoteCard,
  PieceToken,
  TableCard,
} from './Things';

const keyOf = (it: ItemRef) => `${it.table}:${it.id}`;
const readKey = (el: Element | null): ItemRef | null => {
  const [table, id] = (el?.closest('[data-item]')?.getAttribute('data-item') ?? '').split(':');
  return table && id ? { table: table as ItemTable, id } : null;
};

/** 拖東西時對齊的方式：牌不對齊、範圍對半格、其他照大小 */
function snapItem(t: Tables, it: ItemRef, p: Pt): Pt {
  if (it.table === 'cards') return p;
  if (it.table === 'pieces') return snapTo(p, t.pieces[it.id]?.size ?? 1);
  return snapTo(p, 0.5);
}

type Drag =
  | { kind: 'pan' | 'turn'; id: number; from: Pt; cam: Camera; grab: Pt; moved: boolean }
  | { kind: 'item'; id: number; it: ItemRef; from: Pt; off: Pt; moved: boolean }
  | { kind: 'measure' | 'rect'; id: number; a: Pt }
  | { kind: 'draw'; id: number; pts: number[] }
  | { kind: 'erase'; id: number }
  | { kind: 'pinch'; cam: Camera; d: number; ang: number; mid: Pt; at: Pt };

/** 點到線段的距離（格） */
function near(l: Line, p: Pt): boolean {
  for (let i = 0; i + 1 < l.pts.length; i += 2) {
    const ax = l.pts[i]!;
    const ay = l.pts[i + 1]!;
    const bx = l.pts[i + 2] ?? ax;
    const by = l.pts[i + 3] ?? ay;
    const len = (bx - ax) ** 2 + (by - ay) ** 2;
    const k = len
      ? Math.min(1, Math.max(0, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / len))
      : 0;
    if (Math.hypot(p.x - ax - k * (bx - ax), p.y - ay - k * (by - ay)) < Math.max(0.35, l.width))
      return true;
  }
  return false;
}

export function Board({ children }: { children?: React.ReactNode }) {
  const t = useSession((s) => s.tables);
  const me = useMe();
  const gm = me.role === 'gm';
  const { camera, size, mode, picked, moved, pen } = useBoard();
  const solid = usePrefs((s) => s.solid);
  const cursors = usePrefs((s) => s.cursors);
  const { map } = t.meta;
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const fingers = useRef(new Map<number, Pt>());
  const [dragging, setDragging] = useState('');
  const [ruler, setRuler] = useState<{ a: Pt; b: Pt } | null>(null);
  const [rect, setRect] = useState<{ a: Pt; b: Pt } | null>(null);
  const [ink, setInk] = useState<number[]>([]);
  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const press = useRef(0);
  const sentAt = useRef(0);

  /* 畫面大小；第一次量到時把整張地圖放進來 */
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const watch = new ResizeObserver(() => {
      const first = useBoard.getState().size.w === 0;
      useBoard.setState({ size: { w: el.clientWidth, h: el.clientHeight } });
      if (first)
        fitView(
          useSession.getState().tables.meta.map.cols,
          useSession.getState().tables.meta.map.rows,
        );
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
      useBoard.setState({ size: { w: 0, h: 0 }, picked: null, moved: {} });
    };
  }, []);
  /* 換地圖大小時重新對準 */
  useEffect(() => fitView(map.cols, map.rows), [map.cols, map.rows]);

  /* 滾輪要能擋掉整頁捲動，React 的 onWheel 是 passive，所以自己掛 */
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const { camera: c, size: v } = useBoard.getState();
      const s = local(el, e);
      const m = useSession.getState().tables.meta.map;
      const next = clampCamera(
        { ...c, zoom: c.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)) },
        m.cols,
        m.rows,
      );
      useBoard.setState({ camera: clampCamera(pin(next, v, s, toBoard(c, v, s)), m.cols, m.rows) });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  /* 放開之後先停在新位置，開房的人的更新回來（或等太久）就用真的 */
  useEffect(() => {
    const wait = Object.entries(moved).filter(([k]) => k !== dragging);
    if (wait.length === 0) return;
    const drop = (late: boolean) =>
      useBoard.setState((s) => ({
        moved: Object.fromEntries(
          Object.entries(s.moved).filter(([k, v]) => {
            if (k === dragging) return true;
            const [table, id] = k.split(':') as [ItemTable, string];
            const row = useSession.getState().tables[table][id];
            return row && !late && Math.hypot(row.x - v.x, row.y - v.y) > 1e-4;
          }),
        ),
      }));
    if (
      wait.some(([k, v]) => {
        const [table, id] = k.split(':') as [ItemTable, string];
        const row = t[table][id];
        return !row || Math.hypot(row.x - v.x, row.y - v.y) <= 1e-4;
      })
    )
      drop(false);
    const timer = setTimeout(() => drop(true), 1500);
    return () => clearTimeout(timer);
  }, [t, moved, dragging]);

  const at = <R extends { id: string; x: number; y: number }>(table: ItemTable, r: R): R => {
    const m = moved[`${table}:${r.id}`];
    return m ? { ...r, x: m.x, y: m.y } : r;
  };
  const setAt = (it: ItemRef, p: Pt) =>
    useBoard.setState((s) => ({ moved: { ...s.moved, [keyOf(it)]: { ...p, at: Date.now() } } }));
  const place = (it: ItemRef, p: Pt) => {
    if (it.table === 'cards') act({ k: 'card', id: it.id, do: 'move', ...p });
    else act({ k: 'put', table: it.table, id: it.id, v: { x: p.x, y: p.y } });
  };
  const eraseAt = (p: Pt) => {
    for (const l of Object.values(useSession.getState().tables.lines))
      if ((gm || l.owner === me.id) && near(l, p)) act({ k: 'del', table: 'lines', id: l.id });
  };
  const openMenu = (x: number, y: number, it: ItemRef | null) => {
    const el = frame.current!;
    const p = toBoard(camera, size, local(el, { clientX: x, clientY: y }));
    if (it) useBoard.setState({ picked: it });
    const items = menuFor(t, me, it, p);
    if (items.length) setMenu({ x, y, items });
  };

  /** 選單、對話框畫在頁面最外層，但事件照樣會經過這裡；工具列（data-over）也不算桌面 */
  const onBoard = (e: { target: EventTarget }) =>
    (frame.current?.contains(e.target as Node) ?? false) &&
    !(e.target as Element).closest('[data-over]');

  const down = (e: RPointer<HTMLDivElement>) => {
    if (!onBoard(e)) return;
    const el = frame.current!;
    const s = local(el, e);
    fingers.current.set(e.pointerId, s);
    el.setPointerCapture(e.pointerId);
    el.focus({ preventScroll: true });
    clearTimeout(press.current);
    if (fingers.current.size === 2) {
      /* 第二根手指：放掉正在拖的東西，改成縮放 */
      const d = drag.current;
      if (d?.kind === 'item') {
        useBoard.setState((v) => {
          const next = { ...v.moved };
          delete next[keyOf(d.it)];
          return { moved: next };
        });
        setDragging('');
      }
      setRuler(null);
      setRect(null);
      setInk([]);
      const [a, b] = [...fingers.current.values()] as [Pt, Pt];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      drag.current = {
        kind: 'pinch',
        cam: camera,
        d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)),
        ang: Math.atan2(b.y - a.y, b.x - a.x),
        mid,
        at: toBoard(camera, size, mid),
      };
      return;
    }
    if (fingers.current.size > 2) return;
    const p = toBoard(camera, size, s);
    const it = readKey(document.elementFromPoint(e.clientX, e.clientY));
    if (e.pointerType === 'touch') {
      const { clientX, clientY } = e;
      press.current = window.setTimeout(() => {
        const d = drag.current;
        if (d && 'moved' in d && !d.moved) {
          drag.current = null;
          setDragging('');
          openMenu(clientX, clientY, it);
        }
      }, 550);
    }
    if (e.button === 2 || e.button === 1) {
      drag.current = {
        kind: solid && e.button === 2 ? 'turn' : 'pan',
        id: e.pointerId,
        from: s,
        cam: camera,
        grab: p,
        moved: false,
      };
      return;
    }
    if (mode === 'measure') {
      drag.current = { kind: 'measure', id: e.pointerId, a: p };
      setRuler({ a: p, b: p });
    } else if (mode === 'mask' || mode === 'block') {
      const a = snapTo(p, 1);
      drag.current = { kind: 'rect', id: e.pointerId, a };
      setRect({ a, b: a });
    } else if (mode === 'draw') {
      drag.current = { kind: 'draw', id: e.pointerId, pts: [p.x, p.y] };
      setInk([p.x, p.y]);
    } else if (mode === 'erase') {
      drag.current = { kind: 'erase', id: e.pointerId };
      eraseAt(p);
    } else if (mode === 'ping') {
      request({ t: 'ping', x: p.x, y: p.y });
    } else if (it) {
      useBoard.setState({ picked: it });
      const row = t[it.table][it.id];
      if (row && mayMove(t, me, it)) {
        drag.current = {
          kind: 'item',
          id: e.pointerId,
          it,
          from: s,
          off: { x: p.x - row.x, y: p.y - row.y },
          moved: false,
        };
      } else
        drag.current = {
          kind: 'pan',
          id: e.pointerId,
          from: s,
          cam: camera,
          grab: p,
          moved: false,
        };
    } else {
      useBoard.setState({ picked: null });
      drag.current = { kind: 'pan', id: e.pointerId, from: s, cam: camera, grab: p, moved: false };
    }
  };

  const move = (e: RPointer<HTMLDivElement>) => {
    const el = frame.current!;
    const s = local(el, e);
    const { camera: c } = useBoard.getState();
    const now = performance.now();
    if (cursors && now - sentAt.current > 120 && Object.keys(t.members).length > 1) {
      sentAt.current = now;
      const p = toBoard(c, size, s);
      if (Math.abs(p.x) < 100 && Math.abs(p.y) < 100) request({ t: 'cursor', x: p.x, y: p.y });
    }
    if (!fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, s);
    const d = drag.current;
    if (!d) return;
    if (d.kind === 'pinch') {
      const [a, b] = [...fingers.current.values()] as [Pt, Pt | undefined];
      if (!b) return;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const turn = ((Math.atan2(b.y - a.y, b.x - a.x) - d.ang) * 180) / Math.PI;
      const next = clampCamera(
        {
          ...d.cam,
          zoom: (d.cam.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / d.d,
          yaw: solid ? d.cam.yaw + turn : 0,
        },
        map.cols,
        map.rows,
      );
      useBoard.setState({ camera: clampCamera(pin(next, size, mid, d.at), map.cols, map.rows) });
      return;
    }
    if (d.id !== e.pointerId) return;
    const p = toBoard(c, size, s);
    if (d.kind === 'pan' || d.kind === 'turn') {
      if (!d.moved && Math.hypot(s.x - d.from.x, s.y - d.from.y) < 5) return;
      d.moved = true;
      const next =
        d.kind === 'pan'
          ? pin(d.cam, size, s, d.grab)
          : {
              ...d.cam,
              yaw: d.cam.yaw - (s.x - d.from.x) * 0.35,
              tilt: Math.max(10, d.cam.tilt - (s.y - d.from.y) * 0.25),
            };
      useBoard.setState({ camera: clampCamera(next, map.cols, map.rows) });
    } else if (d.kind === 'item') {
      if (!d.moved && Math.hypot(s.x - d.from.x, s.y - d.from.y) < 5) return;
      if (!d.moved) setDragging(keyOf(d.it));
      d.moved = true;
      setAt(d.it, { x: p.x - d.off.x, y: p.y - d.off.y });
    } else if (d.kind === 'measure') setRuler({ a: d.a, b: p });
    else if (d.kind === 'rect') setRect({ a: d.a, b: snapTo(p, 1) });
    else if (d.kind === 'draw') {
      const n = d.pts.length;
      if (n < 1190 && Math.hypot(p.x - d.pts[n - 2]!, p.y - d.pts[n - 1]!) > 0.08) {
        d.pts.push(Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100);
        setInk([...d.pts]);
      }
    } else eraseAt(p);
  };

  const up = (e: RPointer<HTMLDivElement>) => {
    clearTimeout(press.current);
    if (!fingers.current.delete(e.pointerId)) return;
    const d = drag.current;
    if (!d) return;
    if (d.kind === 'pinch') {
      if (fingers.current.size === 0) drag.current = null;
      return;
    }
    if (d.id !== e.pointerId) return;
    drag.current = null;
    if (d.kind === 'item' && d.moved) {
      const p = toBoard(camera, size, local(frame.current!, e));
      const free = { x: p.x - d.off.x, y: p.y - d.off.y };
      const to = usePrefs.getState().snap !== e.altKey ? snapItem(t, d.it, free) : free;
      setAt(d.it, to);
      setDragging('');
      place(d.it, to);
    } else if (d.kind === 'measure') setRuler(null);
    else if (d.kind === 'rect') {
      setRect(null);
      const b = snapTo(toBoard(camera, size, local(frame.current!, e)), 1);
      const w = Math.abs(b.x - d.a.x);
      const h = Math.abs(b.y - d.a.y);
      if (w && h) {
        const id = uid();
        const mask = mode === 'mask';
        act({
          k: 'put',
          table: 'covers',
          id,
          v: {
            x: Math.min(d.a.x, b.x),
            y: Math.min(d.a.y, b.y),
            w,
            h,
            mask,
            tall: mask ? 0 : 1,
            color: mask ? '#30343c' : '#8b7355',
          },
        });
        useBoard.setState({ mode: 'move', picked: { table: 'covers', id } });
      }
    } else if (d.kind === 'draw') {
      setInk([]);
      if (d.pts.length >= 4)
        act({ k: 'put', table: 'lines', id: uid(), v: { pts: d.pts, ...pen } });
    }
  };
  const cancel = (e: RPointer<HTMLDivElement>) => {
    clearTimeout(press.current);
    fingers.current.delete(e.pointerId);
    drag.current = null;
    setDragging('');
    setRuler(null);
    setRect(null);
    setInk([]);
    useBoard.setState({ moved: {} });
  };

  const turned = useRef(false);
  const look: Look = useMemo(
    () => ({
      tilt: Math.round(camera.tilt),
      yaw: Math.round(camera.yaw),
      k: Math.min(1.7, Math.max(0.75, CELL / camera.zoom)),
    }),
    [camera.tilt, camera.yaw, camera.zoom],
  );
  const pieces = Object.values(t.pieces)
    .filter((p) => p.place === 'board')
    .sort((a, b) => a.z - b.z || (a.id < b.id ? -1 : 1));
  const cards = Object.values(t.cards)
    .filter((c) => c.hand === '')
    .sort((a, b) => a.z - b.z);
  const covers = Object.values(t.covers);
  const areas = Object.values(t.areas).map((a) => at('areas', a));
  const lines: (Pick<Line, 'color' | 'width' | 'pts'> & { id: string })[] = Object.values(t.lines);
  if (ink.length >= 4) lines.push({ id: 'ink', pts: ink, ...pen });
  const isPicked = (table: ItemTable, id: string) => picked?.table === table && picked.id === id;

  const dbl = (e: React.MouseEvent) => {
    if (!onBoard(e)) return;
    const it = readKey(document.elementFromPoint(e.clientX, e.clientY));
    if (!it || mode !== 'move') return;
    if (it.table === 'cards') {
      const c = t.cards[it.id] as Card | undefined;
      if (c) act({ k: 'card', id: it.id, do: c.open ? 'close' : 'open' });
    } else if (mayEdit(t, me, it)) openDialog({ kind: 'edit', table: it.table, id: it.id });
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.target !== frame.current) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      e.key
    ];
    if (step && picked) {
      const row = t[picked.table][picked.id];
      if (!row || !mayMove(t, me, picked)) return;
      e.preventDefault();
      const now = at(picked.table, row as Piece);
      const k = e.shiftKey ? 0.25 : 1;
      const p = { x: now.x + step[0]! * k, y: now.y + step[1]! * k };
      setAt(picked, p);
      place(picked, p);
    } else if (e.key === 'Enter' && picked && picked.table !== 'cards' && mayEdit(t, me, picked)) {
      e.preventDefault();
      openDialog({ kind: 'edit', table: picked.table, id: picked.id });
    }
  };

  return (
    <div
      ref={frame}
      role="application"
      aria-label="桌面。拖曳棋子移動，拖曳空白處移動畫面，滾輪縮放；選到棋子後可以用方向鍵移動"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: 桌面要能用方向鍵移動選到的棋子
      tabIndex={0}
      data-testid="board"
      data-mode={mode}
      className={cn(
        'relative size-full touch-none overflow-hidden outline-none select-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset',
        mode === 'move' ? 'cursor-default' : 'cursor-crosshair',
      )}
      style={{
        perspective: DEPTH,
        background: `radial-gradient(ellipse at 50% 40%, color-mix(in srgb, ${map.back}, white 14%), color-mix(in srgb, ${map.back}, black 38%))`,
      }}
      onPointerDown={(e) => {
        turned.current = false;
        down(e);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        move(e);
        if (d && 'moved' in d && d.moved) turned.current = true;
      }}
      onPointerUp={up}
      onPointerCancel={cancel}
      onDoubleClick={dbl}
      onKeyDown={keys}
      onContextMenu={(e) => {
        if (!onBoard(e)) return;
        e.preventDefault();
        if (!turned.current && (e.nativeEvent as PointerEvent).pointerType !== 'touch')
          openMenu(e.clientX, e.clientY, readKey(document.elementFromPoint(e.clientX, e.clientY)));
      }}
    >
      <div
        className="absolute top-1/2 left-1/2 size-0"
        style={{
          transform: worldTransform(camera),
          transformOrigin: '0 0',
          transformStyle: camera.tilt > 0 ? 'preserve-3d' : 'flat',
        }}
      >
        <Ground map={map} />
        {covers
          .filter((c) => !c.mask)
          .map((c) => (
            <CoverBox key={c.id} c={at('covers', c)} gm={gm} />
          ))}
        {areas.length ? <Areas list={areas} map={map} /> : null}
        {lines.length ? <Lines list={lines} map={map} /> : null}
        {Object.values(t.notes)
          .sort((a, b) => a.z - b.z)
          .map((n) => (
            <NoteCard
              key={n.id}
              n={at('notes', n)}
              picked={isPicked('notes', n.id)}
              gm={gm}
              look={look}
            />
          ))}
        {cards.map((c) => (
          <TableCard key={c.id} c={at('cards', c)} picked={isPicked('cards', c.id)} />
        ))}
        {pieces.map((p) => (
          <PieceToken
            key={p.id}
            p={at('pieces', p)}
            look={look}
            picked={isPicked('pieces', p.id)}
            turn={t.meta.turn.round > 0 && t.meta.turn.who === p.id}
            dragging={dragging === `pieces:${p.id}`}
          />
        ))}
        {covers
          .filter((c) => c.mask)
          .map((c) => (
            <CoverBox key={c.id} c={at('covers', c)} gm={gm} />
          ))}
        {gm
          ? covers.map((c) => {
              const v = at('covers', c);
              return (
                <Handle
                  key={c.id}
                  table="covers"
                  id={c.id}
                  x={v.x}
                  y={v.y}
                  z={c.tall * CELL + (c.mask ? 4 : 1)}
                  label={c.name || (c.mask ? (c.open ? '遮罩（開著）' : '遮罩') : '箱子')}
                  color={c.color}
                  look={look}
                  picked={isPicked('covers', c.id)}
                />
              );
            })
          : null}
        {areas.map((a) => (
          <Handle
            key={a.id}
            table="areas"
            id={a.id}
            x={a.x}
            y={a.shape === 'cone' || a.shape === 'line' ? a.y : a.y - a.size}
            z={18}
            label={[a.name || '範圍', a.rounds ? `剩 ${a.rounds} 輪` : '']
              .filter(Boolean)
              .join('・')}
            color={a.color}
            look={look}
            picked={isPicked('areas', a.id)}
          />
        ))}
      </div>
      <Overlay camera={camera} ruler={ruler} rect={rect} />
      {children}
      <ContextMenu state={menu} onClose={() => setMenu(null)} aria-label="桌面選單" />
    </div>
  );
}

const local = (el: HTMLElement, e: { clientX: number; clientY: number }): Pt => {
  const b = el.getBoundingClientRect();
  return { x: e.clientX - b.left - el.clientLeft, y: e.clientY - b.top - el.clientTop };
};

/** 蓋在桌面上、照鏡頭換算位置的東西：量距離、正在拉的框、別人指的地方、別人的游標 */
function Overlay({
  camera,
  ruler,
  rect,
}: {
  camera: Camera;
  ruler: { a: Pt; b: Pt } | null;
  rect: { a: Pt; b: Pt } | null;
}) {
  const size = useBoard((s) => s.size);
  const room = useSession((s) => s.tables.meta.room);
  const members = useSession((s) => s.tables.members);
  const meId = useSession((s) => s.me);
  const show = usePrefs((s) => s.cursors);
  const [pings, setPings] = useState<(Extract<Fx, { t: 'ping' }> & { key: string })[]>([]);
  const [hands, setHands] = useState<Record<string, Pt & { at: number }>>({});
  useEffect(
    () =>
      fxBus.on((f) => {
        if (f.t === 'ping') {
          const key = uid();
          setPings((v) => [...v.slice(-8), { ...f, key }]);
          setTimeout(() => setPings((v) => v.filter((p) => p.key !== key)), 3200);
        } else if (f.t === 'cursor')
          setHands((v) => ({ ...v, [f.id]: { x: f.x, y: f.y, at: Date.now() } }));
      }),
    [],
  );
  useEffect(() => {
    const timer = setInterval(
      () =>
        setHands((v) => {
          const next = Object.entries(v).filter(([, h]) => Date.now() - h.at < 6000);
          return next.length === Object.keys(v).length ? v : Object.fromEntries(next);
        }),
      2000,
    );
    return () => clearInterval(timer);
  }, []);
  const s = (p: Pt) => toScreen(camera, size, p);
  const line = ruler ? { a: s(ruler.a), b: s(ruler.b), d: distance(ruler.a, ruler.b) } : null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg className="absolute inset-0 size-full" aria-hidden>
        {line ? (
          <g strokeLinecap="round">
            <line
              x1={line.a.x}
              y1={line.a.y}
              x2={line.b.x}
              y2={line.b.y}
              stroke="rgb(0 0 0 / .6)"
              strokeWidth={6}
            />
            <line
              x1={line.a.x}
              y1={line.a.y}
              x2={line.b.x}
              y2={line.b.y}
              stroke="#ffd54a"
              strokeWidth={3}
              strokeDasharray="8 6"
            />
          </g>
        ) : null}
        {rect ? (
          <polygon
            points={[rect.a, { x: rect.b.x, y: rect.a.y }, rect.b, { x: rect.a.x, y: rect.b.y }]
              .map(s)
              .map((p) => `${p.x},${p.y}`)
              .join(' ')}
            fill="rgb(255 213 74 / .25)"
            stroke="#ffd54a"
            strokeWidth={2}
          />
        ) : null}
      </svg>
      {line ? (
        <span
          data-testid="ruler"
          className="absolute rounded-sm bg-black/75 px-1.5 py-0.5 text-sm whitespace-nowrap text-white"
          style={{ left: line.b.x + 12, top: line.b.y - 28 }}
        >
          {line.d} 格（{Math.round(line.d * room.unit * 10) / 10} {room.unitName}）
        </span>
      ) : null}
      {pings.map((p) => {
        const at = s(p);
        return (
          <span
            key={p.key}
            data-testid="ping"
            className="absolute"
            style={{ left: at.x, top: at.y }}
          >
            <span className="ot-ping" style={{ borderColor: p.color }} />
            <span className="ot-ping [animation-delay:.35s]" style={{ borderColor: p.color }} />
            <span
              className="absolute top-3 left-0 -translate-x-1/2 rounded-sm px-1.5 text-xs whitespace-nowrap text-white shadow-1"
              style={{ background: `color-mix(in srgb, ${p.color}, black 35%)` }}
            >
              {p.name}
            </span>
          </span>
        );
      })}
      {show
        ? Object.entries(hands).map(([id, h]) => {
            const m = members[id];
            if (!m || id === meId) return null;
            const at = s(h);
            return (
              <span
                key={id}
                className="absolute flex items-start transition-[left,top] duration-100 ease-linear"
                style={{ left: at.x, top: at.y }}
              >
                <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden>
                  <path
                    d="M1 1v14l4-3.5 2.6 5.5 2.4-1.2L7.4 10.5H13z"
                    fill={m.color}
                    stroke="#fff"
                    strokeWidth="1.2"
                  />
                </svg>
                <span
                  className="mt-3 rounded-sm px-1 text-[10px] leading-4 whitespace-nowrap text-white"
                  style={{ background: `color-mix(in srgb, ${m.color}, black 35%)` }}
                >
                  {m.name}
                </span>
              </span>
            );
          })
        : null}
    </div>
  );
}
