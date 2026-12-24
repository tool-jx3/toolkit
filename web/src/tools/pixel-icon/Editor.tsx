/** 改格子的畫布：滑鼠、觸控直接畫；鍵盤用方向鍵移動、空白鍵畫 */
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Eraser,
  FlipHorizontal2,
  PaintBucket,
  Pencil as PencilIcon,
  Pipette,
  SquareDashed,
  Sun,
  Trash2,
} from 'lucide-react';
import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ICON_SIZE as N } from '@/core/pixelicon/catalog';
import { code, INK, RAMP_LABEL, RAMPS, type Step } from '@/core/pixelicon/ramps';
import { cellRects, codeColors } from '@/core/pixelicon/raster';
import { Button, cn, Field, IconButton, Segmented, Toggle, useToast } from '@/ui';
import {
  BRUSHES,
  type Brush,
  fill,
  mirrored,
  move,
  outlined,
  type Pencil,
  shaded,
  stroke,
} from './draw';
import { cellsOf, colorsOf, editCells, OWN_MAX, tool } from './model';
import { BRUSH_LABEL } from './strings';

const DOT = 20;
const SIDE = N * DOT;
const ICONS: Record<Brush, ReactNode> = {
  pen: <PencilIcon />,
  fill: <PaintBucket />,
  rubber: <Eraser />,
  pick: <Pipette />,
};
const STEP_LABEL = ['亮', '本色', '暗', '最深'];
type Cell = readonly [number, number];

