/** 手寫板：滑鼠、手指、觸控筆，記下位置、時間與粗細 */
import { type PointerEvent, useCallback, useEffect, useRef } from 'react';
import { MAX_LINES, PAD, type PenLine } from './model';
import { speedPressure } from './own';

export function WritePad({
  lines,
  onAdd,
}: {
  lines: readonly PenLine[];
  onAdd: (line: PenLine) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draft = useRef<{ id: number; line: PenLine } | null>(null);
  /** 上一筆結束時的時鐘：接著寫的時間從那裡算 */
  const clock = useRef<{ real: number; at: number } | null>(null);

  const paint = useCallback(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.strokeStyle = getComputedStyle(c).color;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineCap = 'round';
    for (const l of draft.current ? [...lines, draft.current.line] : lines) {
      ctx.beginPath();
      ctx.arc(l[0]!, l[1]!, 3, 0, 7);
      ctx.fill();
      for (let i = 4; i < l.length; i += 4) {
        ctx.lineWidth = 3 + l[i + 3]! / 12;
        ctx.beginPath();
        ctx.moveTo(l[i - 4]!, l[i - 3]!);
        ctx.lineTo(l[i]!, l[i + 1]!);
        ctx.stroke();
      }
    }
  }, [lines]);
  useEffect(paint, [paint]);

  const add = (e: PointerEvent<HTMLCanvasElement>, line: PenLine) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * PAD.w);
    const y = Math.round(Math.max(0, Math.min(1, (e.clientY - box.top) / box.height)) * PAD.h);
    const c = clock.current!;
    const t = Math.min(600_000, Math.round(e.timeStamp - c.real + c.at));
    const n = line.length;
    const far = n ? Math.hypot(x - line[n - 4]!, y - line[n - 3]!) : 0;
    if (n && far < 2) return;
    /* 觸控筆有真的筆壓；其他的從速度推，並且慢慢變，不會一節一節 */
    const press =
      e.pointerType === 'pen' && e.pressure
        ? Math.round(e.pressure * 100)
        : n
          ? Math.round(line[n - 1]! * 0.7 + speedPressure(far, t - line[n - 2]!) * 0.3)
          : 45;
    line.push(x, y, t, press);
  };
  const finish = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = draft.current;
    if (!d || d.id !== e.pointerId) return;
    draft.current = null;
    /* 點一下也算一筆 */
    if (d.line.length === 4) d.line.push(d.line[0]! + 1, d.line[1]!, d.line[2]! + 40, d.line[3]!);
    clock.current = { real: e.timeStamp, at: d.line.at(-2)! };
    onAdd(d.line);
  };
  return (
    <canvas
      ref={canvas}
      width={PAD.w}
      height={PAD.h}
      aria-label="手寫板"
      role="img"
      data-testid="hand-pad"
      className="block w-full cursor-crosshair touch-none rounded-md border border-border bg-surface text-fg"
      style={{ aspectRatio: `${PAD.w} / ${PAD.h}` }}
      onPointerDown={(e) => {
        if (draft.current || e.button > 0 || lines.length >= MAX_LINES) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        /* 重新整理後接著寫：時間接在最後一筆後面 */
        const end = lines.at(-1)?.at(-2) ?? 0;
        if (!clock.current || clock.current.at !== end)
          clock.current = { real: e.timeStamp - (lines.length ? 300 : 0), at: end };
        const line: PenLine = [];
        add(e, line);
        draft.current = { id: e.pointerId, line };
        paint();
      }}
      onPointerMove={(e) => {
        if (draft.current?.id !== e.pointerId) return;
        add(e, draft.current.line);
        paint();
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
    />
  );
}
