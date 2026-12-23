/**
 * 寫信桌：畫面是一張 canvas（背景、信紙、打字的滑軌），真正收字的是游標位置上一個看不見的文字欄，
 * 所以注音、拼音的輸入法、手機鍵盤、貼上都照平常的方式用。
 */
import {
  Lightbulb,
  Mail,
  Maximize2,
  Minimize2,
  Strikethrough,
  Timer,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  type PointerEvent as RPointerEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Button, IconButton, MenuButton, Segmented, useToast } from '@/ui';
import { colsOf, inkShapes, PAGE_W, pageOf, paperShapes, rowY, type Side } from './art';
import { type LetterAudio, letterAudio } from './audio';
import {
  eraseMark,
  type Layout,
  moveCaret,
  nearestSpot,
  type Spot,
  stepOverMark,
  toggleMark,
} from './layout';
import { PROMPTS } from './letters';
import { soundUrl } from './mail';
import { currentOf, type Letter, SCENES, TEXT_MAX, tool } from './model';
import { backdropOf, deskPlace, paintBackdrop, paintDesk, sheet } from './motion';

const FIELD = { front: 'text', back: 'back' } as const;
const MINUTES = [5, 10, 15, 25];
/** 一張點陣圖最多幾個像素（手機的瀏覽器有上限） */
const MAX_AREA = 14e6;
/** 離行尾剩幾個字時響鈴 */
const BELL = 5;
const calmNow = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

