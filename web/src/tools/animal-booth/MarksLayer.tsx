/** 疊在相紙預覽上：拿筆畫，或搬貼紙與文字。座標是相紙的原始尺寸。 */
import { RotateCw, X } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef } from 'react';
import { clientToLocal } from '@/core/layout';
import { useStageScale } from '@/ui/Stage';
import type { Extras } from './darkroom';
import {
  cellAt,
  drawStroke,
  MAX_MARKS,
  MAX_POINTS,
  type Mark,
  ownerOf,
  PEN_LABEL,
  type Sticker,
  type Stroke,
  sizeOf,
  type Words,
} from './marks';
import { type BoothDoc, tool } from './model';
import { newId } from './scripts';
import { patchView, useView } from './session';
import { layoutOf } from './sheet';
import { STICKER_LIST } from './stickers';

export function DrawLayer({ doc }: { doc: BoothDoc }) {
  const { pen, ink, width } = useView((s) => s.data);
  const l = layoutOf(doc.paper.layout);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ id: number; on: number; p: number[] } | null>(null);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  /* 畫布不用跟相紙一樣大 */
  const k = Math.min(1, 1100 / Math.max(l.w, l.h));
  /* 在哪裡畫都一樣粗：換成那一格的單位 */
  const strokeOf = (on: number, p: number[]): Omit<Stroke, 'id'> => ({
    kind: 'pen',
    on,
    pen,
    c: ink,
    w: Math.round(((width * (l.w / 600)) / (ownerOf(doc.paper, on)?.k ?? 1)) * 10) / 10,
    p,
  });
  const clear = () => {
    const c = canvas.current;
    const x = c?.getContext('2d');
    x?.setTransform(1, 0, 0, 1, 0, 0);
    if (c) x?.clearRect(0, 0, c.width, c.height);
  };
  const add = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current?.getBoundingClientRect();
    const s = live.current;
    if (!r || !s || s.p.length >= MAX_POINTS * 2) return;
    const o = ownerOf(doc.paper, s.on);
    if (!o) return;
    const q = clientToLocal(e.clientX, e.clientY, r, { width: l.w, height: l.h });
    const [x, y] = [Math.round((q.x - o.cx) / o.k), Math.round((q.y - o.cy) / o.k)];
    const n = s.p.length;
    if (n && Math.hypot(x - (s.p[n - 2] as number), y - (s.p[n - 1] as number)) < 5) return;
    s.p.push(x, y);
  };
  const draw = () => {
    raf.current = 0;
    const c = canvas.current?.getContext('2d');
    const s = live.current;
    if (!c || !s?.p.length) return;
    clear();
    const o = ownerOf(doc.paper, s.on);
    if (!o) return;
    c.setTransform(o.k * k, 0, 0, o.k * k, o.cx * k, o.cy * k);
    const t = strokeOf(s.on, s.p);
    drawStroke(c, t.pen === 'eraser' ? { ...t, pen: 'marker', c: '#ffffff', w: t.w / 1.2 } : t);
  };
  const end = (e: PointerEvent) => {
    const s = live.current;
    if (s?.id !== e.pointerId) return;
    live.current = null;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    if (e.type === 'pointerup' && s.p.length)
      tool.edit((d) => {
        if (d.marks.length < MAX_MARKS) d.marks.push({ ...strokeOf(s.on, s.p), id: newId() });
      });
    /* 等新的一筆畫到相紙上再清，不會閃一下 */
    window.setTimeout(() => {
      if (!live.current) clear();
    }, 90);
  };
  return (
    <canvas
      ref={canvas}
      width={Math.round(l.w * k)}
      height={Math.round(l.h * k)}
      data-testid="booth-draw"
      aria-label={`用${PEN_LABEL[pen]}在相片上畫`}
      role="img"
      className="absolute inset-0 size-full cursor-crosshair touch-none"
      onPointerDown={(e) => {
        if (e.button || live.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const r = e.currentTarget.getBoundingClientRect();
        const q = clientToLocal(e.clientX, e.clientY, r, { width: l.w, height: l.h });
        live.current = { id: e.pointerId, on: cellAt(doc.paper, q.x, q.y), p: [] };
        add(e);
        draw();
      }}
      onPointerMove={(e) => {
        if (live.current?.id !== e.pointerId) return;
        const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
        for (const v of list.length ? list : [e]) add(v);
        if (!raf.current) raf.current = requestAnimationFrame(draw);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
}

type Pic = Sticker | Words;
export const isPic = (m: Mark): m is Pic => m.kind !== 'pen';
export const nameOfMark = (m: Pic): string =>
  m.kind === 'text'
    ? `文字「${m.text.replace(/\s+/g, ' ').slice(0, 12)}」`
    : m.pic === 'image'
      ? (m.image?.name ?? '自己的圖')
      : STICKER_LIST[m.pic].label;
/** 改一張貼紙 */
export const editMark = (id: string, f: (m: Pic) => void) =>
  tool.edit((d) => {
    const m = d.marks.find((x) => x.id === id);
    if (m && isPic(m)) f(m);
  });
export const removeMark = (id: string) => {
  tool.edit((d) => {
    d.marks = d.marks.filter((m) => m.id !== id);
  });
  patchView({ mark: null });
};
const clampTurn = (v: number) => ((((v + 180) % 360) + 360) % 360) - 180;
/** 放開之後：在哪一格上面就算哪一格的，換版面時才會跟著走 */
function settle(id: string): void {
  tool.edit((d) => {
    const m = d.marks.find((x) => x.id === id);
    if (!m || !isPic(m)) return;
    const o = ownerOf(d.paper, m.on);
    if (!o) return;
    const [x, y] = [o.cx + m.x * o.k, o.cy + m.y * o.k];
    const on = cellAt(d.paper, x, y);
    const n = on === m.on ? null : ownerOf(d.paper, on);
    if (!n) return;
    m.on = on;
    m.x = Math.round((x - n.cx) / n.k);
    m.y = Math.round((y - n.cy) / n.k);
    m.size = Math.round((m.size * o.k) / n.k);
  });
}
export function PickLayer({ doc, extras }: { doc: BoothDoc; extras: Extras }) {
  const picked = useView((s) => s.data.mark);
  const l = layoutOf(doc.paper.layout);
  const root = useRef<HTMLFieldSetElement>(null);
  const scale = useStageScale();
  const drag = useRef<{
    id: string;
    how: 'move' | 'grow';
    dx: number;
    dy: number;
    size: number;
    turn: number;
    far: number;
    a: number;
  } | null>(null);
  const items = useMemo(
    () =>
      doc.marks.filter(isPic).flatMap((m) => {
        const o = ownerOf(doc.paper, m.on);
        if (!o) return [];
        const [w, h] = sizeOf(m, extras.font);
        return [{ m, o, x: o.cx + m.x * o.k, y: o.cy + m.y * o.k, w: w * o.k, h: h * o.k }];
      }),
    [doc.marks, doc.paper, extras],
  );
  const at = (e: PointerEvent): { x: number; y: number } => {
    const r = root.current?.getBoundingClientRect();
    return r ? clientToLocal(e.clientX, e.clientY, r, { width: l.w, height: l.h }) : { x: 0, y: 0 };
  };
  const px = 1 / (scale || 1);
  const move = (e: PointerEvent) => {
    const g = drag.current;
    const it = items.find((i) => i.m.id === g?.id);
    if (!g || !it) return;
    const q = at(e);
    editMark(g.id, (m) => {
      if (g.how === 'move') {
        m.x = Math.round((Math.max(0, Math.min(l.w, q.x + g.dx)) - it.o.cx) / it.o.k);
        m.y = Math.round((Math.max(0, Math.min(l.h, q.y + g.dy)) - it.o.cy) / it.o.k);
        return;
      }
      const [x, y] = [q.x - it.x, q.y - it.y];
      m.size = Math.round(Math.max(24, Math.min(1600, (g.size * Math.hypot(x, y)) / g.far)));
      let t = clampTurn(g.turn + ((Math.atan2(y, x) - g.a) * 180) / Math.PI);
      if (Math.abs(t) < 3) t = 0;
      m.turn = Math.round(t);
    });
  };
  const end = () => {
    const g = drag.current;
    if (!g) return;
    drag.current = null;
    settle(g.id);
    tool.gesture.commit();
  };
  const keys = (e: KeyboardEvent, id: string) => {
    const s = e.shiftKey ? 40 : 8;
    const act: Record<string, (m: Pic) => void> = {
      ArrowLeft: (m) => {
        m.x -= s;
      },
      ArrowRight: (m) => {
        m.x += s;
      },
      ArrowUp: (m) => {
        m.y -= s;
      },
      ArrowDown: (m) => {
        m.y += s;
      },
      '+': (m) => {
        m.size = Math.min(1600, Math.round(m.size * 1.08));
      },
      '-': (m) => {
        m.size = Math.max(24, Math.round(m.size / 1.08));
      },
    };
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeMark(id);
      return;
    }
    const run = act[e.key === '=' ? '+' : e.key];
    if (!run) return;
    e.preventDefault();
    editMark(id, run);
  };
  const knob =
    'absolute flex cursor-pointer touch-none items-center justify-center rounded-full border border-border-strong bg-surface p-0 text-fg shadow-1';
  return (
    <fieldset
      ref={root}
      aria-label="貼紙與文字的位置"
      className="absolute inset-0 m-0 border-0 p-0"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) patchView({ mark: null });
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {items.map(({ m, x, y, w, h }) => (
        <div
          key={m.id}
          className="absolute"
          style={{
            left: x,
            top: y,
            width: Math.max(w, 26 * px),
            height: Math.max(h, 26 * px),
            transform: `translate(-50%, -50%) rotate(${m.turn}deg)`,
            zIndex: m.id === picked ? 2 : 1,
          }}
        >
          <button
            type="button"
            aria-label={nameOfMark(m)}
            aria-pressed={m.id === picked}
            className="absolute inset-0 size-full cursor-move touch-none border-dashed border-transparent bg-transparent p-0 hover:border-accent/70 focus-visible:border-accent focus-visible:outline-none aria-pressed:border-accent"
            style={{ borderWidth: 2 * px, borderRadius: 8 * px }}
            onFocus={() => patchView({ mark: m.id })}
            onKeyDown={(e) => keys(e, m.id)}
            onPointerDown={(e) => {
              if (e.button) return;
              root.current?.setPointerCapture(e.pointerId);
              e.currentTarget.focus({ preventScroll: true });
              patchView({ mark: m.id });
              const q = at(e);
              drag.current = {
                id: m.id,
                how: 'move',
                dx: x - q.x,
                dy: y - q.y,
                size: 0,
                turn: 0,
                far: 1,
                a: 0,
              };
              tool.gesture.begin();
            }}
          />
          {m.id === picked ? (
            <>
              <button
                type="button"
                aria-label="拿掉"
                className={knob}
                style={{ left: -13 * px, top: -13 * px, width: 26 * px, height: 26 * px }}
                onClick={() => removeMark(m.id)}
              >
                <X style={{ width: 16 * px, height: 16 * px }} />
              </button>
              <button
                type="button"
                aria-label="拖曳：放大縮小、轉"
                tabIndex={-1}
                className={knob}
                style={{ right: -13 * px, bottom: -13 * px, width: 26 * px, height: 26 * px }}
                onPointerDown={(e) => {
                  if (e.button) return;
                  e.stopPropagation();
                  root.current?.setPointerCapture(e.pointerId);
                  const q = at(e);
                  drag.current = {
                    id: m.id,
                    how: 'grow',
                    dx: 0,
                    dy: 0,
                    size: m.size,
                    turn: m.turn,
                    far: Math.max(1, Math.hypot(q.x - x, q.y - y)),
                    a: Math.atan2(q.y - y, q.x - x),
                  };
                  tool.gesture.begin();
                }}
              >
                <RotateCw style={{ width: 15 * px, height: 15 * px }} />
              </button>
            </>
          ) : null}
        </div>
      ))}
    </fieldset>
  );
}
