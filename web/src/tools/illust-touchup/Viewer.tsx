/** 預覽：前後對照、塗要消掉的地方、拖簽名。疊在上面的東西座標都是圖的像素 */
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useAssetBitmap } from '@/core/assets';
import { clientToLocal } from '@/core/layout';
import { Stage, type StagePan, type StageZoom, useStageScale } from '@/ui';
import { SHARP_SIDE, useAdjust } from './adjust';
import { originalOf } from './base';
import { ctxOf, putPixels } from './canvas';
import { useErase } from './erase';
import { drawMarks } from './marks';
import {
  assets,
  type Item,
  MAX_STROKES,
  type Sign,
  type Stroke,
  setSide,
  step,
  tool,
  useSide,
} from './model';
import { drawSign, signHeight } from './sign';
import { S, type Tab, type ViewMode } from './strings';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** 螢幕上固定大小（不跟著縮放） */
const px = (n: number) => `calc(${n}px / var(--stage-scale, 1))`;

/* ---------- 原圖、調整後 ---------- */

function Before({ item, clip }: { item: Item; clip?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { asset, name } = item;
  useEffect(() => {
    let alive = true;
    void originalOf({ asset, name })
      .then((image) => {
        const c = canvas.current;
        if (alive && c) {
          const k = Math.min(1, SHARP_SIDE / Math.max(image.width, image.height));
          c.width = Math.round(image.width * k);
          c.height = Math.round(image.height * k);
          const g = ctxOf(c);
          g.imageSmoothingQuality = 'high';
          g.drawImage(image, 0, 0, c.width, c.height);
        }
        image.close?.();
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [asset, name]);
  return (
    <canvas
      ref={canvas}
      data-testid="before"
      className="pointer-events-none absolute inset-0 block size-full"
      style={{ clipPath: clip }}
    />
  );
}
function After({ item }: { item: Item }) {
  const shown = useAdjust((s) => (s.shown?.itemId === item.id ? s.shown : null));
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c || !shown) return;
    putPixels(c, shown.rgba, shown.width, shown.height);
    c.dataset.key = shown.key;
    c.dataset.sharp = String(shown.sharp);
  }, [shown]);
  return (
    <canvas
      ref={canvas}
      data-testid="after"
      className="pointer-events-none absolute inset-0 block size-full"
    />
  );
}

/* ---------- 前後對照的分隔線 ---------- */

function Divider({ width, height }: { width: number; height: number }) {
  const split = useSide((s) => s.data.split);
  const root = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const to = (e: PointerEvent) => {
    const box = root.current?.getBoundingClientRect();
    if (box)
      setSide({
        split: clamp(clientToLocal(e.clientX, e.clientY, box, { width, height }).x / width, 0, 1),
      });
  };
  const tag = (side: 'left' | 'right', label: string) => (
    <span
      aria-hidden
      className="pointer-events-none absolute rounded-sm bg-black/60 text-white"
      style={{
        [side === 'left' ? 'right' : 'left']: px(10),
        top: px(10),
        padding: `${px(3)} ${px(8)}`,
        fontSize: px(12),
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
  return (
    <div ref={root} className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        role="slider"
        tabIndex={0}
        aria-label="前後對照的分隔線"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(split * 100)}
        aria-valuetext={`左邊 ${Math.round(split * 100)}% 是調整前`}
        data-testid="divider"
        className="focus-visible:focus-ring pointer-events-auto absolute inset-y-0 cursor-ew-resize touch-none"
        style={{ left: `${split * 100}%`, width: px(32), marginLeft: px(-16) }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          held.current = true;
        }}
        onPointerMove={(e) => held.current && to(e)}
        onPointerUp={() => {
          held.current = false;
        }}
        onPointerCancel={() => {
          held.current = false;
        }}
        onKeyDown={(e: KeyboardEvent) => {
          const by = { ArrowLeft: -0.02, ArrowRight: 0.02, Home: -1, End: 1 }[e.key];
          if (!by) return;
          e.preventDefault();
          e.stopPropagation();
          setSide({ split: clamp(split + by, 0, 1) });
        }}
      >
        <span
          aria-hidden
          className="absolute inset-y-0 left-1/2 -translate-x-1/2 bg-white"
          style={{ width: px(2), boxShadow: `0 0 ${px(3)} rgb(0 0 0 / 0.6)` }}
        />
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 -translate-1/2 rounded-full bg-white"
          style={{
            width: px(28),
            height: px(28),
            boxShadow: `0 ${px(1)} ${px(6)} rgb(0 0 0 / 0.5)`,
          }}
        />
        <span aria-hidden className="absolute inset-y-0" style={{ left: '50%', width: 0 }}>
          {tag('left', '調整前')}
          {tag('right', '調整後')}
        </span>
      </div>
    </div>
  );
}

/* ---------- 塗要消掉的地方 ---------- */

/** 綠色；整層一起半透明，重疊的地方不會變深 */
const GREEN = '#1fd65f';

function PaintLayer({ item, onStart }: { item: Item; onStart: () => void }) {
  const { width, height } = item;
  const mode = useSide((s) => s.data.tool);
  const brush = useSide((s) => s.data.brush);
  const busy = useErase((s) => !!s.work);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ id: number; stroke: Stroke } | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number; off: boolean } | null>(null);
  const long = Math.max(width, height);
  const size = Math.max(2, Math.round((long * brush) / 1000));
  const k = Math.min(1, 2048 / long);
  const active = mode !== 'move' && !busy;

  const redraw = () => {
    const c = canvas.current;
    if (!c) return;
    const g = ctxOf(c);
    g.clearRect(0, 0, c.width, c.height);
    const marks = live.current ? [...item.marks, live.current.stroke] : item.marks;
    drawMarks(g, marks, GREEN, k);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: 塗的內容、大小變了就重畫
  useLayoutEffect(redraw, [item.marks, width, height]);

  const at = (e: PointerEvent) =>
    clientToLocal(e.clientX, e.clientY, root.current!.getBoundingClientRect(), { width, height });
  const round = (v: number) => Math.round(v * 10) / 10;
  const end = (e: PointerEvent) => {
    const now = live.current;
    if (!now || now.id !== e.pointerId) return;
    live.current = null;
    step((d) => {
      const v = d.images.find((q) => q.id === item.id);
      if (v && v.marks.length < MAX_STROKES) v.marks.push(now.stroke);
    });
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 塗畫的畫布（自由塗抹沒有對應的鍵盤操作）
    <div
      ref={root}
      data-testid="paint-layer"
      className="absolute inset-0"
      style={{
        pointerEvents: active ? 'auto' : 'none',
        cursor: active ? 'none' : undefined,
        touchAction: active ? 'none' : undefined,
      }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (!active || live.current || (e.button !== 0 && e.button !== 2)) return;
        e.stopPropagation();
        e.preventDefault();
        onStart();
        const p = at(e);
        const erase = mode === 'unpaint' || e.button === 2;
        /* 沒塗過就沒有東西可以擦 */
        if (erase && !item.marks.length) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        live.current = {
          id: e.pointerId,
          stroke: { m: erase ? 'r' : 'a', s: size, p: [round(p.x), round(p.y)] },
        };
        setCursor({ ...p, off: erase });
        redraw();
      }}
      onPointerMove={(e) => {
        const p = at(e);
        const now = live.current;
        setCursor({ ...p, off: now ? now.stroke.m === 'r' : mode === 'unpaint' });
        if (!now || now.id !== e.pointerId) return;
        const { p: list } = now.stroke;
        const far = Math.hypot(p.x - list[list.length - 2]!, p.y - list[list.length - 1]!);
        if (far < Math.max(0.5, size * 0.06)) return;
        list.push(round(p.x), round(p.y));
        redraw();
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={() => setCursor(null)}
    >
      <canvas
        ref={canvas}
        width={Math.max(1, Math.round(width * k))}
        height={Math.max(1, Math.round(height * k))}
        data-testid="marks"
        className="pointer-events-none absolute inset-0 block size-full opacity-55"
      />
      {cursor && active ? (
        <span
          aria-hidden
          className="pointer-events-none absolute rounded-full border-solid"
          style={{
            left: cursor.x - size / 2,
            top: cursor.y - size / 2,
            width: size,
            height: size,
            borderWidth: px(1.5),
            borderColor: cursor.off ? '#ffffff' : GREEN,
            boxShadow: `0 0 0 ${px(1)} rgb(0 0 0 / 0.55)`,
          }}
        />
      ) : null}
    </div>
  );
}

/* ---------- 簽名 ---------- */

function SignLayer({
  item,
  sign,
  editing,
  fontTick,
}: {
  item: Item;
  sign: Sign;
  editing: boolean;
  fontTick: number;
}) {
  const { width, height } = item;
  const picture = useAssetBitmap(assets, sign.image?.id);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const drag = useRef<
    { kind: 'move'; dx: number; dy: number } | { kind: 'size'; from: number; size: number } | null
  >(null);
  const scale = useStageScale();
  // biome-ignore lint/correctness/useExhaustiveDependencies: fontTick：字型載好了要重畫
  useLayoutEffect(() => {
    const art = drawSign(sign, signHeight(sign, width, height), picture);
    const c = canvas.current;
    setBox((b) => {
      const n = { w: art?.width ?? 0, h: art?.height ?? 0 };
      return b.w === n.w && b.h === n.h ? b : n;
    });
    if (!c || !art) return;
    c.width = art.width;
    c.height = art.height;
    ctxOf(c).drawImage(art, 0, 0);
  }, [sign, width, height, picture, fontTick]);

  const at = (e: PointerEvent) =>
    clientToLocal(e.clientX, e.clientY, root.current!.getBoundingClientRect(), { width, height });
  const grab = (e: PointerEvent, kind: 'move' | 'size') => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const p = at(e);
    const cx = sign.x * width;
    const cy = sign.y * height;
    drag.current =
      kind === 'move'
        ? { kind, dx: cx - p.x, dy: cy - p.y }
        : { kind, from: Math.max(1, Math.hypot(p.x - cx, p.y - cy)), size: sign.size };
    tool.gesture.begin();
  };
  const move = (e: PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    e.stopPropagation();
    const p = at(e);
    tool.edit((d) => {
      if (g.kind === 'move') {
        d.sign.x = clamp((p.x + g.dx) / width, 0, 1);
        d.sign.y = clamp((p.y + g.dy) / height, 0, 1);
      } else {
        const far = Math.hypot(p.x - d.sign.x * width, p.y - d.sign.y * height);
        d.sign.size = clamp(Math.round(((g.size * far) / g.from) * 10) / 10, 1, 100);
      }
    });
  };
  const end = () => {
    if (drag.current) tool.gesture.commit();
    drag.current = null;
  };
  const line = 1.5 / scale;
  return (
    <div ref={root} className="pointer-events-none absolute inset-0">
      <div
        className="absolute"
        style={{
          left: sign.x * width - box.w / 2,
          top: sign.y * height - box.h / 2,
          width: box.w,
          height: box.h,
          transform: `rotate(${sign.turn}deg)`,
        }}
      >
        <canvas
          ref={canvas}
          data-testid="sign"
          className="absolute inset-0 block size-full"
          style={{ opacity: sign.opacity / 100 }}
        />
        {editing && box.w ? (
          <>
            <button
              type="button"
              aria-label="拖曳簽名的位置（也可以用方向鍵）"
              data-testid="sign-move"
              className="focus-visible:focus-ring pointer-events-auto absolute inset-0 m-0 cursor-move touch-none bg-transparent p-0"
              style={{ border: `${line}px dashed #ffffff`, outline: `${line}px dashed #1f2430` }}
              onPointerDown={(e) => grab(e, 'move')}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              onKeyDown={(e) => {
                const by = e.shiftKey ? 0.05 : 0.005;
                const [x, y] = {
                  ArrowLeft: [-by, 0],
                  ArrowRight: [by, 0],
                  ArrowUp: [0, -by],
                  ArrowDown: [0, by],
                }[e.key] ?? [0, 0];
                if (!x && !y) return;
                e.preventDefault();
                tool.edit((d) => {
                  d.sign.x = clamp(d.sign.x + x, 0, 1);
                  d.sign.y = clamp(d.sign.y + y, 0, 1);
                });
              }}
            />
            <span
              aria-hidden
              data-testid="sign-size"
              className="pointer-events-auto absolute touch-none rounded-full border-solid border-[#1f2430] bg-white"
              style={{
                right: -11 / scale,
                bottom: -11 / scale,
                width: 22 / scale,
                height: 22 / scale,
                borderWidth: line,
                cursor: 'nwse-resize',
              }}
              onPointerDown={(e) => grab(e, 'size')}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}

/* ---------- 合在一起 ---------- */

export function Viewer({
  item,
  tab,
  view,
  onView,
  fontTick,
  toolbar,
}: {
  item: Item;
  tab: Tab;
  view: ViewMode;
  onView: (v: ViewMode) => void;
  fontTick: number;
  toolbar?: ReactNode;
}) {
  const sign = tool.use((d) => d.sign);
  const split = useSide((s) => s.data.split);
  const [zoom, setZoom] = useState<StageZoom>('fit');
  const [pan, setPan] = useState<StagePan>({ x: 0, y: 0 });
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換圖時回到符合畫面
  useEffect(() => {
    setZoom('fit');
    setPan({ x: 0, y: 0 });
  }, [item.id]);
  const before = view !== 'after';
  return (
    <Stage
      width={item.width}
      height={item.height}
      aria-label={S.name}
      zoom={zoom}
      onZoomChange={setZoom}
      pan={pan}
      onPanChange={setPan}
      dragPan
      wheelZoom="plain"
      zoomBase="fit"
      zoomRange={[0.2, 16]}
      fitUpscale
      backgrounds={['checker', 'dark', 'light']}
      toolbarExtra={toolbar}
    >
      <div className="relative" style={{ width: item.width, height: item.height }}>
        <After item={item} />
        {sign.on ? (
          <SignLayer item={item} sign={sign} editing={tab === 'sign'} fontTick={fontTick} />
        ) : null}
        {before ? (
          <Before
            item={item}
            clip={view === 'split' ? `inset(0 ${100 - split * 100}% 0 0)` : undefined}
          />
        ) : null}
        {tab === 'erase' ? (
          <PaintLayer item={item} onStart={() => view !== 'after' && onView('after')} />
        ) : null}
        {view === 'split' ? <Divider width={item.width} height={item.height} /> : null}
      </div>
    </Stage>
  );
}
