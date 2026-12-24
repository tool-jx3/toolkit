/** 打洞紙帶的編輯：按一下打洞、再按一下補起來、拖著搬；也可以圈起來一起搬。 */
import { Copy, Trash2, WandSparkles, ZoomIn } from 'lucide-react';
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Notice, Segmented, Select, Slider } from '@/ui';
import { usePlaybackFrame } from '@/ui/usePlayback';
import { type MusicBoxDoc, tool } from './model';
import {
  COMBS,
  fitComb,
  isSharp,
  MAX_BEATS,
  missing,
  type Note,
  noteName,
  TICKS,
  tidy,
} from './music';
import { press } from './recorder';
import { BOX_HEIGHT, live, patchView, useView, viewNow } from './session';
import { SNAPS } from './strings';

const LABEL = 46;
const RULER = 22;
const ROW: Record<MusicBoxDoc['comb'], number> = { full: 13, n30: 15, n15: 22 };
const keyOf = (n: Note) => n.t * 128 + n.p;

/** 由高到低：音梳的齒，加上曲子用到、但音梳上沒有的音 */
function rowsFor(d: Pick<MusicBoxDoc, 'comb' | 'notes'>): number[] {
  return [...new Set([...COMBS[d.comb], ...d.notes.map((n) => n.p)])].sort((a, b) => b - a);
}
const setNotes = (fn: (notes: Note[]) => Note[]) =>
  tool.edit((d) => {
    d.notes = tidy(fn(d.notes.map((n) => ({ ...n }))), d.beats);
  });

interface Hold {
  id: number;
  x: number;
  y: number;
  moved: boolean;
  kind: 'move' | 'box' | 'add' | 'seek' | 'label';
  /** 搬動前的音（全部）與要搬的 */
  before: Note[];
  group: Set<number>;
  /** 按下的那一格 */
  at: Note;
  /** 按到的是本來就有的洞：沒有搬動就補起來 */
  old: boolean;
  last: string;
}

