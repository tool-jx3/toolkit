/**
 * 手繪的格子（規格 F16）：拖曳畫、擦，筆的大小、左右對稱、清空、黑白對調；鍵盤用方向鍵移動、空白鍵畫。
 * 一筆算一步復原。
 */
import { Eraser, FlipHorizontal2, Pencil, Trash2 } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { Button, Field, IconButton, Segmented } from '@/ui';
import {
  DRAW_SIZES,
  type Drawing,
  type DrawSize,
  emptyDrawing,
  readBits,
  resizeDrawing,
  strokeCells,
  writeBits,
} from './drawing';
import { S } from './strings';

const T = S.faces.draw;
/** 畫布的大小（px）：16、24、32 都整除 */
const SIDE = 480;

export function DrawPad({ value, onChange }: { value: Drawing; onChange: (d: Drawing) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [brush, setBrush] = useState<'1' | '2' | '3'>('2');
  const [mirror, setMirror] = useState(false);
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const live = useRef<{ cells: Uint8Array; last: [number, number]; ink: 0 | 1 } | null>(null);
  const { size } = value;

  const paint = (cells: Uint8Array) => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const css = getComputedStyle(el);
    const cell = SIDE / size;
    ctx.clearRect(0, 0, SIDE, SIDE);
    ctx.fillStyle = css.getPropertyValue('--text').trim();
    for (let i = 0; i < cells.length; i++)
      if (cells[i]) ctx.fillRect((i % size) * cell, Math.floor(i / size) * cell, cell, cell);
    ctx.strokeStyle = css.getPropertyValue('--border').trim();
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k <= size; k++) {
      const at = Math.min(SIDE - 0.5, Math.max(0.5, k * cell));
      ctx.moveTo(at, 0);
      ctx.lineTo(at, SIDE);
      ctx.moveTo(0, at);
      ctx.lineTo(SIDE, at);
    }
    ctx.stroke();
    if (!cursor) return;
    ctx.strokeStyle = css.getPropertyValue('--accent').trim();
    ctx.lineWidth = 3;
    ctx.strokeRect(cursor[0] * cell + 1.5, cursor[1] * cell + 1.5, cell - 3, cell - 3);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: paint 用的都在 value 與 cursor 裡
  useEffect(() => {
    paint(live.current?.cells ?? readBits(value));
  }, [value, cursor]);

  const at = (e: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.floor(((e.clientX - r.left) / r.width) * size),
      Math.floor(((e.clientY - r.top) / r.height) * size),
    ];
  };
  const draw = (to: [number, number]) => {
    const l = live.current;
    if (!l) return;
    strokeCells(l.cells, size, l.last, to, l.ink, Number(brush), mirror);
    l.last = to;
    paint(l.cells);
  };
  const finish = () => {
    const l = live.current;
    live.current = null;
    if (l) onChange(writeBits(l.cells, size));
  };

  const onKey = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const [x, y] = cursor ?? [Math.floor(size / 2), Math.floor(size / 2)];
    const go: Record<string, [number, number]> = {
      ArrowLeft: [x - 1, y],
      ArrowRight: [x + 1, y],
      ArrowUp: [x, y - 1],
      ArrowDown: [x, y + 1],
    };
    const to = go[e.key];
    if (to) {
      e.preventDefault();
      setCursor(to.map((v) => Math.min(size - 1, Math.max(0, v))) as [number, number]);
      return;
    }
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    const cells = readBits(value);
    strokeCells(cells, size, [x, y], [x, y], tool === 'pen' ? 1 : 0, Number(brush), mirror);
    setCursor([x, y]);
    onChange(writeBits(cells, size));
  };

  const here = cursor ? !!readBits(value)[cursor[1] * size + cursor[0]] : false;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          size="sm"
          aria-label={S.faces.kinds.draw}
          value={tool}
          onValueChange={setTool}
          options={[
            { value: 'pen', label: T.pen, icon: <Pencil /> },
            { value: 'eraser', label: T.eraser, icon: <Eraser /> },
          ]}
        />
        <Segmented
          size="sm"
          aria-label={T.brush}
          value={brush}
          onValueChange={setBrush}
          options={(['1', '2', '3'] as const).map((v) => ({ value: v, label: v }))}
        />
        <IconButton
          size="sm"
          label={T.mirror}
          icon={<FlipHorizontal2 />}
          pressed={mirror}
          onClick={() => setMirror(!mirror)}
        />
        <IconButton
          size="sm"
          label={T.clear}
          icon={<Trash2 />}
          onClick={() => onChange(emptyDrawing(size))}
        />
      </div>
      <canvas
        ref={canvas}
        width={SIDE}
        height={SIDE}
        tabIndex={0}
        role="img"
        aria-label={`${T.canvas}（${T.sizeOf(size)}）。${T.help}`}
        data-testid="draw-pad"
        className="checker focus-visible:focus-ring block aspect-square w-full max-w-80 cursor-crosshair touch-none rounded-md border border-border"
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button > 2) return;
          e.preventDefault();
          e.currentTarget.focus({ preventScroll: true });
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = at(e);
          setCursor(null);
          live.current = {
            cells: readBits(value),
            last: p,
            ink: tool === 'pen' && e.button !== 2 ? 1 : 0,
          };
          draw(p);
        }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerMove={(e) => draw(at(e))}
        onPointerUp={finish}
        onPointerCancel={finish}
        onKeyDown={onKey}
      />
      <p className="m-0 text-xs text-muted" aria-live="polite">
        {cursor ? T.at(cursor[0] + 1, cursor[1] + 1, here) : T.help}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <Field label={T.size}>
          <Segmented
            size="sm"
            value={String(size)}
            onValueChange={(v) => onChange(resizeDrawing(value, Number(v) as DrawSize))}
            options={DRAW_SIZES.map((n) => ({ value: String(n), label: String(n) }))}
          />
        </Field>
        <Button
          size="sm"
          onClick={() =>
            onChange(
              writeBits(
                readBits(value).map((v) => 1 - v),
                size,
              ),
            )
          }
        >
          {T.invert}
        </Button>
      </div>
    </div>
  );
}
