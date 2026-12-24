/** 疊在圖上的操作層：每個地方的外框、拖點、整塊移動、重新圈、補上與擦掉、挑顏色。座標都是圖的寬高＝1 */
import { Move, Plus } from 'lucide-react';
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { clientToLocal } from '@/core/layout';
import { useStageScale } from '@/ui';
import { ctxOf, outline, sheet } from './area';
import type { Engine } from './engine';
import { KIND } from './kinds';
import { MAX_POINTS, MAX_STROKES, moveSpot, type Spot, tool } from './model';
import { boxOf, clamp, type Pt, simplify } from './rules';
import type { Mode } from './strings';

const path = (pts: readonly Pt[], close: boolean): string =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('') +
  (close ? 'Z' : '');
const STEP: Record<string, Pt> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const CORNERS = ['左上角', '右上角', '右下角', '左下角'];
const PATH = ['開始的地方', '中間', '結束的地方'];

/** 遮罩塗成一種顏色蓋在圖上：看得到哪裡會動 */
function MaskView({ engine, spot, w, h }: { engine: Engine; spot: Spot; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const k = Math.min(1, 960 / Math.max(w, h));
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    g.clearRect(0, 0, c.width, c.height);
    const a = engine.at(c.width, c.height).area(spot);
    if (!a) return;
    const tint = sheet(a.w, a.h);
    const x = ctxOf(tint);
    x.drawImage(a.mask, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = '#ff3d9a';
    x.fillRect(0, 0, a.w, a.h);
    g.drawImage(tint, a.x, a.y);
  }, [engine, spot]);
  return (
    <canvas
      ref={ref}
      width={Math.max(2, Math.round(w * k))}
      height={Math.max(2, Math.round(h * k))}
      data-testid="cine-mask"
      className="pointer-events-none absolute inset-0 size-full opacity-50"
    />
  );
}

function Handle({
  at,
  label,
  onDrag,
  onDelete,
  onDown,
  children,
  small,
  className = 'rounded-full',
}: {
  at: Pt;
  label: string;
  onDrag: (dx: number, dy: number) => void;
  onDelete?: () => void;
  /** 按下去時先做的事（多一個點） */
  onDown?: () => void;
  children?: ReactNode;
  small?: boolean;
  className?: string;
}) {
  const last = useRef<Pt | null>(null);
  /* 預覽縮小時，把手在螢幕上還是一樣大 */
  const scale = useStageScale();
  const local = (e: PointerEvent): Pt | null => {
    const r = e.currentTarget.parentElement?.getBoundingClientRect();
    if (!r) return null;
    const p = clientToLocal(e.clientX, e.clientY, r, { width: 1, height: 1 });
    return [p.x, p.y];
  };
  const end = () => {
    if (last.current) tool.gesture.commit();
    last.current = null;
  };
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`absolute flex cursor-move touch-none items-center justify-center border-2 border-white p-0 text-white shadow-[0_0_0_1px_#000a] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 [&_svg]:size-3.5 ${
        small ? 'size-4 bg-black/45' : 'size-5 bg-accent'
      } before:absolute before:-inset-2.5 before:content-[''] ${className}`}
      style={{
        left: `${at[0] * 100}%`,
        top: `${at[1] * 100}%`,
        transform: `translate(-50%, -50%) scale(${1 / scale})`,
      }}
      onPointerDown={(e) => {
        if (e.button) return;
        e.stopPropagation();
        last.current = local(e);
        e.currentTarget.setPointerCapture(e.pointerId);
        tool.gesture.begin();
        onDown?.();
      }}
      onPointerMove={(e) => {
        const p = local(e);
        const q = last.current;
        if (!p || !q) return;
        onDrag(p[0] - q[0], p[1] - q[1]);
        last.current = p;
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={(e: KeyboardEvent) => {
        const d = STEP[e.key];
        const by = e.shiftKey ? 0.02 : 0.004;
        if (d) {
          e.preventDefault();
          onDrag(d[0] * by, d[1] * by);
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && onDelete) {
          e.preventDefault();
          onDelete();
        }
      }}
    >
      {children}
    </button>
  );
}