export function StripEditor() {
  const d = tool.use((v) => v);
  const mode = useView((s) => s.data.mode);
  const snap = useView((s) => s.data.snap);
  const wide = useView((s) => s.data.wide);
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [cursor, setCursor] = useState<Note>({ t: 0, p: 72 });
  const [focus, setFocus] = useState(false);
  const [note, setNote] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hold = useRef<Hold | null>(null);
  const marquee = useRef<[number, number, number, number] | null>(null);
  const rows = useMemo(() => rowsFor(d), [d]);
  const rowH = ROW[d.comb];
  const full = { w: LABEL + 14 + d.beats * wide + 60, h: RULER + rows.length * rowH + 10 };
  const lost = useMemo(() => missing(d.notes, d.comb).length, [d.notes, d.comb]);

  /* 別的地方改了曲子：選取裡已經不在的拿掉 */
  useEffect(() => {
    setPicked((s) => {
      if (!s.size) return s;
      const now = new Set(d.notes.map(keyOf));
      const next = [...s].filter((k) => now.has(k));
      return next.length === s.size ? s : new Set(next);
    });
  }, [d.notes]);

  const paint = useCallback(() => {
    const el = canvas.current;
    const box = scroller.current;
    const g = el?.getContext('2d');
    if (!el || !box || !g) return;
    const k = Math.min(2, devicePixelRatio || 1);
    const [W, H] = [box.clientWidth, box.clientHeight];
    if (el.width !== Math.round(W * k) || el.height !== Math.round(H * k)) {
      el.width = Math.round(W * k);
      el.height = Math.round(H * k);
      el.style.width = `${W}px`;
      el.style.height = `${H}px`;
    }
    const { scrollLeft: sx, scrollTop: sy } = box;
    const css = getComputedStyle(box);
    const v = (name: string) => css.getPropertyValue(name).trim();
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    const X = (t: number) => LABEL + 14 + (t / TICKS) * wide - sx;
    const Y = (i: number) => RULER + (i + 0.5) * rowH - sy;
    const has = new Set(COMBS[d.comb]);
    const end = X(d.beats * TICKS);
    /* 紙 */
    g.fillStyle = '#f1e6cc';
    g.fillRect(LABEL, RULER, Math.min(W, end + 14) - LABEL, H - RULER);
    rows.forEach((p, i) => {
      const y = Y(i);
      if (y < RULER - rowH || y > H + rowH) return;
      if (!has.has(p)) {
        g.fillStyle = 'rgba(196,60,40,.16)';
        g.fillRect(LABEL, y - rowH / 2, Math.min(W, end + 14) - LABEL, rowH);
      } else if (d.comb === 'full' && isSharp(p)) {
        g.fillStyle = 'rgba(90,64,32,.07)';
        g.fillRect(LABEL, y - rowH / 2, Math.min(W, end + 14) - LABEL, rowH);
      }
      g.fillStyle = 'rgba(90,64,32,.22)';
      g.fillRect(LABEL, y - 0.5, Math.min(W, end + 14) - LABEL, p % 12 === 0 ? 1.4 : 0.7);
    });
    const first = Math.max(0, Math.floor((sx - 14) / wide));
    const lastBeat = Math.min(d.beats, Math.ceil((sx + W) / wide));
    if (snap < TICKS && wide * (snap / TICKS) >= 9) {
      g.fillStyle = 'rgba(90,64,32,.13)';
      for (let t = first * TICKS; t <= lastBeat * TICKS; t += snap)
        if (t % TICKS) g.fillRect(X(t), RULER, 0.7, H);
    }
    for (let b = first; b <= lastBeat; b++) {
      const strong = b % d.bar === 0;
      g.fillStyle = strong ? 'rgba(90,64,32,.6)' : 'rgba(90,64,32,.26)';
      g.fillRect(X(b * TICKS) - (strong ? 0.8 : 0.4), RULER, strong ? 1.6 : 0.8, H);
    }
    /* 洞 */
    const at = new Map(rows.map((p, i) => [p, i]));
    const r = Math.min(rowH * 0.42, 7);
    for (const n of d.notes) {
      const x = X(n.t);
      const y = Y(at.get(n.p)!);
      if (x < LABEL - r || x > W + r || y < RULER - r || y > H + r) continue;
      const bad = !has.has(n.p) || d.sound.broken.includes(n.p);
      const on = picked.has(keyOf(n));
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = bad ? '#b8452f' : on ? v('--accent') || '#c0392b' : '#2a1d10';
      g.fill();
      if (on) {
        g.lineWidth = 2;
        g.strokeStyle = '#ffffff';
        g.stroke();
      }
    }
    if (focus) {
      const i = at.get(cursor.p);
      if (i !== undefined) {
        g.strokeStyle = v('--accent') || '#c0392b';
        g.lineWidth = 2;
        g.strokeRect(X(cursor.t) - r - 3, Y(i) - r - 3, r * 2 + 6, r * 2 + 6);
      }
    }
    if (marquee.current) {
      const [a, b, c, e] = marquee.current;
      g.fillStyle = 'rgba(60,110,200,.18)';
      g.strokeStyle = 'rgba(60,110,200,.9)';
      g.lineWidth = 1.2;
      g.fillRect(a - sx, b - sy, c - a, e - b);
      g.strokeRect(a - sx, b - sy, c - a, e - b);
    }
    /* 播到哪裡 */
    const plan = live.plan();
    const beat = plan.beatAt(live.time());
    const here = X(
      (beat >= plan.last ? beat - (beat % d.beats || d.beats) + d.beats : beat % d.beats) * TICKS,
    );
    if (here >= LABEL) {
      g.fillStyle = '#c8322b';
      g.fillRect(here - 1, RULER - 6, 2, H);
    }
    /* 上面的小節、左邊的音名 */
    g.fillStyle = v('--surface') || '#ffffff';
    g.fillRect(0, 0, W, RULER);
    g.fillRect(0, 0, LABEL, H);
    g.fillStyle = v('--text-muted') || '#666666';
    g.font = `11px ${css.fontFamily}`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    for (let b = Math.floor(first / d.bar) * d.bar; b <= lastBeat && b < d.beats; b += d.bar) {
      const x = X(b * TICKS);
      if (x > LABEL - 2) g.fillText(String(b / d.bar + 1), x + 3, RULER / 2);
    }
    if (here >= LABEL) {
      g.fillStyle = '#c8322b';
      g.beginPath();
      g.moveTo(here - 5, RULER - 9);
      g.lineTo(here + 5, RULER - 9);
      g.lineTo(here, RULER);
      g.fill();
    }
    g.save();
    g.beginPath();
    g.rect(0, RULER, LABEL, H);
    g.clip();
    g.textAlign = 'right';
    rows.forEach((p, i) => {
      const y = Y(i);
      if (y < RULER - rowH || y > H + rowH || (d.comb === 'full' && isSharp(p) && has.has(p)))
        return;
      const dead = !has.has(p) || d.sound.broken.includes(p);
      g.fillStyle = dead
        ? '#c8452f'
        : p % 12 === 0
          ? v('--text') || '#222222'
          : v('--text-muted') || '#666666';
      g.fillText(has.has(p) ? noteName(p) : `${noteName(p)} 缺`, LABEL - 5, y + 0.5);
    });
    g.restore();
  }, [d, rows, rowH, wide, snap, picked, cursor, focus]);

  /** 播放時跟著捲 */
  const follow = useCallback(() => {
    const box = scroller.current;
    if (box && live.playing) {
      const beat = live.plan().beatAt(live.time()) % tool.now().beats;
      const x = 14 + beat * viewNow().wide - box.scrollLeft;
      const room = box.clientWidth - LABEL;
      if (x > room * 0.8 || x < 0)
        box.scrollLeft = Math.max(0, 14 + beat * viewNow().wide - room * 0.15);
    }
    paint();
  }, [paint]);
  usePlaybackFrame(live.clock, follow, { layout: true });
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const watch = new ResizeObserver(() => paint());
    watch.observe(box);
    return () => watch.disconnect();
  }, [paint]);
  /* 換音梳時，捲到有音的高度 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在換音梳時捲
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const list = tool.now().notes;
    const mid = list.length ? list.reduce((s, n) => s + n.p, 0) / list.length : 78;
    const i = rows.findIndex((p) => p <= mid);
    box.scrollTop = RULER + i * rowH - box.clientHeight / 2;
  }, [d.comb]);

  /* ---------- 指標 ---------- */
  const spot = (e: { clientX: number; clientY: number }) => {
    const box = scroller.current!;
    const b = box.getBoundingClientRect();
    const vx = e.clientX - b.left - box.clientLeft;
    const vy = e.clientY - b.top - box.clientTop;
    const x = vx + box.scrollLeft;
    const y = vy + box.scrollTop;
    const t = ((x - LABEL - 14) / wide) * TICKS;
    const i = Math.min(rows.length - 1, Math.max(0, Math.floor((y - RULER) / rowH)));
    return { vx, vy, x, y, t, p: rows[i]! };
  };
  type Spot = ReturnType<typeof spot>;
  const near = (s: Spot): Note | undefined => {
    const reach = Math.max(9, Math.min(wide / 4, 14));
    let best: Note | undefined;
    let gap = reach;
    for (const n of tool.now().notes) {
      if (n.p !== s.p) continue;
      const far = (Math.abs(n.t - s.t) / TICKS) * wide;
      if (far < gap) [best, gap] = [n, far];
    }
    return best;
  };
  const cell = (s: Spot): Note => ({
    t: Math.min(d.beats * TICKS - 1, Math.max(0, Math.round(s.t / snap) * snap)),
    p: s.p,
  });
  const seek = (s: Spot) => {
    const plan = live.plan();
    const beat = Math.min(d.beats, Math.max(0, s.t / TICKS));
    live.seek(plan.secAt(Math.min(plan.last, beat)));
  };
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 || hold.current) return;
    const s = spot(e);
    const base = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      before: tool.now().notes,
      group: new Set<number>(),
      at: cell(s),
      old: false,
      last: '',
    };
    if (s.vx < LABEL) {
      if (s.vy > RULER) press(s.p);
      return;
    }
    if (s.vy < RULER) {
      hold.current = { ...base, kind: 'seek' };
      e.currentTarget.setPointerCapture(e.pointerId);
      seek(s);
      return;
    }
    const n = near(s);
    if (mode === 'pick') {
      if (n) {
        const group = picked.has(keyOf(n)) ? new Set(picked) : new Set([keyOf(n)]);
        setPicked(group);
        hold.current = { ...base, kind: 'move', group, at: n, old: false };
        tool.gesture.begin();
      } else hold.current = { ...base, kind: 'box' };
    } else if (n) {
      hold.current = { ...base, kind: 'move', group: new Set([keyOf(n)]), at: n, old: true };
      live.tap(n.p);
      tool.gesture.begin();
    } else hold.current = { ...base, kind: 'add' };
    if (e.pointerType === 'mouse' || hold.current.kind !== 'add')
      e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > 5) h.moved = true;
    const s = spot(e);
    if (h.kind === 'seek') return seek(s);
    if (!h.moved) return;
    if (h.kind === 'box') {
      const a = spot({ clientX: h.x, clientY: h.y });
      marquee.current = [
        Math.min(a.x, s.x),
        Math.min(a.y, s.y),
        Math.max(a.x, s.x),
        Math.max(a.y, s.y),
      ];
      const [x0, y0, x1, y1] = marquee.current;
      const at = new Map(rows.map((p, i) => [p, i]));
      setPicked(
        new Set(
          tool
            .now()
            .notes.filter((n) => {
              const x = LABEL + 14 + (n.t / TICKS) * wide;
              const y = RULER + (at.get(n.p)! + 0.5) * rowH;
              return x >= x0 && x <= x1 && y >= y0 && y <= y1;
            })
            .map(keyOf),
        ),
      );
      return;
    }
    if (h.kind !== 'move') return;
    const c = cell(s);
    /* 照格子搬：時間差、上下幾列 */
    const dt = c.t - Math.round(h.at.t / snap) * snap;
    const di = rows.indexOf(c.p) - rows.indexOf(h.at.p);
    const mark = `${dt},${di}`;
    if (mark === h.last) return;
    h.last = mark;
    const end = d.beats * TICKS - 1;
    const go = (n: Note): Note => ({
      t: Math.min(end, Math.max(0, n.t + dt)),
      p: rows[Math.min(rows.length - 1, Math.max(0, rows.indexOf(n.p) + di))]!,
    });
    const moved = h.before.filter((n) => h.group.has(keyOf(n))).map(go);
    const rest = h.before.filter((n) => !h.group.has(keyOf(n)));
    setNotes(() => [...moved, ...rest]);
    if (mode === 'pick') setPicked(new Set(moved.map(keyOf)));
    if (moved.length === 1) live.tap(moved[0]!.p);
  };
  const up = (e: React.PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    hold.current = null;
    if (h.kind === 'add' && e.type === 'pointerup' && !h.moved) {
      setNotes((l) => [...l, h.at]);
      live.tap(h.at.p);
      setCursor(h.at);
    }
    if (h.kind === 'move') {
      if (h.old && !h.moved && e.type === 'pointerup')
        setNotes((l) => l.filter((n) => keyOf(n) !== keyOf(h.at)));
      tool.gesture.commit();
    }
    if (h.kind === 'box') {
      if (!h.moved) setPicked(new Set());
      marquee.current = null;
      paint();
    }
  };
  /* 手指按在洞上、或正在圈選時不要捲動 */
  const stop = useRef<(e: TouchEvent) => void>(() => undefined);
  stop.current = (e) => {
    const t = e.touches[0];
    if (e.touches.length !== 1 || !t) return;
    const s = spot(t);
    if (s.vy < RULER || (s.vx >= LABEL && (mode === 'pick' || near(s)))) e.preventDefault();
  };
  useEffect(() => {
    const box = scroller.current;
    const on = (e: TouchEvent) => stop.current(e);
    box?.addEventListener('touchstart', on, { passive: false });
    return () => box?.removeEventListener('touchstart', on);
  }, []);

  /* ---------- 選取的 ---------- */
  const remove = () => {
    setNotes((l) => l.filter((n) => !picked.has(keyOf(n))));
    setPicked(new Set());
  };
  const again = () => {
    const list = d.notes.filter((n) => picked.has(keyOf(n)));
    if (!list.length) return;
    const from = Math.min(...list.map((n) => n.t));
    const to = Math.max(...list.map((n) => n.t));
    const unit = d.bar * TICKS;
    const by = Math.ceil((to - Math.floor(from / unit) * unit + 1) / unit) * unit;
    const more = list.map((n) => ({ t: n.t + by, p: n.p }));
    tool.edit((v) => {
      const need = Math.ceil((to + by + 1) / unit) * v.bar;
      v.beats = Math.max(v.beats, Math.min(MAX_BEATS, need));
      v.notes = tidy([...v.notes, ...more], v.beats);
    });
    setPicked(new Set(more.map(keyOf)));
  };

  /* ---------- 鍵盤 ---------- */
  const show = (c: Note) => {
    setCursor(c);
    const box = scroller.current!;
    const x = 14 + (c.t / TICKS) * wide;
    const y = rows.indexOf(c.p) * rowH;
    const [w, h] = [box.clientWidth - LABEL, box.clientHeight - RULER];
    if (x < box.scrollLeft + 10 || x > box.scrollLeft + w - 30) box.scrollLeft = x - w / 2;
    if (y < box.scrollTop || y > box.scrollTop + h - rowH * 2) box.scrollTop = y - h / 2;
    const beat = c.t / TICKS;
    const hole = tool.now().notes.some((n) => keyOf(n) === keyOf(c));
    setNote(
      `第 ${Math.floor(beat / d.bar) + 1} 小節第 ${Math.round(((beat % d.bar) + 1) * 100) / 100} 拍，${noteName(c.p)}，${hole ? '有洞' : '沒有洞'}`,
    );
  };
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const end = d.beats * TICKS - 1;
    const step = e.shiftKey ? d.bar * TICKS : snap;
    const jump = e.shiftKey ? (d.comb === 'full' ? 12 : 7) : 1;
    const way: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -jump],
      ArrowDown: [0, jump],
    };
    const go = way[e.key];
    if (go) {
      e.preventDefault();
      const shift = (n: Note): Note => ({
        t: Math.min(end, Math.max(0, n.t + go[0])),
        p: rows[Math.min(rows.length - 1, Math.max(0, rows.indexOf(n.p) + go[1]))]!,
      });
      if (picked.size) {
        const moved = d.notes.filter((n) => picked.has(keyOf(n))).map(shift);
        setNotes((l) => [...moved, ...l.filter((n) => !picked.has(keyOf(n)))]);
        setPicked(new Set(moved.map(keyOf)));
        return;
      }
      const t = Math.round(cursor.t / snap) * snap;
      const p = rows.includes(cursor.p) ? cursor.p : rows[Math.floor(rows.length / 2)]!;
      const next = shift({ t, p });
      show(next);
      if (go[1]) live.tap(next.p);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      show({ ...cursor, t: e.key === 'Home' ? 0 : (d.beats - 1) * TICKS });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      const k = keyOf(cursor);
      const had = d.notes.some((n) => keyOf(n) === k);
      setNotes((l) => (had ? l.filter((n) => keyOf(n) !== k) : [...l, cursor]));
      if (!had) live.tap(cursor.p);
      show(cursor);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      if (picked.size) remove();
      else {
        setNotes((l) => l.filter((n) => keyOf(n) !== keyOf(cursor)));
        show(cursor);
      }
    } else if (e.key === 'Escape') setPicked(new Set());
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Segmented
          aria-label="紙帶的工具"
          size="sm"
          value={mode}
          onValueChange={(v) => {
            patchView({ mode: v });
            setPicked(new Set());
          }}
          options={[
            { value: 'punch', label: '打洞' },
            { value: 'pick', label: '圈選' },
          ]}
        />
        <div className="w-44">
          <Select
            aria-label="對齊"
            size="sm"
            value={String(snap)}
            onValueChange={(v) => patchView({ snap: Number(v) })}
            options={SNAPS.map((s) => ({ value: String(s.value), label: `對齊：${s.label}` }))}
          />
        </div>
        <div className="flex w-36 items-center gap-2 text-sm text-muted">
          <ZoomIn className="size-4 shrink-0" aria-hidden />
          <Slider
            showInput={false}
            aria-label="紙帶放大"
            min={20}
            max={120}
            step={4}
            value={wide}
            onChange={(v) => patchView({ wide: v })}
          />
        </div>
        {picked.size > 0 && (
          <>
            <Button size="sm" icon={<Copy />} onClick={again}>
              複製到後面
            </Button>
            <Button size="sm" icon={<Trash2 />} onClick={remove}>
              刪掉 {picked.size} 個洞
            </Button>
          </>
        )}
      </div>
      {lost > 0 && (
        <Notice
          tone="warning"
          action={
            <Button
              size="sm"
              icon={<WandSparkles />}
              data-testid="fit-notes"
              onClick={() =>
                tool.edit((v) => {
                  v.notes = tidy(fitComb(v.notes, v.comb).notes, v.beats);
                })
              }
            >
              自動搬到有的音
            </Button>
          }
        >
          有 {lost} 個洞在這種音梳沒有的音上（紅色那幾列），彈不出來。
        </Notice>
      )}
      <div
        ref={scroller}
        role="application"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: 鍵盤要能移動格子、打洞
        tabIndex={0}
        aria-label="打洞紙帶。方向鍵移動，Enter 打洞或補起來，Shift 加方向鍵跳一小節或一個八度"
        data-testid="strip"
        data-notes={d.notes.length}
        className="relative min-h-40 select-none overflow-auto rounded-lg border border-border bg-surface outline-none focus-visible:ring-2 focus-visible:ring-focus"
        style={{
          touchAction: 'pan-x pan-y',
          height: full.h + 14,
          /* 盒子、播放列、紙帶剛好排滿一個畫面（349 是其他東西加起來的高度） */
          maxHeight: `clamp(10rem, 100dvh - 349px - ${BOX_HEIGHT}, 22rem)`,
        }}
        onScroll={paint}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={keys}
        onFocus={(e) => setFocus(e.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocus(false)}
      >
        <div style={{ width: full.w, height: full.h }}>
          <canvas ref={canvas} className="sticky top-0 left-0 block" aria-hidden />
        </div>
      </div>
      <p className="sr-only" role="status">
        {note}
      </p>
    </div>
  );
}
