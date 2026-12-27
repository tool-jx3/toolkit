/** 疊在正面上的操作層：看範圍、補上與擦掉、點顏色、搬圖案和字。座標是卡片的 px */
import { type PointerEvent, useEffect, useRef } from 'react';
import { PictureHandles } from '@/ui/PictureHandles';
import { CARD_H, CARD_W } from './art';
import { type FoilLayer, MAX_POINTS, MAX_STROKES, tool } from './model';
import { type Sheet, wordSize } from './region';

export const MODES = ['look', 'add', 'erase', 'pick'] as const;
/** 平常、補上、擦掉、在圖上點顏色 */
export type Mode = (typeof MODES)[number];

function RegionView({ region }: { region: Sheet }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    g.globalCompositeOperation = 'copy';
    g.drawImage(region, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ff3d9a';
    g.fillRect(0, 0, CARD_W, CARD_H);
  }, [region]);
  return (
    <canvas
      ref={ref}
      width={CARD_W}
      height={CARD_H}
      data-testid="holo-region"
      className="pointer-events-none absolute inset-0 size-full opacity-55"
    />
  );
}
const lineOf = (p: readonly number[]): string => {
  let d = `M${p[0]} ${p[1]}`;
  if (p.length === 2) d += 'h0.1';
  for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`;
  return d;
};

export function Overlay({
  layer,
  region,
  mode,
  brush,
  show,
  onPick,
}: {
  layer: FoilLayer;
  region: Sheet | undefined;
  mode: Mode;
  /** 筆的粗細（卡片的 px） */
  brush: number;
  show: boolean;
  onPick: (x: number, y: number) => void;
}) {
  const live = useRef<SVGPathElement>(null);
  const trail = useRef<{ id: number; points: number[] } | null>(null);
  const painting = mode === 'add' || mode === 'erase';
  const edit = (fn: (l: FoilLayer) => void) =>
    tool.edit((d) => {
      const l = d.layers.find((v) => v.id === layer.id);
      if (l) fn(l);
    });
  const at = (e: { clientX: number; clientY: number }, el: Element): [number, number] => {
    const r = el.getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) / (r.width || 1)) * CARD_W),
      Math.round(((e.clientY - r.top) / (r.height || 1)) * CARD_H),
    ];
  };
  const add = (e: { clientX: number; clientY: number }, el: Element) => {
    const p = trail.current?.points;
    if (!p || p.length >= MAX_POINTS) return;
    const [x, y] = at(e, el);
    if (p.length && Math.hypot(x - p.at(-2)!, y - p.at(-1)!) < 3) return;
    p.push(x, y);
    live.current?.setAttribute('d', lineOf(p));
  };
  const finish = (e: PointerEvent) => {
    const t = trail.current;
    if (t?.id !== e.pointerId) return;
    trail.current = null;
    live.current?.setAttribute('d', '');
    if (e.type !== 'pointerup' || !t.points.length) return;
    edit((l) => {
      l.strokes.push({ erase: mode === 'erase', size: brush, points: t.points });
      if (l.strokes.length > MAX_STROKES) l.strokes.shift();
    });
  };
  const size = layer.scope === 'word' ? wordSize(layer) * 1.1 : layer.span;
  return (
    <div className="absolute inset-0" data-testid="holo-overlay">
      {region && (show || painting) ? <RegionView region={region} /> : null}
      {mode === 'look' ? (
        layer.scope === 'mark' || layer.scope === 'word' ? (
          <PictureHandles
            width={CARD_W}
            height={CARD_H}
            items={[
              {
                id: layer.id,
                label: layer.scope === 'mark' ? '圖案' : '字',
                x: layer.x,
                y: layer.y,
                w: layer.span,
                h: size,
              },
            ]}
            selectedId={layer.id}
            onSelect={() => undefined}
            onMove={(_, x, y) =>
              edit((l) => {
                l.x = x;
                l.y = y;
              })
            }
            gesture={tool.gesture}
            label="搬動圖案和字"
          />
        ) : null
      ) : (
        <>
          <svg
            viewBox={`0 0 ${CARD_W} ${CARD_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 size-full"
            aria-hidden
          >
            <path
              ref={live}
              fill="none"
              stroke={mode === 'erase' ? '#ffffff' : '#ff3d9a'}
              strokeOpacity={0.6}
              strokeWidth={brush}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div
            role="img"
            aria-label={painting ? '在卡片上塗' : '在卡片上點一個顏色'}
            data-testid="holo-draw"
            className="absolute inset-0 cursor-crosshair touch-none"
            onPointerDown={(e) => {
              if (e.button || trail.current) return;
              if (!painting) {
                onPick(...at(e, e.currentTarget));
                return;
              }
              e.currentTarget.setPointerCapture(e.pointerId);
              trail.current = { id: e.pointerId, points: [] };
              add(e, e.currentTarget);
            }}
            onPointerMove={(e) => {
              if (trail.current?.id !== e.pointerId) return;
              const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
              for (const v of list.length ? list : [e]) add(v, e.currentTarget);
            }}
            onPointerUp={finish}
            onPointerCancel={finish}
          />
        </>
      )}
    </div>
  );
}