export function Overlay({
  engine,
  spots,
  spot,
  mode,
  brush,
  showMask,
  onMode,
  onSelect,
  onColor,
}: {
  engine: Engine;
  spots: readonly Spot[];
  spot: Spot | null;
  mode: Mode;
  /** 筆的粗細（圖的長邊的百分之幾） */
  brush: number;
  showMask: boolean;
  onMode: (m: Mode) => void;
  onSelect: (id: string) => void;
  /** 挑顏色的時候：點到的地方 */
  onColor: (x: number, y: number) => void;
}) {
  const { width: W, height: H } = engine.image;
  const scale = useStageScale();
  const root = useRef<HTMLDivElement>(null);
  const live = useRef<SVGPathElement>(null);
  const trail = useRef<{ id: number; pts: Pt[] } | null>(null);
  const area = spot ? KIND[spot.kind].area : 'shape';
  const shape = useMemo(() => (spot ? outline(spot, W, H) : []), [spot, W, H]);
  const edit = (fn: (s: Spot) => void) => {
    const id = spot?.id;
    tool.edit((d) => {
      const s = d.spots.find((v) => v.id === id);
      if (s) fn(s);
    });
  };
  const at = (e: { clientX: number; clientY: number }): Pt => {
    const r = root.current!.getBoundingClientRect();
    const p = clientToLocal(e.clientX, e.clientY, r, { width: 1, height: 1 });
    return [p.x, p.y];
  };
  const move = (dx: number, dy: number) => edit((s) => moveSpot(s, dx, dy));
  const adjusting = mode === 'adjust' || !spot;
  const painting = mode === 'add' || mode === 'erase';
  const wide = (brush / 100) * Math.max(W, H);

  const show = () => {
    const pts = trail.current?.pts ?? [];
    const px = pts.map(([x, y]): Pt => [x * W, y * H]);
    if (px.length === 1) px.push([px[0]![0] + 0.1, px[0]![1]]);
    live.current?.setAttribute('d', px.length ? path(px, mode === 'lasso') : '');
  };
  const add = (e: { clientX: number; clientY: number }) => {
    const t = trail.current;
    if (!t || t.pts.length > 380) return;
    const p = at(e);
    const q = t.pts.at(-1);
    if (q && Math.hypot((p[0] - q[0]) * W, (p[1] - q[1]) * H) < Math.max(W, H) * 0.004) return;
    t.pts.push(p);
  };
  const finish = (e: PointerEvent) => {
    const t = trail.current;
    if (t?.id !== e.pointerId) return;
    trail.current = null;
    show();
    if (e.type !== 'pointerup' || !t.pts.length || !spot) return;
    if (painting) {
      const points = t.pts.flatMap(([x, y]) => [
        Math.round(x * 1e4) / 1e4,
        Math.round(y * 1e4) / 1e4,
      ]);
      edit((s) => {
        s.strokes.push({ erase: mode === 'erase', size: brush / 100, points });
        if (s.strokes.length > MAX_STROKES) s.strokes.shift();
      });
      return;
    }
    const inside = t.pts.map(([x, y]): Pt => [clamp(x, 0, 1) * W, clamp(y, 0, 1) * H]);
    const b = boxOf(inside);
    /* 只點了一下：不要變成看不到的一點 */
    if (b.w < W * 0.01 || b.h < H * 0.01) return;
    const points = simplify(inside, Math.max(b.w, b.h) * 0.018, 28).map(
      ([x, y]): Pt => [x / W, y / H],
    );
    if (points.length < 3) return;
    edit((s) => {
      s.points = points;
      s.strokes = [];
    });
    onMode('adjust');
  };
  const drag = useRef<Pt | null>(null);
  const pts = spot?.points ?? [];
  const center: Pt = [
    pts.reduce((sum, p) => sum + p[0], 0) / (pts.length || 1),
    pts.reduce((sum, p) => sum + p[1], 0) / (pts.length || 1),
  ];
  const nameOf = (i: number) =>
    area === 'quad' ? CORNERS[i]! : area === 'path' ? PATH[i]! : `第 ${i + 1} 個點`;

  return (
    <div ref={root} className="absolute inset-0" data-testid="cine-overlay">
      {spot && (showMask || painting) ? <MaskView engine={engine} spot={spot} w={W} h={H} /> : null}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
        aria-hidden
      >
        {adjusting &&
          spots
            .filter((s) => s.id !== spot?.id && s.on)
            .map((s) => (
              // biome-ignore lint/a11y/noStaticElementInteractions: 清單也可以選，這裡只是捷徑
              <path
                key={s.id}
                d={path(outline(s, W, H), true)}
                className="pointer-events-auto cursor-pointer fill-transparent stroke-white/45 hover:stroke-white"
                strokeWidth={1.5 / scale}
                strokeDasharray={`${3 / scale} ${4 / scale}`}
                vectorEffect="non-scaling-stroke"
                onClick={() => onSelect(s.id)}
              />
            ))}
        {spot ? (
          <>
            <path
              d={path(shape, true)}
              fill="none"
              stroke="#000"
              strokeOpacity={0.55}
              strokeWidth={4 / scale}
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={path(shape, true)}
              data-testid="cine-outline"
              className={`stroke-accent ${adjusting ? 'pointer-events-auto cursor-move fill-transparent' : 'fill-none'} touch-none`}
              strokeWidth={2 / scale}
              vectorEffect="non-scaling-stroke"
              onPointerDown={(e) => {
                if (e.button) return;
                drag.current = at(e);
                e.currentTarget.setPointerCapture(e.pointerId);
                tool.gesture.begin();
              }}
              onPointerMove={(e) => {
                const q = drag.current;
                if (!q) return;
                const p = at(e);
                move(p[0] - q[0], p[1] - q[1]);
                drag.current = p;
              }}
              onPointerUp={() => {
                if (drag.current) tool.gesture.commit();
                drag.current = null;
              }}
              onPointerCancel={() => {
                if (drag.current) tool.gesture.commit();
                drag.current = null;
              }}
            />
          </>
        ) : null}
        <path
          ref={live}
          className={mode === 'lasso' ? 'fill-accent/25 stroke-accent' : 'fill-none'}
          stroke={mode === 'erase' ? '#ffffff' : '#ff3d9a'}
          strokeOpacity={painting ? 0.6 : 1}
          strokeWidth={painting ? wide : 2 / scale}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect={painting ? undefined : 'non-scaling-stroke'}
        />
      </svg>
      {spot && adjusting ? (
        <>
          <Handle at={center} label="整塊移動" onDrag={move} className="rounded-sm">
            <Move />
          </Handle>
          {area === 'shape' && pts.length <= 16
            ? pts.map((p, i) => {
                const q = pts[(i + 1) % pts.length]!;
                /* 兩點太近時不顯示，才不會疊在一起 */
                if (Math.hypot((p[0] - q[0]) * W, (p[1] - q[1]) * H) * scale < 44) return null;
                return (
                  <Handle
                    // biome-ignore lint/suspicious/noArrayIndexKey: 點沒有自己的編號
                    key={`m${i}`}
                    small
                    at={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]}
                    label={`在第 ${i + 1} 個點後面加一個點`}
                    onDrag={() => undefined}
                    onDown={() =>
                      edit((s) => {
                        if (s.points.length < MAX_POINTS)
                          s.points.splice(i + 1, 0, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
                      })
                    }
                  >
                    <Plus />
                  </Handle>
                );
              })
            : null}
          {pts.map((p, i) => (
            <Handle
              // biome-ignore lint/suspicious/noArrayIndexKey: 點沒有自己的編號
              key={i}
              at={p}
              label={nameOf(i)}
              onDrag={(dx, dy) =>
                edit((s) => {
                  const v = s.points[i];
                  if (v) s.points[i] = [clamp(v[0] + dx, 0, 1), clamp(v[1] + dy, 0, 1)];
                })
              }
              onDelete={
                area === 'shape' && pts.length > 3
                  ? () =>
                      edit((s) => {
                        s.points.splice(i, 1);
                      })
                  : undefined
              }
            />
          ))}
        </>
      ) : null}
      {spot && !adjusting ? (
        <div
          role="img"
          aria-label="在這裡圈或塗"
          data-testid="cine-draw"
          className="absolute inset-0 cursor-crosshair touch-none"
          onPointerDown={(e) => {
            if (e.button || trail.current) return;
            if (mode === 'color') {
              const [x, y] = at(e);
              onColor(clamp(x, 0, 1), clamp(y, 0, 1));
              return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            trail.current = { id: e.pointerId, pts: [] };
            add(e);
            show();
          }}
          onPointerMove={(e) => {
            if (trail.current?.id !== e.pointerId) return;
            const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
            for (const v of list.length ? list : [e]) add(v);
            show();
          }}
          onPointerUp={finish}
          onPointerCancel={finish}
        />
      ) : null}
    </div>
  );
}
