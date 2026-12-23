/** 試用：在這一塊裡用自己的游標（真的游標藏起來，畫布跟著指標走，所以看得到動畫） */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Segmented } from '@/ui';
import type { FrameSet } from './frames';
import { ROLES, type Role } from './parts';
import { SIZES } from './raster';
import { ROLE, ROLE_WHEN, S } from './strings';

/** 16 格裡現在是第幾格 */
export const frameNow = (pace: number): number =>
  Math.floor(performance.now() / ((pace * 1000) / 60)) % 16;

export function TryOut({
  set,
  pace,
  role,
  onRole,
}: {
  set: FrameSet;
  pace: number;
  role: Role;
  onRole: (r: Role) => void;
}) {
  const [size, setSize] = useState<number>(64);
  const [over, setOver] = useState<Role | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spot = useRef<[number, number]>([0, 0]);
  const shown = useRef('');
  const paint = useCallback(() => {
    const c = canvas.current;
    if (!c || !over) return;
    const t = frameNow(pace);
    const b = set.bitmap(over, t, size);
    const key = `${over}${t}${size}`;
    c.style.transform = `translate(${spot.current[0] - b.hot[0]}px, ${spot.current[1] - b.hot[1]}px)`;
    if (shown.current === key) return;
    shown.current = key;
    c.getContext('2d')?.putImageData(
      new ImageData(new Uint8ClampedArray(b.data.slice().buffer), size, size),
      0,
      0,
    );
  }, [over, pace, set, size]);
  useEffect(() => {
    shown.current = '';
    if (!over) return;
    paint();
    const id = setInterval(paint, 50);
    return () => clearInterval(id);
  }, [over, paint]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Segmented
        aria-label="游標多大"
        value={String(size)}
        onValueChange={(v) => setSize(Number(v))}
        options={SIZES.map((v) => ({ value: String(v), label: `${v} px` }))}
      />
      <div
        data-testid="cursor-try"
        className="relative touch-pan-y cursor-none select-none overflow-hidden rounded-md border border-border"
        onPointerMove={(e) => {
          spot.current = [Math.round(e.clientX), Math.round(e.clientY)];
          const el = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest<HTMLElement>('[data-role]');
          setOver((el?.dataset.role as Role | undefined) ?? 'arrow');
          paint();
        }}
        onPointerLeave={() => setOver(null)}
      >
        <div className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-px bg-surface-2">
          {ROLES.map((r) => (
            <button
              type="button"
              key={r}
              data-role={r}
              aria-pressed={r === role}
              onClick={() => onRole(r)}
              className={`focus-visible:focus-ring flex min-h-28 outline outline-1 outline-border min-w-0 cursor-none flex-col items-start justify-end gap-0.5 p-3 text-left ${
                r === role ? 'bg-accent-soft' : 'bg-surface odd:bg-surface-2'
              }`}
            >
              <span className="text-sm font-bold text-fg">{ROLE[r]}</span>
              <span className="text-xs text-muted">{ROLE_WHEN[r]}</span>
            </button>
          ))}
        </div>
        <canvas
          ref={canvas}
          width={size}
          height={size}
          aria-hidden
          className={`pointer-events-none fixed left-0 top-0 z-50 max-w-none ${over ? '' : 'invisible'}`}
        />
      </div>
      <p className="m-0 text-sm text-muted">{S.tryHint}</p>
    </div>
  );
}