interface Sel {
  /** 開始選的地方、游標 */
  anchor: number;
  head: number;
}
/** 選起來的每一行（信紙的座標） */
function marksOf(l: Layout, a: number, b: number, at: (s: Spot) => [number, number], size: number) {
  const out: [number, number, number, number][] = [];
  for (let i = a; i < b; ) {
    const from = l.spots[i]!;
    let k = i;
    while (k < b && l.spots[k + 1]?.row === from.row) k++;
    const to = l.spots[k]!;
    const [x, y] = at(from);
    out.push([x, y - size * 0.72, Math.max((to.x - from.x) * size, size * 0.2), size * 1.44]);
    i = k + 1;
  }
  return out;
}
const clock = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function Desk({
  letter: l,
  photo,
  fonts,
  side,
  onSide,
  onSeal,
}: {
  letter: Letter;
  photo: ImageBitmap | null;
  /** 字型載好時會變的數字（信紙重畫） */
  fonts: number;
  side: Side;
  onSide: (side: Side) => void;
  onSeal: () => void;
}) {
  const toast = useToast();
  const field = FIELD[side];
  const text = l[field];
  const keys = tool.use((d) => d.keys);
  const ambience = tool.use((d) => d.ambience);

  /** 外框：全螢幕時整個搬到 body，才不會被頁首蓋住（同一個元素，畫面與游標都留著） */
  const slot = useRef<HTMLDivElement>(null);
  const [host] = useState(() => document.createElement('div'));
  const canvas = useRef<HTMLCanvasElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [view, setView] = useState({ W: 0, H: 0, dpr: 1 });
  const [focused, setFocused] = useState(false);
  const [sel, setSel] = useState<Sel>({ anchor: text.length, head: text.length });
  const [wide, setWide] = useState(false);
  const [prompt, setPrompt] = useState<number | null>(null);

  useLayoutEffect(() => {
    (wide ? document.body : slot.current)?.append(host);
    if (wide) area.current?.focus({ preventScroll: true });
    return () => host.remove();
  }, [wide, host]);

  /* ── 信紙與字：內容或樣子變了才重畫 ── */
  const page = useMemo(() => pageOf({ ...l, [field]: text }, side), [l, field, text, side]);
  const place = deskPlace(view.W, view.H, page.size);
  const scale =
    Math.min(2, place.k * view.dpr, Math.sqrt(MAX_AREA / (PAGE_W * page.height))) || 0.5;
  const { height } = page;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 空白的信紙只看樣子與高度，每打一個字不用重畫；fonts 是字型載好了
  const paper = useMemo(
    () => sheet(PAGE_W, height, scale, paperShapes(l, page)),
    [l.paper, l.ink, l.ornament, l.wear, l.date, l.font, l.seed, side, height, scale, fonts],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: fonts 是字型載好了，要重畫
  const ink = useMemo(
    () => sheet(PAGE_W, height, scale, inkShapes(l, page, undefined, true)),
    [l, page, height, scale, fonts],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只看背景
  const back = useMemo(() => backdropOf(l, photo), [l.scene, l.photo, photo]);

  const from = Math.min(sel.anchor, sel.head, text.length);
  const to = Math.min(Math.max(sel.anchor, sel.head), text.length);
  const caret = page.layout.spots[Math.min(sel.head, text.length)] ?? { x: 0, row: 0 };
  const marks = useMemo(
    () =>
      from === to
        ? undefined
        : marksOf(
            page.layout,
            from,
            to,
            (s) => [page.left + s.x * page.size, rowY(page, s.row)],
            page.size,
          ),
    [page, from, to],
  );

  /* ── 每一格畫面 ── */
  const live = useRef({ x: 0, row: 0, hit: -1e9, key: 0, held: null as Spot | null, jump: true });
  const scene = { page, paper, ink, back, marks, caret, focused, view };
  const now = useRef(scene);
  now.current = scene;
  /* 換一面、換一封信時直接跳到那裡，不要慢慢捲 */
  useEffect(() => {
    live.current.jump = true;
    const end = tool.now().letters.find((v) => v.id === l.id)?.[field].length ?? 0;
    setSel({ anchor: end, head: end });
  }, [l.id, field]);
  const drawOnce = useRef<(t: number) => void>(() => undefined);
  drawOnce.current = (t) => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    const v = now.current;
    if (!c || !ctx || !v.view.W) return;
    const calm = calmNow();
    const s = live.current;
    const aim = s.held ?? v.caret;
    const dt = Math.min(0.05, Math.max(0, (t - s.key) / 1000));
    s.key = t;
    const pull = (k: number) => (calm || s.jump ? 1 : 1 - Math.exp(-dt * k));
    s.x += (aim.x - s.x) * pull(Math.abs(aim.row - s.row) > 0.02 ? 11 : 38);
    s.row += (aim.row - s.row) * pull(11);
    s.jump = false;
    ctx.setTransform(v.view.dpr, 0, 0, v.view.dpr, 0, 0);
    paintBackdrop(ctx, v.back, v.view.W, v.view.H, calm ? 6 : t / 1000);
    paintDesk(ctx, v.view.W, v.view.H, {
      page: v.page,
      paper: v.paper,
      ink: v.ink,
      x: s.x,
      row: s.row,
      strike: calm ? 0 : Math.max(0, 1 - (t - s.hit) / 95),
      marks: v.marks,
      caret: v.focused && !v.marks && (calm || (t - s.hit) % 1060 < 620),
    });
  };
  useEffect(() => {
    if (calmNow()) return;
    let id = requestAnimationFrame(function loop(t) {
      drawOnce.current(t);
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (calmNow()) drawOnce.current(performance.now());
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.max(1, Math.round(r.width * dpr));
      el.height = Math.max(1, Math.round(r.height * dpr));
      setView({ W: r.width, H: r.height, dpr });
      drawOnce.current(performance.now());
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  /* ── 聲音：第一次打字時打開 ── */
  const audio = useRef<LetterAudio | null>(null);
  const [sound, setSound] = useState<'wait' | 'on' | 'off'>('wait');
  useEffect(() => {
    const a = letterAudio();
    audio.current = a;
    return () => {
      a.destroy();
      audio.current = null;
    };
  }, []);
  const turnSound = (on: boolean) => {
    audio.current?.set(on);
    setSound(on ? 'on' : 'off');
  };
  useEffect(() => audio.current?.levels(keys, ambience), [keys, ambience]);
  const bed = ambience > 0 && sound === 'on' ? SCENES[l.scene][1] : null;
  useEffect(() => {
    if (!bed) {
      audio.current?.ambience(null);
      return;
    }
    let mine = true;
    soundUrl(bed).then(
      (url) => mine && audio.current?.ambience(url),
      () => undefined,
    );
    return () => {
      mine = false;
    };
  }, [bed]);

  /* ── 復原：停下來一陣子才記一步 ── */
  const pause = useRef(0);
  const typing = () => {
    tool.gesture.begin();
    clearTimeout(pause.current);
    pause.current = window.setTimeout(tool.gesture.commit, 1200);
  };
  const settle = () => {
    clearTimeout(pause.current);
    tool.store.endGesture();
  };
  useEffect(
    () => () => {
      clearTimeout(pause.current);
      tool.store.endGesture();
    },
    [],
  );

  /** 選取範圍寫回文字欄 */
  const put = (next: Sel) => {
    setSel(next);
    const el = area.current;
    el?.setSelectionRange(
      Math.min(next.anchor, next.head),
      Math.max(next.anchor, next.head),
      next.head < next.anchor ? 'backward' : 'forward',
    );
  };
  /** 程式改了內容之後，等 React 寫進文字欄再放游標 */
  const after = useRef<Sel | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 內容寫進文字欄之後才放
  useEffect(() => {
    if (after.current) put(after.current);
    after.current = null;
  }, [text]);
  const write = (next: string) =>
    tool.edit((d) => {
      currentOf(d)[field] = next.slice(0, TEXT_MAX);
    });

  const change = (el: HTMLTextAreaElement) => {
    const next = el.value;
    const at = el.selectionStart;
    typing();
    const a = audio.current;
    if (sound === 'wait') turnSound(true);
    const s = live.current;
    if (next.length === text.length - 1) {
      const kept = eraseMark(text, at);
      if (kept) {
        after.current = { anchor: kept.caret, head: kept.caret };
        write(kept.text);
        a?.back();
        return;
      }
    }
    write(next);
    setSel({ anchor: at, head: at });
    if (next.length < text.length) {
      a?.back();
      return;
    }
    s.hit = performance.now();
    const spots = pageOf({ ...l, [field]: next }, side).layout.spots;
    const was = caret;
    const is = spots[at] ?? was;
    if (is.row > was.row) a?.line();
    if (next[at - 1] !== '\n') a?.key();
    const edge = colsOf(l.size) - BELL;
    if (is.row === was.row && was.x < edge && is.x >= edge) a?.bell();
  };

  const wantX = useRef<number | null>(null);
  const keyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const mod = e.ctrlKey || e.metaKey;
    const stop = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    const key = e.key.toLowerCase();
    if (mod && !e.altKey && (key === 'z' || key === 'y')) {
      stop();
      settle();
      tool.history(key === 'y' || e.shiftKey ? 'redo' : 'undo');
      const n = currentOf(tool.now())[field].length;
      const head = Math.min(sel.head, n);
      after.current = { anchor: head, head };
      return;
    }
    if (e.key === 'Escape' && wide) {
      stop();
      leave();
      return;
    }
    if (mod || e.altKey) return;
    const go = (head: number) => {
      stop();
      put({ anchor: e.shiftKey ? sel.anchor : head, head });
    };
    const move = ({ ArrowUp: 'up', ArrowDown: 'down', Home: 'home', End: 'end' } as const)[
      e.key as 'ArrowUp'
    ] as 'up' | 'down' | 'home' | 'end' | undefined;
    if (move) {
      if (move === 'up' || move === 'down') wantX.current ??= caret.x;
      go(moveCaret(page.layout, sel.head, move, wantX.current ?? undefined));
      return;
    }
    wantX.current = null;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const over = stepOverMark(text, sel.head, e.key === 'ArrowLeft' ? 'left' : 'right');
      if (over !== null) go(over);
    }
  };

  /* ── 點信紙放游標、拖曳選取 ── */
  const hitAt = (e: RPointerEvent | React.MouseEvent): number => {
    const r = canvas.current!.getBoundingClientRect();
    const p = deskPlace(view.W, view.H, page.size);
    const row = (live.current.held ?? caret).row;
    return nearestSpot(
      page.layout,
      ((e.clientX - r.left - p.x) / p.k - page.left) / page.size,
      row + (e.clientY - r.top - p.row) / p.k / page.lead,
    );
  };
  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (e.button) return;
    e.preventDefault();
    area.current?.focus({ preventScroll: true });
    const head = hitAt(e);
    live.current.held = { ...caret };
    e.currentTarget.setPointerCapture(e.pointerId);
    wantX.current = null;
    put({ anchor: e.shiftKey ? sel.anchor : head, head });
  };
  const drag = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (live.current.held) put({ anchor: sel.anchor, head: hitAt(e) });
  };
  const up = () => {
    live.current.held = null;
    if (calmNow()) drawOnce.current(performance.now());
  };
  /** 點兩下：選起這一句 */
  const phrase = () => {
    const stops = /[\s，。、；：！？…「」『』（）,.!?~=]/;
    let a = sel.head;
    let b = sel.head;
    while (a > 0 && !stops.test(text[a - 1]!)) a--;
    while (b < text.length && !stops.test(text[b]!)) b++;
    if (a < b) put({ anchor: a, head: b });
  };

  const mark = (kind: '~~' | '==') => {
    const r = toggleMark(text, from, to, kind);
    area.current?.focus({ preventScroll: true });
    if (r.text === text || r.text.length > TEXT_MAX) {
      if (from === to) toast({ title: '先選起要改的字', tone: 'info' });
      return;
    }
    settle();
    after.current = { anchor: r.from, head: r.to };
    write(r.text);
    audio.current?.key();
  };

  /* ── 計時 ── */
  const [until, setUntil] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (until === null) return;
    const tick = () => {
      const ms = until - Date.now();
      setLeft(ms);
      if (ms > 0) return;
      setUntil(null);
      for (let i = 0; i < 3; i++) setTimeout(() => audio.current?.bell(), i * 420);
      toast({ title: '時間到了', tone: 'success' });
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [until, toast]);

  /* ── 全螢幕：不支援的手機瀏覽器也會佔滿視窗 ── */
  const enter = () => {
    setWide(true);
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  const leave = () => {
    setWide(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  useEffect(() => {
    if (!wide) return;
    const on = () => !document.fullscreenElement && setWide(false);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, [wide]);

  const count = page.layout.cells.length;
  const blank = !text && !focused;
  const desk = (
    <div
      data-testid="letter-desk"
      className={
        wide
          ? 'fixed inset-0 z-40 flex flex-col gap-2 bg-surface p-2'
          : 'flex min-w-0 flex-col gap-2'
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<Side>
          aria-label="信紙的哪一面"
          size="sm"
          value={side}
          onValueChange={onSide}
          options={[
            { value: 'front', label: '正面' },
            { value: 'back', label: '背面' },
          ]}
        />
        <Button
          size="sm"
          icon={<Strikethrough />}
          onClick={() => mark('~~')}
          data-testid="desk-strike"
        >
          打叉
        </Button>
        <Button size="sm" icon={<Type />} onClick={() => mark('==')} data-testid="desk-red">
          紅字
        </Button>
        <Button
          size="sm"
          icon={<Lightbulb />}
          data-testid="desk-prompt"
          onClick={() =>
            setPrompt((p) => {
              const n = Math.floor(Math.random() * (PROMPTS.length - 1));
              return p !== null && n >= p ? n + 1 : n;
            })
          }
        >
          抽題目
        </Button>
        <MenuButton
          label={until === null ? '計時' : clock(left)}
          menuLabel="寫信計時"
          icon={<Timer />}
          items={[
            ...MINUTES.map((m) => ({
              label: `${m} 分鐘`,
              onSelect: () => setUntil(Date.now() + m * 60000),
            })),
            { label: '停止計時', disabled: until === null, onSelect: () => setUntil(null) },
          ]}
        />
        <span className="flex-1" />
        <IconButton
          size="sm"
          label="聲音"
          icon={sound === 'off' ? <VolumeX /> : <Volume2 />}
          pressed={sound === 'on'}
          onClick={() => turnSound(sound !== 'on')}
          data-testid="desk-sound"
        />
        <IconButton
          size="sm"
          label={wide ? '離開全螢幕' : '全螢幕'}
          icon={wide ? <Minimize2 /> : <Maximize2 />}
          onClick={wide ? leave : enter}
          data-testid="desk-wide"
        />
        <Button
          size="sm"
          variant="primary"
          icon={<Mail />}
          onClick={() => {
            if (wide) leave();
            onSeal();
          }}
          data-testid="desk-seal"
        >
          封起來
        </Button>
      </div>
      {prompt !== null && (
        <p className="m-0 rounded-md bg-surface-2 px-3 py-2 text-sm" data-testid="desk-topic">
          {PROMPTS[prompt]}
        </p>
      )}
      <div
        className={`relative min-w-0 overflow-hidden rounded-lg ${wide ? 'min-h-0 flex-1' : 'h-[clamp(420px,72vh,760px)]'} ${focused ? 'ring-2 ring-accent' : ''}`}
      >
        <canvas
          ref={canvas}
          className="absolute inset-0 size-full cursor-text touch-pan-y"
          data-testid="desk-canvas"
          onPointerDown={down}
          onPointerMove={drag}
          onPointerUp={up}
          onPointerCancel={up}
          onDoubleClick={phrase}
        />
        <textarea
          ref={area}
          value={text}
          maxLength={TEXT_MAX}
          wrap="off"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label={side === 'front' ? '信的內容（正面）' : '信的內容（背面）'}
          data-testid="desk-text"
          className="pointer-events-none absolute resize-none overflow-hidden border-0 bg-transparent p-0 opacity-0 outline-none"
          style={{
            left: Math.min(
              Math.max(0, view.W - 40),
              place.x + (page.left + caret.x * page.size) * place.k,
            ),
            top: place.row - page.size * 0.6 * place.k,
            width: 40,
            height: Math.max(18, page.size * 1.3 * place.k),
            fontSize: Math.max(16, page.size * place.k),
          }}
          onChange={(e) => change(e.currentTarget)}
          onKeyDown={keyDown}
          onSelect={(e) => {
            const el = e.currentTarget;
            const [a, b] = [el.selectionStart, el.selectionEnd];
            if (after.current) return;
            setSel(
              el.selectionDirection === 'backward'
                ? { anchor: b, head: a }
                : { anchor: a, head: b },
            );
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            settle();
          }}
        />
        {blank && (
          <p className="pointer-events-none absolute inset-x-0 bottom-4 m-0 text-center text-sm">
            <span className="rounded-full bg-surface px-4 py-1.5 text-fg shadow-md">
              點信紙開始打字
            </span>
          </p>
        )}
      </div>
      <p className="m-0 text-sm text-muted" data-testid="desk-count">
        {count} 字{text.length > TEXT_MAX * 0.9 ? `（還可以打 ${TEXT_MAX - text.length} 字）` : ''}
      </p>
    </div>
  );
  return (
    <div ref={slot} className="min-w-0">
      {createPortal(desk, host)}
    </div>
  );
}