export function Editor({ pencil, onPencil }: { pencil: Pencil; onPencil: (p: Pencil) => void }) {
  const toast = useToast();
  const d = tool.use((v) => v);
  const cells = useMemo(() => cellsOf(d, d.pick), [d]);
  const table = useMemo(() => codeColors(colorsOf(d)), [d]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<Cell | null>(null);
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [grid, setGrid] = useState(true);
  const set = (next: Partial<Pencil>) => onPencil({ ...pencil, ...next });

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, SIDE, SIDE);
    for (const r of cellRects(cells)) {
      ctx.fillStyle = table[r.c]!;
      ctx.fillRect(r.x * DOT, r.y * DOT, r.w * DOT, r.h * DOT);
    }
    if (grid) {
      ctx.fillStyle = 'rgba(120, 110, 140, 0.28)';
      for (let i = 1; i < N; i++) {
        ctx.fillRect(i * DOT, 0, 1, SIDE);
        ctx.fillRect(0, i * DOT, SIDE, 1);
      }
    }
    if (pencil.mirror) {
      ctx.fillStyle = 'rgba(240, 90, 140, 0.8)';
      ctx.fillRect(SIDE / 2 - 1, 0, 2, SIDE);
    }
    if (cursor) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(cursor[0] * DOT - 1.5, cursor[1] * DOT - 1.5, DOT + 3, DOT + 3);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#1c1030';
      ctx.strokeRect(cursor[0] * DOT - 0.5, cursor[1] * DOT - 0.5, DOT + 1, DOT + 1);
    }
  }, [cells, table, grid, pencil.mirror, cursor]);

  const edit = (change: Parameters<typeof editCells>[1]): boolean => {
    let ok = true;
    tool.edit((v) => {
      ok = editCells(v, change);
    });
    if (!ok)
      toast({
        title: `自己畫的最多 ${OWN_MAX} 個`,
        description: '先刪掉幾個不要的。',
        tone: 'warning',
      });
    return ok;
  };
  /** 用現在的筆碰這一格；回傳還可不可以接著拖 */
  const touch = (at: Cell, from: Cell): boolean => {
    if (pencil.brush === 'pick') {
      const c = cells[at[1] * N + at[0]] ?? 0;
      set(c ? { color: c, brush: 'pen' } : { brush: 'rubber' });
      return false;
    }
    if (pencil.brush === 'fill') {
      edit((c) => {
        fill(c, at[0], at[1], pencil.color);
        return c;
      });
      return false;
    }
    return edit((c) => {
      stroke(c, from, at, pencil);
      return c;
    });
  };
  const at = (e: PointerEvent): Cell => {
    const b = canvas.current!.getBoundingClientRect();
    const f = (v: number, size: number) => Math.max(0, Math.min(N - 1, Math.floor((v / size) * N)));
    return [f(e.clientX - b.left, b.width), f(e.clientY - b.top, b.height)];
  };
  const done = () => {
    if (last.current) tool.gesture.commit();
    last.current = null;
  };
  const whole = (label: string, icon: ReactNode, change: Parameters<typeof editCells>[1]) => (
    <IconButton label={label} icon={icon} onClick={() => edit(change)} />
  );
  const eyedrop = pencil.brush === 'rubber' ? null : pencil.color;
  return (
    <div className="@container min-w-0">
      <div className="flex min-w-0 flex-col gap-3 @2xl:flex-row @2xl:items-start">
        <div className="checker mx-auto w-full max-w-[min(100%,68vh)] overflow-hidden rounded-md border border-border @2xl:mx-0 @2xl:min-w-0 @2xl:flex-1">
          {/* biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: 可以用鍵盤畫的畫布，按鍵自己處理 */}
          <canvas
            ref={canvas}
            width={SIDE}
            height={SIDE}
            role="application"
            aria-label="改格子的畫布：方向鍵移動、空白鍵畫"
            tabIndex={0}
            data-testid="icon-editor"
            className="focus-visible:focus-ring block aspect-square w-full cursor-crosshair touch-none"
            onPointerDown={(e) => {
              if (e.button) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setCursor(null);
              const p = at(e);
              tool.gesture.begin();
              last.current = p;
              if (!touch(p, p)) done();
            }}
            onPointerMove={(e) => {
              if (!last.current) return;
              const p = at(e);
              if (p[0] === last.current[0] && p[1] === last.current[1]) return;
              touch(p, last.current);
              last.current = p;
            }}
            onPointerUp={done}
            onPointerCancel={done}
            onBlur={() => setCursor(null)}
            onKeyDown={(e) => {
              const now = cursor ?? ([13, 13] as const);
              const step: Record<string, Cell> = {
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0],
                ArrowUp: [0, -1],
                ArrowDown: [0, 1],
              };
              const go = step[e.key];
              if (go) {
                e.preventDefault();
                const next = [
                  Math.max(0, Math.min(N - 1, now[0] + go[0])),
                  Math.max(0, Math.min(N - 1, now[1] + go[1])),
                ] as const;
                setCursor(cursor ? next : now);
              } else if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setCursor(now);
                touch(now, now);
              }
            }}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-3 @2xl:w-80 @2xl:shrink-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Segmented<Brush>
              aria-label="工具"
              value={pencil.brush}
              onValueChange={(brush) => set({ brush })}
              options={BRUSHES.map((value) => ({
                value,
                label: BRUSH_LABEL[value],
                icon: ICONS[value],
              }))}
            />
            <Segmented<string>
              aria-label="筆的粗細"
              value={String(pencil.size)}
              onValueChange={(v) => set({ size: Number(v) as Pencil['size'] })}
              options={['1', '2', '3'].map((value) => ({ value, label: `${value} 格` }))}
            />
          </div>
          {/* biome-ignore lint/a11y/useSemanticElements: 一組顏色按鈕，不是表單分組 */}
          <div role="group" aria-label="顏色" className="flex min-w-0 items-stretch gap-1.5">
            <Swatch
              label="外框"
              color={table[INK]!}
              on={eyedrop === INK}
              onPick={() => set({ color: INK, brush: pencil.brush === 'fill' ? 'fill' : 'pen' })}
              className="w-6 shrink-0"
            />
            <div className="grid min-w-0 flex-1 grid-cols-12 gap-0.5">
              {([0, 1, 2, 3] as Step[]).flatMap((step) =>
                RAMPS.map((r) => {
                  const c = code(r, step);
                  return (
                    <Swatch
                      key={c}
                      label={`${RAMP_LABEL[r]}（${STEP_LABEL[step]}）`}
                      color={table[c]!}
                      on={eyedrop === c}
                      onPick={() =>
                        set({ color: c, brush: pencil.brush === 'fill' ? 'fill' : 'pen' })
                      }
                      className="aspect-square"
                    />
                  );
                }),
              )}
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Button icon={<Sun />} onClick={() => edit(shaded)} data-testid="icon-shade">
              自動加明暗
            </Button>
            <Button
              icon={<SquareDashed />}
              onClick={() => edit(outlined)}
              data-testid="icon-outline"
            >
              自動加外框
            </Button>
            <span className="flex items-center gap-1">
              {whole('往左一格', <ArrowLeft />, (c) => move(c, -1, 0))}
              {whole('往上一格', <ArrowUp />, (c) => move(c, 0, -1))}
              {whole('往下一格', <ArrowDown />, (c) => move(c, 0, 1))}
              {whole('往右一格', <ArrowRight />, (c) => move(c, 1, 0))}
              {whole('左右翻面', <FlipHorizontal2 />, mirrored)}
              {whole('全部擦掉', <Trash2 />, () => new Uint8Array(N * N))}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Field label="左右一起畫" layout="inline">
              <Toggle checked={pencil.mirror} onCheckedChange={(mirror) => set({ mirror })} />
            </Field>
            <Field label="格線" layout="inline">
              <Toggle checked={grid} onCheckedChange={setGrid} />
            </Field>
          </div>
        </div>
      </div>
    </div>
  );
}
function Swatch({
  label,
  color,
  on,
  onPick,
  className,
}: {
  label: string;
  color: string;
  on: boolean;
  onPick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={onPick}
      style={{ background: color }}
      className={cn(
        'focus-visible:focus-ring min-w-0 cursor-pointer rounded-sm border border-border',
        on && 'ring-2 ring-accent ring-offset-1 ring-offset-surface',
        className,
      )}
    />
  );
}
